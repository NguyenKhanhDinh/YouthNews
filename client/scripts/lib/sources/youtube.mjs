import { attrValue, blocks, tagValue } from '../xml.mjs'
import { cleanText, parseFeedDate, stripHtml } from '../text.mjs'

export const youtubeFeedUrl = (channelId) => `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`
export const youtubeWatchUrl = (videoId) => `https://www.youtube.com/watch?v=${videoId}`

export function parseYoutubeFeed(xml) {
    const header = String(xml).split(/<entry\b/i)[0]
    const channelName = cleanText(stripHtml(tagValue(header, 'title') ?? ''))
    const entries = []
    for (const block of blocks(xml, 'entry')) {
        const videoId = tagValue(block, 'yt:videoId')?.trim()
        if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) continue
        entries.push({
            videoId,
            title: cleanText(stripHtml(tagValue(block, 'title') ?? '')),
            published: parseFeedDate(tagValue(block, 'published')),
            description: stripHtml(tagValue(block, 'media:description') ?? ''),
            views: Number(attrValue(block, 'media:statistics', 'views')) || 0,
        })
    }
    return { channelName, entries }
}

export async function checkEmbeddable(videoId, { fetchImpl = fetch, timeoutMs = 8000 } = {}) {
    const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(youtubeWatchUrl(videoId))}`
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
        const res = await fetchImpl(url, { headers: { 'User-Agent': 'YouthNewsFakeAPI/1.0 (educational project)' }, signal: controller.signal })
        if (res.ok) return { ok: true, definitive: true }
        // 401/403/404: video riêng tư, bị xóa hoặc chủ kênh tắt nhúng.
        return { ok: false, definitive: [401, 403, 404].includes(res.status) }
    } catch {
        return { ok: false, definitive: false }
    } finally {
        clearTimeout(timer)
    }
}
