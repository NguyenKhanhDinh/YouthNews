import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faShieldHalved } from '@fortawesome/free-solid-svg-icons'
import { api } from '../api'
import { RESET_TTL_MINUTES } from '../api/authApi'
import { Field } from './authShared'
import { EMAIL_RE } from './authUtils'
import './Auth.css'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
function FakeCaptcha({ verified, onVerified, error }) {
    const [checking, setChecking] = useState(false)

    const handleChange = async (e) => {
        if (!e.target.checked) return
        setChecking(true)
        await wait(700)
        setChecking(false)
        onVerified()
    }

    return (
        <div className="captcha-wrap">
            <div className="captcha">
                <span className="captcha__box">
                    <input
                        id="captcha"
                        type="checkbox"
                        checked={verified}
                        disabled={checking || verified}
                        onChange={handleChange}
                        aria-describedby={error ? 'captcha-error' : undefined}
                    />
                    {checking && <span className="auth__spinner captcha__spinner" aria-hidden="true" />}
                </span>
                <label htmlFor="captcha">Tôi không phải người máy</label>
                <span className="captcha__brand" aria-hidden="true">
                    <FontAwesomeIcon icon={faShieldHalved} />
                    <small>Bảo vệ</small>
                </span>
            </div>
            <p id="captcha-error" className="field__error" aria-live="polite">{error || ''}</p>
        </div>
    )
}

export default function ForgotPassword() {
    const [email, setEmail] = useState('')
    const [touched, setTouched] = useState(false)
    const [captchaOk, setCaptchaOk] = useState(false)
    const [captchaTouched, setCaptchaTouched] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [result, setResult] = useState(null)
    const [formError, setFormError] = useState('')

    const emailError = !email.trim()
        ? 'Vui lòng nhập email'
        : !EMAIL_RE.test(email.trim())
            ? 'Email không đúng định dạng'
            : ''
    const captchaError = captchaOk ? '' : 'Vui lòng xác nhận bạn không phải người máy'

    const handleSubmit = async (e) => {
        e.preventDefault()
        setTouched(true)
        setCaptchaTouched(true)
        if (emailError) {
            document.getElementById('email')?.focus()
            return
        }
        if (captchaError) {
            document.getElementById('captcha')?.focus()
            return
        }

        setSubmitting(true)
        setFormError('')
        try {
            setResult(await api.requestPasswordReset({ email: email.trim() }))
        } catch (err) {
            setFormError(err.message || 'Không thể gửi yêu cầu, vui lòng thử lại')
        } finally {
            setSubmitting(false)
        }
    }

    const reset = () => {
        setResult(null)
        setCaptchaOk(false)
        setCaptchaTouched(false)
        setTouched(false)
    }

    return (
        <div className="auth">
            <div className="auth__inner auth__inner--forgot">
                <h1 className="sr-only">Quên mật khẩu</h1>

                {result ? (
                    <div className="auth__notice" role="status">
                        <p className="auth__notice-title">Đã gửi hướng dẫn lấy lại mật khẩu</p>
                        <p>
                            Nếu <strong>{result.email}</strong> đã đăng ký tài khoản, chúng tôi vừa gửi email
                            hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư (kể cả mục thư rác).
                            Liên kết có hiệu lực trong {RESET_TTL_MINUTES} phút.
                        </p>
                        {result.resetPath && (
                            <div className="auth__demo">
                                <p className="auth__demo-title">Hộp thư giả lập (chỉ hiện khi demo)</p>
                                <p>Chưa có máy chủ gửi email thật, nên liên kết đặt lại mật khẩu hiển thị ở đây:</p>
                                <Link to={result.resetPath} className="auth__demo-link">Đặt lại mật khẩu</Link>
                            </div>
                        )}
                        <div className="auth__notice-actions">
                            <Link to="/dang-nhap" className="auth__submit auth__submit--link">Quay lại đăng nhập</Link>
                            <button type="button" className="auth__textbtn" onClick={reset}>Dùng email khác</button>
                        </div>
                    </div>
                ) : (
                    <form className="auth__form" onSubmit={handleSubmit} noValidate>
                        {formError && <div className="auth__alert" role="alert">{formError}</div>}
                        <Field id="email" label="Nhập email của bạn để lấy lại mật khẩu" error={touched ? emailError : ''}>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                placeholder="Nhập email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                onBlur={() => setTouched(true)}
                                aria-invalid={Boolean(touched && emailError)}
                                aria-describedby={touched && emailError ? 'email-error' : undefined}
                            />
                        </Field>

                        <FakeCaptcha
                            verified={captchaOk}
                            onVerified={() => setCaptchaOk(true)}
                            error={captchaTouched ? captchaError : ''}
                        />

                        <button type="submit" className="auth__submit" disabled={submitting}>
                            {submitting && <span className="auth__spinner" aria-hidden="true" />}
                            {submitting ? 'Đang gửi...' : 'Lấy lại mật khẩu'}
                        </button>

                    </form>
                )}
            </div>
        </div>
    )
}
