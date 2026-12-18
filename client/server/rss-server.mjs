import cors from 'cors'
import express from 'express'
import Parser from 'rss-parser'

const app = express()
const parser = new Parser({
    timeout: 10000,
    headers: { 'User-Agent': 'YouthNews-RSS/1.0' },
})

app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())

const FEEDS = [
    { category: 'Tin mới', url: 'https://vnexpress.net/rss/tin-moi-nhat.rss' },
    { category: 'Giáo dục', url: 'https://vnexpress.net/rss/giao-duc.rss' },
    { category: 'Công nghệ', url: 'https://vnexpress.net/rss/cong-nghe.rss' },
    { category: 'Thời sự', url: 'https://vnexpress.net/rss/thoi-su.rss' },
    { category: 'Thế giới', url: 'https://vnexpress.net/rss/the-gioi.rss' },
    { category: 'Kinh tế', url: 'https://vnexpress.net/rss/kinh-doanh.rss' },
    { category: 'Thể thao', url: 'https://vnexpress.net/rss/the-thao.rss' },
]

const cache = { expiresAt: 0, items: [] }
const CACHE_MS = 5 * 60 * 1000

function cleanText(value = '') {
    return value
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim()
}

function getImage(item) {
    const enclosure = item.enclosure?.url
    if (enclosure) return enclosure

    const html = item['content:encoded'] || item.content || ''
    const match = html.match(/<img[^>]+src=["']([^"']+)["']/i)
    return match?.[1] || ''
}

async function loadRssArticles() {
    if (Date.now() < cache.expiresAt) return cache.items

    const groups = await Promise.allSettled(
        FEEDS.map(async (feed) => {
            const parsed = await parser.parseURL(feed.url)
            return (parsed.items || []).map((item) => ({
                title: cleanText(item.title),
                summary: cleanText(item.contentSnippet || item['content:encoded'] || item.content).slice(0, 260),
                link: item.link || '',
                image: getImage(item),
                imageAlt: cleanText(item.title),
                category: feed.category,
                source: 'VNExpress',
                rss: true,
                publishedAt: item.isoDate || item.pubDate || new Date().toISOString(),
            }))
        }),
    )

    const seen = new Set()
    const items = groups
        .flatMap((result) => result.status === 'fulfilled' ? result.value : [])
        .filter((item) => item.link && item.title)
        .filter((item) => {
            if (seen.has(item.link)) return false
            seen.add(item.link)
            return true
        })
        .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))

    cache.items = items
    cache.expiresAt = Date.now() + CACHE_MS
    return items
}

app.get('/api/rss/articles', async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 30)

    try {
        const items = await loadRssArticles()
        res.json({ items: items.slice(0, limit), total: items.length, source: 'VNExpress RSS' })
    } catch (error) {
        res.status(502).json({ message: 'Không thể kết nối tới nguồn RSS.', error: error.message })
    }
})

app.get('/api/rss/health', (_req, res) => {
    res.json({ status: 'ok' })
})

const port = Number(process.env.RSS_PORT) || 3002
app.listen(port, '127.0.0.1', () => {
    console.log(`RSS API đang chạy tại http://127.0.0.1:${port}`)
})
