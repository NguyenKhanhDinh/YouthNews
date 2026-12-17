import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, before, describe, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { buildDb } from '../build-db.mjs'
import { loadProject, startFakeApi } from './harness.mjs'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const FIX = join(ROOT, 'scripts/fixtures')
const tmp = mkdtempSync(join(tmpdir(), 'youthnews-ui-'))
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/', pretendToBeVisual: true })
const { window } = dom
for (const key of ['window', 'document', 'localStorage', 'sessionStorage', 'HTMLElement', 'Element', 'Node', 'Event', 'KeyboardEvent', 'MouseEvent', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'MutationObserver', 'DOMParser', 'CustomEvent', 'HTMLInputElement', 'HTMLAnchorElement', 'SVGElement']) {
    Object.defineProperty(globalThis, key, { value: key === 'window' ? window : window[key], configurable: true, writable: true })
}
Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true })
window.scrollTo = () => {}
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
class NoopObserver { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }
window.IntersectionObserver = globalThis.IntersectionObserver = NoopObserver
window.ResizeObserver = globalThis.ResizeObserver = NoopObserver
globalThis.IS_REACT_ACT_ENVIRONMENT = true
Element.prototype.scrollIntoView = () => {}

const consoleErrors = []
const originalError = console.error
console.error = (...args) => { consoleErrors.push(args.map(String).join(' ')); }

let fake, project, rtl, db
const NOW = new Date('2026-12-13T10:00:00Z')
const slugOf = (title) => db.articles.find((a) => a.title.includes(title)).slug

async function renderAt(path) {
    const { default: App } = project.app
    const { MemoryRouter } = project.router
    const { default: LanguageProvider } = project.lang
    const { default: AuthProvider } = project.auth
    window.history.pushState({}, '', path)
    return rtl.render(
        project.React.createElement(MemoryRouter, { initialEntries: [path] },
            project.React.createElement(LanguageProvider, null,
                project.React.createElement(AuthProvider, null, project.React.createElement(App)))),
    )
}

before(async () => {
    ;({ db } = await buildDb({ root: ROOT, outDir: tmp, uvn: join(FIX, 'uvn-sample.jsonl'), rssDir: join(FIX, 'rss'), media: 'live', mediaDir: join(FIX, 'media'), now: NOW, quiet: true }))
    fake = await startFakeApi(join(tmp, 'db.json'))
    project = await loadProject(ROOT, fake.base, {
        app: '/src/App.jsx', lang: '/src/i18n/LanguageProvider.jsx', auth: '/src/auth/AuthProvider.jsx',
    })
    project.router = await import('react-router-dom')
    project.React = await import('react')
    rtl = await import('@testing-library/react')
})

after(async () => {
    console.error = originalError
    rtl?.cleanup()
    await fake?.close()
    await project?.close()
    rmSync(tmp, { recursive: true, force: true })
    window.close()
})

const text = () => document.body.textContent.replace(/\s+/g, ' ')

