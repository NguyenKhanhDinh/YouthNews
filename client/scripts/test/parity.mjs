import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildAuthors, buildCategories, finalizeArticle, sortArticles } from '../lib/db.mjs'
import { loadProject, startFakeApi } from './harness.mjs'

const NEW_ROOT = fileURLToPath(new URL('../../', import.meta.url))
const OLD_ROOT = resolve(process.argv[2] ?? '')
if (!process.argv[2]) { console.error('Thiếu đường dẫn project gốc.'); process.exit(2) }

const tmp = mkdtempSync(join(tmpdir(), 'youthnews-parity-'))
const results = []
const check = async (name, fn) => {
    try { await fn(); results.push({ name, ok: true }) } catch (error) { results.push({ name, ok: false, error }) }
}

const old = await loadProject(OLD_ROOT, null, { api: '/src/api/index.js', seed: '/src/data/seed.js', videos: '/src/data/videos.js', podcasts: '/src/data/podcasts.js', cats: '/src/data/categories.js' })
const oldApi = old.api.api
const all = old.seed.allArticles

const names = new Map(old.cats.categories.map((c) => [c.slug, c.name]))
const withMs = (iso) => new Date(new Date(iso).getTime() + 7 * 3600e3).toISOString().replace('Z', '+07:00')
const articles = [], contents = []
all.forEach((a, i) => {
    const { article, content } = finalizeArticle({
        id: String(i).padStart(5, '0'), title: a.title, summary: a.summary, image: a.image, imageAlt: a.imageAlt,
        category: a.category, categorySlug: a.categorySlug, author: a.author, source: 'x', sourceUrl: null, origin: 'editorial',
        contentType: 'full', publishedAt: withMs(a.publishedAt), datePrecision: 'time', content: a.content, tags: a.tags,
        readTime: a.readTime, baseViews: a.baseViews ?? 0,
    }, a.slug, names)
    articles.push(article); contents.push(content)
})
const sorted = sortArticles(articles)
const withId = (l) => l.map((x) => ({ id: x.slug, ...x }))
const dbFile = join(tmp, 'db.json')
writeFileSync(dbFile, JSON.stringify({
    articles: sorted, contents: sorted.map((a) => contents.find((c) => c.articleId === a.id)),
    categories: buildCategories(old.cats.categories, sorted), authors: buildAuthors(sorted),
    videos: withId(old.videos.videos), podcasts: withId(old.podcasts.podcasts),
}))
const fake = await startFakeApi(dbFile)
const neu = await loadProject(NEW_ROOT, fake.base, { api: '/src/api/index.js' })
const newApi = neu.api.api
console.log(`Dữ liệu so sánh: ${all.length} bài, API mới: ${fake.base}\n`)

const slugs = (r) => r.items.map((a) => a.slug)
const same = async (name, call) => check(name, async () => {
    const [o, n] = await Promise.all([call(oldApi), call(newApi)])
    assert.deepEqual(n, o)
})
const sameList = (name, call, pick = slugs) => check(name, async () => {
    const [o, n] = await Promise.all([call(oldApi), call(newApi)])
    assert.deepEqual(pick(n), pick(o))
    if (o.items) for (const k of ['page', 'limit', 'total', 'totalPages', 'hasMore']) assert.equal(n[k], o[k], `khác ${k}`)
})

