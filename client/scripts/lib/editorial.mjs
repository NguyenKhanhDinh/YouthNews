import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { idFromSlug } from './dedupe.mjs'
import { toVnIso } from './text.mjs'

export const EDITORIAL_SOURCE = 'YouthNews (nội dung mẫu)'

const isRandomStockImage = (url) => /(^|\/\/)picsum\.photos\//i.test(url ?? '')

export async function loadEditorial(root) {
    return (await loadProjectData(root)).editorial
}

export async function loadProjectData(root) {
    let createServer
    try {
        ;({ createServer } = await import('vite'))
    } catch {
        throw new Error('Không tìm thấy vite. Chạy `npm install` trong thư mục project trước.')
    }
    const server = await createServer({
        root,
        configFile: false,
        logLevel: 'silent',
        appType: 'custom',
        server: { middlewareMode: true, hmr: false, watch: null },
        optimizeDeps: { noDiscovery: true },
    })
    let all, videos, podcasts
    try {
        all = (await server.ssrLoadModule('/src/data/seed.js')).allArticles
        videos = (await server.ssrLoadModule('/src/data/videos.js')).videos
        podcasts = (await server.ssrLoadModule('/src/data/podcasts.js')).podcasts
    } finally {
        await server.close()
    }
    const generated = JSON.parse(readFileSync(join(root, 'src/data/generatedArticles.json'), 'utf8'))
    const generatedSlugs = new Set(generated.map((a) => a.slug))

    const kept = []
    const skipped = []
    for (const a of all) {
        if (generatedSlugs.has(a.slug)) continue
        const date = new Date(a.publishedAt)
        if (Number.isNaN(date.getTime())) {
            skipped.push({ slug: a.slug, reason: 'publishedAt không hợp lệ' })
            continue
        }
        kept.push({
            id: idFromSlug(a.slug),
            slug: a.slug,
            title: a.title,
            summary: a.summary,
            image: a.image && !isRandomStockImage(a.image) ? a.image : null,
            imageAlt: a.imageAlt ?? a.title,
            category: a.category,
            categorySlug: a.categorySlug,
            author: a.author,
            source: EDITORIAL_SOURCE,
            sourceUrl: null,
            origin: 'editorial',
            contentType: 'full',
            publishedAt: toVnIso(date),
            datePrecision: 'time',
            content: [...a.content],
            tags: [...(a.tags ?? [])],
            readTime: a.readTime,
            baseViews: a.baseViews ?? 0,
        })
    }
    const withId = (list) => list.map((item) => ({ id: item.slug, ...item }))
    return {
        editorial: { articles: kept, skipped, totalInSeed: all.length, generatedCount: generatedSlugs.size },
        videos: withId(videos),
        podcasts: withId(podcasts),
    }
}
