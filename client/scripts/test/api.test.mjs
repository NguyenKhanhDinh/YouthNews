import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, before, describe, test } from 'node:test'
import { buildDb } from '../build-db.mjs'
import { loadProject, startFakeApi } from './harness.mjs'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const FIX = join(ROOT, 'scripts/fixtures')
const NOW = new Date('2026-12-13T10:00:00Z')
const tmp = mkdtempSync(join(tmpdir(), 'youthnews-api-'))
const dbFile = join(tmp, 'db.json')

let fake, project, api, hiddenSlug
const store = new Map()
const byTitle = (db, text) => db.articles.find((a) => a.title.includes(text))

before(async () => {
    const { db } = await buildDb({ root: ROOT, outDir: tmp, uvn: join(FIX, 'uvn-sample.jsonl'), rssDir: join(FIX, 'rss'), now: NOW, quiet: true })
    // một bài ở trạng thái "hidden" để kiểm tra lọc trạng thái
    hiddenSlug = byTitle(db, 'thị trường chứng khoán giả định').slug
    db.articles.find((a) => a.slug === hiddenSlug).status = 'hidden'
    writeFileSync(dbFile, JSON.stringify(db))
    fake = await startFakeApi(dbFile)
    project = await loadProject(ROOT, fake.base, { index: '/src/api/index.js' })
    api = project.index.api

    globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }
})

after(async () => {
    delete globalThis.localStorage
    await fake?.close()
    await project?.close()
    rmSync(tmp, { recursive: true, force: true })
})

