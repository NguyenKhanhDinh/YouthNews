import { useState } from 'react'
import { api } from '../../api'
import { MIN_PASSWORD_LENGTH } from '../../api/authApi'
import { Field } from '../authShared'
import { STRENGTH_LABELS, focusFirstError, getStrength } from '../authUtils'
import PasswordInput from './PasswordInput'

const EMPTY = { currentPassword: '', newPassword: '', confirm: '' }

function validate({ currentPassword, newPassword, confirm }) {
    const errors = {}
    if (!currentPassword) errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại'
    if (!newPassword) errors.newPassword = 'Vui lòng nhập mật khẩu mới'
    else if (newPassword.length < MIN_PASSWORD_LENGTH) {
        errors.newPassword = `Mật khẩu tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`
    } else if (newPassword === currentPassword) {
        errors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại'
    }
    if (!confirm) errors.confirm = 'Vui lòng nhập lại mật khẩu mới'
    else if (confirm !== newPassword) errors.confirm = 'Mật khẩu nhập lại không khớp'
    return errors
}

export default function PasswordForm({ user }) {
    const [values, setValues] = useState(EMPTY)
    const [touched, setTouched] = useState({})
    const [serverErrors, setServerErrors] = useState({})
    const [show, setShow] = useState({ currentPassword: false, newPassword: false, confirm: false })
    const [formError, setFormError] = useState('')
    const [done, setDone] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    if (user.provider === 'google') {
        return (
            <div className="profile__form">
                <h2 className="profile__panel-title">Đổi mật khẩu</h2>
                <p className="profile__notice">
                    Bạn đăng nhập bằng Google nên tài khoản này không có mật khẩu riêng.
                    Hãy quản lý mật khẩu trong tài khoản Google của bạn.
                </p>
            </div>
        )
    }

    const errors = validate(values)
    const strength = getStrength(values.newPassword)
    const showError = (name) => serverErrors[name] || (touched[name] ? errors[name] : '')
    const toggle = (name) => setShow((current) => ({ ...current, [name]: !current[name] }))

    const handleChange = (event) => {
        const { name, value } = event.target
        setValues((current) => ({ ...current, [name]: value }))
        setServerErrors((current) => ({ ...current, [name]: '' }))
        setFormError('')
        setDone(false)
    }

    const handleBlur = (event) => setTouched((current) => ({ ...current, [event.target.name]: true }))

    const handleSubmit = async (event) => {
        event.preventDefault()
        setTouched({ currentPassword: true, newPassword: true, confirm: true })
        if (Object.keys(errors).length > 0) {
            focusFirstError(errors)
            return
        }

        setSubmitting(true)
        setFormError('')
        setDone(false)
        try {
            await api.changePassword({
                currentPassword: values.currentPassword,
                newPassword: values.newPassword,
            })
            setValues(EMPTY)
            setTouched({})
            setServerErrors({})
            setDone(true)
        } catch (error) {
            if (error.field) {
                setServerErrors({ [error.field]: error.message })
                document.getElementById(error.field)?.focus()
            } else {
                setFormError(error.message || 'Không thể đổi mật khẩu, vui lòng thử lại')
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
        show: show[name],
        onToggle: () => toggle(name),
        'aria-invalid': Boolean(showError(name)),
        'aria-describedby':
            [showError(name) ? `${name}-error` : '', describedBy].filter(Boolean).join(' ') || undefined,
    })

    return (
        <form className="auth__form profile__form" onSubmit={handleSubmit} noValidate>
            <h2 className="profile__panel-title">Đổi mật khẩu</h2>
            <p className="profile__panel-desc">
                Nhập mật khẩu hiện tại để xác nhận. Mọi liên kết đặt lại mật khẩu đang chờ sẽ bị hủy.
            </p>

            {formError && <div className="auth__alert" role="alert">{formError}</div>}
            <p className="profile__success" role="status">{done ? 'Đã đổi mật khẩu thành công.' : ''}</p>

            <Field id="currentPassword" label="Mật khẩu hiện tại" error={showError('currentPassword')}>
                <PasswordInput autoComplete="current-password" {...inputProps('currentPassword')} />
            </Field>

            <Field id="newPassword" label="Mật khẩu mới" error={showError('newPassword')}>
                <PasswordInput
                    autoComplete="new-password"
                    placeholder={`Tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`}
                    {...inputProps('newPassword', 'new-password-strength')}
                />
                <div id="new-password-strength" className="strength" data-level={strength} aria-live="polite">
                    <div className="strength__bars" aria-hidden="true">
                        <i /><i /><i /><i />
                    </div>
                    <span className="strength__label">
                        {strength
                            ? `Độ mạnh: ${STRENGTH_LABELS[strength]}`
                            : 'Dùng chữ hoa, số và ký tự đặc biệt để mạnh hơn'}
                    </span>
                </div>
            </Field>

            <Field id="confirm" label="Nhập lại mật khẩu mới" error={showError('confirm')}>
                <PasswordInput autoComplete="new-password" {...inputProps('confirm')} />
            </Field>

            <div className="profile__actions">
                <button type="submit" className="auth__submit" disabled={submitting}>
                    {submitting && <span className="auth__spinner" aria-hidden="true" />}
                    {submitting ? 'Đang lưu...' : 'Đổi mật khẩu'}
                </button>
            </div>
        </form>
    )
}
