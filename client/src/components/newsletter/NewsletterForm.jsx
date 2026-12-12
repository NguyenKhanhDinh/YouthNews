import { useId, useMemo, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCircleCheck } from '@fortawesome/free-solid-svg-icons'
import { api, NEWSLETTER_FREQUENCIES } from '../../api'
import { getDeviceSnapshot, subscribeToDeviceChanges } from '../../api/newsletterApi'
import { useAuth } from '../../auth/useAuth'
import { categories } from '../../data/categories'
import { useLanguage } from '../../i18n/context'
import './Newsletter.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function parseDevice(raw) {
    if (!raw) return null
    try {
        const value = JSON.parse(raw)
        return value && typeof value.email === 'string' ? value : null
    } catch {
        return null
    }
}

export default function NewsletterForm({ variant = 'full' }) {
    const { t } = useLanguage()
    const { user } = useAuth()
    const uid = useId()

    const raw = useSyncExternalStore(subscribeToDeviceChanges, getDeviceSnapshot, () => null)
    const current = useMemo(() => parseDevice(raw), [raw])

    const [values, setValues] = useState(() => ({
        email: user?.email ?? '',
        frequency: 'daily',
        topics: [],
    }))
    const [fieldError, setFieldError] = useState('')
    const [message, setMessage] = useState(null) // { type: 'ok' | 'error', text }
    const [sending, setSending] = useState(false)

    const full = variant === 'full'
    const emailId = `${uid}-email`
    const errorId = `${uid}-error`

    const validate = () => {
        const email = values.email.trim()
        if (!email) return t('Vui lòng nhập email.')
        if (!EMAIL_RE.test(email)) return t('Email chưa đúng định dạng.')
        return ''
    }

    const toggleTopic = (slug) =>
        setValues((v) => ({
            ...v,
            topics: v.topics.includes(slug) ? v.topics.filter((s) => s !== slug) : [...v.topics, slug],
        }))

    const onSubmit = async (e) => {
        e.preventDefault()
        if (sending) return
        const error = validate()
        setFieldError(error)
        setMessage(null)
        if (error) return

        setSending(true)
        try {
            const result = await api.subscribeNewsletter(values)
            setMessage({
                type: 'ok',
                text: `${t('Đăng ký thành công! Chúng tôi sẽ gửi bản tin tới')} ${result.email}.`,
            })
        } catch (err) {
            setMessage({
                type: 'error',
                text: err.status === 409
                    ? t('Email này đã đăng ký nhận bản tin.')
                    : t('Chưa đăng ký được, vui lòng thử lại.'),
            })
        } finally {
            setSending(false)
        }
    }

    const onUnsubscribe = async () => {
        if (sending || !current) return
        setSending(true)
        setMessage(null)
        try {
            await api.unsubscribeNewsletter({ email: current.email })
            setMessage({ type: 'ok', text: t('Đã hủy đăng ký nhận bản tin.') })
        } catch {
            setMessage({ type: 'error', text: t('Chưa hủy được, vui lòng thử lại.') })
        } finally {
            setSending(false)
        }
    }

    const frequencyLabel = (value) =>
        t(NEWSLETTER_FREQUENCIES.find((f) => f.value === value)?.label ?? '')
    const topicsLabel = (topics) =>
        topics?.length
            ? topics.map((slug) => t(categories.find((c) => c.slug === slug)?.name ?? slug)).join(', ')
            : t('Tất cả chuyên mục')

    return (
        <div className={`newsletter newsletter--${variant}`}>
            {current ? (
                <div className="newsletter__subscribed">
                    <p className="newsletter__done">
                        <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />
                        {t('Bạn đã đăng ký nhận bản tin')}
                    </p>
                    <p className="newsletter__meta">
                        {current.email} · {frequencyLabel(current.frequency)} · {topicsLabel(current.topics)}
                    </p>
                    <button
                        type="button"
                        className="newsletter__link-button"
                        onClick={onUnsubscribe}
                        disabled={sending}
                    >
                        {sending ? t('Đang xử lý…') : t('Hủy đăng ký')}
                    </button>
                </div>
            ) : (
                <form className="newsletter__form" onSubmit={onSubmit} noValidate>
                    <div className="newsletter__row">
                        <label className="newsletter__sr" htmlFor={emailId}>{t('Email')}</label>
                        <input
                            id={emailId}
                            className="newsletter__input"
                            type="email"
                            name="email"
                            autoComplete="email"
                            placeholder={t('Nhập email của bạn')}
                            value={values.email}
                            onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
                            aria-invalid={Boolean(fieldError)}
                            aria-describedby={fieldError ? errorId : undefined}
                        />
                        <button type="submit" className="newsletter__submit" disabled={sending}>
                            {sending ? t('Đang gửi…') : t('Đăng ký')}
                        </button>
                    </div>
                    {fieldError && <p className="newsletter__error" id={errorId}>{fieldError}</p>}

                    {full && (
                        <>
                            <fieldset className="newsletter__group">
                                <legend>{t('Tần suất nhận tin')}</legend>
                                <div className="newsletter__options">
                                    {NEWSLETTER_FREQUENCIES.map((f) => (
                                        <label className="newsletter__choice" key={f.value}>
                                            <input
                                                type="radio"
                                                name={`${uid}-frequency`}
                                                value={f.value}
                                                checked={values.frequency === f.value}
                                                onChange={() => setValues((v) => ({ ...v, frequency: f.value }))}
                                            />
                                            <span>{t(f.label)}</span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>

                            <fieldset className="newsletter__group">
                                <legend>{t('Chuyên mục quan tâm')}</legend>
                                <p className="newsletter__hint">{t('Không chọn nghĩa là nhận tất cả chuyên mục.')}</p>
                                <div className="newsletter__options">
                                    {categories.map((c) => (
                                        <label className="newsletter__choice newsletter__choice--chip" key={c.slug}>
                                            <input
                                                type="checkbox"
                                                checked={values.topics.includes(c.slug)}
                                                onChange={() => toggleTopic(c.slug)}
                                            />
                                            <span>{t(c.name)}</span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        </>
                    )}

                    <p className="newsletter__consent">
                        {t('Bằng việc đăng ký, bạn đồng ý với')}{' '}
                        <Link to="/bao-mat">{t('Chính sách bảo mật')}</Link>.
                    </p>
                </form>
            )}

            <div aria-live="polite">
                {message && (
                    <p className={`newsletter__message newsletter__message--${message.type}`}>
                        {message.text}
                    </p>
                )}
            </div>
        </div>
    )
}
