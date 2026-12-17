import { sha1, normalizeText } from './text.mjs'

const TRACKING_PARAM = /^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$|zarsrc$)/i

export function canonicalUrl(raw) {
    try {
        const url = new URL(String(raw ?? '').trim())
        if (!/^https?:$/.test(url.protocol)) return null
        url.protocol = 'https:'
        url.hash = ''
        url.hostname = url.hostname.toLowerCase().replace(/^www\./, '')
        for (const key of [...url.searchParams.keys()]) {
            if (TRACKING_PARAM.test(key)) url.searchParams.delete(key)
        }
        url.searchParams.sort()
        if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '')
        return url.toString()
    } catch {
        return null
    }
}

export const idFromUrl = (canonical) => sha1(canonical).slice(0, 12)
export const idFromSlug = (slug) => sha1(`youthnews:${slug}`).slice(0, 12)

export const titleDayKey = (source, title, isoDate) =>
    `${normalizeText(source)}|${normalizeText(title)}|${String(isoDate).slice(0, 10)}`
