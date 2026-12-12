import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faMoon, faSun } from '@fortawesome/free-solid-svg-icons'
import { categories } from '../../data/categories'
import { allArticles, slugify } from '../../data/seed'
import { videos } from '../../data/videos'
import { podcasts } from '../../data/podcasts'
import { magazines } from '../../data/magazines'
import { useAuth } from '../../auth/useAuth'
import Logo from '../Logo'
import { useAvatar } from '../../utils/avatar'
import { useLanguage } from '../../i18n/context'
import './Header.css'

const MEGA_ARTICLES = 3
const MEGA_SUBS = 4
const EXTRA_ENTRIES = [
    { slug: 'video', name: 'Video', to: '/video' },
    { slug: 'podcast', name: 'Podcast', to: '/podcast' },
    { slug: 'magazine', name: 'Magazine', to: '/magazine' },
]
const NAV_ENTRIES = [
    ...categories.map((c) => ({ slug: c.slug, name: c.name, to: `/chuyen-muc/${c.slug}` })),
    ...EXTRA_ENTRIES,
]
const NAV_VISIBLE = NAV_ENTRIES.length

const newest = (list) => [...list].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))

function buildMegaData() {
    const byDate = newest(allArticles)
    const data = {}
    for (const c of categories) {
        const list = byDate.filter((a) => a.categorySlug === c.slug)
        data[c.slug] = {
            subs: [...new Set(list.map((a) => a.category))].map((sub) => ({
                label: sub,
                to: `/chuyen-muc/${c.slug}/${slugify(sub)}`,
            })),
            latest: list.slice(0, MEGA_ARTICLES).map((a) => ({
                to: `/bai-viet/${a.slug}`,
                title: a.title,
                image: a.image,
                alt: a.imageAlt,
            })),
        }
    }

    const videoCats = [...new Set(videos.map((v) => v.categorySlug))]
    data.video = {
        subs: videoCats.map((slug) => ({
            label: categories.find((c) => c.slug === slug)?.name ?? slug,
            to: `/video?chuyen-muc=${slug}`,
        })),
        latest: newest(videos).slice(0, MEGA_ARTICLES).map((v) => ({
            to: `/video/${v.slug}`,
            title: v.title,
            image: `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`,
            alt: v.title,
        })),
    }

    data.podcast = {
        subs: [...new Set(podcasts.map((p) => p.show))].map((show) => ({
            label: show,
            to: `/podcast?chuong-trinh=${encodeURIComponent(show)}`,
        })),
        latest: newest(podcasts).slice(0, MEGA_ARTICLES).map((p) => ({
            to: `/podcast/${p.slug}`,
            title: p.title,
            theme: p.theme,
            label: `${p.show} · Tập ${p.episode}`,
        })),
    }

    const magazineCats = [...new Set(magazines.map((m) => m.categorySlug))]
    data.magazine = {
        subs: magazineCats.map((slug) => ({
            label: categories.find((c) => c.slug === slug)?.name ?? slug,
            to: `/magazine?chuyen-muc=${slug}`,
        })),
        latest: newest(magazines).slice(0, MEGA_ARTICLES).map((m) => ({
            to: `/magazine/${m.slug}`,
            title: m.title,
            image: m.cover,
            alt: m.title,
        })),
    }
    return data
}
function useTheme() {
    const [theme, setTheme] = useState(() => {
        try {
            return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'
        } catch {
            return 'light'
        }
    })
    useEffect(() => {
        document.documentElement.dataset.theme = theme
        try {
            localStorage.setItem('theme', theme)
        } catch {
            /* bỏ qua (chế độ riêng tư) */
        }
    }, [theme])

    const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))
    return { theme, toggleTheme }
}

// Cuộn quá COMPACT_AT (px) thì thu gọn header; chỉ trả về đầy đủ khi cuộn ngược về dưới EXPAND_AT.
// Hai mốc khác nhau (độ trễ) để header không nhấp nháy khi người dùng dừng ngay ở ranh giới.
const COMPACT_AT = 100
const EXPAND_AT = 30

