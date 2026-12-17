import { attrValue, blocks, tagValue } from '../xml.mjs'
import { cleanText, parseFeedDate, stripHtml } from '../text.mjs'

export function parseDuration(value) {
    const text = String(value ?? '').trim()
    if (!text) return null
    if (/^\d+$/.test(text)) return Number(text)
    const parts = text.split(':').map(Number)
    if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n))) return null
    return parts.reduce((total, n) => total * 60 + n, 0)
}

const toInt = (value) => (/^\d+$/.test(String(value ?? '').trim()) ? Number(value) : null)
const HOSTING_NOTE = /\s*Hosted on Acast\.[\s\S]*$/i

export function parsePodcastFeed(xml) {
    const header = String(xml).split(/<item\b/i)[0]
    const channel = {
        title: cleanText(stripHtml(tagValue(header, 'title') ?? '')),
        link: tagValue(header, 'link')?.trim() ?? null,
    }
    const items = []
    for (const block of blocks(xml, 'item')) {
        const audioUrl = attrValue(block, 'enclosure', 'url')
        items.push({
            title: cleanText(stripHtml(tagValue(block, 'title') ?? '')),
            description: stripHtml(tagValue(block, 'description') ?? tagValue(block, 'itunes:summary') ?? '').replace(HOSTING_NOTE, '').trim(),
            pubDate: parseFeedDate(tagValue(block, 'pubDate')),
            audioUrl,
            audioType: attrValue(block, 'enclosure', 'type'),
            duration: parseDuration(tagValue(block, 'itunes:duration')),
            episode: toInt(tagValue(block, 'itunes:episode')),
            guid: tagValue(block, 'guid')?.trim() || audioUrl,
            link: tagValue(block, 'link')?.trim() || null,
        })
    }
    return { channel, items }
}

export async function checkAudio(url, { fetchImpl = fetch, timeoutMs = 10000 } = {}) {
    const attempt = async (init) => {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), timeoutMs)
        try {
            return await fetchImpl(url, { ...init, signal: controller.signal, redirect: 'follow' })
        } finally {
            clearTimeout(timer)
        }
    }
    const headers = { 'User-Agent': 'YouthNewsFakeAPI/1.0 (educational project)' }
    try {
        let res = await attempt({ method: 'HEAD', headers })
        if ([403, 405, 501].includes(res.status)) {
            res = await attempt({ method: 'GET', headers: { ...headers, Range: 'bytes=0-0' } })
            await res.body?.cancel?.()
        }
        const ok = res.status >= 200 && res.status < 300 && /^audio\//i.test(res.headers.get('content-type') ?? '')
        return { ok, definitive: ok || [401, 403, 404, 410].includes(res.status) }
    } catch {
        return { ok: false, definitive: false }
    }
}