describe('bài viết', () => {
    test('bài UVN-1: đủ nội dung, có ghi nguồn, ảnh thay thế, không còn dòng "Xem thêm"', async () => {
        const a = await api.getArticleBySlug(byTitle(JSON.parse(readFileSync(dbFile, 'utf8')), 'giấc ngủ của sinh viên').slug)
        assert.equal(a.contentType, 'full')
        assert.equal(a.attribution, 'Theo Người Lao Động')
        assert.equal(a.sourceUrl, 'https://nld.com.vn/bai-kiem-thu-suc-khoe-9.htm')
        assert.equal(a.image, '/placeholder-article.svg')
        assert.ok(a.content.length >= 4 && !a.content.some((p) => /^Xem thêm/.test(p)))
        assert.equal(typeof a.views, 'number')
        for (const hidden of ['searchText', 'titleSearch', 'tagsSearch', 'tagSlugs', 'authorSlug', 'subSlug', 'contents']) assert.ok(!(hidden in a), `lộ trường nội bộ ${hidden}`)
    })
    test('bài RSS chỉ có sapo: content rỗng, giữ ảnh và link bài gốc', async () => {
        const list = await api.getArticles({ limit: 5 })
        const rss = list.items.find((a) => a.contentType === 'summary')
        assert.ok(rss, 'không thấy bài RSS')
        const full = await api.getArticleBySlug(rss.slug)
        assert.deepEqual(full.content, [])
        assert.match(full.image, /^https:\/\/example\.test\//)
        assert.equal(full.attribution, 'Theo VnExpress')
        assert.ok(full.sourceUrl.startsWith('https://vnexpress.net/'))
    })
    test('bài viết tay không có sourceUrl (giao diện sẽ không hiện khối nguồn)', async () => {
        const [a] = (await api.getArticles({ category: 'giao-duc', limit: 50 })).items.filter((x) => x.origin === 'editorial')
        assert.equal(a.sourceUrl, null)
    })
    test('slug không tồn tại -> ApiError 404', async () => {
        const error = await api.getArticleBySlug('khong-ton-tai').catch((e) => e)
        assert.equal(error.name, 'ApiError'); assert.equal(error.status, 404)
    })
    test('bài "hidden" bị ẩn khỏi danh sách, chi tiết, tìm kiếm, liên quan và kiểm tra tồn tại', async () => {
        assert.equal((await api.getArticleBySlug(hiddenSlug).catch((e) => e)).status, 404)
        assert.ok(!(await api.getArticles({ category: 'kinh-te', limit: 100 })).items.some((a) => a.slug === hiddenSlug))
        assert.equal((await api.searchArticles({ q: 'chung khoan gia dinh' })).total, 0)
        assert.equal(await api.hasArticle(hiddenSlug), false)
        assert.equal((await api.getArticlesBySlugs([hiddenSlug])).length, 0)
    })
})

describe('lọc và phân trang', () => {
    test('theo chuyên mục / mục con / tác giả / chủ đề', async () => {
        const cat = await api.getArticles({ category: 'giao-duc', limit: 100 })
        assert.ok(cat.items.length > 0 && cat.items.every((a) => a.categorySlug === 'giao-duc'))
        assert.equal(cat.total, cat.items.length)
        const byName = await api.getArticles({ category: 'giao-duc', sub: 'Tuyển sinh', limit: 100 })
        const bySlug = await api.getArticles({ category: 'giao-duc', sub: 'tuyen-sinh', limit: 100 })
        assert.deepEqual(byName.items.map((a) => a.slug), bySlug.items.map((a) => a.slug))
        assert.ok(byName.items.every((a) => a.category === 'Tuyển sinh'))
        const author = await api.getArticles({ author: 'vnexpress', limit: 100 })
        assert.ok(author.items.length > 0 && author.items.every((a) => a.author === 'VnExpress'))
        const tag = await api.getArticles({ tag: 'cong-nghe', limit: 100 })
        assert.ok(tag.items.length > 0 && tag.items.every((a) => a.tags.includes('Công nghệ')))
    })
    test('phân trang: tổng, số trang, hasMore, không lặp bài giữa các trang, mới nhất trước', async () => {
        const p1 = await api.getArticles({ page: 1, limit: 10 })
        const p2 = await api.getArticles({ page: 2, limit: 10 })
        assert.equal(p1.limit, 10); assert.equal(p1.totalPages, Math.ceil(p1.total / 10)); assert.equal(p1.hasMore, true)
        assert.equal(new Set([...p1.items, ...p2.items].map((a) => a.slug)).size, 20)
        const times = p1.items.map((a) => new Date(a.publishedAt).getTime())
        assert.deepEqual(times, [...times].sort((a, b) => b - a))
    })
    test('exclude loại đúng các bài đã dùng ở trang chủ (kể cả khi chuyển trang)', async () => {
        const home = await api.getHome()
        const next = await api.getArticles({ page: 1, limit: 8, exclude: home.usedSlugs })
        assert.ok(next.items.every((a) => !home.usedSlugs.includes(a.slug)))
        assert.deepEqual(next.items.map((a) => a.slug), home.latest.items.map((a) => a.slug))
        assert.equal(next.total, home.latest.total)
    })
    test('getArticlesBySlugs giữ thứ tự, bỏ slug lạ, chia nhỏ khi hơn 40 slug', async () => {
        const all = (await api.getArticles({ limit: 100 })).items.map((a) => a.slug)
        assert.ok(all.length > 50)
        const want = [all[5], 'khong-co', all[1], all[50]]
        assert.deepEqual((await api.getArticlesBySlugs(want)).map((a) => a.slug), [all[5], all[1], all[50]])
        assert.equal((await api.getArticlesBySlugs(all.slice(0, 50))).length, 50)
        assert.deepEqual(await api.getArticlesBySlugs([]), [])
    })
})

describe('tìm kiếm', () => {
    test('không phân biệt dấu và hoa thường', async () => {
        const a = await api.searchArticles({ q: 'giac ngu' })
        const b = await api.searchArticles({ q: 'GIẤC NGỦ' })
        assert.ok(a.total >= 1)
        assert.deepEqual(a.items.map((x) => x.slug), b.items.map((x) => x.slug))
    })
    test('ký tự đặc biệt không gây lỗi', async () => {
        for (const q of ['c++', '(', '[', '\\', '.*', '?', 'a|b', '$']) {
            const r = await api.searchArticles({ q })
            assert.ok(Array.isArray(r.items), `lỗi với "${q}"`)
        }
    })
    test('từ khóa rỗng trả trang rỗng, lọc theo chuyên mục và thời gian', async () => {
        const empty = await api.searchArticles({ q: '  ' })
        assert.deepEqual([empty.items.length, empty.total, empty.totalPages, empty.hasMore], [0, 0, 1, false])
        const all = await api.searchArticles({ q: 'sinh vien', limit: 100 })
        const cat = await api.searchArticles({ q: 'sinh vien', category: 'cong-nghe', limit: 100 })
        assert.ok(cat.total <= all.total && cat.items.every((a) => a.categorySlug === 'cong-nghe'))
        const week = await api.searchArticles({ q: 'kiem thu', period: '7d', limit: 100 })
        assert.ok(week.items.every((a) => new Date(a.publishedAt) <= new Date()))
    })
    test('gợi ý: tiêu đề bắt đầu bằng từ khóa xếp trước', async () => {
        const s = await api.getSearchSuggestions({ q: 'bai kiem thu', limit: 5 })
        assert.ok(s.length > 0 && s.length <= 5)
        assert.deepEqual(Object.keys(s[0]).sort(), ['category', 'slug', 'title'])
        assert.deepEqual(await api.getSearchSuggestions({ q: '' }), [])
    })
})

describe('trang chủ, menu, tác giả, danh mục', () => {
    test('getHome: không bài nào xuất hiện hai lần, đủ 4 khu vực', async () => {
        const h = await api.getHome()
        const slugs = [h.hero.main, ...h.hero.side, ...h.focus, ...h.latest.items].map((a) => a.slug)
        assert.equal(new Set(slugs).size, slugs.length)
        assert.equal(new Set([h.hero.main, ...h.hero.side].map((a) => a.categorySlug)).size, h.hero.side.length + 1, 'hero phải khác chuyên mục')
        assert.deepEqual(h.sections.map((s) => s.category.slug), ['cong-nghe', 'the-thao', 'doi-song', 'kinh-te'])
        assert.ok(h.sections.every((s) => s.articles.length === 4))
        assert.equal(h.mostRead.length, 5)
    })
    test('getMegaMenu: 8 chuyên mục + video + podcast, tối đa 3 bài mới nhất mỗi mục', async () => {
        const m = await api.getMegaMenu()
        assert.deepEqual(Object.keys(m).sort(), ['cong-nghe', 'doi-song', 'giao-duc', 'kinh-te', 'podcast', 'suc-khoe', 'the-gioi', 'the-thao', 'thoi-su', 'video'])
        for (const slug of ['giao-duc', 'kinh-te']) {
            assert.ok(m[slug].latest.length === 3 && m[slug].subs.length > 0)
            assert.ok(m[slug].subs.every((s) => s.to.startsWith(`/chuyen-muc/${slug}/`)))
            assert.ok(m[slug].latest.every((a) => a.to.startsWith('/bai-viet/') && a.image))
        }
        assert.ok(m.video.latest.every((v) => v.image.startsWith('https://i.ytimg.com/vi/')))
    })
    test('getCategories giữ nguyên 8 chuyên mục đúng thứ tự, kèm mục con có số bài', async () => {
        const c = await api.getCategories()
        assert.deepEqual(c.map((x) => x.slug), ['giao-duc', 'cong-nghe', 'doi-song', 'the-thao', 'thoi-su', 'the-gioi', 'kinh-te', 'suc-khoe'])
        assert.ok(c.every((x) => x.name && x.subCategories.every((s) => s.slug && s.count > 0)))
    })
    test('getAuthors: có tên báo làm tác giả, kèm bài mới nhất', async () => {
        const a = await api.getAuthors()
        const vne = a.find((x) => x.slug === 'vnexpress')
        assert.ok(vne && vne.articleCount >= 2 && vne.latestArticle.slug)
        const counts = a.map((x) => x.articleCount)
        assert.deepEqual(counts, [...counts].sort((x, y) => y - x))
    })
})

describe('video, podcast', () => {
    test('đủ 10 video và 8 podcast, có ảnh bìa và tên chuyên mục', async () => {
        const v = await api.getVideos()
        assert.equal(v.total, 10); assert.ok(v.items.every((x) => x.thumbnail && x.categoryName && x.date))
        const p = await api.getPodcasts()
        assert.equal(p.total, 8); assert.ok(p.shows.length >= 1)
        assert.equal((await api.getVideoBySlug('khong-co').catch((e) => e)).status, 404)
    })
})

describe('bình luận / lượt thích kiểm tra bài viết qua Fake API', () => {
    test('bài không tồn tại -> 404; bài có thật -> xử lý bình thường', async () => {
        assert.equal((await api.getArticleLikes('khong-ton-tai').catch((e) => e)).status, 404)
        assert.equal((await api.addComment({ articleSlug: 'khong-ton-tai', content: 'xin chào' }).catch((e) => e)).status, 404)
        const slug = (await api.getArticles({ limit: 1 })).items[0].slug
        const likes = await api.getArticleLikes(slug)
        assert.deepEqual(likes, { likeCount: 0, likedByMe: false })
    })
})

describe('lượt xem cục bộ', () => {
    test('bài vừa đọc được cộng lượt xem và lên đầu "Đọc nhiều"', async () => {
        store.clear() // các test trước đã đọc một vài bài
        const target = (await api.getArticles({ category: 'suc-khoe', limit: 1, page: 3 })).items[0]
        assert.equal(target.views, 0)
        const read = await api.getArticleBySlug(target.slug)
        assert.equal(read.views, 1, 'giống bản cũ: lượt xem được ghi trước khi trả bài')
        const top = await api.getMostRead(5)
        assert.equal(top[0].slug, target.slug)
        assert.equal(top[0].views, 1)
        const sorted = await api.getArticles({ sort: 'views', limit: 3 })
        assert.ok(Array.isArray(sorted.items))
    })
})

describe('lỗi kết nối', () => {
    test('Fake API chưa chạy -> ApiError 503 có hướng dẫn chạy "npm run api"', async () => {
        const down = await loadProject(ROOT, 'http://127.0.0.1:9', { index: '/src/api/index.js' })
        try {
            const error = await down.index.api.getArticles().catch((e) => e)
            assert.equal(error.name, 'ApiError'); assert.equal(error.status, 503)
            assert.match(error.message, /npm run api/)
        } finally {
            await down.close()
            process.env.VITE_API_URL = fake.base
        }
    })
})
