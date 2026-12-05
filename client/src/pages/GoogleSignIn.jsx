import { useEffect, useRef, useState } from 'react'
import { GOOGLE_ACCOUNTS } from '../api/authApi'
import { useAuth } from '../auth/useAuth'
import { GoogleIcon, SocialLogin } from './authShared'
import { EMAIL_RE } from './authUtils'

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

function GoogleAccountDialog({ onClose, onPick, submitting, error }) {
    const dialogRef = useRef(null)
    const [custom, setCustom] = useState(false)
    const [values, setValues] = useState({ name: '', email: '' })
    const [touched, setTouched] = useState(false)

    const emailError = !values.email.trim()
        ? 'Vui lòng nhập email'
        : !EMAIL_RE.test(values.email.trim())
            ? 'Email không đúng định dạng'
            : ''

    useEffect(() => {
        const previous = document.activeElement
        dialogRef.current?.querySelector(FOCUSABLE)?.focus()
        return () => previous?.focus?.()
    }, [])

    useEffect(() => {
        if (custom) dialogRef.current?.querySelector('input')?.focus()
    }, [custom])

    useEffect(() => {
        const prev = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.body.style.overflow = prev
        }
    }, [])

    const handleKeyDown = (e) => {
        if (e.key === 'Escape' && !submitting) {
            onClose()
            return
        }
        if (e.key !== 'Tab') return
        const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
        if (items.length === 0) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault()
            last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault()
            first.focus()
        }
    }

    const handleCustomSubmit = (e) => {
        e.preventDefault()
        setTouched(true)
        if (emailError) {
            dialogRef.current?.querySelector('input[name="email"]')?.focus()
            return
        }
        onPick({ name: values.name, email: values.email })
    }

    return (
        <div
            className="gsi__backdrop"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !submitting) onClose()
            }}
        >
            <div
                ref={dialogRef}
                className="gsi"
                role="dialog"
                aria-modal="true"
                aria-labelledby="gsi-title"
                onKeyDown={handleKeyDown}
            >
                <div className="gsi__head">
                    <span className="gsi__logo"><GoogleIcon /></span>
                    <h2 id="gsi-title">Đăng nhập bằng Google</h2>
                    <p>Chọn tài khoản để tiếp tục tới YouthNews</p>
                </div>

                {error && <div className="auth__alert" role="alert">{error}</div>}

                {custom ? (
                    <form className="gsi__form" onSubmit={handleCustomSubmit} noValidate>
                        <label htmlFor="gsi-name">Họ và tên (không bắt buộc)</label>
                        <input
                            id="gsi-name"
                            name="name"
                            type="text"
                            autoComplete="name"
                            value={values.name}
                            onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
                        />
                        <label htmlFor="gsi-email">Email Google</label>
                        <input
                            id="gsi-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            placeholder="ten@gmail.com"
                            value={values.email}
                            onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
                            onBlur={() => setTouched(true)}
                            aria-invalid={Boolean(touched && emailError)}
                            aria-describedby={touched && emailError ? 'gsi-email-error' : undefined}
                        />
                        <p id="gsi-email-error" className="field__error" aria-live="polite">
                            {touched ? emailError : ''}
                        </p>
                        <div className="gsi__actions">
                            <button type="button" className="auth__textbtn" onClick={() => setCustom(false)} disabled={submitting}>
                                Quay lại
                            </button>
                            <button type="submit" className="gsi__primary" disabled={submitting}>
                                {submitting && <span className="auth__spinner" aria-hidden="true" />}
                                {submitting ? 'Đang đăng nhập...' : 'Tiếp tục'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <>
                        <ul className="gsi__list">
                            {GOOGLE_ACCOUNTS.map((acc) => (
                                <li key={acc.email}>
                                    <button type="button" onClick={() => onPick(acc)} disabled={submitting}>
                                        <span className="gsi__avatar" aria-hidden="true">
                                            {acc.name.trim().split(/\s+/).pop().charAt(0).toUpperCase()}
                                        </span>
                                        <span className="gsi__who">
                                            <strong>{acc.name}</strong>
                                            <small>{acc.email}</small>
                                        </span>
                                    </button>
                                </li>
                            ))}
                            <li>
                                <button type="button" onClick={() => setCustom(true)} disabled={submitting}>
                                    <span className="gsi__avatar gsi__avatar--plus" aria-hidden="true">+</span>
                                    <span className="gsi__who"><strong>Dùng tài khoản khác</strong></span>
                                </button>
                            </li>
                        </ul>
                        {submitting && (
                            <p className="gsi__loading" role="status">
                                <span className="auth__spinner" aria-hidden="true" /> Đang đăng nhập...
                            </p>
                        )}
                        <div className="gsi__actions">
                            <button type="button" className="auth__textbtn" onClick={onClose} disabled={submitting}>
                                Hủy
                            </button>
                        </div>
                    </>
                )}

                <p className="gsi__note">Đây là cửa sổ Google giả lập dùng cho bản demo, không gửi dữ liệu tới Google.</p>
            </div>
        </div>
    )
}

export default function GoogleSignIn({ onSuccess, onError, children }) {
    const { loginWithGoogle } = useAuth()
    const [open, setOpen] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')

    const close = () => {
        setOpen(false)
        setError('')
    }

    const handlePick = async (account) => {
        setSubmitting(true)
        setError('')
        try {
            await loginWithGoogle(account)
            setOpen(false)
            onSuccess?.()
        } catch (err) {
            const message = err.message || 'Không thể đăng nhập bằng Google, vui lòng thử lại'
            setError(message)
            onError?.(message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <>
            <SocialLogin onGoogle={() => setOpen(true)}>{children}</SocialLogin>
            {open && <GoogleAccountDialog onClose={close} onPick={handlePick} submitting={submitting} error={error} />}
        </>
    )
}
