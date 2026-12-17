import { categories } from '../data/categories'
import { normalizeText } from '../utils/text'
import { slugify } from '../utils/slugify'
import { getViewedSlugs, getViews, recordView } from '../utils/views'
import { ApiError } from './client'
import { byDateDesc, getSearchPeriodStart } from './helpers'
import { getList } from './http'

const PLACEHOLDER_IMAGE = '/placeholder-article.svg'
const SLUG_CHUNK = 40
const HOME_POOL = 100
const HOME_VIEW_POOL = 12

const PUBLISHED = { status: 'published' }
const NEWEST = { _sort: 'publishedAt', _order: 'desc' }
const MOST_READ = { _sort: 'baseViews,publishedAt', _order: 'desc,desc' }
const INTERNAL_FIELDS = ['authorSlug', 'subSlug', 'tagSlugs', 'searchText', 'titleSearch', 'tagsSearch', 'contents']

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const normalizeKeyword = (q) => normalizeText(String(q ?? '').trim()).replace(/\s+/g, ' ')

function toVnIso(date) {
    const shifted = new Date(date.getTime() + 7 * 3600 * 1000)
    return `${shifted.toISOString().slice(0, 19)}+07:00`
}

function toArticle(row, { content } = {}) {
    const article = { ...row }
    for (const key of INTERNAL_FIELDS) delete article[key]
    article.image = row.image || PLACEHOLDER_IMAGE
    article.views = (row.baseViews ?? 0) + getViews(row.slug)
    if (content) article.content = content
    return article
}

const byViewsDesc = (list) => byDateDesc(list).sort((a, b) => b.views - a.views)

function pageResult(items, total, page, limit) {
    const totalPages = Math.max(1, Math.ceil(total / limit))
    return { items, page, limit, total, totalPages, hasMore: page < totalPages }
}

function pickDistinctCategories(list, count, excludeSlugs = [], excludeCategories = []) {
    const seen = new Set(excludeCategories)
    const picked = []
    for (const a of list) {
        if (excludeSlugs.includes(a.slug) || seen.has(a.categorySlug)) continue
        seen.add(a.categorySlug)
        picked.push(a)
        if (picked.length === count) break
    }
    return picked
}

async function fetchBySlugs(slugs) {
    const unique = [...new Set(slugs)]
    const chunks = []
    for (let i = 0; i < unique.length; i += SLUG_CHUNK) chunks.push(unique.slice(i, i + SLUG_CHUNK))
    const results = await Promise.all(
        chunks.map((chunk) => getList('/articles', { ...PUBLISHED, slug: chunk, _limit: chunk.length })),
    )
    return results.flatMap((result) => result.rows)
}

async function topByViews(limit) {
    const [top, viewed] = await Promise.all([
        getList('/articles', { ...PUBLISHED, ...MOST_READ, _limit: limit }),
        fetchBySlugs(getViewedSlugs()),
    ])
    const merged = new Map()
    for (const row of [...top.rows, ...viewed]) merged.set(row.slug, row)
    return byViewsDesc([...merged.values()].map((row) => toArticle(row))).slice(0, limit)
}

export async function getCategories() {
    const { rows } = await getList('/categories')
    const bySlug = new Map(rows.map((row) => [row.slug, row]))
    return categories.map((c) => ({ ...c, subCategories: bySlug.get(c.slug)?.subCategories ?? [] }))
}

export async function getArticles({ category, sub, tag, author, sort = 'latest', page = 1, limit = 8, exclude = [] } = {}) {
    const { rows, total } = await getList('/articles', {
        ...PUBLISHED,
        categorySlug: category,
        subSlug: sub ? slugify(sub) : undefined,
        tagSlugs_like: tag ? `(^|,)${escapeRegExp(tag)}(,|$)` : undefined,
        authorSlug: author,
        slug_ne: exclude.length ? exclude : undefined,
        ...(sort === 'views' ? MOST_READ : NEWEST),
        _page: page,
        _limit: limit,
    })
    return pageResult(rows.map((row) => toArticle(row)), total, page, limit)
}

export async function getAuthors() {
    const { rows } = await getList('/authors')
    return rows
        .map(({ slug, name, articleCount, latestArticle }) => ({ slug, name, articleCount, latestArticle }))
        .sort((a, b) => b.articleCount - a.articleCount || a.name.localeCompare(b.name, 'vi'))
}

export async function getArticleBySlug(slug) {
    const { rows } = await getList('/articles', { ...PUBLISHED, slug, _embed: 'contents', _limit: 1 })
    const row = rows[0]
    if (!row) throw new ApiError('Không tìm thấy bài viết', 404)
    recordView(slug)
    const content = row.contentType === 'summary' ? [] : (row.contents?.[0]?.content ?? [])
    return toArticle(row, { content })
}

export async function getArticlesBySlugs(slugs = []) {
    if (!slugs.length) return []
    const rows = await fetchBySlugs(slugs)
    const bySlug = new Map(rows.map((row) => [row.slug, toArticle(row)]))
    return slugs.map((slug) => bySlug.get(slug)).filter(Boolean)
}

export async function getRelatedArticles(slug, limit = 3) {
    const current = await getList('/articles', { ...PUBLISHED, slug, _limit: 1 })
    if (!current.rows[0]) throw new ApiError('Không tìm thấy bài viết', 404)
    const { rows } = await getList('/articles', {
        ...PUBLISHED,
        categorySlug: current.rows[0].categorySlug,
        slug_ne: slug,
        ...NEWEST,
        _limit: limit,
    })
    return rows.map((row) => toArticle(row))
}

