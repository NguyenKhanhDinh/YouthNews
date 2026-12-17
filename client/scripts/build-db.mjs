import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { classifyFeed, classifyUvn, loadCategoryMap } from './lib/classify.mjs'
import { canonicalUrl, idFromUrl, titleDayKey } from './lib/dedupe.mjs'
import { assignSlugs, buildAuthors, buildCategories, finalizeArticle, readExistingDb, sortArticles, writeJson } from './lib/db.mjs'
import { loadProjectData } from './lib/editorial.mjs'
import { checkImages } from './lib/images.mjs'
import { loadLiveMedia } from './lib/media.mjs'
import { loadFeed, parseRss } from './lib/sources/rss.mjs'
import { UVN_ATTRIBUTION, UVN_SOURCE_NAMES, readUvn } from './lib/sources/uvn.mjs'
import { cleanText, excerpt, parseDay, toVnIso } from './lib/text.mjs'

const ROOT = fileURLToPath(new URL('../', import.meta.url))
const MIN_CONTENT_CHARS = 300
const BOILERPLATE = /^(xem thêm|đọc thêm|tin liên quan)\b/i
const GLUE = /\p{Ll}\p{Lu}\p{Ll}/u
const KNOWN_CAMEL = /(iPhone|iPad|iOS|macOS|YouTube|TikTok|VnExpress|PlayStation|MacBook|WhatsApp|LinkedIn|PayPal|VinFast|ShopeePay|ZaloPay|OpenAI|GitHub|FaceTime|SoundCloud|AirPods|PhD|McDonald|DeepSeek|ChatGPT|VietNamNet|VnEconomy|VietinBank|TPBank|VPBank|MBBank|SeABank|OCB|BIDV|PetroVietnam|WeChat|eSports|eSIM|iCloud|iMessage|JavaScript)/g

