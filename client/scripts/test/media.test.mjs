import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, describe, test } from 'node:test'
import { buildDb } from '../build-db.mjs'
import { classifyVideo, loadLiveMedia, selectBalanced } from '../lib/media.mjs'
import { checkAudio, parseDuration, parsePodcastFeed } from '../lib/sources/podcast.mjs'
import { checkEmbeddable, parseYoutubeFeed } from '../lib/sources/youtube.mjs'
import { loadProject, startFakeApi } from './harness.mjs'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const MEDIA = join(ROOT, 'scripts/fixtures/media')
const config = JSON.parse(readFileSync(join(ROOT, 'scripts/config/media-sources.json'), 'utf8'))
const categories = ['giao-duc', 'cong-nghe', 'doi-song', 'the-thao', 'thoi-su', 'the-gioi', 'kinh-te', 'suc-khoe']
const tmp = mkdtempSync(join(tmpdir(), 'youthnews-media-'))
after(() => rmSync(tmp, { recursive: true, force: true }))
const read = (file) => readFileSync(join(MEDIA, file), 'utf8')
const NOW = new Date('2026-12-13T10:00:00Z')

describe('đọc nguồn', () => {
    test('thời lượng podcast: giây, MM:SS, HH:MM:SS, rác', () => {
        assert.equal(parseDuration('1234'), 1234)
        assert.equal(parseDuration('21:05'), 1265)
        assert.equal(parseDuration('01:02:03'), 3723)
        assert.equal(parseDuration(''), null)
        assert.equal(parseDuration('abc'), null)
    })
    test('feed Atom của kênh YouTube: mã video, tiêu đề, ngày, lượt xem', () => {
        const { channelName, entries } = parseYoutubeFeed(read('youtube/UCIW9cGgoRuGJnky3K3tbzNg.xml'))
        assert.match(channelName, /Thanh Niên/)
        assert.equal(entries.length, 5)
        assert.equal(entries[0].videoId, 'FIXTURE0001')
        assert.equal(entries[0].views, 4210)
        assert.equal(entries[0].published.toISOString(), '2026-12-12T09:00:00.000Z')
        assert.match(entries[0].title, /^Tuyển sinh đại học 2027/)
    })
    test('RSS podcast: âm thanh, thời lượng, số tập, bỏ ghi chú hosting', () => {
        const { channel, items } = parsePodcastFeed(read('podcast/vnexpress-podcasts-song-khoe.xml'))
        assert.match(channel.title, /Sống khoẻ/)
        assert.equal(items.length, 5)
        assert.equal(items[0].audioUrl, 'https://example.test/audio/1.mp3')
        assert.deepEqual([items[0].duration, items[1].duration, items[2].duration], [1234, 1265, 3723])
        assert.deepEqual([items[0].episode, items[1].episode], [12, null])
        assert.ok(!/Acast/.test(items[0].description))
        assert.equal(items[3].audioUrl, null)
    })
})

describe('phân loại và chọn video', () => {
    const video = config.videos
    test('tiêu đề quyết định chuyên mục; chỉ mô tả thì chưa đủ để đoán', () => {
        assert.deepEqual(classifyVideo({ title: 'Tuyển sinh đại học 2027', description: '' }, video), { status: 'ok', categorySlug: 'giao-duc', sub: 'Tuyển sinh' })
        assert.equal(classifyVideo({ title: 'Mưa lớn gây ngập lụt', description: '' }, video).categorySlug, 'thoi-su')
        assert.equal(classifyVideo({ title: 'Chào buổi sáng cùng ban biên tập', description: 'nói về bóng đá' }, video).status, 'review')
        assert.equal(classifyVideo({ title: 'Cô ấy hỏi: ai là người đến?', description: '' }, video).status, 'review', '"ai" (đại từ) không được coi là AI')
    })
    test('selectBalanced: mỗi nhóm được lấy lần lượt, kết quả mới nhất trước', () => {
        const items = [
            { g: 'a', t: 6 }, { g: 'a', t: 5 }, { g: 'a', t: 4 }, { g: 'b', t: 3 }, { g: 'c', t: 2 },
        ]
        const picked = selectBalanced(items, 3, (x) => x.g, (x) => x.t)
        assert.deepEqual(picked.map((x) => x.g).sort(), ['a', 'b', 'c'])
        assert.deepEqual(picked.map((x) => x.t), [6, 3, 2])
    })
})

