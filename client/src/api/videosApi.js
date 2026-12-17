import { categories } from '../data/categories.js'
import { ApiError } from './client'
import { byDateDesc, formatDate, getCategoryName } from './helpers'
import { getList } from './http'

const loadVideos = async () => (await getList('/videos')).rows

const withMeta = (v) => ({
    ...v,
    thumbnail: `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`,
    categoryName: getCategoryName(v.categorySlug),
    date: formatDate(v.publishedAt),
})

export async function getVideos({ category } = {}) {
    const videos = await loadVideos()
    const filters = categories
        .map((c) => ({ slug: c.slug, name: c.name, count: videos.filter((v) => v.categorySlug === c.slug).length }))
        .filter((c) => c.count > 0)
    const list = category ? videos.filter((v) => v.categorySlug === category) : videos
    return { items: byDateDesc(list).map(withMeta), categories: filters, total: list.length }
}

export async function getVideoBySlug(slug) {
    const { rows } = await getList('/videos', { slug, _limit: 1 })
    if (!rows[0]) throw new ApiError('Không tìm thấy video', 404)
    return withMeta(rows[0])
}

export async function getRelatedVideos(slug, limit = 4) {
    const videos = await loadVideos()
    const current = videos.find((v) => v.slug === slug)
    if (!current) return []
    const others = byDateDesc(videos.filter((v) => v.slug !== slug))
    const same = others.filter((v) => v.categorySlug === current.categorySlug)
    const rest = others.filter((v) => v.categorySlug !== current.categorySlug)
    return [...same, ...rest].slice(0, limit).map(withMeta)
}
