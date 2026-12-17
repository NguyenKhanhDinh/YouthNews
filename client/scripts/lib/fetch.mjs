const USER_AGENT = 'YouthNewsFakeAPI/1.0 (non-profit educational project; reads public feeds)'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function fetchText(url, { fetchImpl = fetch, delayMs = 300, timeoutMs = 15000 } = {}) {
    if (delayMs) await sleep(delayMs)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
        const res = await fetchImpl(url, {
            headers: { 'User-Agent': USER_AGENT, Accept: 'application/atom+xml, application/rss+xml, application/xml, text/xml' },
            signal: controller.signal,
        })
        if (!res.ok) return { error: `HTTP ${res.status}` }
        return { text: await res.text() }
    } catch (error) {
        return { error: error.name === 'AbortError' ? 'hết thời gian chờ' : error.message }
    } finally {
        clearTimeout(timer)
    }
}
