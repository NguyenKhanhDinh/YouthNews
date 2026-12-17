import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, describe, test } from 'node:test'
import { buildDb, hasSuspectedGlue, splitParagraphs } from '../build-db.mjs'
import { classifyUvn, loadCategoryMap } from '../lib/classify.mjs'
import { canonicalUrl, idFromUrl } from '../lib/dedupe.mjs'
import { checkImages } from '../lib/images.mjs'
import { parseRss } from '../lib/sources/rss.mjs'
import { readUvn } from '../lib/sources/uvn.mjs'
import { excerpt, formatDmy, normalizeText, parseDay, slugify, toVnIso } from '../lib/text.mjs'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const FIX = join(ROOT, 'scripts/fixtures')
const NOW = new Date('2026-12-13T10:00:00Z')
const tmp = mkdtempSync(join(tmpdir(), 'youthnews-test-'))
after(() => rmSync(tmp, { recursive: true, force: true }))

const listen = (handler) =>
    new Promise((resolve) => {
        const server = createServer(handler)
        server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }))
    })
const stop = (server) => { server.closeAllConnections?.(); server.close() }

describe('text', () => {
    test('slugify/normalizeText giống hành vi của web', () => {
        assert.equal(slugify('Đại học Bách Khoa: Tuyển sinh 2026!'), 'dai-hoc-bach-khoa-tuyen-sinh-2026')
        assert.equal(normalizeText('  Giáo   DỤC Đảng '), 'giao duc dang')
    })
    test('ngày: chỉ nhận ngày hợp lệ, hiển thị theo giờ Việt Nam', () => {
        assert.equal(toVnIso(parseDay('2026-01-28')), '2026-01-28T00:00:00+07:00')
        assert.equal(parseDay('2026-13-45'), null)
        assert.equal(parseDay('2026-02-30'), null)
        assert.equal(formatDmy('2026-01-28T00:00:00+07:00'), '28/01/2026')
        assert.equal(formatDmy('2026-01-27T20:00:00Z'), '28/01/2026')
    })
    test('excerpt chỉ cắt, không viết lại', () => {
        const long = 'Câu một khá dài để thử. '.repeat(30)
        const out = excerpt(long, 100)
        assert.ok(out.length <= 101)
        assert.ok(long.startsWith(out.replace(/…$/, '')))
    })
})

describe('dedupe', () => {
    test('canonicalUrl bỏ #fragment, tham số theo dõi, www và dấu / cuối', () => {
        const a = canonicalUrl('https://vnexpress.net/bai-1.html#box_comment_vne')
        const b = canonicalUrl('http://www.vnexpress.net/bai-1.html?utm_source=rss&fbclid=1')
        assert.equal(a, b)
        assert.equal(canonicalUrl('https://x.vn/a/'), 'https://x.vn/a')
        assert.equal(canonicalUrl('không phải url'), null)
        assert.equal(idFromUrl(a), idFromUrl(b))
    })
})

describe('classify', () => {
    test('bảng ánh xạ chỉ trỏ tới chuyên mục có thật', async () => {
        const { categories: cats } = await import(new URL('../../src/data/categories.js', import.meta.url))
        const map = loadCategoryMap(join(ROOT, 'scripts/config/category-map.json'), cats.map((c) => c.slug))
        assert.deepEqual(classifyUvn('Pháp luật', map), { status: 'ok', categorySlug: 'thoi-su', sub: 'Pháp luật' })
        assert.deepEqual(classifyUvn('thời sự', map), { status: 'ok', categorySlug: 'thoi-su', sub: 'Tin tức' })
        assert.equal(classifyUvn('Giải trí', map).status, 'excluded')
        assert.equal(classifyUvn('Nhãn lạ', map).status, 'review')
        assert.throws(() => loadCategoryMap(join(ROOT, 'scripts/config/category-map.json'), ['chi-mot-muc']), /không tồn tại/)
    })
})

