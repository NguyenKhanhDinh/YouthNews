import { categories } from '../data/categories'

export const byDateDesc = (list) =>
    [...list].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))

export const formatDate = (isoDate) => new Date(isoDate).toLocaleDateString('vi-VN')

export const getCategoryName = (categorySlug) =>
    categories.find((c) => c.slug === categorySlug)?.name ?? ''

const SEARCH_PERIOD_DAYS = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
    '1y': 365,
}

export const getSearchPeriodStart = (period, now = new Date()) => {
    const days = SEARCH_PERIOD_DAYS[period]
    if (!days) return null
    const start = new Date(now)
    start.setDate(start.getDate() - days)
    return start
}

export const isWithinSearchPeriod = (publishedAt, period, now = new Date()) => {
    const days = SEARCH_PERIOD_DAYS[period]
    if (!days) return true

    const date = new Date(publishedAt)
    if (Number.isNaN(date.getTime()) || date > now) return false
    const start = new Date(now)
    start.setDate(start.getDate() - days)
    return date >= start
}