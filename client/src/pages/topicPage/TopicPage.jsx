import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, useApi } from '../../api'
import ArticleCard from '../../components/article/ArticleCard'
import NotFoundPage from '../notFoundPage/NotFoundPage'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { slugify } from '../../utils/slugify'
import { useLanguage } from '../../i18n/context'
import '../educationPage/EducationPage.css'
import './TopicPage.css'

const STEP = 6

export default function TopicPage({ type }) {
    const { slug } = useParams()
    return <TopicContent key={`${type}:${slug}`} type={type} slug={slug} />
}

function TopicContent({ type, slug }) {
    const { t } = useLanguage()
    const [visible, setVisible] = useState(STEP)
    const { data, error, loading, refetch } = useApi(api.getArticles, { [type]: slug, limit: 1000 })
    const first = data?.items[0]
    const name = type === 'author'
        ? first?.author
        : first?.tags.find((tag) => slugify(tag) === slug)
    const label = t(type === 'author' ? 'Tác giả' : 'Chủ đề')
    useDocumentTitle(name)

    if (!loading && !error && !first) return <NotFoundPage />

    return (
        <div className="education-page">
            <div className="education-page__container">
                {loading && <p role="status">{t('Đang tải tin tức…')}</p>}
                {error && (
                    <div role="alert">
                        <p>{error.message}</p>
                        <button type="button" onClick={refetch}>{t('Thử lại')}</button>
                    </div>
                )}
                {data && (
                    <>
                        <div className="education-page__breadcrumb">
                            <Link to="/">{t('Trang chủ')}</Link>
                            <span>/</span>
                            <span>{name}</span>
                        </div>
                        <section className="education-page__heading">
                            <div>
                                <p className="education-page__eyebrow">{label}</p>
                                <h1>{type === 'tag' ? `#${name}` : name}</h1>
                                <p>{data.total} {t('bài viết')}</p>
                            </div>
                        </section>
                        <div className="article-list">
                            {data.items.slice(0, visible).map((article) => (
                                <ArticleCard article={article} key={article.slug} />
                            ))}
                        </div>
                        {visible < data.total && (
                            <button type="button" className="topic-more" onClick={() => setVisible((n) => n + STEP)}>
                                {t('Xem thêm')}
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}
