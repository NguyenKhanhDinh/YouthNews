import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { countWords, formatDmy, normalizeText, readTimeLabel, slugify } from './text.mjs'

export function assignSlugs(candidates, { existingSlugById, usedSlugs }) {
    const result = new Map()
    for (const c of [...candidates].sort((a, b) => a.id.localeCompare(b.id))) {
        if (c.slug) { result.set(c.id, c.slug); continue }
        if (existingSlugById.has(c.id)) { result.set(c.id, existingSlugById.get(c.id)); continue }
        let base = slugify(c.title).slice(0, 80).replace(/-+$/, '') || `bai-viet-${c.id.slice(0, 6)}`
        let slug = base
        for (let n = 6; usedSlugs.has(slug); n += 2) slug = `${base.slice(0, 73)}-${c.id.slice(0, n)}`
        usedSlugs.add(slug)
        result.set(c.id, slug)
    }
    return result
}

export function finalizeArticle(c, slug, categoryNameBySlug) {
    const tags = c.tags ?? [c.category, categoryNameBySlug.get(c.categorySlug)].filter(Boolean)
    const content = c.contentType === 'summary' ? [c.summary] : c.content
    const article = {
        id: c.id,
        slug,
        title: c.title,
        summary: c.summary,
        image: c.image ?? null,
        imageAlt: c.imageAlt ?? c.title,
        category: c.category,
        categorySlug: c.categorySlug,
        subSlug: slugify(c.category),
        author: c.author,
        authorSlug: slugify(c.author),
        source: c.source,
        attribution: c.attribution ?? null,
        sourceUrl: c.sourceUrl ?? null,
        origin: c.origin,
        contentType: c.contentType,
        publishedAt: c.publishedAt,
        datePrecision: c.datePrecision,
        date: formatDmy(c.publishedAt),
        updatedAt: null,
        readTime: c.readTime ?? readTimeLabel(countWords(content.join(' '))),
        tags,
        tagSlugs: [...new Set(tags.map(slugify))],
        status: 'published',
        isFeatured: Boolean(c.isFeatured),
        isBreakingNews: false,
        baseViews: c.baseViews ?? 0,
        searchText: normalizeText([c.title, c.summary, c.category, ...tags].join(' ')),
        titleSearch: normalizeText(c.title),
        tagsSearch: normalizeText(tags.join(' ')),
    }
    return { article, content: { id: c.id, articleId: c.id, content } }
}

export function buildCategories(categories, articles) {
    return categories.map((cat, index) => {
        const subs = new Map()
        for (const a of articles) {
            if (a.categorySlug === cat.slug) subs.set(a.category, (subs.get(a.category) ?? 0) + 1)
        }
        return {
            id: cat.slug,
            ...cat,
            order: index + 1,
            subCategories: [...subs.entries()]
                .map(([name, count]) => ({ name, slug: slugify(name), count }))
                .sort((x, y) => y.count - x.count || x.name.localeCompare(y.name, 'vi')),
        }
    })
}

export function buildAuthors(articles) {
    const map = new Map()
    for (const a of articles) {
        const slug = slugify(a.author)
        const latest = { slug: a.slug, title: a.title, publishedAt: a.publishedAt }
        const entry = map.get(slug) ?? { id: slug, slug, name: a.author, articleCount: 0, latestArticle: latest }
        entry.articleCount += 1
        if (a.publishedAt > entry.latestArticle.publishedAt) entry.latestArticle = latest
        map.set(slug, entry)
    }
    return [...map.values()].sort((x, y) => y.articleCount - x.articleCount || x.name.localeCompare(y.name, 'vi'))
}

export const sortArticles = (articles) =>
    [...articles].sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : a.publishedAt > b.publishedAt ? -1 : a.id.localeCompare(b.id)))

export function readExistingDb(file) {
    if (!existsSync(file)) return { articles: [], contents: [], rest: {} }
    const { articles = [], contents = [], categories, authors, ...rest } = JSON.parse(readFileSync(file, 'utf8'))
    return { articles, contents, rest }
}

export function writeJson(file, data, pretty = false) {
    mkdirSync(dirname(file), { recursive: true })
    const tmp = `${file}.tmp`
    writeFileSync(tmp, JSON.stringify(data, null, pretty ? 2 : undefined))
    renameSync(tmp, file)
}
