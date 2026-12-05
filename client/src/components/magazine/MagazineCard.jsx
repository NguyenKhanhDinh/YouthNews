import { Link } from 'react-router-dom'
import Highlight from '../highlight/Highlight'
import './MagazineCard.css'

export default function MagazineCard({ item, variant = 'default', headingAs: Heading = 'h2', highlight = '' }) {
    const featured = variant === 'featured'
    const url = `/magazine/${item.slug}`
    return (
        <article className={`mag-card${variant === 'default' ? '' : ` mag-card--${variant}`}`}>
            <Link to={url} className="mag-card__img" aria-label={`Đọc: ${item.title}`}>
                <img src={item.cover} alt="" loading={featured ? 'eager' : 'lazy'} />
            </Link>
            <div className="mag-card__body">
                <span className="education-label">{item.category}</span>
                <Heading className="mag-card__title">
                    <Link to={url}>
                        <Highlight text={item.title} keyword={highlight} />
                    </Link>
                </Heading>
                <p className="mag-card__deck">
                    <Highlight text={item.deck} keyword={highlight} />
                </p>
                <p className="mag-card__meta">{item.date} · {item.readTime} phút đọc</p>
            </div>
        </article>
    )
}
