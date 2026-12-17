import { createHash } from 'node:crypto'

export const slugify = (text = '') =>
    String(text)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')

export const normalizeText = (text = '') =>
    String(text)
        .toLocaleLowerCase('vi')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/\s+/g, ' ')
        .trim()

export const sha1 = (text) => createHash('sha1').update(String(text)).digest('hex')

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export function decodeEntities(text = '') {
    return String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
        if (entity[0] === '#') {
            const code = entity[1].toLowerCase() === 'x'
                ? parseInt(entity.slice(2), 16)
                : parseInt(entity.slice(1), 10)
            return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
        }
        return NAMED_ENTITIES[entity.toLowerCase()] ?? match
    })
}

export function cleanText(text = '') {
    return String(text)
        .normalize('NFC')
        .replace(/\r\n?/g, '\n')
        .replace(/[\u00a0\u2007\u202f]/g, ' ')
        .replace(/[\u200b-\u200d\u2060\ufeff]/g, '')
        .split('\n')
        .map((line) => line.replace(/[ \t]+/g, ' ').trim())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
}

export function stripHtml(html = '') {
    return cleanText(
        decodeEntities(
            String(html)
                .replace(/<\s*br\s*\/?>/gi, '\n')
                .replace(/<\/\s*br\s*>/gi, '\n')
                .replace(/<\/\s*(p|div|li)\s*>/gi, '\n')
                .replace(/<[^>]*>/g, ''),
        ),
    )
}

export const countWords = (text = '') => String(text).split(/\s+/).filter(Boolean).length

export const readTimeLabel = (words) => `${Math.max(1, Math.round(words / 200))} phút đọc`

const VN_OFFSET_MS = 7 * 3600 * 1000

export function toVnIso(date) {
    const shifted = new Date(date.getTime() + VN_OFFSET_MS)
    return `${shifted.toISOString().slice(0, 19)}+07:00`
}

export function formatDmy(value) {
    const time = (value instanceof Date ? value : new Date(value)).getTime()
    const d = new Date(time + VN_OFFSET_MS)
    const pad = (n) => String(n).padStart(2, '0')
    return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`
}

export function parseDay(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? '').trim())
    if (!m) return null
    const iso = `${m[1]}-${m[2]}-${m[3]}T00:00:00+07:00`
    const date = new Date(iso)
    if (Number.isNaN(date.getTime()) || toVnIso(date) !== iso) return null
    return date
}

export function parseFeedDate(value) {
    if (!value) return null
    const date = new Date(String(value).trim())
    return Number.isNaN(date.getTime()) ? null : date
}

export function excerpt(text, max = 320) {
    const clean = cleanText(text).replace(/\s*\n+\s*/g, ' ')
    if (clean.length <= max) return clean
    const slice = clean.slice(0, max)
    const sentenceEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('? '), slice.lastIndexOf('! '))
    if (sentenceEnd >= max * 0.5) return slice.slice(0, sentenceEnd + 1)
    const wordEnd = slice.lastIndexOf(' ')
    return `${slice.slice(0, wordEnd > 0 ? wordEnd : max).replace(/[,;:\-–\s]+$/, '')}…`
}
