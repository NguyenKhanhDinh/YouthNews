import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, useApi } from '../../api'
import ArticleCard from '../../components/article/ArticleCard'
import {
    clearReadingHistory,
    getReadingHistory,
    removeFromReadingHistory,
    subscribeToReadingHistory,
} from '../../utils/readingHistory'

const PAGE_SIZE = 20
const DAY_MS = 24 * 60 * 60 * 1000

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()

function dayLabel(isoDate, now) {
    const date = new Date(isoDate)
    const diff = Math.round((startOfDay(new Date(now)) - startOfDay(date)) / DAY_MS)
    if (diff <= 0) return 'Hôm nay'
    if (diff === 1) return 'Hôm qua'
    return date.toLocaleDateString('vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    })
}

const formatTime = (isoDate) =>
    new Date(isoDate).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })

function groupByDay(items, now) {
    const groups = []
    for (const item of items) {
        const label = dayLabel(item.readAt, now)
        const last = groups[groups.length - 1]
        if (last && last.label === label) last.items.push(item)
        else groups.push({ label, items: [item] })
    }
    return groups
}

export default function ReadingHistory({ user }) {
    const userId = user.id
    const [entries, setEntries] = useState(() => getReadingHistory(userId))
    // Chỉ tải nội dung bài một lần theo danh sách lúc mở tab, xóa từng bài không làm tải lại cả trang.
    const [initialSlugs] = useState(() => getReadingHistory(userId).map((entry) => entry.slug))
    const articlesState = useApi(api.getArticlesBySlugs, initialSlugs)
    const [visible, setVisible] = useState(PAGE_SIZE)
    const [actionError, setActionError] = useState(null)
    const [now] = useState(() => Date.now())

    useEffect(
        () =>
            subscribeToReadingHistory((changedUserId) => {
                if (changedUserId === null || String(changedUserId) === String(userId)) {
                    setEntries(getReadingHistory(userId))
                }
            }),
        [userId],
    )

    const items = useMemo(() => {
        const bySlug = new Map((articlesState.data ?? []).map((article) => [article.slug, article]))
        return entries
            .map((entry) => ({ ...entry, article: bySlug.get(entry.slug) }))
            .filter((item) => item.article)
    }, [entries, articlesState.data])

    const shown = items.slice(0, visible)
    const groups = groupByDay(shown, now)

    const handleRemove = (slug) => {
        try {
            removeFromReadingHistory(userId, slug)
            setActionError(null)
        } catch (error) {
            setActionError(error)
        }
    }

    const handleClear = () => {
        if (!window.confirm('Bạn có chắc muốn xóa toàn bộ lịch sử đọc?')) return
        try {
            clearReadingHistory(userId)
            setActionError(null)
        } catch (error) {
            setActionError(error)
        }
    }

    let content
    if (articlesState.loading) {
        content = <p role="status" aria-busy="true">Đang tải lịch sử đọc…</p>
    } else if (articlesState.error) {
        content = (
            <div className="profile__notice" role="alert">
                <p>{articlesState.error.message || 'Không thể tải lịch sử đọc.'}</p>
                <button type="button" className="profile__link-button" onClick={articlesState.refetch}>
                    Thử lại
                </button>
            </div>
        )
    } else if (items.length === 0) {
        content = (
            <div className="profile__empty" role="status">
                <h3>Chưa có lịch sử đọc</h3>
                <p>Các bài viết bạn đọc khi đã đăng nhập sẽ được ghi lại ở đây.</p>
                <Link to="/">Khám phá tin mới</Link>
            </div>
        )
    } else {
        content = (
            <>
                <div className="profile__toolbar">
                    <p className="profile__count" aria-live="polite">{items.length} bài viết</p>
                    <button type="button" className="profile__link-button" onClick={handleClear}>
                        Xóa toàn bộ lịch sử
                    </button>
                </div>
                {actionError && <p className="auth__alert" role="alert">{actionError.message}</p>}
                {groups.map((group) => (
                    <section className="history__group" key={group.label} aria-label={group.label}>
                        <h3 className="history__day">{group.label}</h3>
                        <ul className="history__list">
                            {group.items.map((item) => (
                                <li className="history__item" key={item.slug}>
                                    <ArticleCard article={item.article} />
                                    <div className="history__meta">
                                        <time dateTime={item.readAt}>Đọc lúc {formatTime(item.readAt)}</time>
                                        <button
                                            type="button"
                                            className="profile__link-button"
                                            onClick={() => handleRemove(item.slug)}
                                            aria-label={`Xóa “${item.article.title}” khỏi lịch sử`}
                                        >
                                            Xóa khỏi lịch sử
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
                {items.length > visible && (
                    <button
                        type="button"
                        className="profile__secondary profile__more"
                        onClick={() => setVisible((count) => count + PAGE_SIZE)}
                    >
                        Xem thêm ({items.length - visible})
                    </button>
                )}
            </>
        )
    }

    return (
        <div className="profile__form profile__form--wide">
            <h2 className="profile__panel-title">Lịch sử đọc</h2>
            <p className="profile__panel-desc">Những bài viết bạn đã đọc gần đây trên thiết bị này.</p>
            {content}
        </div>
    )
}
