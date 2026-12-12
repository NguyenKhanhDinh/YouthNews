import { magazines } from '../data/magazines'
import { categories } from '../data/categories'
import { normalizeText } from '../utils/text'
import { ApiError, request } from './client'
import { byDateDesc, formatDate, getCategoryName, isWithinSearchPeriod } from './helpers'

const wordCount = (m) =>
    m.sections.reduce((n, s) => n + s.paragraphs.join(' ').split(/\s+/).length, 0)

const withMeta = (m) => ({
    ...m,
    categoryName: getCategoryName(m.categorySlug),
    date: formatDate(m.publishedAt),
    readTime: Math.max(1, Math.ceil(wordCount(m) / 200)),
})

const searchText = (m) =>
    normalizeText(
        [
            m.title,
            m.deck,
            m.category,
            getCategoryName(m.categorySlug),
            ...m.tags,
            ...m.sections.flatMap((s) => [s.heading, ...s.paragraphs, s.quote ?? '']),
        ].join(' '),
    )

const matches = (m, keyword) => !keyword || searchText(m).includes(keyword)

export function getMagazineCategories() {
    return request(() =>
        categories
            .map((c) => ({
                slug: c.slug,
                name: c.name,
                count: magazines.filter((m) => m.categorySlug === c.slug).length,
            }))
            .filter((c) => c.count > 0),
    )
}

export function getMagazines({ q = '', category, limit } = {}) {
    return request(() => {
        const keyword = normalizeText(q.trim())
        let list = magazines
        if (category) list = list.filter((m) => m.categorySlug === category)
        if (keyword) list = list.filter((m) => matches(m, keyword))
        const sorted = byDateDesc(list)
        return {
            items: (limit ? sorted.slice(0, limit) : sorted).map(withMeta),
            total: list.length,
        }
    })
}

export function searchMagazines({ q = '', category, period, limit = 4 } = {}) {
    return request(() => {
        const keyword = normalizeText(q.trim())
        if (!keyword) return { items: [], total: 0 }
        const now = new Date()
        const found = byDateDesc(magazines.filter((m) =>
            (!category || m.categorySlug === category)
            && isWithinSearchPeriod(m.publishedAt, period, now)
            && matches(m, keyword),
        ))
        return { items: found.slice(0, limit).map(withMeta), total: found.length }
    })
}

export function getMagazineBySlug(slug) {
    return request(() => {
        const m = magazines.find((x) => x.slug === slug)
        if (!m) throw new ApiError('Không tìm thấy bài Magazine', 404)
        return withMeta(m)
    })
}

export function getRelatedMagazines(slug, limit = 2) {
    return request(() =>
        byDateDesc(magazines.filter((m) => m.slug !== slug)).slice(0, limit).map(withMeta),
    )
}