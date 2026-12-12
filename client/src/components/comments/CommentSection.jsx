import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import CommentForm from './CommentForm'
import CommentItem from './CommentItem'
import useComments from './useComments'
import './CommentSection.css'

const ROOTS_PER_PAGE = 5

// Người xem chưa đăng nhập: dùng cho avatar của ô nhập; tên hiển thị thật ("Độc giả N") do API cấp.
const GUEST_VIEWER = { name: 'Độc giả' }

const byOldest = (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
const byPopular = (a, b) => b.likeCount - a.likeCount || byNewest(a, b)

const SORT_OPTIONS = [
    { value: 'newest', label: 'Mới nhất', compare: byNewest },
    { value: 'oldest', label: 'Cũ nhất', compare: byOldest },
    { value: 'popular', label: 'Nhiều lượt thích', compare: byPopular },
]

function buildThreads(comments, sort) {
    const roots = []
    const repliesByRoot = new Map()
    for (const comment of comments) {
        if (!comment.parentId) {
            roots.push(comment)
            continue
        }
        const list = repliesByRoot.get(comment.parentId)
        if (list) list.push(comment)
        else repliesByRoot.set(comment.parentId, [comment])
    }
    for (const list of repliesByRoot.values()) list.sort(byOldest)
    const { compare } = SORT_OPTIONS.find((option) => option.value === sort) ?? SORT_OPTIONS[0]
    roots.sort(compare)
    return { roots, repliesByRoot }
}

export default function CommentSection({ articleSlug }) {
    const { user } = useAuth()
    const location = useLocation()
    const { status, comments, reload, addComment, toggleLike, removeComment, reportComment } = useComments(articleSlug)

    const [sort, setSort] = useState('newest')
    const [visibleRoots, setVisibleRoots] = useState(ROOTS_PER_PAGE)
    const [expandedRoots, setExpandedRoots] = useState(() => new Set())
    const [replyTargetId, setReplyTargetId] = useState(null)
    const [notice, setNotice] = useState(null)
    const [now, setNow] = useState(() => Date.now())

    // Làm mới mốc thời gian mỗi phút để "5 phút trước" luôn đúng.
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 60_000)
        return () => clearInterval(timer)
    }, [])

    const { roots, repliesByRoot } = useMemo(() => buildThreads(comments, sort), [comments, sort])
    const shownRoots = roots.slice(0, visibleRoots)
    const loginState = { from: location.pathname }
    const viewer = user ?? GUEST_VIEWER

    const showError = (error, fallback) =>
        setNotice({ type: 'error', message: error?.message || fallback })

    const handleLike = async (commentId) => {
        setNotice(null)
        try {
            await toggleLike(commentId)
        } catch (error) {
            showError(error, 'Không thể thích bình luận. Vui lòng thử lại.')
        }
    }

    const handleReplyClick = (commentId) => {
        setNotice(null)
        setReplyTargetId((current) => (current === commentId ? null : commentId))
    }

    const handleDelete = async (commentId) => {
        setNotice(null)
        try {
            await removeComment(commentId)
        } catch (error) {
            showError(error, 'Không thể xóa bình luận. Vui lòng thử lại.')
        }
    }

    const handleReport = async (commentId, report) => {
        setNotice(null)
        await reportComment(commentId, report)
    }

    // Lỗi của hai hàm gửi bên dưới được ném tiếp để biểu mẫu hiển thị ngay tại chỗ.
    const handleSubmitComment = async (content) => {
        await addComment({ content })
        setNotice(null)
        setSort('newest')
    }

    const handleSubmitReply = async (content, targetId) => {
        const created = await addComment({ content, replyToId: targetId })
        setNotice(null)
        setExpandedRoots((current) => new Set(current).add(created.parentId))
        setReplyTargetId(null)
    }

    const toggleReplies = (rootId) =>
        setExpandedRoots((current) => {
            const next = new Set(current)
            if (next.has(rootId)) next.delete(rootId)
            else next.add(rootId)
            return next
        })

    return (
        <section className="comments" id="binh-luan" aria-labelledby="comments-title">
            <div className="comments__header">
                <h2 id="comments-title">
                    Bình luận
                    {status === 'ready' && <span className="comments__count">{comments.length}</span>}
                </h2>
                {comments.length > 1 && (
                    <label className="comments__sort">
                        Sắp xếp
                        <select value={sort} onChange={(event) => setSort(event.target.value)}>
                            {SORT_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                    </label>
                )}
            </div>

            {!user && (
                <p className="comments__login-box">
                    Bạn có thể bình luận mà không cần đăng nhập, tên sẽ hiển thị là “Độc giả 1”, “Độc giả 2”…
                    và bình luận chỉ được lưu trên trình duyệt này.{' '}
                    <Link to="/dang-nhap" state={loginState}>Đăng nhập</Link> hoặc{' '}
                    <Link to="/dang-ky" state={loginState}>đăng ký</Link> để bình luận bằng tên của bạn.
                </p>
            )}
            <CommentForm user={viewer} onSubmit={handleSubmitComment} />
            {notice?.type === 'error' && (
                <p className="comments__notice comments__notice--error" role="alert">{notice.message}</p>
            )}

            {status === 'loading' && (
                <p className="comments__state" role="status" aria-busy="true">Đang tải bình luận…</p>
            )}
            {status === 'error' && (
                <div className="comments__state comments__state--error" role="alert">
                    <p>Không thể tải bình luận.</p>
                    <button type="button" onClick={reload}>Thử lại</button>
                </div>
            )}
            {status === 'ready' && roots.length === 0 && (
                <p className="comments__state">Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ ý kiến.</p>
            )}

            {shownRoots.length > 0 && (
                <ul className="comments__list">
                    {shownRoots.map((comment) => (
                        <CommentItem
                            key={comment.id}
                            comment={comment}
                            replies={repliesByRoot.get(comment.id) ?? []}
                            user={viewer}
                            now={now}
                            expanded={expandedRoots.has(comment.id)}
                            replyTargetId={replyTargetId}
                            onToggleReplies={toggleReplies}
                            onReplyClick={handleReplyClick}
                            onSubmitReply={handleSubmitReply}
                            onCancelReply={() => setReplyTargetId(null)}
                            onLike={handleLike}
                            onDelete={handleDelete}
                            onReport={handleReport}
                        />
                    ))}
                </ul>
            )}

            {roots.length > visibleRoots && (
                <button
                    type="button"
                    className="comments__more"
                    onClick={() => setVisibleRoots((count) => count + ROOTS_PER_PAGE)}
                >
                    Xem thêm bình luận ({roots.length - visibleRoots})
                </button>
            )}
        </section>
    )
}