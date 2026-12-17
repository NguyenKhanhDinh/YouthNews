import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../api'
import { useAuth } from '../../auth/useAuth'
import useModeration from './useModeration'


export default function useComments(articleSlug) {
    const { user } = useAuth()
    const userId = user?.id ?? null
    const [state, setState] = useState({ status: 'loading', comments: [], error: null })
    const [attempt, setAttempt] = useState(0)
    const pendingLikes = useRef(new Set())

    useEffect(() => {
        let active = true
        api.getComments(articleSlug).then(
            (comments) => {
                if (active) setState({ status: 'ready', comments, error: null })
            },
            (error) => {
                if (active) setState({ status: 'error', comments: [], error })
            },
        )
        return () => {
            active = false
        }
    }, [articleSlug, userId, attempt])

    const reload = useCallback(() => {
        setState((current) => ({ ...current, status: 'loading', error: null }))
        setAttempt((n) => n + 1)
    }, [])

    const addComment = useCallback(
        async ({ content, replyToId = null }) => {
            const created = await api.addComment({ articleSlug, content, replyToId })
            setState((current) => ({
                ...current,
                comments: current.comments.some((c) => c.id === created.id)
                    ? current.comments
                    : [...current.comments, created],
            }))
            return created
        },
        [articleSlug],
    )

    const toggleLike = useCallback(async (commentId) => {
        if (pendingLikes.current.has(commentId)) return
        pendingLikes.current.add(commentId)

        const flip = (comment) => ({
            ...comment,
            likedByMe: !comment.likedByMe,
            likeCount: Math.max(0, comment.likeCount + (comment.likedByMe ? -1 : 1)),
        })
        const patch = (updater) =>
            setState((current) => ({
                ...current,
                comments: current.comments.map((c) => (c.id === commentId ? updater(c) : c)),
            }))

        patch(flip) // cập nhật ngay, không chờ máy chủ
        try {
            const updated = await api.toggleCommentLike(commentId)
            patch(() => updated)
        } catch (error) {
            patch(flip) // hoàn tác
            throw error
        } finally {
            pendingLikes.current.delete(commentId)
        }
    }, [])

    const removeComment = useCallback(async (commentId) => {
        const { deletedIds } = await api.deleteComment(commentId)
        setState((current) => ({
            ...current,
            comments: current.comments.filter((c) => !deletedIds.includes(c.id)),
        }))
    }, [])

    const reportComment = useCallback(async (commentId, report) => {
        const result = await api.reportComment({ commentId, ...report })
        setState((current) => ({
            ...current,
            comments: current.comments.map((comment) =>
                comment.id === commentId ? { ...comment, reportedByMe: result.reportedByMe } : comment,
            ),
        }))
        return result
    }, [])

    const visibleComments = useModeration(state.comments)

    return {
        status: state.status,
        comments: visibleComments,
        error: state.error,
        reload,
        addComment,
        toggleLike,
        removeComment,
        reportComment,
    }
}
