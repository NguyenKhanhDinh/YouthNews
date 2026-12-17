import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { writeJson } from './db.mjs'
import { fetchText } from './fetch.mjs'
import { checkAudio, parsePodcastFeed } from './sources/podcast.mjs'
import { checkEmbeddable, parseYoutubeFeed, youtubeFeedUrl, youtubeWatchUrl } from './sources/youtube.mjs'
import { excerpt, normalizeText, sha1, slugify, toVnIso } from './text.mjs'

const EXACT = { my: 'Mỹ', nga: 'Nga', 'an do': 'Ấn Độ' }
const words = (text) => ` ${normalizeText(text).replace(/[^a-z0-9]+/g, ' ').trim()} `

function findKeyword(raw, normalized, keyword) {
    const exact = EXACT[keyword]
    if (!exact) return normalized.indexOf(` ${keyword} `)
    const match = String(raw).normalize('NFC').match(new RegExp(`(?<!\\p{L})${exact}(?!\\p{L})`, 'u'))
    return match ? normalized.indexOf(` ${keyword} `) : -1
}

export function classifyVideo({ title = '', description = '' }, config) {
    const head = words(title)
    const body = words(description)
    let best = null
    for (const rule of config.rules) {
        const inTitle = rule.keywords.map((k) => findKeyword(title, head, k)).filter((i) => i >= 0)
        if (!inTitle.length) continue
        const score = inTitle.length * 2 + rule.keywords.filter((k) => findKeyword(description, body, k) >= 0).length
        const position = Math.min(...inTitle)
        // Bằng điểm: ưu tiên từ khóa xuất hiện sớm hơn trong tiêu đề.
        if (score >= config.minScore && (!best || score > best.score || (score === best.score && position < best.position))) {
            best = { rule, score, position }
        }
    }
    return best
        ? { status: 'ok', categorySlug: best.rule.categorySlug, sub: best.rule.sub }
        : { status: 'review', reason: 'không đủ từ khóa trong tiêu đề' }
}

export function selectBalanced(items, limit, groupOf, timeOf) {
    const newest = (a, b) => (timeOf(a) < timeOf(b) ? 1 : timeOf(a) > timeOf(b) ? -1 : 0)
    const groups = new Map()
    for (const item of [...items].sort(newest)) {
        const key = groupOf(item)
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push(item)
    }
    const picked = []
    const queues = [...groups.values()]
    while (picked.length < limit && queues.some((q) => q.length)) {
        for (const queue of queues) if (queue.length && picked.length < limit) picked.push(queue.shift())
    }
    return picked.sort(newest)
}

const bump = (bucket, reason) => { bucket[reason] = (bucket[reason] ?? 0) + 1 }

function uniqueSlug(title, suffix, used) {
    const base = slugify(title).slice(0, 80).replace(/-+$/, '') || suffix
    const slug = used.has(base) ? `${base}-${suffix}` : base
    used.add(slug)
    return slug
}

async function readFeed({ mediaDir, folder, file, url, fetchImpl }) {
    if (!mediaDir) return fetchText(url, { fetchImpl })
    const path = join(mediaDir, folder, file)
    return existsSync(path) ? { text: readFileSync(path, 'utf8') } : { error: `thiếu file ${path}` }
}

async function keepPlayable(list, keyOf, check, cache, onReject) {
    const kept = []
    for (let i = 0; i < list.length; i += 6) {
        const batch = list.slice(i, i + 6)
        const results = await Promise.all(batch.map(async (item) => {
            const key = keyOf(item)
            if (key in cache) return { ok: cache[key], definitive: true }
            const result = await check(key)
            if (result.definitive) cache[key] = result.ok
            return result
        }))
        batch.forEach((item, n) => (results[n].ok || !results[n].definitive ? kept.push(item) : onReject()))
    }
    return kept
}

