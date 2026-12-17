import { Link, useLocation } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
    faFacebookF,
    faYoutube,
    faTiktok,
    faInstagram,
} from '@fortawesome/free-brands-svg-icons'
import {
    faEnvelope,
    faPhone,
    faLocationDot,
    faArrowUp,
} from '@fortawesome/free-solid-svg-icons'
import { categories } from '../../data/categories'
import Logo from '../Logo'
import NewsletterForm from '../newsletter/NewsletterForm'
import { useLanguage } from '../../i18n/context'
import { scrollToTop } from '../../utils/scroll'
import './Footer.css'

const socials = [
    { name: 'Facebook', icon: faFacebookF, href: 'https://facebook.com' },
    { name: 'YouTube', icon: faYoutube, href: 'https://youtube.com' },
    { name: 'TikTok', icon: faTiktok, href: 'https://tiktok.com' },
    { name: 'Instagram', icon: faInstagram, href: 'https://instagram.com' },
]

const aboutLinks = [
    { to: '/gioi-thieu', label: 'Giới thiệu' },
    { to: '/tac-gia', label: 'Tác giả' },
    { to: '/lien-he', label: 'Liên hệ' },
    { to: '/ban-tin', label: 'Đăng ký bản tin' },
    { to: '/tin-vnexpress', label: 'Tin từ VnExpress' },
    { to: '/quang-cao', label: 'Quảng cáo' },
    { to: '/tuyen-dung', label: 'Tuyển dụng' },
    { to: '/dieu-khoan', label: 'Điều khoản sử dụng' },
    { to: '/bao-mat', label: 'Chính sách bảo mật' },
]

export default function Footer() {
    const { t } = useLanguage()
    const year = new Date().getFullYear()
    const { pathname } = useLocation()
    const showNewsletter = pathname !== '/ban-tin' // trang này đã có form riêng

    return (
        <footer className="footer">
            {showNewsletter && (
                <section className="footer__newsletter" aria-labelledby="footer-newsletter-title">
                    <div className="footer__container footer__newsletter-inner">
                        <div>
                            <h2 id="footer-newsletter-title" className="footer__newsletter-title">
                                {t('Nhận bản tin YouthNews')}
                            </h2>
                            <p className="footer__newsletter-text">
                                {t('Tin nổi bật trong ngày gửi thẳng vào hộp thư của bạn.')}
                            </p>
                        </div>
                        <NewsletterForm variant="inline" />
                    </div>
                </section>
            )}
            <div className="footer__container footer__top">
                <div className="footer__about">
                    <Link to="/" className="footer__logo" aria-label={t('YouthNews - Trang chủ')}>
                        <Logo />
                    </Link>
                    <p>{t('Trang tin điện tử dành cho giới trẻ: cập nhật nhanh, thông tin chính xác về giáo dục, công nghệ, đời sống và nhiều lĩnh vực khác.')}</p>
                    <ul className="footer__social">
                        {socials.map((s) => (
                            <li key={s.name}>
                                <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name}>
                                    <FontAwesomeIcon icon={s.icon} />
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>

                <nav aria-label={t('Chuyên mục')}>
                    <h3 className="footer__title">{t('Chuyên mục')}</h3>
                    <ul className="footer__links footer__links--two-col">
                        {categories.map((c) => (
                            <li key={c.slug}>
                                <Link to={`/chuyen-muc/${c.slug}`}>{t(c.name)}</Link>
                            </li>
                        ))}
                        <li>
                            <Link to="/video">Video</Link>
                        </li>
                        <li>
                            <Link to="/podcast">Podcast</Link>
                        </li>
                        <li>
                            <Link to="/magazine">Magazine</Link>
                        </li>
                    </ul>
                </nav>

                <nav aria-label={t('Về YouthNews')}>
                    <h3 className="footer__title">{t('Về YouthNews')}</h3>
                    <ul className="footer__links">
                        {aboutLinks.map((l) => (
                            <li key={l.to}>
                                <Link to={l.to}>{t(l.label)}</Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div>
                    <h3 className="footer__title">{t('Liên hệ')}</h3>
                    <ul className="footer__contact">
                        <li>
                            <FontAwesomeIcon icon={faLocationDot} />
                            <span>123 Đường Mẫu, Quận 1, TP. Hồ Chí Minh</span>
                        </li>
                        <li>
                            <FontAwesomeIcon icon={faPhone} />
                            <a href="tel:0900000000">0900 000 000</a>
                        </li>
                        <li>
                            <FontAwesomeIcon icon={faEnvelope} />
                            <a href="mailto:contact@youthnews.vn">contact@youthnews.vn</a>
                        </li>
                    </ul>
                </div>
            </div>

            <div className="footer__bottom">
                <div className="footer__container footer__bottom-inner">
                    <p>© {year} YouthNews. {t('Dự án học tập, thông tin chỉ mang tính minh họa.')} <a href="https://open-meteo.com" target="_blank" rel="noreferrer">Weather data by Open-Meteo.com</a></p>
                    <button
                        type="button"
                        className="footer__totop"
                        onClick={scrollToTop}
                    >
                        {t('Lên đầu trang')} <FontAwesomeIcon icon={faArrowUp} />
                    </button>
                </div>
            </div>
        </footer>
    )
}