describe('kiểm tra liên kết', () => {
    test('video: 200 nhúng được; 401/404 không nhúng được (chắc chắn); lỗi mạng chưa chắc chắn', async () => {
        const stub = (status) => async () => ({ ok: status === 200, status })
        assert.deepEqual(await checkEmbeddable('x', { fetchImpl: stub(200) }), { ok: true, definitive: true })
        assert.deepEqual(await checkEmbeddable('x', { fetchImpl: stub(401) }), { ok: false, definitive: true })
        assert.deepEqual(await checkEmbeddable('x', { fetchImpl: stub(404) }), { ok: false, definitive: true })
        assert.deepEqual(await checkEmbeddable('x', { fetchImpl: stub(500) }), { ok: false, definitive: false })
        assert.deepEqual(await checkEmbeddable('x', { fetchImpl: async () => { throw new Error('mạng') } }), { ok: false, definitive: false })
    })
    test('âm thanh: chỉ nhận audio/*; xử lý máy chủ không hỗ trợ HEAD', async () => {
        const server = createServer((req, res) => {
            if (req.url === '/ok.mp3') { res.setHeader('content-type', 'audio/mpeg'); return res.end('x') }
            if (req.url === '/nohead.mp3') {
                if (req.method === 'HEAD') { res.statusCode = 405; return res.end() }
                res.statusCode = 206; res.setHeader('content-type', 'audio/mpeg'); return res.end('x')
            }
            if (req.url === '/page') { res.setHeader('content-type', 'text/html'); return res.end('<html>') }
            res.statusCode = 404; res.end()
        })
        await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
        const base = `http://127.0.0.1:${server.address().port}`
        try {
            assert.equal((await checkAudio(`${base}/ok.mp3`)).ok, true)
            assert.equal((await checkAudio(`${base}/nohead.mp3`)).ok, true)
            assert.equal((await checkAudio(`${base}/page`)).ok, false)
            assert.deepEqual(await checkAudio(`${base}/missing.mp3`), { ok: false, definitive: true })
        } finally {
            server.closeAllConnections?.(); server.close()
        }
    })
})