const someSlug = all[40].slug
const a0 = all[3]
await check('getCategories: tên, mục con và số bài khớp', async () => {
    const [o, n] = await Promise.all([oldApi.getCategories(), newApi.getCategories()])
    const norm = (l) => l.map((c) => ({ slug: c.slug, name: c.name, subs: Object.fromEntries(c.subCategories.map((s) => [s.slug, [s.name, s.count]])) }))
    assert.deepEqual(norm(n), norm(o))
})
for (const c of old.cats.categories) {
    await sameList(`getArticles category=${c.slug} trang 1–3`, async (api) => {
        const pages = await Promise.all([1, 2, 3].map((page) => api.getArticles({ category: c.slug, page, limit: 8 })))
        return { items: pages.flatMap((p) => p.items), total: pages[0].total, totalPages: pages[0].totalPages, page: 1, limit: 8, hasMore: pages[0].hasMore }
    })
}
const sub = all.find((a) => a.categorySlug === 'doi-song').category
await sameList(`getArticles sub="${sub}"`, (api) => api.getArticles({ category: 'doi-song', sub: 'am-thuc', limit: 20 }))
await sameList('getArticles sub theo tên gốc (có dấu)', (api) => api.getArticles({ category: 'doi-song', sub, limit: 20 }))
await sameList('getArticles tag', (api) => api.getArticles({ tag: 'cong-nghe', limit: 12 }))
await sameList('getArticles tag mục con', (api) => api.getArticles({ tag: 'tri-tue-nhan-tao', limit: 12 }))
await sameList('getArticles author', (api) => api.getArticles({ author: 'ban-giao-duc', limit: 12 }))
await sameList('getArticles sort=views', (api) => api.getArticles({ sort: 'views', limit: 15 }))
await sameList('getArticles sort=views trong chuyên mục', (api) => api.getArticles({ category: 'the-thao', sort: 'views', limit: 10 }))
const exclude = all.slice(0, 14).map((a) => a.slug)
await sameList('getArticles exclude + trang 2 (như "Tải thêm" ở trang chủ)', (api) => api.getArticles({ page: 2, limit: 8, exclude }))
await check('getAuthors: thứ tự, số bài, bài mới nhất', async () => {
    const [o, n] = await Promise.all([oldApi.getAuthors(), newApi.getAuthors()])
    const instant = (list) => list.map((a) => ({ ...a, latestArticle: { ...a.latestArticle, publishedAt: new Date(a.latestArticle.publishedAt).getTime() } }))
    assert.deepEqual(instant(n), instant(o))
})
await check('getArticleBySlug: nội dung và trường hiển thị', async () => {
    for (const slug of [someSlug, a0.slug, all.at(-1).slug]) {
        const [o, n] = await Promise.all([oldApi.getArticleBySlug(slug), newApi.getArticleBySlug(slug)])
        for (const k of ['slug', 'title', 'summary', 'image', 'imageAlt', 'category', 'categorySlug', 'author', 'readTime', 'content', 'tags', 'views']) {
            assert.deepEqual(n[k], o[k], `${slug}: khác ${k}`)
        }
        assert.equal(typeof n.date, 'string')
    }
})
await check('getArticleBySlug: slug sai -> ApiError 404 như cũ', async () => {
    const [o, n] = await Promise.all([oldApi.getArticleBySlug('khong-ton-tai').catch((e) => e), newApi.getArticleBySlug('khong-ton-tai').catch((e) => e)])
    assert.equal(n.name, 'ApiError'); assert.equal(n.status, o.status); assert.equal(n.message, o.message)
})
await sameList('getArticlesBySlugs giữ thứ tự và bỏ slug lạ', (api) => api.getArticlesBySlugs([all[9].slug, 'khong-co', all[2].slug, all[30].slug]).then((items) => ({ items })), (r) => slugs(r))
await check('getArticlesBySlugs: hơn 40 slug (chia nhỏ yêu cầu)', async () => {
    const list = all.slice(0, 95).map((a) => a.slug)
    const [o, n] = await Promise.all([oldApi.getArticlesBySlugs(list), newApi.getArticlesBySlugs(list)])
    assert.deepEqual(n.map((a) => a.slug), o.map((a) => a.slug)); assert.equal(n.length, 95)
})
await check('getRelatedArticles', async () => {
    for (const slug of [someSlug, a0.slug, all[120].slug]) {
        const [o, n] = await Promise.all([oldApi.getRelatedArticles(slug), newApi.getRelatedArticles(slug, 3)])
        assert.deepEqual(n.map((a) => a.slug), o.map((a) => a.slug))
    }
})
await check('getMostRead', async () => {
    const [o, n] = await Promise.all([oldApi.getMostRead(5), newApi.getMostRead(5)])
    assert.deepEqual(n.map((a) => [a.slug, a.views]), o.map((a) => [a.slug, a.views]))
})
const queries = [{ q: 'giao duc' }, { q: 'Giáo dục' }, { q: 'AI' }, { q: 'sinh viên' }, { q: 'đại học' }, { q: 'tuyen sinh' }, { q: 'thể thao', category: 'the-thao' },
    { q: 'sinh vien', sort: 'views' }, { q: 'sinh vien', page: 2, limit: 5 }, { q: 'cong nghe', period: '30d' }, { q: 'ai', period: '7d' }, { q: 'ai', period: '1y' },
    { q: 'khong-co-tu-nay-xyz' }, { q: '   ' }, { q: 'c++' }, { q: '(học' }, { q: '[' }]
