const KEY = 'youthnews:article-views'
const COOLDOWN = 30 * 60 * 1000

function readAll() {
    try {
        return JSON.parse(localStorage.getItem(KEY)) ?? {}
    } catch {
        return {}
    }
}

export const getViews = (slug) => readAll()[slug]?.count ?? 0

export const getViewedSlugs = () => Object.keys(readAll())

export function recordView(slug, now = Date.now()) {
    const all = readAll()
    const { count = 0, last = 0 } = all[slug] ?? {}
    if (now - last < COOLDOWN) return
    all[slug] = { count: count + 1, last: now }
    try {
        localStorage.setItem(KEY, JSON.stringify(all))
    } catch {
        /* hết dung lượng hoặc bị chặn: bỏ qua */
    }
}
