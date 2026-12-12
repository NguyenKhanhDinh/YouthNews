import { allArticles } from '../data/seed'
import { ApiError, request } from './client'
import { getSession } from './authApi'

const COMMENTS_KEY = 'youthnews_comments'
const ARTICLE_LIKES_KEY = 'youthnews_article_likes'
const COMMENT_REPORTS_KEY = 'youthnews_comment_reports'
// Luồng khách: không cần đăng nhập, định danh bằng một mã ngẫu nhiên lưu trong trình duyệt.
const GUEST_ID_KEY = 'youthnews_guest_id'
const GUEST_COUNTERS_KEY = 'youthnews_guest_counters'

export const GUEST_LABEL = 'Độc giả'

export const MAX_COMMENT_LENGTH = 1000
export const MAX_REPORT_DETAILS = 500
export const COMMENT_REPORT_REASONS = [
    { value: 'spam', label: 'Spam hoặc quảng cáo' },
    { value: 'harassment', label: 'Quấy rối hoặc bắt nạt' },
    { value: 'hate', label: 'Ngôn từ thù ghét' },
    { value: 'misinformation', label: 'Thông tin sai lệch' },
    { value: 'other', label: 'Lý do khác' },
]

let memoryComments = []
let memoryArticleLikes = {}
let memoryCommentReports = []
let memoryGuestId = null
let memoryGuestCounters = {}

function readComments() {
    try {
        const raw = localStorage.getItem(COMMENTS_KEY)
        if (!raw) return memoryComments
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed : memoryComments
    } catch {
        return memoryComments
    }
}

function writeComments(comments) {
    memoryComments = comments
    try {
        localStorage.setItem(COMMENTS_KEY, JSON.stringify(comments))
    } catch {
        return
    }
}

function readArticleLikes() {
    try {
        const raw = localStorage.getItem(ARTICLE_LIKES_KEY)
        if (!raw) return memoryArticleLikes
        const parsed = JSON.parse(raw)
        const isMap = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        return isMap ? parsed : memoryArticleLikes
    } catch {
        return memoryArticleLikes
    }
}

function writeArticleLikes(likes) {
    memoryArticleLikes = likes
    try {
        localStorage.setItem(ARTICLE_LIKES_KEY, JSON.stringify(likes))
    } catch {
        return
    }
}

function readCommentReports() {
    try {
        const raw = localStorage.getItem(COMMENT_REPORTS_KEY)
        if (!raw) return memoryCommentReports
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed : memoryCommentReports
    } catch {
        return memoryCommentReports
    }
}

function writeCommentReports(reports) {
    memoryCommentReports = reports
    try {
        localStorage.setItem(COMMENT_REPORTS_KEY, JSON.stringify(reports))
    } catch {
        return
    }
}

function readGuestId() {
    try {
        return localStorage.getItem(GUEST_ID_KEY) || memoryGuestId
    } catch {
        return memoryGuestId
    }
}

