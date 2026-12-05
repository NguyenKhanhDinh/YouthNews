import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, useApi } from '../../api'
import MagazineCard from '../../components/magazine/MagazineCard'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import '../educationPage/EducationPage.css'
import '../HomePage/HomePage.css'
import './MagazinePage.css'

function SearchForm({ initialValue, onSubmit }) {
    const [value, setValue] = useState(initialValue)
    return (
        <form
            className="mag-search"
            role="search"
            onSubmit={(e) => {
                e.preventDefault()
                onSubmit(value.trim())
            }}
        >
            <input
                type="search"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Tìm trong Magazine…"
                aria-label="Tìm trong Magazine"
            />
            <button type="submit">Tìm</button>
        </form>
    )
}

export default function MagazinePage() {
    const [params, setParams] = useSearchParams()
    const q = params.get('q')?.trim() ?? ''
    const category = params.get('chuyen-muc') || undefined

    const categoriesState = useApi(api.getMagazineCategories)
    const { data, loading, error, refetch } = useApi(api.getMagazines, { q, category })
    const categories = categoriesState.data ?? []
    const activeCategory = categories.find((c) => c.slug === category)

    useDocumentTitle('Magazine')

    const update = (next) => {
        const nextParams = {}
        if (next.q) nextParams.q = next.q
        if (next.category) nextParams['chuyen-muc'] = next.category
        setParams(nextParams)
    }

    const filtered = Boolean(q || category)
    const items = data?.items ?? []
    // Có từ khóa thì xếp phẳng theo lưới; không thì bài mới nhất làm bài nổi bật.
    const showFeatured = !q && items.length > 0

    return (
        <div className="education-page">
            <div className="education-page__container">
                <div className="education-page__breadcrumb">
                    <Link to="/">Trang chủ</Link>
                    <span>/</span>
                    <span>Magazine</span>
                </div>

                <h1 className="mag-page__title">Magazine</h1>
                <p className="mag-page__lead">Những câu chuyện dài hơi, đọc chậm và đọc sâu.</p>

                {/* key={q}: ô tìm tự đồng bộ khi URL đổi (nút Back, xóa bộ lọc...) */}
                <SearchForm key={q} initialValue={q} onSubmit={(value) => update({ q: value, category })} />

                {categories.length > 0 && (
                    <div className="mag-filters" role="group" aria-label="Lọc theo chuyên mục">
                        <button type="button" aria-pressed={!category} onClick={() => update({ q })}>
                            Tất cả
                        </button>
                        {categories.map((c) => (
                            <button
                                key={c.slug}
                                type="button"
                                aria-pressed={category === c.slug}
                                onClick={() => update({ q, category: c.slug })}
                            >
                                {c.name} ({c.count})
                            </button>
                        ))}
                    </div>
                )}

                {error && (
                    <div className="home-error" role="alert">
                        <p>{error.message || 'Không tải được danh sách bài.'}</p>
                        <button type="button" onClick={refetch}>Thử lại</button>
                    </div>
                )}

                {loading && <p role="status" aria-busy="true">Đang tải…</p>}

                {data && (
                    <>
                        {filtered && (
                            <p className="mag-page__summary" role="status">
                                <span>
                                    {data.total} bài
                                    {q && <> cho từ khóa “{q}”</>}
                                    {activeCategory && <> trong chuyên mục {activeCategory.name}</>}
                                </span>
                                <button type="button" className="mag-page__clear" onClick={() => update({})}>
                                    Xóa bộ lọc
                                </button>
                            </p>
                        )}

                        {items.length === 0 ? (
                            <p className="mag-page__empty" role="status">
                                Không có bài Magazine phù hợp. Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc.
                            </p>
                        ) : (
                            <>
                                {showFeatured && <MagazineCard item={items[0]} variant="featured" />}
                                {(showFeatured ? items.length > 1 : true) && (
                                    <div className={`mag-page__grid${showFeatured ? '' : ' mag-page__grid--first'}`}>
                                        {(showFeatured ? items.slice(1) : items).map((m) => (
                                            <MagazineCard key={m.slug} item={m} highlight={q} />
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}
