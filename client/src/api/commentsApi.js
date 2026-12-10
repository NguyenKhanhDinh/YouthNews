import { allArticles } from '../data/seed'
import { ApiError, request } from './client'
import { getSession } from './authApi'

const COMMENTS_KEY = 'youthnews_comments'
const ARTICLE_LIKES_KEY = 'youthnews_article_likes'

export const MAX_COMMENT_LENGTH = 1000

let memoryComments = []
let memoryArticleLikes = {}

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
    return {
        id: comment.id,
        articleSlug: comment.articleSlug,
        parentId: comment.parentId ?? null,
        replyTo: comment.replyTo ?? null,
        author: { id: comment.userId, name: comment.userName },
        content: comment.content,
        createdAt: comment.createdAt,
        likeCount: likes.length,
        likedByMe: viewer ? likes.includes(viewer.id) : false,
        isMine: viewer ? comment.userId === viewer.id : false,
    }
}

export function getComments(articleSlug) {
    return request(() => {
        const viewer = getSession()
        return readComments()
            .filter((c) => c.articleSlug === articleSlug)
            .map((c) => toView(c, viewer))
    })
}

export function addComment({ articleSlug, content, replyToId = null }) {
    return request(() => {
        const user = requireUser()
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

        const comment = {
            id: createId(),
            articleSlug,
            parentId,
            replyTo,
            userId: user.id,
            userName: user.name,
            content: text,
            createdAt: new Date().toISOString(),
            likes: [],
        }
        writeComments([...comments, comment])
        return toView(comment, user)
    })
}
export function toggleCommentLike(commentId) {
    return request(() => {
        const user = requireUser()
        const comments = readComments()
        const target = comments.find((c) => c.id === commentId)
        if (!target) throw new ApiError('Bình luận không còn tồn tại', 404)

        const likes = Array.isArray(target.likes) ? target.likes : []
        const liked = likes.includes(user.id)
        const updated = {
            ...target,
            likes: liked ? likes.filter((id) => id !== user.id) : [...likes, user.id],
        }
        writeComments(comments.map((c) => (c.id === commentId ? updated : c)))
        return toView(updated, user)
    })
}
export function deleteComment(commentId) {
    return request(() => {
        const user = requireUser()
        const comments = readComments()
        const target = comments.find((c) => c.id === commentId)
        if (!target) throw new ApiError('Bình luận không còn tồn tại', 404)
        if (target.userId !== user.id) throw new ApiError('Bạn không có quyền xóa bình luận này', 403)

        const deletedIds = comments
            .filter((c) => c.id === commentId || c.parentId === commentId)
            .map((c) => c.id)
        writeComments(comments.filter((c) => !deletedIds.includes(c.id)))
        return { deletedIds }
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
