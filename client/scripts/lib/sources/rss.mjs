import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanText, decodeEntities, parseFeedDate, stripHtml } from '../text.mjs'

const USER_AGENT = 'YouthNewsFakeAPI/1.0 (non-profit educational project; reads public RSS)'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function tagValue(block, name) {
    const match = block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i'))
    if (!match) return null
    const value = match[1].trim()
    const cdata = value.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/)
    return cdata ? cdata[1] : decodeEntities(value)
}

function attrValue(block, tag, attr) {
    const match = block.match(new RegExp(`<${tag}\\b[^>]*\\b${attr}\\s*=\\s*["']([^"']+)["']`, 'i'))
    return match ? decodeEntities(match[1]) : null
}

export function parseRss(xml) {
    const items = []
    for (const match of String(xml).matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
        const block = match[1]
        const descriptionHtml = tagValue(block, 'description') ?? ''
        const image =
            attrValue(block, 'enclosure', 'url') ??
            attrValue(block, 'media:content', 'url') ??
            attrValue(block, 'media:thumbnail', 'url') ??
            (/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i.exec(descriptionHtml)?.[1] ?? null)
        items.push({
            title: cleanText(stripHtml(tagValue(block, 'title') ?? '')),
            description: stripHtml(descriptionHtml),
            link: (tagValue(block, 'link') ?? tagValue(block, 'guid') ?? '').trim(),
            pubDate: parseFeedDate(tagValue(block, 'pubDate') ?? tagValue(block, 'dc:date')),
            image: image ? decodeEntities(image).trim() : null,
        })
    }
    return items
}

export const feedKey = (url) =>
    new URL(url).pathname.replace(/^\/(rss\/)?/, '').replace(/\.(rss|xml|htm|html)$/i, '').replace(/\//g, '__')

export async function loadFeed(url, { outlet, offlineDir, fetchImpl = fetch, delayMs = 500 } = {}) {
    if (offlineDir) {
        const file = join(offlineDir, outlet, `${feedKey(url)}.xml`)
        return existsSync(file) ? { xml: readFileSync(file, 'utf8') } : { skipped: true }
    }
    await sleep(delayMs)
    try {
        const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/rss+xml, application/xml, text/xml' } })
        if (!res.ok) return { error: `HTTP ${res.status}` }
        return { xml: await res.text() }
    } catch (error) {
        return { error: error.message }
    }
}
