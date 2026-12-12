import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, useApi } from '../api'
import useDocumentTitle from '../hooks/useDocumentTitle'
import { useLanguage } from '../i18n/context'
import './AuthorsPage.css'

export default function AuthorsPage() {
    const { t } = useLanguage()
    const [query, setQuery] = useState('')
    const { data: authors = [], loading, error, refetch } = useApi(api.getAuthors)
    const filteredAuthors = useMemo(() => {
        const keyword = query.trim().toLocaleLowerCase('vi')
        if (!keyword) return authors
        return authors.filter((author) => author.name.toLocaleLowerCase('vi').includes(keyword))
    }, [authors, query])

    useDocumentTitle(t('Tất cả tác giả'))

    return (
        <div className="authors-page">
            <div className="authors-page__container">
                <nav className="authors-page__breadcrumb" aria-label={t('Đường dẫn')}>
                    <Link to="/">{t('Trang chủ')}</Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">{t('Tác giả')}</span>
                </nav>

                <header className="authors-page__heading">
                    <p className="authors-page__eyebrow">{t('YouthNews · Đội ngũ nội dung')}</p>
                    <h1>{t('Tất cả tác giả')}</h1>
                    <p>{t('Khám phá các tác giả và những bài viết mới nhất của họ.')}</p>
                </header>

                <label className="authors-page__search">
                    <span>{t('Tìm tác giả')}</span>
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={t('Nhập tên tác giả...')}
                    />
                </label>

                {loading && <p className="authors-page__state" role="status">{t('Đang tải danh sách tác giả…')}</p>}
                {error && (
                    <div className="authors-page__state authors-page__state--error" role="alert">
                        <p>{error.message || t('Không thể tải danh sách tác giả.')}</p>
                        <button type="button" onClick={refetch}>{t('Thử lại')}</button>
                    </div>
                )}
                {!loading && !error && filteredAuthors.length === 0 && (
                    <p className="authors-page__state" role="status">
                        {query ? t('Không tìm thấy tác giả phù hợp.') : t('Chưa có tác giả nào.')}
                    </p>
                )}
                {!loading && !error && filteredAuthors.length > 0 && (
                    <>
                        <p className="authors-page__count" aria-live="polite">
                            {filteredAuthors.length} {t('tác giả')}
                        </p>
                        <ul className="authors-page__list">
                            {filteredAuthors.map((author) => (
                                <li className="authors-page__card" key={author.slug}>
                                    <Link
                                        className="authors-page__avatar"
                                        to={`/tac-gia/${author.slug}`}
                                        aria-label={`${t('Xem tác giả')} ${author.name}`}
                                    >
                                        {author.name.trim().charAt(0).toLocaleUpperCase('vi')}
                                    </Link>
                                    <div className="authors-page__details">
                                        <h2>
                                            <Link to={`/tac-gia/${author.slug}`}>{author.name}</Link>
                                        </h2>
                                        <p>{author.articleCount} {t('bài viết')}</p>
                                        <Link
                                            className="authors-page__latest"
                                            to={`/bai-viet/${author.latestArticle.slug}`}
                                        >
                                            <span>{t('Bài mới nhất')}:</span> {author.latestArticle.title}
                                        </Link>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
        </div>
    )
}
