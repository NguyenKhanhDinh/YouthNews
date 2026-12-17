import {Fragment, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, useApi } from '../../api'
import { useAuth } from '../../auth/useAuth'
import { categories } from '../../data/categories'
import { slugify } from '../../utils/slugify'
import ArticleCard from '../../components/article/ArticleCard'
import AdSlot from '../../components/ads/AdSlot'
import ArticleLikeButton from '../../components/comments/ArticleLikeButton'
import CommentSection from '../../components/comments/CommentSection'
import {
    isArticleSaved,
    SAVED_ARTICLES_STORAGE_KEY,
    subscribeToSavedArticles,
    toggleSavedArticle,
} from '../../utils/bookmarks'
import { recordArticleRead } from '../../utils/readingHistory'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import './ArticleDetailPage.css'
import { useLanguage } from '../../i18n/context'

export default function ArticleDetailPage() {
    const { slug } = useParams()
    return <ArticleDetailContent key={slug} slug={slug} />
}

function readBookmarkState(slug) {
    try {
        return { isSaved: isArticleSaved(slug), error: null }
    } catch (error) {
        return { isSaved: false, error }
    }
}

function ArticleDetailContent({ slug }) {
    const { t } = useLanguage()
    const articleState = useApi(api.getArticleBySlug, slug)
    const relatedState = useApi(api.getRelatedArticles, slug)
    const article = articleState.data
    const { user } = useAuth()
    const userId = user?.id ?? null
    const readSlug = article?.slug
    const relatedArticles = relatedState.data ?? []
    const [progress, setProgress] = useState(0)
    const [activeId, setActiveId] = useState(null)
    const [shareMessage, setShareMessage] = useState('')
    const [bookmarkState, setBookmarkState] = useState(() => readBookmarkState(slug))
    const [bookmarkUserId, setBookmarkUserId] = useState(userId)
    if (bookmarkUserId !== userId) {
        setBookmarkUserId(userId)
        setBookmarkState(readBookmarkState(slug))
    }
    const { isSaved, error: bookmarkError } = bookmarkState

    useEffect(() => subscribeToSavedArticles(({ slugs, error }) => {
        setBookmarkState({
            isSaved: slugs.includes(slug),
            error,
        })
    }), [slug])

    useEffect(() => {
        const syncSavedArticle = (event) => {
            if (event.key !== SAVED_ARTICLES_STORAGE_KEY && event.key !== null) return

            try {
                setBookmarkState({ isSaved: isArticleSaved(slug), error: null })
            } catch (error) {
                setBookmarkState((current) => ({ ...current, error }))
            }
        }

        window.addEventListener('storage', syncSavedArticle)
        return () => window.removeEventListener('storage', syncSavedArticle)
    }, [slug])

    useEffect(() => {
        const body = document.querySelector('.article-detail__body')
        const headings = body ? [...body.querySelectorAll('h2[id]')] : []

        const handleScroll = () => {
            let percent
            if (body) {
                const rect = body.getBoundingClientRect()
                const readLine = window.innerHeight * 0.3
                percent = Math.min(Math.max(((readLine - rect.top) / rect.height) * 100, 0), 100)
            } else {
                const docHeight = document.documentElement.scrollHeight - window.innerHeight
                percent = docHeight > 0 ? Math.min((window.scrollY / docHeight) * 100, 100) : 0
            }
            setProgress(percent)

            let current = null
            for (const heading of headings) {
                if (heading.getBoundingClientRect().top <= 160) current = heading.id
            }
            setActiveId(current)
        }

        window.addEventListener('scroll', handleScroll, { passive: true })
        handleScroll()

        return () => window.removeEventListener('scroll', handleScroll)
    }, [readSlug])

    useEffect(() => {
        if (userId !== null && readSlug) recordArticleRead(userId, readSlug)
    }, [userId, readSlug])

    useDocumentTitle(article?.title)

    if (articleState.loading) {
        return (
            <section className="article-detail article-detail--not-found">
                <p role="status" aria-busy="true">Đang tải bài viết…</p>
            </section>
        )
    }

    if (articleState.error && articleState.error.status !== 404) {
        return (
            <section className="article-detail article-detail--not-found">
                <h1>Không thể tải bài viết</h1>
                <p role="alert">{articleState.error.message || 'Đã có lỗi xảy ra.'}</p>
                <button type="button" onClick={articleState.refetch}>Thử lại</button>
            </section>
        )
    }

    if (!article) {
        return (
            <section className="article-detail article-detail--not-found">
                <h1>Không tìm thấy bài viết</h1>
                <p>Bài viết có thể đã được gỡ hoặc đường dẫn không chính xác.</p>
                <Link to="/">Quay về trang chủ</Link>
            </section>
        )
    }

    const category = categories.find((item) => item.slug === article.categorySlug)
    const categoryName = category?.name ?? article.category
    const categoryPath = `/chuyen-muc/${article.categorySlug}`
    const tags = [...new Set(article.tags ?? [])]

    const handleToggleSaved = () => {
        try {
            setBookmarkState({ isSaved: toggleSavedArticle(article.slug), error: null })
        } catch (error) {
            setBookmarkState((current) => ({ ...current, error }))
        }
    }

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href)
            setShareMessage('Đã sao chép liên kết bài viết.')
        } catch {
            setShareMessage('Không thể sao chép tự động. Hãy sao chép đường dẫn trên thanh địa chỉ.')
        }
    }

    const handleJumpToSection = (event, id) => {
        event.preventDefault()
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }

    let paragraphCount = 0
    let sectionCount = 0
    const blocks = article.content.map((text) => {
        if (text.startsWith('## ')) {
            sectionCount += 1
            return { type: 'heading', id: `muc-${sectionCount}`, text: text.slice(3) }
        }
        paragraphCount += 1
        return { type: 'paragraph', text, number: paragraphCount }
    })
    const sections = blocks.filter((block) => block.type === 'heading')

    const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        window.location.href,
    )}`

    return (
        <article className="article-detail">
            <div
                className="article-detail__progress"
                style={{ width: `${progress}%` }}
                aria-hidden="true"
            />
            <div className="article-detail__container">
                <nav className="article-detail__breadcrumb" aria-label="Đường dẫn">
                    <Link to="/">Trang chủ</Link>
                    <span aria-hidden="true">/</span>
                    <Link to={categoryPath}>{categoryName}</Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">{article.title}</span>
                </nav>

                <header className="article-detail__header">
                    <Link className="article-detail__category" to={categoryPath}>{categoryName}</Link>
                    <h1>{article.title}</h1>
                    <p className="article-detail__summary">{article.summary}</p>
                    <div className="article-detail__meta">
                        <Link to={`/tac-gia/${slugify(article.author)}`}>{article.author}</Link>
                        <time>{article.date}</time>
                        <span>{article.readTime}</span>
                        <span>{article.views.toLocaleString('vi-VN')} {t('lượt xem')}</span>
                    </div>
                    <button
                        className={`article-detail__save${isSaved ? ' is-saved' : ''}`}
                        type="button"
                        onClick={handleToggleSaved}
                        aria-pressed={isSaved}
                    >
                        <svg viewBox="0 0 24 24" width="18" height="18" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4z" />
                        </svg>
                        {isSaved ? 'Đã lưu' : 'Lưu tin'}
                    </button>
                    {bookmarkError && (
                        <p className="article-detail__bookmark-error" role="alert">
                            {bookmarkError.message}
                        </p>
                    )}
                </header>

                <figure className="article-detail__cover">
                    <img src={article.image} alt={article.imageAlt} />
                    <figcaption>{article.imageAlt}</figcaption>
                </figure>

                <div className="article-detail__layout">
                    <div className="article-detail__body">
                        {sections.length > 1 && (
                            <nav className="article-detail__toc" aria-label="Mục lục bài viết">
                                <p className="article-detail__toc-title">Nội dung chính</p>
                                <ol>
                                    {sections.map((section) => (
                                        <li key={section.id}>
                                            <a
                                                href={`#${section.id}`}
                                                className={activeId === section.id ? 'is-active' : ''}
                                                aria-current={activeId === section.id ? 'location' : undefined}
                                                onClick={(event) => handleJumpToSection(event, section.id)}
                                            >
                                                {section.text}
                                            </a>
                                        </li>
                                    ))}
                                </ol>
                            </nav>
                        )}
                        {blocks.map((block, index) => (
                            block.type === 'heading' ? (
                                <h2 key={`${article.slug}-${index}`} id={block.id}>{block.text}</h2>
                            ) : (
                                <Fragment key={`${article.slug}-${index}`}>
                                    <p>{block.text}</p>
                                    {block.number === 2 && paragraphCount > 3 && <AdSlot slot="leaderboard" index={2} />}
                                </Fragment>
                            )
                        ))}
                        {article.sourceUrl && (
                            <aside className="article-detail__source" aria-label="Nguồn bài viết">
                                <p>
                                    <strong>{article.attribution ?? `Theo ${article.source}`}</strong>
                                    {article.contentType === 'summary' ? '. Đây là phần tóm tắt, ' : ' · '}
                                    <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer">
                                        {article.contentType === 'summary'
                                            ? `đọc toàn bộ bài viết tại ${article.source}`
                                            : 'Xem bài gốc'}
                                    </a>
                                </p>
                            </aside>
                        )}
                        {tags.length > 0 && (
                            <nav className="article-detail__tags" aria-label="Chủ đề bài viết">
                                <span className="article-detail__tags-label">Chủ đề:</span>
                                {tags.map((tag) => (
                                    <Link
                                        className="article-detail__tag"
                                        key={tag}
                                        to={tag === article.category
                                            ? `${categoryPath}/${slugify(tag)}`
                                            : categoryPath}
                                    >
                                        {tag}
                                    </Link>
                                ))}
                            </nav>
                        )}
                        <ArticleLikeButton articleSlug={article.slug} />
                    </div>

                    <div className="article-detail__share" role="group" aria-label="Chia sẻ bài viết">
                        <span className="article-detail__share-label">Chia sẻ bài viết</span>
                        <button type="button" onClick={handleCopyLink}>
                            Sao chép liên kết
                        </button>
                        <a href={facebookShareUrl} target="_blank" rel="noreferrer">
                            Chia sẻ Facebook
                        </a>
                        {shareMessage && (
                            <span className="article-detail__share-message" role="status">
                                {shareMessage}
                            </span>
                        )}
                    </div>

                    {relatedArticles.length > 0 && (
                        <aside className="article-detail__related" aria-labelledby="related-title">
                            <h2 id="related-title">Bài viết liên quan</h2>
                            <div className="article-detail__related-list">
                                {relatedArticles.map((relatedArticle) => (
                                    <ArticleCard
                                        key={relatedArticle.slug}
                                        article={relatedArticle}
                                    />
                                ))}
                            </div>
                        </aside>
                    )}
                </div>

                <CommentSection articleSlug={article.slug} />

                <Link className="article-detail__back" to={categoryPath}>
                    ← Xem thêm tin {categoryName}
                </Link>
            </div>
        </article>
    )
}