export function splitParagraphs(text) {
    return cleanText(text ?? '')
        .split('\n')
        .map((p) => p.trim().replace(/^##\s+/, ''))
        .filter((p) => p && !(BOILERPLATE.test(p) && p.length < 150))
}

export const hasSuspectedGlue = (text) => GLUE.test(text.replace(KNOWN_CAMEL, ''))

export async function buildDb(options = {}) {
    const {
        root = ROOT,
        outDir = join(root, 'server'),
        uvn = 'api',
        uvnLimit = Infinity,
        uvnApiBase,
        useUvn = true,
        useRss = true,
        useEditorial = true,
        media: mediaMode = 'static', // 'static' = dữ liệu minh họa cũ | 'live' = kênh YouTube + podcast thật | 'keep' = giữ bảng hiện có
        mediaDir = null,
        skipMediaCheck = false,
        outlets = null,
        rssDir = null,
        skipImageCheck = false,
        fresh = false,
        dryRun = false,
        now = new Date(),
        quiet = false,
        fetchImpl = fetch,
    } = options
    const log = quiet ? () => {} : (...args) => console.log(...args)

    const { categories } = await import(pathToFileURL(join(root, 'src/data/categories.js')).href)
    const categoryNameBySlug = new Map(categories.map((c) => [c.slug, c.name]))
    const map = loadCategoryMap(join(root, 'scripts/config/category-map.json'), categories.map((c) => c.slug))

    const rejected = []
    const review = []
    const report = {
        generatedAt: now.toISOString(),
        editorial: null, uvn: { read: 0, accepted: 0, review: 0, rejected: {} }, rss: { items: 0, accepted: 0, rejected: {}, feeds: {} },
        duplicatesMerged: 0, images: null, suspectedGlue: 0,
    }
    const reject = (bucket, origin, reason, info = {}) => {
        bucket[reason] = (bucket[reason] ?? 0) + 1
        rejected.push({ origin, reason, ...info })
    }

    const candidates = new Map()
    const titleKeys = new Map()
    const add = (c) => {
        const key = titleDayKey(c.source, c.title, c.publishedAt)
        const id = candidates.has(c.id) ? c.id : titleKeys.get(key)
        if (id === undefined) {
            candidates.set(c.id, c)
            titleKeys.set(key, c.id)
            return
        }
        report.duplicatesMerged += 1
        const old = candidates.get(id)
        const better = c.contentType === 'full' && (old.contentType !== 'full' || c.content.join('').length > old.content.join('').length) ? c : old
        const other = better === c ? old : c
        candidates.set(id, { ...better, id, image: better.image ?? other.image ?? null, isFeatured: better.isFeatured || other.isFeatured })
    }

    const project = await loadProjectData(root)
    if (useEditorial) {
        const editorial = project.editorial
        editorial.articles.forEach((a) => candidates.set(a.id, a))
        report.editorial = { kept: editorial.articles.length, skipped: editorial.skipped.length, excludedGenerated: editorial.generatedCount }
        log(`Bài viết tay: giữ ${editorial.articles.length} (bỏ ${editorial.generatedCount} bài sinh tự động)`)
    }

    if (useUvn) {
        log(`UVN-1: đọc từ ${uvn === 'api' ? 'API Hugging Face' : uvn}`)
        for await (const row of readUvn({ source: uvn, limit: uvnLimit, log, fetchImpl, ...(uvnApiBase ? { apiBase: uvnApiBase } : {}) })) {
            report.uvn.read += 1
            const bucket = report.uvn.rejected
            const info = { url: row.url, title: row.title }
            if (row.__truncated?.length) { reject(bucket, 'uvn-1', `ô dữ liệu bị API cắt bớt (${row.__truncated.join(', ')})`, info); continue }
            const canonical = canonicalUrl(row.url)
            if (!canonical) { reject(bucket, 'uvn-1', 'URL không hợp lệ', info); continue }
            const title = cleanText(row.title ?? '')
            if (title.length < 10) { reject(bucket, 'uvn-1', 'thiếu hoặc quá ngắn tiêu đề', info); continue }
            const date = parseDay(row.publish_date)
            if (!date) { reject(bucket, 'uvn-1', 'ngày đăng không hợp lệ', info); continue }
            if (date.getTime() > now.getTime() + 86400000) { reject(bucket, 'uvn-1', 'ngày đăng ở tương lai', info); continue }
            const cls = classifyUvn(row.category, map)
            if (cls.status === 'excluded') { reject(bucket, 'uvn-1', `loại chuyên mục "${cleanText(row.category)}": ${cls.reason}`, info); continue }
            if (cls.status === 'review') { report.uvn.review += 1; review.push({ origin: 'uvn-1', url: canonical, title, label: row.category, reason: cls.reason }); continue }
            const paragraphs = splitParagraphs(row.content)
            if (paragraphs.join('').length < MIN_CONTENT_CHARS) { reject(bucket, 'uvn-1', 'nội dung quá ngắn', info); continue }
            const key = String(row.source ?? '').toLowerCase().trim()
            const source = UVN_SOURCE_NAMES[key] ?? (cleanText(row.source ?? '') || new URL(canonical).hostname)
            if (hasSuspectedGlue(paragraphs.join(' '))) report.suspectedGlue += 1
            add({
                id: idFromUrl(canonical), title, summary: excerpt(paragraphs.find((p) => p.length >= 60) ?? paragraphs[0]),
                image: null, category: cls.sub, categorySlug: cls.categorySlug, author: source, source, sourceUrl: canonical,
                attribution: UVN_ATTRIBUTION[key] ?? `Theo ${source}`,
                origin: 'uvn-1', contentType: 'full', publishedAt: toVnIso(date), datePrecision: 'day', content: paragraphs,
            })
            report.uvn.accepted += 1
        }
    }

    const featuredIds = new Set()
    if (useRss) {
        for (const [outlet, cfg] of Object.entries(map.rss)) {
            if (outlets && !outlets.includes(outlet)) continue
            for (const feed of cfg.feeds) {
                const loaded = await loadFeed(feed.url, { outlet, offlineDir: rssDir, fetchImpl })
                if (loaded.skipped) continue
                if (loaded.error) { report.rss.feeds[feed.url] = `lỗi: ${loaded.error}`; log(`  RSS lỗi ${feed.url}: ${loaded.error}`); continue }
                const items = parseRss(loaded.xml)
                report.rss.feeds[feed.url] = items.length
                const cls = classifyFeed(feed, map)
                for (const item of items) {
                    report.rss.items += 1
                    const bucket = report.rss.rejected
                    const info = { url: item.link, title: item.title }
                    const canonical = canonicalUrl(item.link)
                    if (!canonical) { reject(bucket, 'rss', 'URL không hợp lệ', info); continue }
                    if (item.title.length < 10) { reject(bucket, 'rss', 'thiếu hoặc quá ngắn tiêu đề', info); continue }
                    if (!item.pubDate || item.pubDate.getTime() > now.getTime() + 86400000) { reject(bucket, 'rss', 'ngày đăng không hợp lệ', info); continue }
                    const summary = excerpt(item.description, 400)
                    if (summary.length < 30 || summary === item.title) { reject(bucket, 'rss', 'thiếu sapo', info); continue }
                    add({
                        id: idFromUrl(canonical), title: item.title, summary, image: item.image,
                        category: cls.sub, categorySlug: cls.categorySlug, author: cfg.sourceName, source: cfg.sourceName, sourceUrl: canonical,
                        attribution: cfg.attribution,
                        origin: 'rss', contentType: 'summary', publishedAt: toVnIso(item.pubDate), datePrecision: 'time', content: [summary],
                    })
                    report.rss.accepted += 1
                }
            }
            for (const url of cfg.featuredFeeds ?? []) {
                const loaded = await loadFeed(url, { outlet, offlineDir: rssDir, fetchImpl })
                if (loaded.xml) parseRss(loaded.xml).forEach((i) => { const c = canonicalUrl(i.link); if (c) featuredIds.add(idFromUrl(c)) })
            }
        }
        for (const id of featuredIds) if (candidates.has(id)) candidates.get(id).isFeatured = true
    }

    if (!skipImageCheck && !rssDir) {
        const rssWithImage = [...candidates.values()].filter((c) => c.origin === 'rss' && c.image)
        if (rssWithImage.length) {
            log(`Kiểm tra ${rssWithImage.length} URL ảnh…`)
            const { results, checked, cached } = await checkImages(rssWithImage.map((c) => c.image), { cacheFile: dryRun ? null : join(outDir, '.image-cache.json'), fetchImpl })
            let broken = 0
            for (const c of rssWithImage) if (!results.get(c.image)) { c.image = null; broken += 1 }
            report.images = { checked, cached, broken }
        }
    }

    const dbFile = join(outDir, 'db.json')
    const existing = fresh ? { articles: [], contents: [], rest: {} } : readExistingDb(dbFile)
    let live = null
    if (mediaMode === 'live') {
        log('Video/podcast: đọc kênh YouTube và podcast…')
        const mediaConfig = JSON.parse(readFileSync(join(root, 'scripts/config/media-sources.json'), 'utf8'))
        live = await loadLiveMedia({
            config: mediaConfig, categorySlugs: categories.map((c) => c.slug), mediaDir, cacheFile: dryRun ? null : join(outDir, '.media-cache.json'),
            checkLinks: !skipMediaCheck, fetchImpl, log,
        })
        review.push(...live.review)
    }
    const pickMedia = (liveList, existingList, staticList) =>
        liveList?.length ? { list: liveList, from: 'nguồn thật' }
            : existingList?.length && mediaMode !== 'static' ? { list: existingList, from: 'giữ bảng hiện có' }
                : { list: staticList, from: 'dữ liệu minh họa' }
    const pickedVideos = pickMedia(live?.videos, existing.rest.videos, project.videos)
    const pickedPodcasts = pickMedia(live?.podcasts, existing.rest.podcasts, project.podcasts)
    const media = { videos: pickedVideos.list, podcasts: pickedPodcasts.list }
    report.media = { mode: mediaMode, videos: { from: pickedVideos.from, count: media.videos.length }, podcasts: { from: pickedPodcasts.from, count: media.podcasts.length }, live: live?.report ?? null }

    const existingById = new Map(existing.articles.map((a) => [a.id, a]))
    const usedSlugs = new Set(existing.articles.map((a) => a.slug))
    for (const c of candidates.values()) if (c.slug) usedSlugs.add(c.slug)
    const slugs = assignSlugs([...candidates.values()], { existingSlugById: new Map(existing.articles.map((a) => [a.id, a.slug])), usedSlugs })

    const overridesFile = join(root, 'scripts/config/image-overrides.json')
    const imageOverrides = existsSync(overridesFile) ? JSON.parse(readFileSync(overridesFile, 'utf8')) : {}
    for (const c of candidates.values()) {
        const override = imageOverrides[slugs.get(c.id)]
        if (override) c.image = override
    }

    const merged = new Map(existing.articles.map((a) => [a.id, a]))
    const contentById = new Map(existing.contents.map((c) => [c.articleId, c]))
    for (const c of candidates.values()) {
        const { article, content } = finalizeArticle(c, slugs.get(c.id), categoryNameBySlug)
        article.isFeatured = article.isFeatured || Boolean(existingById.get(c.id)?.isFeatured)
        merged.set(c.id, article)
        contentById.set(c.id, content)
    }
    const articles = sortArticles([...merged.values()])
    const contents = articles.map((a) => contentById.get(a.id))
    const db = { ...existing.rest, ...media, articles, contents, categories: buildCategories(categories, articles), authors: buildAuthors(articles) }

    report.totals = {
        articles: articles.length,
        full: articles.filter((a) => a.contentType === 'full').length,
        summaryOnly: articles.filter((a) => a.contentType === 'summary').length,
        byCategory: Object.fromEntries(categories.map((c) => [c.slug, articles.filter((a) => a.categorySlug === c.slug).length])),
    }

    if (!dryRun) {
        mkdirSync(outDir, { recursive: true })
        writeJson(dbFile, db)
        writeJson(join(outDir, 'review.json'), review, true)
        writeFileSync(join(outDir, 'rejected.log'), rejected.map((r) => JSON.stringify(r)).join('\n') + (rejected.length ? '\n' : ''))
        writeJson(join(outDir, 'build-report.json'), report, true)
    }
    return { db, report, review, rejected }
}

function printReport(report, review, dryRun, outDir) {
    const sumValues = (o) => Object.values(o).reduce((a, b) => a + b, 0)
    console.log('\n=== KẾT QUẢ ===')
    if (report.editorial) console.log(`Bài viết tay      : ${report.editorial.kept}`)
    console.log(`UVN-1             : đọc ${report.uvn.read}, nhận ${report.uvn.accepted}, cần xem lại ${report.uvn.review}, loại ${sumValues(report.uvn.rejected)}`)
    console.log(`RSS               : ${report.rss.items} mục, nhận ${report.rss.accepted}, loại ${sumValues(report.rss.rejected)}`)
    console.log(`Gộp bài trùng     : ${report.duplicatesMerged}`)
    if (report.images) console.log(`Ảnh RSS           : kiểm tra ${report.images.checked}, dùng cache ${report.images.cached}, hỏng ${report.images.broken}`)
    console.log(`Bài nghi dính chữ : ${report.suspectedGlue} (ước lượng, chưa tự sửa)`)
    if (report.media) {
        const { videos, podcasts, live } = report.media
        console.log(`Video             : ${videos.count} (${videos.from})  |  Podcast: ${podcasts.count} (${podcasts.from})`)
        if (live) {
            console.log('  Kênh YouTube    :', JSON.stringify(live.videos.channels), '| loại:', JSON.stringify(live.videos.rejected))
            console.log('  Podcast         :', JSON.stringify(live.podcasts.shows), '| loại:', JSON.stringify(live.podcasts.rejected))
        }
        if (videos.from === 'dữ liệu minh họa' || podcasts.from === 'dữ liệu minh họa') {
            console.log('  ⚠ Đang dùng video/podcast MINH HỌA (không khớp nội dung). Chạy lại khi có mạng: npm run data:build')
        }
    }
    console.log(`TỔNG TRONG DB     : ${report.totals.articles} bài (đủ nội dung ${report.totals.full}, chỉ sapo ${report.totals.summaryOnly})`)
    console.log('Theo chuyên mục   :', JSON.stringify(report.totals.byCategory))
    for (const [label, bucket] of [['UVN-1', report.uvn.rejected], ['RSS', report.rss.rejected]]) {
        const top = Object.entries(bucket).sort((a, b) => b[1] - a[1]).slice(0, 5)
        if (top.length) console.log(`Lý do loại ${label}:`, top.map(([r, n]) => `${r} (${n})`).join('; '))
    }
    console.log(dryRun ? '\n(--dry-run: chưa ghi file nào)' : `\nĐã ghi: ${outDir}/db.json, review.json, rejected.log, build-report.json`)
    if (review.length) console.log(`Có ${review.length} bài cần xem lại trong review.json (nhãn chưa có trong category-map.json).`)
}

const HELP = `Dùng:  node scripts/build-db.mjs [tùy chọn]

  --uvn <api|đường-dẫn>   Nguồn UVN-1: "api" (mặc định) hoặc file .jsonl/.json/.parquet đã tải về
  --uvn-limit <n>         Chỉ đọc n dòng đầu (thử nghiệm)
  --no-uvn | --no-rss | --no-editorial   Bỏ qua một nguồn
  --media <live|static|keep>   Video/podcast: live = kênh YouTube + podcast thật (mặc định);
                          static = dữ liệu minh họa cũ; keep = giữ bảng đang có trong db.json
  --media-dir <thư-mục>   Đọc feed video/podcast từ file XML có sẵn (offline, kiểm thử)
  --skip-media-check      Không kiểm tra video nhúng được / tệp âm thanh phát được
  --rss <a,b>             Chỉ lấy một số báo: vnexpress,tuoitre,dantri,thanhnien
  --rss-dir <thư-mục>     Đọc RSS từ file XML có sẵn (offline) thay vì mạng
  --skip-image-check      Không kiểm tra URL ảnh
  --fresh                 Bỏ qua db.json cũ, dựng lại từ đầu (mặc định: gộp, không trùng)
  --dry-run               Chạy thử, không ghi file
  --out <thư-mục>         Thư mục xuất (mặc định: server)
  --now <ISO>             Giả lập "bây giờ" (kiểm thử)`

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { values } = parseArgs({
        options: {
            uvn: { type: 'string' }, 'uvn-limit': { type: 'string' }, 'uvn-api-base': { type: 'string' },
            'no-uvn': { type: 'boolean' }, 'no-rss': { type: 'boolean' }, 'no-editorial': { type: 'boolean' }, media: { type: 'string' }, 'media-dir': { type: 'string' }, 'skip-media-check': { type: 'boolean' },
            rss: { type: 'string' }, 'rss-dir': { type: 'string' }, 'skip-image-check': { type: 'boolean' },
            fresh: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, out: { type: 'string' }, now: { type: 'string' }, help: { type: 'boolean' },
        },
    })
    if (values.help) { console.log(HELP); process.exit(0) }
    const outDir = values.out ? resolve(process.cwd(), values.out) : join(ROOT, 'server')
    try {
        const { report, review } = await buildDb({
            outDir, uvn: values.uvn ?? 'api', uvnLimit: values['uvn-limit'] ? Number(values['uvn-limit']) : Infinity,
            uvnApiBase: values['uvn-api-base'], useUvn: !values['no-uvn'], useRss: !values['no-rss'], useEditorial: !values['no-editorial'], media: values.media ?? 'live', mediaDir: values['media-dir'] ?? null, skipMediaCheck: Boolean(values['skip-media-check']),
            outlets: values.rss ? values.rss.split(',').map((s) => s.trim()) : null, rssDir: values['rss-dir'] ?? null,
            skipImageCheck: Boolean(values['skip-image-check']), fresh: Boolean(values.fresh), dryRun: Boolean(values['dry-run']),
            now: values.now ? new Date(values.now) : new Date(),
        })
        printReport(report, review, Boolean(values['dry-run']), outDir)
    } catch (error) {
        console.error(`\nLỖI: ${error.message}`)
        process.exit(1)
    }
}
