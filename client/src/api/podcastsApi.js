import { ApiError } from './client'
import { byDateDesc, formatDate, getCategoryName } from './helpers'
import { getList } from './http'

const loadPodcasts = async () => (await getList('/podcasts')).rows

const withMeta = (p) => ({
    ...p,
    categoryName: getCategoryName(p.categorySlug),
    date: formatDate(p.publishedAt),
})

export async function getPodcasts({ show } = {}) {
    const podcasts = await loadPodcasts()
    const shows = [...new Set(podcasts.map((p) => p.show))]
    const list = show ? podcasts.filter((p) => p.show === show) : podcasts
    return { items: byDateDesc(list).map(withMeta), shows, total: list.length }
}

export async function getPodcastBySlug(slug) {
    const { rows } = await getList('/podcasts', { slug, _limit: 1 })
    if (!rows[0]) throw new ApiError('Không tìm thấy tập podcast', 404)
    return withMeta(rows[0])
}

export async function getRelatedPodcasts(slug, limit = 4) {
    const podcasts = await loadPodcasts()
    const current = podcasts.find((p) => p.slug === slug)
    if (!current) return []
    const others = byDateDesc(podcasts.filter((p) => p.slug !== slug))
    const same = others.filter((p) => p.show === current.show)
    const rest = others.filter((p) => p.show !== current.show)
    return [...same, ...rest].slice(0, limit).map(withMeta)
}