export async function loadLiveMedia({ config, categorySlugs, mediaDir = null, cacheFile = null, checkLinks = false, fetchImpl = fetch, log = () => {} }) {
    const review = []
    const report = { videos: { channels: {}, rejected: {} }, podcasts: { shows: {}, rejected: {} } }
    const verify = checkLinks && !mediaDir // dùng file mẫu thì không gọi mạng
    const cache = cacheFile && existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {}

    let videos = []
    const seen = new Set()
    for (const channel of config.videos.channels) {
        const feed = await readFeed({ mediaDir, folder: 'youtube', file: `${channel.id}.xml`, url: youtubeFeedUrl(channel.id), fetchImpl })
        if (feed.error) {
            report.videos.channels[channel.name] = `lỗi: ${feed.error}`
            log(`  Kênh ${channel.name} lỗi: ${feed.error}`)
            continue
        }
        const entries = parseYoutubeFeed(feed.text).entries.slice(0, config.videos.perChannel)
        report.videos.channels[channel.name] = entries.length
        const rejected = report.videos.rejected
        for (const e of entries) {
            const text = `${e.title} ${e.description} `.toLowerCase()
            if (config.videos.skipIfContains.some((s) => text.includes(s))) { bump(rejected, 'video ngắn dọc (Shorts)'); continue }
            if (seen.has(e.videoId)) { bump(rejected, 'trùng video'); continue }
            seen.add(e.videoId)
            if (!e.title || !e.published) { bump(rejected, 'thiếu tiêu đề hoặc ngày đăng'); continue }
            const cls = classifyVideo(e, config.videos)
            if (cls.status !== 'ok' || !categorySlugs.includes(cls.categorySlug)) {
                review.push({ origin: 'youtube', url: youtubeWatchUrl(e.videoId), title: e.title, label: channel.name, reason: cls.reason ?? 'chuyên mục không tồn tại' })
                continue
            }
            const sub = cls.sub ?? config.fallbackSub
            videos.push({
                id: `yt-${e.videoId}`, youtubeId: e.videoId, title: e.title, summary: excerpt(e.description) || e.title,
                categorySlug: cls.categorySlug, category: sub, duration: null, views: e.views, publishedAt: toVnIso(e.published),
                tags: [sub, channel.name], source: channel.name, sourceUrl: youtubeWatchUrl(e.videoId), origin: 'youtube',
            })
        }
    }
    if (verify) {
        videos = await keepPlayable(videos, (v) => v.youtubeId, (id) => checkEmbeddable(id, { fetchImpl }), cache,
            () => bump(report.videos.rejected, 'không nhúng được'))
    }
    const videoSlugs = new Set()
    videos = selectBalanced(videos, config.videos.limit, (v) => v.categorySlug, (v) => v.publishedAt)
        .map(({ id, ...v }) => ({ id, slug: uniqueSlug(v.title, v.youtubeId.toLowerCase(), videoSlugs), ...v }))

    let podcasts = []
    const rejected = report.podcasts.rejected
    for (const show of config.podcasts.shows) {
        const feed = await readFeed({ mediaDir, folder: 'podcast', file: `${slugify(show.name)}.xml`, url: show.feed, fetchImpl })
        if (feed.error) {
            report.podcasts.shows[show.name] = `lỗi: ${feed.error}`
            log(`  Podcast ${show.name} lỗi: ${feed.error}`)
            continue
        }
        const items = parsePodcastFeed(feed.text).items.slice(0, config.podcasts.perShow)
        report.podcasts.shows[show.name] = items.length
        for (const item of items) {
            if (!item.audioUrl) { bump(rejected, 'không có tệp âm thanh'); continue }
            if (item.audioType && !/^audio\//i.test(item.audioType)) { bump(rejected, 'không phải tệp âm thanh'); continue }
            if (!item.title || !item.pubDate) { bump(rejected, 'thiếu tiêu đề hoặc ngày đăng'); continue }
            podcasts.push({
                id: `pc-${sha1(item.guid).slice(0, 12)}`, show: show.name, theme: show.theme, episode: item.episode,
                title: item.title, summary: excerpt(item.description) || item.title, categorySlug: show.categorySlug,
                duration: item.duration, publishedAt: toVnIso(item.pubDate), audioUrl: item.audioUrl,
                tags: ['Podcast', show.publisher], source: show.publisher, sourceUrl: item.link || show.website, origin: 'podcast',
            })
        }
    }
    if (verify) {
        podcasts = await keepPlayable(podcasts, (p) => p.audioUrl, (url) => checkAudio(url, { fetchImpl }), cache,
            () => bump(rejected, 'tệp âm thanh không phát được'))
    }
    const podcastSlugs = new Set()
    podcasts = selectBalanced(podcasts, config.podcasts.limit, (p) => p.show, (p) => p.publishedAt)
        .map(({ id, ...p }) => ({ id, slug: uniqueSlug(p.title, id.slice(3), podcastSlugs), ...p }))

    if (cacheFile && verify) writeJson(cacheFile, cache)
    return { videos, podcasts, review, report }
}