// Chiều cao header lúc ĐẦY ĐỦ. Nếu header đang thu gọn thì tạm gỡ class để đo rồi trả lại ngay
// trong cùng một khung hình (class header--measuring tắt hiệu ứng nên mắt không thấy gì).
function measureFullHeight(el) {
    if (!el.classList.contains('header--compact')) return el.getBoundingClientRect().height
    el.classList.add('header--measuring')
    el.classList.remove('header--compact')
    const height = el.getBoundingClientRect().height
    el.classList.add('header--compact')
    el.getBoundingClientRect() // ép tính lại style khi hiệu ứng còn tắt, tránh chạy hiệu ứng thừa
    el.classList.remove('header--measuring')
    return height
}

export default function Header() {
    const { lang, t, toggleLang } = useLanguage()
    const navigate = useNavigate()
    const { theme, toggleTheme } = useTheme()
    const { user, logout } = useAuth()
    const avatar = useAvatar(user?.id)
    const headerRef = useRef(null)
    const [menuOpen, setMenuOpen] = useState(false)
    const [keyword, setKeyword] = useState('')
    const [hoverSlug, setHoverSlug] = useState(null)
    // Khởi tạo theo vị trí cuộn hiện tại để tải lại trang giữa bài không bị nháy từ đầy đủ sang thu gọn.
    const [compact, setCompact] = useState(() => typeof window !== 'undefined' && window.scrollY > COMPACT_AT)
    const megaData = useMemo(() => buildMegaData(), [])
    const trending = useMemo(
        () => [...allArticles].sort((a, b) => b.views - a.views).slice(0, 3),
        [],
    )
    const hoverEntry = NAV_ENTRIES.find((e) => e.slug === hoverSlug)
    const hoverData = hoverSlug ? megaData[hoverSlug] : null

    const today = new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : 'vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    })

    useEffect(() => {
        const el = headerRef.current
        if (!el) return undefined
        const root = document.documentElement
        const update = () => root.style.setProperty('--header-h', `${el.getBoundingClientRect().height}px`)
        update()
        const observer = new ResizeObserver(update)
        observer.observe(el)
        return () => {
            observer.disconnect()
            root.style.removeProperty('--header-h')
        }
    }, [])

    // Theo dõi vị trí cuộn. Dùng requestAnimationFrame để mỗi khung hình chỉ xử lý một lần.
    useEffect(() => {
        let frame = 0
        const update = () => {
            frame = 0
            const y = window.scrollY
            setCompact((current) => (current ? y > EXPAND_AT : y > COMPACT_AT))
        }
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update)
        }
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => {
            window.removeEventListener('scroll', onScroll)
            cancelAnimationFrame(frame)
        }
    }, [])

    // Header là position: fixed nên không chiếm chỗ trong trang; .header-spacer giữ chỗ bằng đúng
    // chiều cao đầy đủ (biến --header-full-h). Nhờ vậy header co lại hay giãn ra, nội dung vẫn đứng yên.
    useLayoutEffect(() => {
        const el = headerRef.current
        if (!el) return undefined
        const root = document.documentElement
        const measure = () => {
            // Menu lớn đang mở thì thanh chuyên mục bị ẩn, chiều cao lúc đó không phải chiều cao đầy đủ.
            if (el.querySelector('.header__mega')) return
            root.style.setProperty('--header-full-h', `${measureFullHeight(el)}px`)
        }
        measure()
        window.addEventListener('resize', measure)
        return () => {
            window.removeEventListener('resize', measure)
            root.style.removeProperty('--header-full-h')
        }
    }, [])

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') {
                setMenuOpen(false)
                setHoverSlug(null)
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    const closeMenu = () => {
        setMenuOpen(false)
        setHoverSlug(null)
    }

    const handleLogout = () => {
        logout()
        closeMenu()
        navigate('/')
    }

    const handleSearch = (e) => {
        e.preventDefault()
        const q = keyword.trim()
        if (!q) return
        navigate(`/tim-kiem?q=${encodeURIComponent(q)}`)
        closeMenu()
    }

    const activeClass = ({ isActive }) => (isActive ? 'is-active' : '')

    const renderHover = (inline = false) =>
        hoverEntry && hoverData && (
            <div
                className={`header__hover${inline ? ' header__hover--inline' : ''}`}
                role="region"
                aria-label={t(hoverEntry.name)}
            >
                <div className="header__container header__hover-inner">
                    <div className="header__hover-left">
                        <Link to={hoverEntry.to} className="header__hover-title" onClick={closeMenu}>
                            {t(hoverEntry.name)}
                        </Link>
                        {hoverData.subs.length > 0 && (
                            <ul className="header__hover-subs">
                                {hoverData.subs.map((sub) => (
                                    <li key={sub.to}>
                                        <Link to={sub.to} onClick={closeMenu}>
                                            {t(sub.label)}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div className="header__hover-articles">
                        {hoverData.latest.map((a) => (
                            <Link key={a.to} to={a.to} className="header__hover-card" onClick={closeMenu}>
                                {a.image ? (
                                    <img src={a.image} alt={a.alt} loading="lazy" />
                                ) : (
                                    <div className={`header__hover-cover header__hover-cover--${a.theme}`}>{a.label}</div>
                                )}
                                <span>{a.title}</span>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        )

    return (
        <>
            <div className="header-spacer" aria-hidden="true" />
            <header className={`header${compact ? ' header--compact' : ''}`} ref={headerRef}>
                {/* inert: phần đã thu gọn không được nhận phím Tab hay click */}
                <div className="header__topbar" inert={compact}>
                    <div className="header__container header__topbar-inner">
                        <span className="header__date">{today}</span>
                        <ul className="header__quick">
                            <li><Link to="/">{t('Mới nhất')}</Link></li>
                            <li><Link to="/#doc-nhieu">{t('Đọc nhiều')}</Link></li>
                            <li><Link to="/video">Video</Link></li>
                            <li><Link to="/lien-he">{t('Liên hệ')}</Link></li>
                        </ul>
                    </div>
                </div>

                <div className="header__main">
                    <div className="header__container header__main-inner">
                        <button
                            className="header__burger"
                            aria-label={t(menuOpen ? 'Đóng menu' : 'Mở menu')}
                            aria-expanded={menuOpen}
                            aria-controls="mega-menu"
                            onClick={() => setMenuOpen((v) => !v)}
                        >
                            <span /><span /><span />
                        </button>

                        <Link to="/" className="header__logo" aria-label={t('YouthNews - Trang chủ')} onClick={closeMenu}>
                            <Logo />
                        </Link>
                        <form className="header__search" onSubmit={handleSearch} role="search">
                            <input
                                type="search"
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                                placeholder={t('Tìm kiếm tin tức...')}
                                aria-label={t('Tìm kiếm')}
                            />
                            <button type="submit" aria-label={t('Tìm')}>
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                                    <circle cx="11" cy="11" r="7" />
                                    <path d="M20 20l-3.5-3.5" />
                                </svg>
                            </button>
                        </form>

                        {user ? (
                            <div className="header__account">
                                <Link to="/tai-khoan" className="header__profile" title={t('Tài khoản của tôi')}>
                                <span className="header__avatar" aria-hidden="true">
                                    {avatar
                                        ? <img src={avatar} alt="" width="32" height="32" style={{ borderRadius: '50%' }} />
                                        : user.name.trim().charAt(0).toLocaleUpperCase('vi') || '?'}
                                </span>
                                    <span className="header__user-name" title={user.email}>{user.name}</span>
                                </Link>
                            </div>
                        ) : (
                            <Link to="/dang-nhap" className="header__login">{t('Đăng nhập')}</Link>
                        )}
                        <Link
                            to="/tin-da-luu"
                            className="header__saved"
                            aria-label={t('Tin đã lưu')}
                            title={t('Tin đã lưu')}
                        >
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4z" />
                            </svg>
                            <span>{t('Tin đã lưu')}</span>
                        </Link>

                        <button
                            type="button"
                            className="header__theme header__lang"
                            onClick={toggleLang}
                            aria-label={lang === 'vi' ? 'Switch to English' : 'Chuyển sang tiếng Việt'}
                        >
                            {lang === 'vi' ? 'EN' : 'VI'}
                        </button>
                        <button
                            className="header__theme"
                            onClick={toggleTheme}
                            aria-label={t(theme === 'light' ? 'Bật chế độ tối' : 'Bật chế độ sáng')}
                            title={t(theme === 'light' ? 'Chế độ tối' : 'Chế độ sáng')}
                        >
                            <FontAwesomeIcon icon={theme === 'light' ? faMoon : faSun} />
                        </button>
                    </div>
                </div>

                <div className="header__navwrap" onMouseLeave={() => setHoverSlug(null)}>
                    <nav className={`header__nav${menuOpen ? ' header__nav--hidden' : ''}`} aria-label={t('Chuyên mục')}>
                        <ul className="header__container">
                            <li>
                                <NavLink to="/" end className={({ isActive }) => `header__home ${isActive ? 'is-active' : ''}`} aria-label={t('Trang chủ')} onClick={closeMenu}>
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                        <path d="M12 3l9 8h-2.5v9h-5v-6h-3v6h-5v-9H3z" />
                                    </svg>
                                </NavLink>
                            </li>
                            {NAV_ENTRIES.slice(0, NAV_VISIBLE).map((e) => (
                                <li
                                    key={e.slug}
                                    className={hoverSlug === e.slug ? 'is-hover' : ''}
                                    onMouseEnter={() => setHoverSlug(e.slug)}
                                    onFocus={() => setHoverSlug(e.slug)}
                                >
                                    <NavLink to={e.to} className={activeClass} onClick={closeMenu}>
                                        {t(e.name)}
                                    </NavLink>
                                </li>
                            ))}
                            {NAV_ENTRIES.length > NAV_VISIBLE && (
                                <li className="header__nav-extra">
                                    <button
                                        className="header__menu-btn"
                                        onClick={() => setMenuOpen((v) => !v)}
                                        aria-expanded={menuOpen}
                                        aria-controls="mega-menu"
                                    >
                                        {menuOpen ? t('Đóng') : 'Menu'}
                                    </button>
                                </li>
                            )}
                        </ul>
                    </nav>
                    {!menuOpen && renderHover()}
                    {menuOpen && (
                        <div className="header__mega" id="mega-menu">
                            <div className="header__container header__mega-top">
                                <button type="button" className="header__mega-close" onClick={closeMenu}>
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                                        <path d="M5 5l14 14M19 5L5 19" />
                                    </svg>
                                    {t('Đóng menu')}
                                </button>
                            </div>
                            <div className="header__container header__mega-inner">
                                {NAV_ENTRIES.map((e) => {
                                    const subs = megaData[e.slug]?.subs ?? []
                                    return (
                                        <div key={e.slug} className="header__mega-col">
                                            <Link to={e.to} className="header__mega-title" onClick={closeMenu}>
                                                {t(e.name)}
                                            </Link>
                                            <ul>
                                                {subs.slice(0, MEGA_SUBS).map((sub) => (
                                                    <li key={sub.to}>
                                                        <Link to={sub.to} onClick={closeMenu}>{t(sub.label)}</Link>
                                                    </li>
                                                ))}
                                            </ul>
                                            {subs.length > MEGA_SUBS && (
                                                <Link to={e.to} className="header__mega-more" onClick={closeMenu}>
                                                    {t('Xem thêm')}
                                                </Link>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>
                            <div className="header__container header__mega-account">
                                {user ? (
                                    <>
                                        <span>{t('Xin chào,')} <Link to="/tai-khoan" onClick={closeMenu}><strong>{user.name}</strong></Link></span>
                                        <button type="button" onClick={handleLogout}>{t('Đăng xuất')}</button>
                                    </>
                                ) : (
                                    <Link to="/dang-nhap" onClick={closeMenu}>{t('Đăng nhập / Đăng ký')}</Link>
                                )}
                            </div>
                        </div>
                    )}
                </div>


                <div className="header__ticker" inert={compact}>
                    <div className="header__container header__ticker-inner">
                        <span className="header__ticker-label">{t('Tin nóng')}</span>
                        <div className="header__ticker-list">
                            {trending.map((a) => (
                                <Link key={a.slug} to={`/bai-viet/${a.slug}`}>{a.title}</Link>
                            ))}
                        </div>
                    </div>
                </div>
            </header>
        </>
    )
}