describe('giao diện chạy trên Fake API', () => {
    test('trang chủ: hiện bài từ JSON Server, Header có menu và tin nóng', async () => {
        await renderAt('/')
        await rtl.waitFor(() => assert.ok(document.querySelector('.header__ticker-list a'), 'chưa có Tin nóng'), { timeout: 8000 })
        await rtl.waitFor(() => assert.ok(document.querySelectorAll('a[href^="/bai-viet/"]').length > 10, 'trang chủ chưa hiện bài'), { timeout: 8000 })
        const links = [...document.querySelectorAll('a[href^="/bai-viet/"]')].map((a) => a.getAttribute('href'))
        assert.ok(links.some((href) => href.includes('tin-rss-kiem-thu-so-mot')), 'bài RSS mới nhất phải lên trang chủ')
        assert.ok(!document.querySelector('[role="alert"]'), 'không được có thông báo lỗi')
        rtl.cleanup()
    })

    test('Header: mega menu có chuyên mục con lấy từ Fake API', async () => {
        await renderAt('/')
        await rtl.waitFor(() => assert.ok(document.querySelector('.header__ticker-list a')), { timeout: 8000 }) // Header đã tải xong dữ liệu
        rtl.fireEvent.click(document.querySelector('button[aria-controls="mega-menu"]'))
        await rtl.waitFor(() => assert.ok(document.querySelectorAll('#mega-menu a[href^="/chuyen-muc/giao-duc/"]').length > 0, 'menu lớn chưa có chuyên mục con'), { timeout: 8000 })
        rtl.cleanup()
    })

    test('chi tiết bài UVN-1: đủ nội dung + ghi nguồn + "Xem bài gốc", ảnh thay thế', async () => {
        const slug = slugOf('giấc ngủ của sinh viên')
        await renderAt(`/bai-viet/${slug}`)
        await rtl.waitFor(() => assert.ok(document.querySelector('.article-detail__source'), 'chưa có khối nguồn'), { timeout: 8000 })
        assert.match(text(), /Theo Người Lao Động/)
        const link = document.querySelector('.article-detail__source a')
        assert.equal(link.textContent, 'Xem bài gốc')
        assert.equal(link.getAttribute('href'), 'https://nld.com.vn/bai-kiem-thu-suc-khoe-9.htm')
        assert.equal(link.getAttribute('rel'), 'noopener noreferrer')
        assert.ok(document.querySelectorAll('.article-detail__body > p').length >= 4)
        assert.equal(document.querySelector('.article-detail__cover img').getAttribute('src'), '/placeholder-article.svg')
        rtl.cleanup()
    })

    test('chi tiết bài RSS chỉ có sapo: hiện sapo + link đọc toàn bộ tại báo gốc, không lặp sapo', async () => {
        await renderAt(`/bai-viet/${slugOf('Tin RSS kiểm thử số một')}`)
        await rtl.waitFor(() => assert.ok(document.querySelector('.article-detail__source'), 'chưa có khối nguồn'), { timeout: 8000 })
        assert.match(text(), /Theo VnExpress\. Đây là phần tóm tắt, đọc toàn bộ bài viết tại VnExpress/)
        assert.equal(document.querySelectorAll('.article-detail__body > p').length, 0, 'không lặp lại sapo thành đoạn văn')
        assert.equal(document.querySelectorAll('.article-detail__source p').length, 1)
        assert.match(document.querySelector('.article-detail__cover img').getAttribute('src'), /^https:\/\/example\.test\//)
        rtl.cleanup()
    })

    test('chi tiết bài viết tay: không có khối nguồn', async () => {
        const slug = db.articles.find((a) => a.origin === 'editorial').slug
        await renderAt(`/bai-viet/${slug}`)
        await rtl.waitFor(() => assert.ok(document.querySelector('.article-detail__body'), 'chưa có bài'), { timeout: 8000 })
        assert.equal(document.querySelector('.article-detail__source'), null)
        rtl.cleanup()
    })

    test('slug sai: hiện "Không tìm thấy bài viết"', async () => {
        await renderAt('/bai-viet/khong-ton-tai')
        await rtl.waitFor(() => assert.match(text(), /Không tìm thấy bài viết/), { timeout: 8000 })
        rtl.cleanup()
    })

    test('trang chuyên mục + chuyên mục con + chủ đề + tác giả', async () => {
        await renderAt('/chuyen-muc/giao-duc')
        await rtl.waitFor(() => assert.ok(document.querySelectorAll('a[href^="/bai-viet/"]').length >= 4), { timeout: 8000 })
        rtl.cleanup()
        await renderAt('/chuyen-muc/giao-duc/tuyen-sinh')
        await rtl.waitFor(() => assert.ok(document.querySelectorAll('a[href^="/bai-viet/"]').length >= 1), { timeout: 8000 })
        rtl.cleanup()
        await renderAt('/tac-gia/vnexpress')
        await rtl.waitFor(() => assert.ok(document.querySelectorAll('a[href^="/bai-viet/"]').length >= 2), { timeout: 8000 })
        rtl.cleanup()
    })

    test('tìm kiếm không dấu hiện kết quả', async () => {
        await renderAt('/tim-kiem?q=giac%20ngu')
        await rtl.waitFor(() => assert.ok([...document.querySelectorAll('a[href^="/bai-viet/"]')].some((a) => /giấc ngủ/i.test(a.textContent))), { timeout: 8000 })
        rtl.cleanup()
    })

    test('trang tác giả, video, podcast', async () => {
        await renderAt('/tac-gia')
        await rtl.waitFor(() => assert.match(text(), /VnExpress/), { timeout: 8000 })
        rtl.cleanup()
        await renderAt('/video')
        await rtl.waitFor(() => assert.ok(document.querySelectorAll('a[href^="/video/"]').length >= db.videos.length), { timeout: 8000 })
        rtl.cleanup()
        await renderAt('/podcast')
        await rtl.waitFor(() => assert.ok(document.querySelectorAll('a[href^="/podcast/"]').length >= db.podcasts.length), { timeout: 8000 })
        rtl.cleanup()
    })

    test('video thật: không có nhãn thời lượng, ghi rõ kênh, vẫn có liên kết YouTube', async () => {
        await renderAt('/video')
        await rtl.waitFor(() => assert.ok(document.querySelectorAll('.video-card').length > 0), { timeout: 8000 })
        assert.equal(document.querySelectorAll('.video-card__duration').length, 0, 'không có thời lượng thì không hiện nhãn')
        assert.ok(!/undefined|NaN|null/.test(text()))
        rtl.cleanup()
        const video = db.videos.find((v) => v.youtubeId === 'FIXTURE0001')
        await renderAt(`/video/${video.slug}`)
        await rtl.waitFor(() => assert.ok(document.querySelector('.video-detail__title')), { timeout: 8000 })
        assert.match(text(), /Kênh Báo Thanh Niên/)
        assert.ok(document.querySelector('iframe').getAttribute('src').includes('/embed/FIXTURE0001'))
        assert.equal(document.querySelector('.video-detail__yt').getAttribute('href'), 'https://www.youtube.com/watch?v=FIXTURE0001')
        rtl.cleanup()
    })

    test('podcast thật: tập không có số thì không hiện "Tập null", có ghi nguồn và âm thanh từ nguồn', async () => {
        const noNumber = db.podcasts.find((p) => p.episode === null)
        const numbered = db.podcasts.find((p) => p.episode === 12)
        await renderAt('/podcast')
        await rtl.waitFor(() => assert.ok(document.querySelectorAll('.podcast-card').length > 0), { timeout: 8000 })
        assert.ok(!/Tập null|Tập undefined|undefined|NaN/.test(text()))
        assert.match(text(), /Tập 12/)
        const badges = [...document.querySelectorAll('.podcast-card__ep')].map((el) => el.textContent)
        assert.ok(badges.length > 0 && badges.every((t) => /^Tập \d+$/.test(t)), `nhãn số tập hỏng: ${JSON.stringify(badges)}`)
        const labels = [...document.querySelectorAll('.podcast-card .education-label')].map((el) => el.textContent.trim())
        assert.ok(labels.every((t) => !/Tập\s*$/.test(t)), `nhãn bỏ lửng chữ "Tập": ${JSON.stringify(labels)}`)
        rtl.cleanup()
        await renderAt(`/podcast/${noNumber.slug}`)
        await rtl.waitFor(() => assert.ok(document.querySelector('.podcast-detail__title')), { timeout: 8000 })
        assert.ok(!/Tập/.test(document.querySelector('.podcast-detail__main .education-label').textContent))
        assert.match(text(), /Nguồn: VnExpress/)
        assert.equal(document.querySelector('audio').getAttribute('src'), noNumber.audioUrl)
        rtl.cleanup()
        await renderAt(`/podcast/${numbered.slug}`)
        await rtl.waitFor(() => assert.ok(document.querySelector('.podcast-detail__title')), { timeout: 8000 })
        assert.equal(document.querySelector('.podcast-detail__main a[href="https://example.test/ep1"]').textContent, 'Trang gốc')
        rtl.cleanup()
    })

    test('không có lỗi React nào (key, hook, prop) trong suốt các lượt render', () => {
        const relevant = consoleErrors.filter((m) => !/not wrapped in act|Not implemented: navigation|Not implemented: HTMLMediaElement/.test(m))
        assert.deepEqual(relevant, [], `console.error:\n${relevant.slice(0, 3).join('\n---\n').slice(0, 1500)}`)
    })
})