describe('làm sạch nội dung', () => {
    test('bỏ dòng "Xem thêm", bỏ ký hiệu heading lạ, giữ nguyên chữ', () => {
        const out = splitParagraphs('Đoạn một.\n\nXem thêm: liên kết\n## Tiêu đề lạ\nĐoạn hai.')
        assert.deepEqual(out, ['Đoạn một.', 'Tiêu đề lạ', 'Đoạn hai.'])
    })
    test('phát hiện nghi dính chữ nhưng bỏ qua tên thương hiệu quen thuộc', () => {
        assert.equal(hasSuspectedGlue('nhóm tộiĐánh bạc bị bắt'), true)
        assert.equal(hasSuspectedGlue('Dùng iPhone và YouTube hằng ngày'), false)
    })
})

describe('RSS', () => {
    test('đọc title, sapo, ngày, link, ảnh (giải mã &amp;)', () => {
        const items = parseRss(readFileSync(join(FIX, 'rss/vnexpress/giao-duc.xml'), 'utf8'))
        assert.equal(items.length, 5)
        assert.equal(items[0].image, 'https://example.test/img1.jpg?w=1200&h=0')
        assert.match(items[0].description, /^\[FIXTURE KIỂM THỬ\] Sapo/)
        assert.ok(!items[0].description.includes('<'))
        assert.equal(items[0].pubDate.toISOString(), '2026-12-13T01:30:00.000Z')
        assert.equal(items[4].pubDate, null)
    })
})

describe('UVN-1 qua API giả lập (cấu trúc /rows của datasets-server)', () => {
    test('phân trang đúng, dừng ở dòng cuối, giữ cờ truncated_cells', async () => {
        const calls = []
        const { server, base } = await listen((req, res) => {
            const url = new URL(req.url, base)
            calls.push(`${url.searchParams.get('offset')}+${url.searchParams.get('length')}`)
            const offset = Number(url.searchParams.get('offset'))
            const length = Number(url.searchParams.get('length'))
            const rows = Array.from({ length: Math.max(0, Math.min(length, 250 - offset)) }, (_, i) => ({
                row_idx: offset + i,
                row: { id: `r${offset + i}`, title: `t${offset + i}` },
                truncated_cells: offset + i === 120 ? ['content'] : [],
            }))
            res.setHeader('content-type', 'application/json')
            res.end(JSON.stringify({ rows, num_rows_total: 250 }))
        })
        const got = []
        try {
            for await (const row of readUvn({ source: 'api', apiBase: base })) got.push(row)
        } finally {
            stop(server)
        }
        assert.equal(got.length, 250)
        assert.deepEqual(calls, ['0+100', '100+100', '200+100'])
        assert.deepEqual(got[120].__truncated, ['content'])
        assert.deepEqual(got[0].__truncated, [])
    })
})

describe('kiểm tra ảnh', () => {
    test('chỉ nhận ảnh thật; xử lý máy chủ không hỗ trợ HEAD; dùng cache', async () => {
        let hits = 0
        const { server, base } = await listen((req, res) => {
            hits += 1
            if (req.url === '/ok.png') { res.setHeader('content-type', 'image/png'); return res.end('x') }
            if (req.url === '/nohead.jpg') {
                if (req.method === 'HEAD') { res.statusCode = 405; return res.end() }
                res.statusCode = 206; res.setHeader('content-type', 'image/jpeg'); return res.end('x')
            }
            if (req.url === '/page.html') { res.setHeader('content-type', 'text/html'); return res.end('<html>') }
            res.statusCode = 404; res.end()
        })
        const urls = ['/ok.png', '/nohead.jpg', '/page.html', '/missing.png'].map((p) => base + p)
        const cacheFile = join(tmp, 'img-cache.json')
        let first, second, before
        try {
            first = await checkImages(urls, { cacheFile, timeoutMs: 2000 })
            before = hits
            second = await checkImages(urls, { cacheFile, timeoutMs: 2000 })
        } finally {
            stop(server)
        }
        assert.deepEqual(urls.map((u) => first.results.get(u)), [true, true, false, false])
        assert.equal(hits, before, 'lần hai phải dùng cache, không gọi mạng')
        assert.equal(second.cached, 4)
    })
})

