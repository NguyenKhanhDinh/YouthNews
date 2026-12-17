import { writeFile } from 'node:fs/promises'
import { XMLParser } from 'fast-xml-parser'

const FEED = 'https://vnexpress.net/rss/the-gioi.rss'
const OUTPUT = new URL('../src/data/vnexpress.json', import.meta.url)

try {
    const res = await fetch(FEED, { signal: AbortSignal.timeout(15000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const xml = new XMLParser({ htmlEntities: true, parseTagValue: false }).parse(await res.text())
    const items = [xml.rss?.channel?.item ?? []].flat()
    if (!items.length) throw new Error('Feed không có tin nào')

    const news = items.slice(0, 20).map((item) => {
        const desc = String(item.description ?? '')
        return {
            title: String(item.title ?? ''),
            link: String(item.link ?? ''),
            date: item.pubDate ?? null,
            image: desc.match(/<img[^>]+src="([^"]+)"/)?.[1]?.replace(/&amp;/g, '&') ?? null,
            summary: desc.replace(/<[^>]*>/g, '').trim(),
        }
    })

    await writeFile(OUTPUT, JSON.stringify(news, null, 2))
    console.log(`Đã lấy ${news.length} tin`)
} catch (error) {
    // Lỗi mạng thì giữ dữ liệu cũ, không làm hỏng build
    console.warn(`Không lấy được RSS: ${error.message}`)
}
