import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const DAY = 24 * 3600 * 1000
const USER_AGENT = 'YouthNewsFakeAPI/1.0 (educational project; image URL check)'

async function probe(url, timeoutMs, fetchImpl) {
    const attempt = async (init) => {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), timeoutMs)
        try {
            return await fetchImpl(url, { ...init, signal: controller.signal, redirect: 'follow' })
        } finally {
            clearTimeout(timer)
        }
    }
    try {
        let res = await attempt({ method: 'HEAD', headers: { 'User-Agent': USER_AGENT } })
        if ([403, 405, 501].includes(res.status)) {
            res = await attempt({ method: 'GET', headers: { 'User-Agent': USER_AGENT, Range: 'bytes=0-0' } })
            await res.body?.cancel?.()
        }
        const type = res.headers.get('content-type') ?? ''
        return res.status >= 200 && res.status < 300 && /^image\//i.test(type)
    } catch {
        return false
    }
}

export async function checkImages(urls, { cacheFile, concurrency = 8, timeoutMs = 8000, fetchImpl = fetch, now = Date.now() } = {}) {
    const cache = cacheFile && existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {}
    const results = new Map()
    const todo = []
    for (const url of new Set(urls)) {
        const hit = cache[url]
        const ttl = hit?.ok ? 7 * DAY : DAY
        if (hit && now - hit.checkedAt < ttl) results.set(url, hit.ok)
        else todo.push(url)
    }
    let cursor = 0
    const worker = async () => {
        while (cursor < todo.length) {
            const url = todo[cursor++]
            const ok = await probe(url, timeoutMs, fetchImpl)
            results.set(url, ok)
            cache[url] = { ok, checkedAt: now }
        }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, todo.length) }, worker))
    if (cacheFile) writeFileSync(cacheFile, JSON.stringify(cache))
    return { results, checked: todo.length, cached: results.size - todo.length }
}
