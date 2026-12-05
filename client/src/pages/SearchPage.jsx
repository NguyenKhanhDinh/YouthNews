import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import ArticleCard from '../components/article/ArticleCard'
import MagazineCard from '../components/magazine/MagazineCard'
import { api, useApi } from '../api'
import useDocumentTitle from '../hooks/useDocumentTitle'
import { addSearchHistory, clearSearchHistory, getSearchHistory } from '../utils/searchHistory'
import './educationPage/EducationPage.css'

export default function SearchPage() {
    const [searchParams, setSearchParams] = useSearchParams()
    const navigate = useNavigate()
    const query = searchParams.get('q')?.trim() ?? ''
    const sort = searchParams.get('sort') === 'views' ? 'views' : 'latest'

    const { data, loading, error, refetch } = useApi(api.searchArticles, { q: query, sort, limit: 100 })
    const results = data?.items ?? []

    // Magazine là phần phụ của kết quả: lỗi hoặc đang tải thì không chặn kết quả bài viết.
    const magazineState = useApi(api.searchMagazines, { q: query, limit: 4 })
    const magazines = magazineState.data?.items ?? []
    const magazineTotal = magazineState.data?.total ?? 0

    useDocumentTitle(query ? `Tìm kiếm: ${query}` : 'Tìm kiếm')

    const [historyVersion, setHistoryVersion] = useState(0)
    const history = useMemo(
        () => (query ? [] : getSearchHistory()),
        [query, historyVersion],
    )

    useEffect(() => {
        if (query) addSearchHistory(query)
    }, [query])

    const handleClearHistory = () => {
        clearSearchHistory()
        setHistoryVersion((version) => version + 1)
    }

    const handleSortChange = (e) => {
        const value = e.target.value
        setSearchParams(value === 'views' ? { q: query, sort: value } : { q: query })
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        const q = new FormData(e.currentTarget).get('q')?.toString().trim() ?? ''
        if (!q) return
        navigate(`/tim-kiem?q=${encodeURIComponent(q)}`)
    }

    return (
        <div className="education-page">
            <div className="education-page__container">
                <div className="education-page__breadcrumb">
                    <Link to="/">Trang chủ</Link>
                    <span>/</span>
                    <span>Tìm kiếm</span>
                </div>

                <section className="education-page__heading" aria-labelledby="search-title">
                    <div>
                        <p className="education-page__eyebrow">YouthNews · Tra cứu tin tức</p>
                        <h1 id="search-title">Kết quả tìm kiếm</h1>
                    </div>
                </section>

                <form className="search-page__form" onSubmit={handleSubmit} role="search">
                    <input
                        key={query}
                        type="search"
                        name="q"
                        defaultValue={query}
                        placeholder="Nhập từ khóa tìm kiếm..."
                        aria-label="Từ khóa tìm kiếm"
                    />
                    <button type="submit">Tìm kiếm</button>
                </form>

                {query && data && (
                    <p className="education-page__intro" aria-live="polite">
                        Từ khóa “{query}” · {data.total} kết quả
                        {magazineTotal > 0 && <> · {magazineTotal} bài Magazine</>}
                    </p>
                )}

                {query && !error && data?.total !== 0 && (
                    <div className="search-page__sort">
                        <label htmlFor="search-sort">Sắp xếp:</label>
                        <select id="search-sort" value={sort} onChange={handleSortChange}>
                            <option value="latest">Mới nhất</option>
                            <option value="views">Đọc nhiều nhất</option>
                        </select>
                    </div>
                )}

                {!query ? (
                    <div className="search-page__empty" role="status">
                        <p>Vui lòng nhập từ khóa vào ô tìm kiếm phía trên.</p>
                        <p className="search-page__hint">
                            Gợi ý: tuyển sinh, đại học, học bổng, kỳ thi...
                        </p>
                        {history.length > 0 && (
                            <div className="search-page__history">
                                <p className="search-page__history-title">Tìm kiếm gần đây</p>
                                <div className="search-page__history-list">
                                    {history.map((item) => (
                                        <Link
                                            className="search-page__chip"
                                            key={item}
                                            to={`/tim-kiem?q=${encodeURIComponent(item)}`}
                                        >
                                            {item}
                                        </Link>
                                    ))}
                                </div>
                                <button
                                    className="search-page__history-clear"
                                    type="button"
                                    onClick={handleClearHistory}
                                >
                                    Xóa lịch sử
                                </button>
                            </div>
                        )}
                    </div>
                ) : loading ? (
                    <div className="search-page__empty" role="status" aria-busy="true">
                        <p>Đang tìm kiếm…</p>
                    </div>
                ) : error ? (
                    <div className="search-page__empty" role="alert">
                        <p>{error.message || 'Đã có lỗi xảy ra.'}</p>
                        <button type="button" onClick={refetch}>Thử lại</button>
                    </div>
                ) : (
                    <>
                        {magazines.length > 0 && (
                            <section className="search-page__magazine" aria-labelledby="search-magazine-title">
                                <div className="education-section-heading">
                                    <h2 id="search-magazine-title">Magazine</h2>
                                    <Link to={`/magazine?q=${encodeURIComponent(query)}`}>
                                        Xem tất cả ({magazineTotal})
                                    </Link>
                                </div>
                                <div className="search-page__magazine-list">
                                    {magazines.map((m) => (
                                        <MagazineCard
                                            key={m.slug}
                                            item={m}
                                            variant="row"
                                            headingAs="h3"
                                            highlight={query}
                                        />
                                    ))}
                                </div>
                            </section>
                        )}

                        {results.length > 0 ? (
                            <>
                                {magazines.length > 0 && (
                                    <div className="education-section-heading">
                                        <h2>Bài viết</h2>
                                    </div>
                                )}
                                <div className="article-list">
                                    {results.map((article) => (
                                        <ArticleCard article={article} highlight={query} key={article.slug} />
                                    ))}
                                </div>
                            </>
                        ) : (
                            magazines.length === 0 && !magazineState.loading && (
                                <div className="search-page__empty" role="status">
                                    <p>Không tìm thấy bài viết phù hợp với từ khóa “{query}”.</p>
                                    <p className="search-page__hint">
                                        Thử từ khóa ngắn hơn hoặc kiểm tra chính tả.
                                    </p>
                                </div>
                            )
                        )}
                    </>
                )}
            </div>
        </div>
    )
}