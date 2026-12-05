import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons'
import { api } from '../api'
import { MIN_PASSWORD_LENGTH } from '../api/authApi'
import { Field } from './authShared'
import { STRENGTH_LABELS, focusFirstError, getStrength } from './authUtils'
import './Auth.css'
import './register/Register.css'

function validate({ password, confirm }) {
    const errors = {}
    if (!password.trim()) errors.password = 'Vui lòng nhập mật khẩu mới'
    else if (password.length < MIN_PASSWORD_LENGTH) errors.password = `Mật khẩu tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`
    if (!confirm) errors.confirm = 'Vui lòng nhập lại mật khẩu'
    else if (confirm !== password) errors.confirm = 'Mật khẩu nhập lại không khớp'
    return errors
}

function PasswordInput({ show, onToggle, ...props }) {
    return (
        <div className="field__password">
            <input type={show ? 'text' : 'password'} {...props} />
            <button
                type="button"
                className="field__toggle"
                onClick={onToggle}
                aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                aria-pressed={show}
            >
                <FontAwesomeIcon icon={show ? faEyeSlash : faEye} />
            </button>
        </div>
    )
}

export default function ResetPassword() {
    const [params] = useSearchParams()
    const token = params.get('token') || ''

    const [status, setStatus] = useState('checking')
    const [tokenError, setTokenError] = useState('')
    const [email, setEmail] = useState('')

    const [values, setValues] = useState({ password: '', confirm: '' })
    const [touched, setTouched] = useState({})
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirm, setShowConfirm] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [formError, setFormError] = useState('')

    useEffect(() => {
        let cancelled = false
        api.verifyResetToken({ token })
            .then((res) => {
                if (cancelled) return
                setEmail(res.email)
                setStatus('valid')
            })
            .catch((err) => {
                if (cancelled) return
                setTokenError(err.message)
                setStatus('invalid')
            })
        return () => {
            cancelled = true
        }
    }, [token])

    const errors = validate(values)
    const showError = (name) => (touched[name] ? errors[name] : '')
    const strength = getStrength(values.password)

    const handleChange = (e) => {
        const { name, value } = e.target
        setValues((v) => ({ ...v, [name]: value }))
        setFormError('')
    }

    const handleBlur = (e) => setTouched((t) => ({ ...t, [e.target.name]: true }))

    const handleSubmit = async (e) => {
        e.preventDefault()
        setTouched({ password: true, confirm: true })
        if (Object.keys(errors).length > 0) {
            focusFirstError(errors)
            return
        }

        setSubmitting(true)
        setFormError('')
        try {
            await api.resetPassword({ token, password: values.password })
            setStatus('done')
        } catch (err) {
            if (err.status === 410) {
                setTokenError(err.message)
                setStatus('invalid')
            } else {
                setFormError(err.message || 'Không thể đặt lại mật khẩu, vui lòng thử lại')
            }
        } finally {
            setSubmitting(false)
        }
    }

    const inputProps = (name, describedBy) => ({
        id: name,
        name,
        value: values[name],
        onChange: handleChange,
        onBlur: handleBlur,
        'aria-invalid': Boolean(showError(name)),
        'aria-describedby': [showError(name) ? `${name}-error` : '', describedBy].filter(Boolean).join(' ') || undefined,
    })

    let content
    if (status === 'checking') {
        content = <p className="auth__notice" role="status" aria-busy="true">Đang kiểm tra liên kết…</p>
    } else if (status === 'invalid') {
        content = (
            <div className="auth__notice" role="alert">
                <p className="auth__notice-title">Không thể đặt lại mật khẩu</p>
                <p>{tokenError || 'Liên kết không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu lại.'}</p>
                <div className="auth__notice-actions">
                    <Link to="/quen-mat-khau" className="auth__submit auth__submit--link">Yêu cầu liên kết mới</Link>
                </div>
            </div>
        )
    } else if (status === 'done') {
        content = (
            <div className="auth__notice" role="status">
                <p className="auth__notice-title">Đã đặt lại mật khẩu</p>
                <p>Mật khẩu của <strong>{email}</strong> đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới.</p>
                <div className="auth__notice-actions">
                    <Link to="/dang-nhap" className="auth__submit auth__submit--link">Đến trang đăng nhập</Link>
                </div>
            </div>
        )
    } else {
        content = (
            <form className="auth__form" onSubmit={handleSubmit} noValidate>
                <p className="auth__notice-hint">
                    Đặt mật khẩu mới cho tài khoản <strong>{email}</strong>.
                </p>

                {formError && <div className="auth__alert" role="alert">{formError}</div>}

                <Field id="password" label="Mật khẩu mới" error={showError('password')}>
                    <PasswordInput
                        show={showPassword}
                        onToggle={() => setShowPassword((s) => !s)}
                        autoComplete="new-password"
                        placeholder="Tối thiểu 8 ký tự"
                        {...inputProps('password', 'password-strength')}
                    />
                    <div id="password-strength" className="strength" data-level={strength} aria-live="polite">
                        <div className="strength__bars" aria-hidden="true">
                            <i /><i /><i /><i />
                        </div>
                        <span className="strength__label">
                            {strength ? `Độ mạnh: ${STRENGTH_LABELS[strength]}` : 'Dùng chữ hoa, số và ký tự đặc biệt để mạnh hơn'}
                        </span>
                    </div>
                </Field>

                <Field id="confirm" label="Nhập lại mật khẩu mới" error={showError('confirm')}>
                    <PasswordInput
                        show={showConfirm}
                        onToggle={() => setShowConfirm((s) => !s)}
                        autoComplete="new-password"
                        placeholder="Nhập lại mật khẩu mới"
                        {...inputProps('confirm')}
                    />
                </Field>

                <button type="submit" className="auth__submit" disabled={submitting}>
                    {submitting && <span className="auth__spinner" aria-hidden="true" />}
                    {submitting ? 'Đang lưu...' : 'Đặt lại mật khẩu'}
                </button>
            </form>
        )
    }

    return (
        <div className="auth">
            <div className="auth__inner auth__inner--forgot">
                <h1 className="sr-only">Đặt lại mật khẩu</h1>
                {content}
            </div>
        </div>
    )
}
