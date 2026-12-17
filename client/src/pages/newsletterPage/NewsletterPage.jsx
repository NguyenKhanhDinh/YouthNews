import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCircleXmark, faNewspaper, faSliders } from '@fortawesome/free-solid-svg-icons'
import NewsletterForm from '../../components/newsletter/NewsletterForm'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import { useLanguage } from '../../i18n/context'
import '../educationPage/EducationPage.css'
import '../infoPage/InfoPage.css'
import './NewsletterPage.css'

const benefits = [
    {
        icon: faNewspaper,
        title: 'Tin nổi bật, gọn trong vài phút',
        text: 'Những bài đáng đọc nhất về giáo dục, công nghệ, đời sống… được chọn lọc cho bạn.',
    },
    {
        icon: faSliders,
        title: 'Tự chọn tần suất và chuyên mục',
        text: 'Nhận hằng ngày hoặc hằng tuần, chỉ với những chủ đề bạn quan tâm.',
    },
    {
        icon: faCircleXmark,
        title: 'Hủy đăng ký bất cứ lúc nào',
        text: 'Không spam, không chia sẻ email của bạn cho bên thứ ba.',
    },
]

export default function NewsletterPage() {
    const { t } = useLanguage()
    useDocumentTitle(t('Đăng ký nhận bản tin'))

    return (
        <div className="education-page">
            <div className="education-page__container">
                <div className="education-page__breadcrumb">
                    <Link to="/">{t('Trang chủ')}</Link>
                    <span>/</span>
                    <span>{t('Bản tin')}</span>
                </div>

                <article className="info-page newsletter-page">
                    <p className="education-page__eyebrow">{t('Bản tin YouthNews')}</p>
                    <h1>{t('Đăng ký nhận bản tin')}</h1>
                    <p className="info-page__intro">
                        {t('Nhận những tin đáng chú ý nhất của YouthNews thẳng vào hộp thư của bạn.')}
                    </p>

                    <div className="newsletter-page__layout">
                        <section className="newsletter-page__card" aria-label={t('Đăng ký nhận bản tin')}>
                            <NewsletterForm variant="full" />
                        </section>

                        <ul className="newsletter-page__benefits">
                            {benefits.map((b) => (
                                <li key={b.title}>
                                    <FontAwesomeIcon icon={b.icon} aria-hidden="true" />
                                    <div>
                                        <h2>{t(b.title)}</h2>
                                        <p>{t(b.text)}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </article>
            </div>
        </div>
    )
}