describe('dựng bảng video/podcast từ feed mẫu', () => {
    test('lọc Shorts, trùng, không phân loại được; cân bằng chuyên mục; bản ghi đúng định dạng giao diện', async () => {
        const live = await loadLiveMedia({ config, categorySlugs: categories, mediaDir: MEDIA })
        const { videos, podcasts, review, report } = live
        assert.equal(videos.length, 8) // 11 mục - 1 Shorts - 1 trùng - 1 không phân loại được
        assert.equal(report.videos.rejected['video ngắn dọc (Shorts)'], 1)
        assert.equal(report.videos.rejected['trùng video'], 1)
        assert.equal(review.length, 1)
        assert.match(review[0].title, /Chào buổi sáng/)
        assert.equal(new Set(videos.map((v) => v.youtubeId)).size, videos.length)
        const first = videos.find((v) => v.youtubeId === 'FIXTURE0001')
        assert.deepEqual(
            { cat: first.categorySlug, sub: first.category, duration: first.duration, views: first.views, source: first.source, origin: first.origin, publishedAt: first.publishedAt },
            { cat: 'giao-duc', sub: 'Tuyển sinh', duration: null, views: 4210, source: 'Báo Thanh Niên', origin: 'youtube', publishedAt: '2026-12-12T16:00:00+07:00' },
        )
        assert.equal(first.sourceUrl, 'https://www.youtube.com/watch?v=FIXTURE0001')
        assert.deepEqual(first.tags, ['Tuyển sinh', 'Báo Thanh Niên'])
        const times = videos.map((v) => v.publishedAt)
        assert.deepEqual(times, [...times].sort().reverse())

        assert.equal(podcasts.length, 3) // bỏ tập thiếu âm thanh và tập là tệp video
        assert.equal(report.podcasts.rejected['không có tệp âm thanh'], 1)
        assert.equal(report.podcasts.rejected['không phải tệp âm thanh'], 1)
        assert.deepEqual(podcasts.map((p) => [p.episode, p.duration]), [[12, 1234], [null, 1265], [10, 3723]])
        assert.ok(podcasts.every((p) => p.categorySlug === 'suc-khoe' && p.theme === 'green' && p.source === 'VnExpress'))
        assert.equal(podcasts[0].sourceUrl, 'https://example.test/ep1')
        assert.equal(podcasts[1].sourceUrl, 'https://shows.acast.com/vnexpress-podcast-sng-kho', 'không có link tập thì dùng trang chương trình')
    })

    test('db.json: ghi video/podcast thật, chạy lại cho kết quả y hệt, và API/giao diện đọc được', async () => {
        const out = join(tmp, 'live')
        const run = () => buildDb({ root: ROOT, outDir: out, useUvn: false, useRss: false, useEditorial: false, media: 'live', mediaDir: MEDIA, now: NOW, quiet: true })
        const first = await run()
        assert.equal(first.report.media.videos.from, 'nguồn thật')
        assert.equal(first.report.media.podcasts.from, 'nguồn thật')
        assert.deepEqual(first.db.videos.map((v) => v.origin), Array(8).fill('youtube'))
        const second = await run()
        assert.deepEqual(second.db.videos, first.db.videos)
        assert.deepEqual(second.db.podcasts, first.db.podcasts)
        assert.equal(JSON.parse(readFileSync(join(out, 'review.json'), 'utf8')).filter((r) => r.origin === 'youtube').length, 1)

        const fake = await startFakeApi(join(out, 'db.json'))
        const project = await loadProject(ROOT, fake.base, { index: '/src/api/index.js' })
        try {
            const { api } = project.index
            const v = await api.getVideos()
            assert.equal(v.total, 8)
            assert.ok(v.items.every((x) => x.thumbnail.startsWith('https://i.ytimg.com/vi/') && x.categoryName && x.date))
            const detail = await api.getVideoBySlug(first.db.videos[0].slug)
            assert.equal(detail.source.length > 0, true)
            const p = await api.getPodcasts()
            assert.equal(p.total, 3)
            assert.deepEqual(p.shows, ['VnExpress Podcasts: Sống khoẻ'])
            assert.equal((await api.getRelatedPodcasts(first.db.podcasts[0].slug, 4)).length, 2)
        } finally {
            await fake.close(); await project.close()
        }
    })
})

describe('dự phòng khi nguồn thật không dùng được', () => {
    const offline = async () => { throw new Error('không có mạng') }
    const base = { root: ROOT, useUvn: false, useRss: false, useEditorial: false, media: 'live', now: NOW, quiet: true, skipMediaCheck: true, fetchImpl: offline }

    test('không có mạng và chưa có dữ liệu: dùng dữ liệu minh họa và báo rõ', async () => {
        const { report, db } = await buildDb({ ...base, outDir: join(tmp, 'off1') })
        assert.equal(report.media.videos.from, 'dữ liệu minh họa')
        assert.equal(db.videos.length, 10)
        assert.match(JSON.stringify(report.media.live.videos.channels), /lỗi/)
    })
    test('không có mạng nhưng đã có video thật: giữ nguyên, không bị ghi đè bằng dữ liệu minh họa', async () => {
        const out = join(tmp, 'off2')
        const live = await buildDb({ ...base, outDir: out, mediaDir: MEDIA, fetchImpl: fetch })
        const after = await buildDb({ ...base, outDir: out })
        assert.equal(after.report.media.videos.from, 'giữ bảng hiện có')
        assert.deepEqual(after.db.videos, live.db.videos)
        assert.deepEqual(after.db.podcasts, live.db.podcasts)
    })
    test('media: "keep" không đụng tới bảng đang có; "static" luôn dùng dữ liệu minh họa', async () => {
        const out = join(tmp, 'off3')
        await buildDb({ ...base, outDir: out, mediaDir: MEDIA, fetchImpl: fetch })
        assert.equal((await buildDb({ ...base, outDir: out, media: 'keep' })).report.media.videos.from, 'giữ bảng hiện có')
        const stat = await buildDb({ ...base, outDir: out, media: 'static' })
        assert.equal(stat.report.media.videos.from, 'dữ liệu minh họa')
        writeFileSync(join(tmp, 'x'), '')
    })
})