export function getMostRead(limit = 5) {
    return topByViews(limit)
}

export async function searchArticles({ q = '', category, period, sort = 'latest', page = 1, limit = 10 } = {}) {
    const keyword = normalizeKeyword(q)
    if (!keyword) return pageResult([], 0, page, limit)
    const now = new Date()
    const start = getSearchPeriodStart(period, now)
    const { rows, total } = await getList('/articles', {
        ...PUBLISHED,
        searchText_like: escapeRegExp(keyword),
        categorySlug: category,
        publishedAt_gte: start ? toVnIso(start) : undefined,
        publishedAt_lte: start ? toVnIso(now) : undefined,
        ...(sort === 'views' ? MOST_READ : NEWEST),
        _page: page,
        _limit: limit,
    })
    return pageResult(rows.map((row) => toArticle(row)), total, page, limit)
}

export async function getSearchSuggestions({ q = '', limit = 5 } = {}) {
    const keyword = normalizeKeyword(q)
    if (!keyword) return []
    const pattern = escapeRegExp(keyword)
    const find = (params) => getList('/articles', { ...PUBLISHED, ...params, ...NEWEST, _limit: limit })
    const [starts, inTitle, inTags] = await Promise.all([
        find({ titleSearch_like: `^${pattern}` }),
        find({ titleSearch_like: pattern }),
        find({ tagsSearch_like: pattern }),
    ])
    const startsWith = starts.rows
    const taken = new Set(startsWith.map((row) => row.slug))
    const contains = new Map()
    for (const row of [...inTitle.rows, ...inTags.rows]) {
        if (!taken.has(row.slug)) contains.set(row.slug, row)
    }
    return [...startsWith, ...byDateDesc([...contains.values()])]
        .slice(0, limit)
        .map(({ slug, title, category }) => ({ slug, title, category }))
}

export async function getHome() {
    const sectionSlugs = ['cong-nghe', 'the-thao', 'doi-song', 'kinh-te']
    const [recent, top, ...sectionLists] = await Promise.all([
        getList('/articles', { ...PUBLISHED, ...NEWEST, _limit: HOME_POOL }),
        topByViews(HOME_VIEW_POOL),
        ...sectionSlugs.map((slug) => getList('/articles', { ...PUBLISHED, categorySlug: slug, ...NEWEST, _limit: 4 })),
    ])
    if (!recent.rows.length) {
        throw new ApiError('Fake API chưa có bài viết. Hãy chạy "npm run data:build" để tạo server/db.json.', 503)
    }

    const sorted = recent.rows.map((row) => toArticle(row))
    const main = sorted[0]
    const side = pickDistinctCategories(sorted, 3, [main.slug], [main.categorySlug])
    const heroSlugs = [main.slug, ...side.map((a) => a.slug)]

    const focus = top.filter((a) => !heroSlugs.includes(a.slug)).slice(0, 4)
    const used = [...heroSlugs, ...focus.map((a) => a.slug)]

    const remaining = Math.max(0, recent.total - used.length)
    const latest = pageResult(sorted.filter((a) => !used.includes(a.slug)).slice(0, 8), remaining, 1, 8)

    const sections = sectionSlugs.map((slug, index) => ({
        category: categories.find((c) => c.slug === slug),
        articles: sectionLists[index].rows.map((row) => toArticle(row)),
    }))

    return { hero: { main, side }, focus, latest, mostRead: top.slice(0, 5), sections, usedSlugs: used }
}

const MEGA_ARTICLES = 3

export async function getMegaMenu() {
    const [cats, videoList, podcastList, ...latestLists] = await Promise.all([
        getCategories(),
        getList('/videos'),
        getList('/podcasts'),
        ...categories.map((c) => getList('/articles', { ...PUBLISHED, categorySlug: c.slug, ...NEWEST, _limit: MEGA_ARTICLES })),
    ])
    const data = {}
    cats.forEach((c, index) => {
        data[c.slug] = {
            subs: [...c.subCategories]
                .sort((a, b) => b.count - a.count)
                .map((sub) => ({ label: sub.name, to: `/chuyen-muc/${c.slug}/${sub.slug}` })),
            latest: latestLists[index].rows.map((row) => {
                const a = toArticle(row)
                return { to: `/bai-viet/${a.slug}`, title: a.title, image: a.image, alt: a.imageAlt }
            }),
        }
    })

    const videos = videoList.rows
    data.video = {
        subs: [...new Set(videos.map((v) => v.categorySlug))].map((slug) => ({
            label: categories.find((c) => c.slug === slug)?.name ?? slug,
            to: `/video?chuyen-muc=${slug}`,
        })),
        latest: byDateDesc(videos).slice(0, MEGA_ARTICLES).map((v) => ({
            to: `/video/${v.slug}`,
            title: v.title,
            image: `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`,
            alt: v.title,
        })),
    }

    const podcasts = podcastList.rows
    data.podcast = {
        subs: [...new Set(podcasts.map((p) => p.show))].map((show) => ({
            label: show,
            to: `/podcast?chuong-trinh=${encodeURIComponent(show)}`,
        })),
        latest: byDateDesc(podcasts).slice(0, MEGA_ARTICLES).map((p) => ({
            to: `/podcast/${p.slug}`,
            title: p.title,
            theme: p.theme,
            label: `${p.show} · Tập ${p.episode}`,
        })),
    }
    return data
}

const knownSlugs = new Set()

export async function hasArticle(slug) {
    if (knownSlugs.has(slug)) return true
    const { total } = await getList('/articles', { ...PUBLISHED, slug, _limit: 1 })
    if (total > 0) knownSlugs.add(slug)
    return total > 0
}
