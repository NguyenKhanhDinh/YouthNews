import { readFileSync } from 'node:fs'
import { cleanText, normalizeText } from './text.mjs'

export function loadCategoryMap(file, validSlugs) {
    const map = JSON.parse(readFileSync(file, 'utf8'))
    const valid = new Set(validSlugs)
    const bad = []
    const check = (where, entry) => {
        if (entry && !entry.exclude && !valid.has(entry.categorySlug)) bad.push(`${where} -> ${entry.categorySlug}`)
    }
    Object.entries(map.uvn1?.labels ?? {}).forEach(([label, entry]) => check(`uvn1:${label}`, entry))
    Object.entries(map.rss ?? {}).forEach(([outlet, cfg]) =>
        (cfg.feeds ?? []).forEach((feed) => check(`rss:${outlet}:${feed.url}`, feed)),
    )
    if (bad.length) {
        throw new Error(`category-map.json trỏ tới chuyên mục không tồn tại trong categories.js:\n  ${bad.join('\n  ')}`)
    }
    map.uvn1.lookup = new Map(
        Object.entries(map.uvn1.labels).map(([label, entry]) => [normalizeText(label), entry]),
    )
    return map
}

export function classifyUvn(label, map) {
    const clean = cleanText(label ?? '')
    const entry = map.uvn1.lookup.get(normalizeText(clean))
    if (!entry) return { status: 'review', reason: `nhãn chưa có trong bảng ánh xạ: "${clean}"` }
    if (entry.exclude) return { status: 'excluded', reason: entry.reason }
    return { status: 'ok', categorySlug: entry.categorySlug, sub: entry.sub ?? map.fallbackSub }
}

export function classifyFeed(feed, map) {
    return { status: 'ok', categorySlug: feed.categorySlug, sub: feed.sub ?? map.fallbackSub }
}