describe('pipeline end-to-end (fixture, không dùng mạng)', () => {
    const run = (outDir) =>
        buildDb({ root: ROOT, outDir, uvn: join(FIX, 'uvn-sample.jsonl'), rssDir: join(FIX, 'rss'), useEditorial: false, now: NOW, quiet: true })

    test('lọc đúng, gộp trùng, chạy lại không tạo bài trùng', async () => {
        const out = join(tmp, 'e2e')
        const first = await run(out)
        const { articles, contents } = first.db
        assert.equal(articles.length, 8)
        assert.equal(new Set(articles.map((a) => a.id)).size, 8)
        assert.equal(new Set(articles.map((a) => a.slug)).size, 8)
        assert.deepEqual(contents.map((c) => c.articleId), articles.map((a) => a.id))
        assert.equal(first.report.duplicatesMerged, 2)
        assert.equal(first.review.length, 1)

        const merged = articles.find((a) => a.sourceUrl === 'https://vnexpress.net/bai-kiem-thu-rss-chung-12.html')
        assert.equal(merged.contentType, 'full', 'giữ bản đầy đủ của UVN-1')
        assert.equal(merged.image, 'https://example.test/img-chung.jpg', 'lấy ảnh từ RSS')
        assert.equal(merged.author, 'VnExpress')

        const featured = articles.filter((a) => a.isFeatured)
        assert.equal(featured.length, 1)
        assert.equal(featured[0].slug.startsWith('tin-rss-kiem-thu-so-mot'), true)

        const health = contents.find((c) => c.articleId === articles.find((a) => a.slug.includes('giac-ngu')).id).content
        assert.ok(!health.some((p) => /^Xem thêm/.test(p)))
        assert.ok(!health.some((p) => p.startsWith('##')))

        const second = await run(out)
        assert.deepEqual(second.db, first.db, 'chạy lần hai cho kết quả y hệt')
        assert.deepEqual(JSON.parse(readFileSync(join(out, 'db.json'), 'utf8')), second.db)
    })

    test('slug của bài đã có không đổi khi chạy lại với dữ liệu mới', async () => {
        const out = join(tmp, 'stable')
        const first = await run(out)
        const slugsBefore = new Map(first.db.articles.map((a) => [a.id, a.slug]))
        const second = await buildDb({ root: ROOT, outDir: out, useUvn: false, useEditorial: false, rssDir: join(FIX, 'rss'), now: NOW, quiet: true })
        for (const a of second.db.articles) assert.equal(a.slug, slugsBefore.get(a.id))
        assert.equal(second.db.articles.length, 8, 'bài không còn xuất hiện trong lần chạy sau vẫn được giữ lại')
    })
})

describe('bài viết tay lấy từ project thật', () => {
    test('bỏ đúng các bài sinh tự động, giữ slug cũ', async () => {
        const { report, db } = await buildDb({ root: ROOT, outDir: join(tmp, 'ed'), useUvn: false, useRss: false, now: NOW, quiet: true })
        assert.equal(report.editorial.kept + report.editorial.excludedGenerated, report.editorial.kept + 200)
        assert.equal(db.articles.length, report.editorial.kept)
        assert.ok(db.articles.every((a) => a.origin === 'editorial' && a.source === 'YouthNews (nội dung mẫu)'))
        assert.ok(db.articles.every((a) => !/picsum\.photos/.test(a.image ?? '')), 'không dùng ảnh ngẫu nhiên')
        assert.ok(db.articles.some((a) => /unsplash\.com/.test(a.image ?? '')), 'ảnh chọn tay vẫn được giữ')
        assert.deepEqual(db.categories.map((c) => c.slug), ['giao-duc', 'cong-nghe', 'doi-song', 'the-thao', 'thoi-su', 'the-gioi', 'kinh-te', 'suc-khoe'])
    })
})