function ensureGuestId() {
    const existing = readGuestId()
    if (existing) return existing
    const id = `g_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
    try {
        localStorage.setItem(GUEST_ID_KEY, id)
    } catch {
        memoryGuestId = id // chỉ dùng bộ nhớ tạm khi trình duyệt không cho ghi localStorage
    }
    return id
}

function readGuestCounters() {
    try {
        const raw = localStorage.getItem(GUEST_COUNTERS_KEY)
        if (!raw) return memoryGuestCounters
        const parsed = JSON.parse(raw)
        const isMap = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        return isMap ? parsed : memoryGuestCounters
    } catch {
        return memoryGuestCounters
    }
}

function writeGuestCounters(counters) {
    memoryGuestCounters = counters
    try {
        localStorage.setItem(GUEST_COUNTERS_KEY, JSON.stringify(counters))
    } catch {
        return
    }
}

// Mỗi bài viết đếm riêng: Độc giả 1, Độc giả 2, ... Bộ đếm chỉ tăng nên số của
// bình luận đã xóa sẽ không bị cấp lại cho người khác.
function nextGuestNumber(articleSlug, comments) {
    const counters = readGuestCounters()
    const highestUsed = comments
        .filter((c) => c.articleSlug === articleSlug && c.guestNumber)
        .reduce((max, c) => Math.max(max, c.guestNumber), 0)
    const next = Math.max(Number(counters[articleSlug]) || 0, highestUsed) + 1
    writeGuestCounters({ ...counters, [articleSlug]: next })
    return next
}

// Người đang xem: thành viên (có session) hoặc khách (chỉ có mã thiết bị, nếu đã từng tương tác).
function getViewer() {
    const user = getSession()
    const guestId = user ? null : readGuestId()
    return {
        userId: user?.id ?? null,
        guestId,
        likeKey: user ? user.id : guestId,
    }
}

function ownsComment(comment, viewer) {
    if (comment.guestId) return viewer.guestId !== null && comment.guestId === viewer.guestId
    return viewer.userId !== null && comment.userId === viewer.userId
}

function requireUser() {
    const user = getSession()
    if (!user) throw new ApiError('Vui lòng đăng nhập để tiếp tục', 401)
    return user
}

function assertArticleExists(articleSlug) {
    if (!allArticles.some((a) => a.slug === articleSlug)) {
        throw new ApiError('Không tìm thấy bài viết', 404)
    }
}

function normalizeContent(content) {
    const text = String(content ?? '')
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    if (!text) throw new ApiError('Nội dung bình luận không được để trống', 400)
    if (text.length > MAX_COMMENT_LENGTH) {
        throw new ApiError(`Bình luận tối đa ${MAX_COMMENT_LENGTH} ký tự`, 400)
    }
    return text
}

const createId = () => `c_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

function toView(comment, viewer) {
    const likes = Array.isArray(comment.likes) ? comment.likes : []
    const isGuest = Boolean(comment.guestId)
    const viewerId = viewer.userId ?? viewer.guestId
    return {
        id: comment.id,
        articleSlug: comment.articleSlug,
        parentId: comment.parentId ?? null,
        replyTo: comment.replyTo ?? null,
        author: {
            id: isGuest ? comment.guestId : comment.userId,
            name: comment.userName,
            isGuest,
        },
        content: comment.content,
        createdAt: comment.createdAt,
        likeCount: likes.length,
        likedByMe: viewer.likeKey != null && likes.includes(viewer.likeKey),
        isMine: ownsComment(comment, viewer),
        reportedByMe: viewerId !== null && readCommentReports().some(
            (report) => report.commentId === comment.id && report.reporterId === viewerId,
        ),
    }
}

export function getComments(articleSlug) {
    return request(() => {
        const viewer = getViewer()
        return readComments()
            .filter((c) => c.articleSlug === articleSlug)
            .map((c) => toView(c, viewer))
    })
}

export function addComment({ articleSlug, content, replyToId = null }) {
    return request(() => {
        assertArticleExists(articleSlug)
        const text = normalizeContent(content)
        const comments = readComments()

        let parentId = null
        let replyTo = null
        if (replyToId) {
            const target = comments.find((c) => c.id === replyToId && c.articleSlug === articleSlug)
            if (!target) throw new ApiError('Bình luận bạn đang trả lời không còn tồn tại', 404)
            parentId = target.parentId ?? target.id
            if (target.parentId) replyTo = { id: target.id, name: target.userName }
        }

        // Luồng 1: đã đăng nhập -> dùng tên tài khoản. Luồng 2: khách -> "Độc giả N".
        const user = getSession()
        let author
        if (user) {
            author = { userId: user.id, userName: user.name }
        } else {
            const guestNumber = nextGuestNumber(articleSlug, comments)
            author = {
                userId: null,
                userName: `${GUEST_LABEL} ${guestNumber}`,
                guestId: ensureGuestId(),
                guestNumber,
            }
        }

        const comment = {
            id: createId(),
            articleSlug,
            parentId,
            replyTo,
            ...author,
            content: text,
            createdAt: new Date().toISOString(),
            likes: [],
        }
        writeComments([...comments, comment])
        return toView(comment, getViewer())
    })
}

export function toggleCommentLike(commentId) {
    return request(() => {
        const user = getSession()
        const likeKey = user ? user.id : ensureGuestId()
        const comments = readComments()
        const target = comments.find((c) => c.id === commentId)
        if (!target) throw new ApiError('Bình luận không còn tồn tại', 404)

        const likes = Array.isArray(target.likes) ? target.likes : []
        const liked = likes.includes(likeKey)
        const updated = {
            ...target,
            likes: liked ? likes.filter((id) => id !== likeKey) : [...likes, likeKey],
        }
        writeComments(comments.map((c) => (c.id === commentId ? updated : c)))
        return toView(updated, getViewer())
    })
}

export function deleteComment(commentId) {
    return request(() => {
        const viewer = getViewer()
        const comments = readComments()
        const target = comments.find((c) => c.id === commentId)
        if (!target) throw new ApiError('Bình luận không còn tồn tại', 404)
        if (!ownsComment(target, viewer)) throw new ApiError('Bạn không có quyền xóa bình luận này', 403)

        const deletedIds = comments
            .filter((c) => c.id === commentId || c.parentId === commentId)
            .map((c) => c.id)
        writeComments(comments.filter((c) => !deletedIds.includes(c.id)))
        return { deletedIds }
    })
}

export function reportComment({ commentId, reason, details = '' }) {
    return request(() => {
        const comments = readComments()
        const target = comments.find((comment) => comment.id === commentId)
        if (!target) throw new ApiError('Bình luận không còn tồn tại', 404)

        const user = getSession()
        const guestId = user ? null : ensureGuestId()
        const reporterId = user?.id ?? guestId
        const viewer = { userId: user?.id ?? null, guestId }
        if (ownsComment(target, viewer)) {
            throw new ApiError('Bạn không thể báo cáo bình luận của mình', 403)
        }

        const validReason = COMMENT_REPORT_REASONS.some((option) => option.value === reason)
        if (!validReason) throw new ApiError('Vui lòng chọn lý do báo cáo', 400)

        const normalizedDetails = String(details ?? '').trim()
        if (normalizedDetails.length > MAX_REPORT_DETAILS) {
            throw new ApiError(`Mô tả tối đa ${MAX_REPORT_DETAILS} ký tự`, 400)
        }

        const reports = readCommentReports()
        if (reports.some((report) => report.commentId === commentId && report.reporterId === reporterId)) {
            throw new ApiError('Bạn đã báo cáo bình luận này', 409)
        }

        writeCommentReports([
            ...reports,
            {
                id: `cr_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
                commentId,
                articleSlug: target.articleSlug,
                reason,
                details: normalizedDetails,
                reporterId,
                createdAt: new Date().toISOString(),
            },
        ])
        return { commentId, reportedByMe: true }
    })
}

function articleLikeView(articleSlug, viewer) {
    const ids = readArticleLikes()[articleSlug]
    const likes = Array.isArray(ids) ? ids : []
    return { likeCount: likes.length, likedByMe: viewer ? likes.includes(viewer.id) : false }
}

export function getArticleLikes(articleSlug) {
    return request(() => {
        assertArticleExists(articleSlug)
        return articleLikeView(articleSlug, getSession())
    })
}

export function toggleArticleLike(articleSlug) {
    return request(() => {
        const user = requireUser()
        assertArticleExists(articleSlug)
        const all = readArticleLikes()
        const current = Array.isArray(all[articleSlug]) ? all[articleSlug] : []
        const next = current.includes(user.id)
            ? current.filter((id) => id !== user.id)
            : [...current, user.id]
        writeArticleLikes({ ...all, [articleSlug]: next })
        return articleLikeView(articleSlug, user)
    })
}