for (const query of queries) await sameList(`searchArticles ${JSON.stringify(query)}`, (api) => api.searchArticles(query))
for (const q of ['sinh', 'ai', 'học', 'thể', 'khoi nghiep', 'xyz', '']) {
    await check(`getSearchSuggestions "${q}"`, async () => {
        const [o, n] = await Promise.all([oldApi.getSearchSuggestions({ q, limit: 5 }), newApi.getSearchSuggestions({ q, limit: 5 })])
        assert.deepEqual(n, o)
    })
}
await check('getHome: hero, focus, latest, mostRead, sections, usedSlugs', async () => {
    const [o, n] = await Promise.all([oldApi.getHome(), newApi.getHome()])
    assert.equal(n.hero.main.slug, o.hero.main.slug)
    assert.deepEqual(n.hero.side.map((a) => a.slug), o.hero.side.map((a) => a.slug))
    assert.deepEqual(n.focus.map((a) => a.slug), o.focus.map((a) => a.slug))
    assert.deepEqual(slugs(n.latest), slugs(o.latest))
    for (const k of ['page', 'limit', 'total', 'totalPages', 'hasMore']) assert.equal(n.latest[k], o.latest[k], `latest.${k}`)
    assert.deepEqual(n.mostRead.map((a) => a.slug), o.mostRead.map((a) => a.slug))
    assert.deepEqual(n.sections.map((s) => [s.category.slug, s.articles.map((a) => a.slug)]), o.sections.map((s) => [s.category.slug, s.articles.map((a) => a.slug)]))
    assert.deepEqual(n.usedSlugs, o.usedSlugs)
})
const strip = (v) => JSON.parse(JSON.stringify(v, (k, x) => (k === 'id' ? undefined : x)))
await check('video: getVideos / getVideoBySlug / getRelatedVideos', async () => {
    const v0 = old.videos.videos[0].slug
    for (const args of [[{}], [{ category: old.videos.videos[0].categorySlug }]]) assert.deepEqual(strip(await newApi.getVideos(...args)), strip(await oldApi.getVideos(...args)))
    assert.deepEqual(strip(await newApi.getVideoBySlug(v0)), strip(await oldApi.getVideoBySlug(v0)))
    assert.deepEqual(strip(await newApi.getRelatedVideos(v0, 4)), strip(await oldApi.getRelatedVideos(v0, 4)))
    assert.equal((await newApi.getVideoBySlug('khong-co').catch((e) => e)).status, 404)
})
await check('podcast: getPodcasts / getPodcastBySlug / getRelatedPodcasts', async () => {
    const p0 = old.podcasts.podcasts[0]
    for (const args of [[{}], [{ show: p0.show }]]) assert.deepEqual(strip(await newApi.getPodcasts(...args)), strip(await oldApi.getPodcasts(...args)))
    assert.deepEqual(strip(await newApi.getPodcastBySlug(p0.slug)), strip(await oldApi.getPodcastBySlug(p0.slug)))
    assert.deepEqual(strip(await newApi.getRelatedPodcasts(p0.slug, 4)), strip(await oldApi.getRelatedPodcasts(p0.slug, 4)))
    assert.equal((await newApi.getPodcastBySlug('khong-co').catch((e) => e)).status, 404)
})

await fake.close(); await old.close(); await neu.close(); rmSync(tmp, { recursive: true, force: true })
let failed = 0
for (const r of results) {
    console.log(`${r.ok ? '✔' : '✖'} ${r.name}`)
    if (!r.ok) { failed += 1; console.log('    ' + String(r.error.message).split('\n').slice(0, 14).join('\n    ')) }
}
console.log(`\n${results.length - failed}/${results.length} đạt`)
process.exit(failed ? 1 : 0)
