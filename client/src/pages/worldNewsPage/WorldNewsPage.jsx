import news from '../../data/vnexpress.json'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import './WorldNewsPage.css'

export default function WorldNewsPage() {
    useDocumentTitle('Tin từ VnExpress')

    return (
        <div className="world-news">
            <h1>Tin thế giới từ VnExpress</h1>
            {news.length === 0 && <p>Chưa có tin. Vui lòng quay lại sau.</p>}
            {news.map((n) => (
                <article key={n.link} className="world-news__item">
                    {n.image && <img src={n.image} alt="" loading="lazy" />}
                    <div>
                        <h2><a href={n.link} target="_blank" rel="noreferrer">{n.title}</a></h2>
                        <p>{n.summary}</p>
                        <small>
                            {n.date && `${new Date(n.date).toLocaleString('vi-VN')} · `}Nguồn: VnExpress
                        </small>
                    </div>
                </article>
            ))}
        </div>
    )
}
