import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../../api'
import { useAuth } from '../../auth/useAuth'
import ThumbIcon from './ThumbIcon'

export default function ArticleLikeButton({ articleSlug }) {
    const { user } = useAuth()
    const location = useLocation()
    const userId = user?.id ?? null
    const [likes, setLikes] = useState({ likeCount: 0, likedByMe: false })
    const [pending, setPending] = useState(false)
    const [message, setMessage] = useState(null)

    useEffect(() => {
        let active = true
        api.getArticleLikes(articleSlug).then(
            (data) => {
                if (active) setLikes(data)
            },
            () => {},
        )
        return () => {
            active = false
        }
    }, [articleSlug, userId])

    const handleClick = async () => {
        if (!user) {
            setMessage({ type: 'login' })
            return
        }
        if (pending) return

        const previous = likes
        setMessage(null)
        setPending(true)
        setLikes({
            likedByMe: !previous.likedByMe,
            likeCount: Math.max(0, previous.likeCount + (previous.likedByMe ? -1 : 1)),
        })
        try {
            setLikes(await api.toggleArticleLike(articleSlug))
        } catch (error) {
            setLikes(previous)
            setMessage({ type: 'error', text: error.message || 'Không thể thích bài viết. Vui lòng thử lại.' })
        } finally {
            setPending(false)
        }
    }

    return (
        <div className="article-like">
            <button
                type="button"
                className={`article-like__button${likes.likedByMe ? ' is-active' : ''}`}
                aria-pressed={likes.likedByMe}
                onClick={handleClick}
            >
                <ThumbIcon filled={likes.likedByMe} size={18} />
                {likes.likedByMe ? 'Đã thích' : 'Thích bài viết'}
                <span className="article-like__count">{likes.likeCount}</span>
            </button>
            {message?.type === 'login' && (
                <p className="article-like__message" role="status">
                    <Link to="/dang-nhap" state={{ from: location.pathname }}>Đăng nhập</Link> để thích bài viết.
                </p>
            )}
            {message?.type === 'error' && (
                <p className="article-like__message" role="alert">{message.text}</p>
            )}
        </div>
    )
}