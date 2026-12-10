import { useState } from 'react'
import { NAME_MAX_LENGTH, NAME_MIN_LENGTH } from '../../api/authApi'
import { useAuth } from '../../auth/useAuth'
import { Field } from '../authShared'
import { EMAIL_RE, focusFirstError } from '../authUtils'

const PHONE_RE = /^(0\d{9}|\+84\d{9})$/

const cleanName = (value) => value.trim().replace(/\s+/g, ' ')
const cleanPhone = (value) => value.replace(/[\s.-]/g, '')

function validate({ name, email, phone }, isGoogle) {
    const errors = {}
    const trimmedName = cleanName(name)
    if (!trimmedName) errors.name = 'Vui lòng nhập họ tên'
    else if (trimmedName.length < NAME_MIN_LENGTH) errors.name = `Họ tên tối thiểu ${NAME_MIN_LENGTH} ký tự`
    else if (trimmedName.length > NAME_MAX_LENGTH) errors.name = `Họ tên tối đa ${NAME_MAX_LENGTH} ký tự`

    if (!isGoogle) {
        if (!email.trim()) errors.email = 'Vui lòng nhập email'
        else if (!EMAIL_RE.test(email.trim())) errors.email = 'Email không hợp lệ'
    }

    if (cleanPhone(phone) && !PHONE_RE.test(cleanPhone(phone))) {
        errors.phone = 'Số điện thoại không hợp lệ (vd. 0912345678)'
    }
    return errors
}

export default function ProfileForm({ user }) {
    const { updateProfile } = useAuth()
    const isGoogle = user.provider === 'google'

    const [values, setValues] = useState({
        name: user.name,
        email: user.email,
        phone: user.phone ?? '',
    })
    const [touched, setTouched] = useState({})
    const [serverErrors, setServerErrors] = useState({})
    const [formError, setFormError] = useState('')
    const [saved, setSaved] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    const clientErrors = validate(values, isGoogle)
    const showError = (name) => serverErrors[name] || (touched[name] ? clientErrors[name] : '')

    const dirty =
        cleanName(values.name) !== user.name ||
        values.email.trim().toLowerCase() !== user.email ||
        cleanPhone(values.phone) !== (user.phone ?? '')

    const handleChange = (event) => {
        const { name, value } = event.target
        setValues((current) => ({ ...current, [name]: value }))
        setServerErrors((current) => ({ ...current, [name]: '' }))
        setFormError('')
        setSaved(false)
    }

    const handleBlur = (event) => setTouched((current) => ({ ...current, [event.target.name]: true }))

    const handleReset = () => {
        setValues({ name: user.name, email: user.email, phone: user.phone ?? '' })
        setTouched({})
        setServerErrors({})
        setFormError('')
        setSaved(false)
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        setTouched({ name: true, email: true, phone: true })
        if (Object.keys(clientErrors).length > 0) {
            focusFirstError(clientErrors)
            return
        }

        setSubmitting(true)
        setFormError('')
        setSaved(false)
        try {
            const updated = await updateProfile(values)
            setValues({ name: updated.name, email: updated.email, phone: updated.phone ?? '' })
            setTouched({})
            setServerErrors({})
            setSaved(true)
        } catch (error) {
            if (error.field) {
                setServerErrors({ [error.field]: error.message })
                document.getElementById(error.field)?.focus()
            } else {
                setFormError(error.message || 'Không thể lưu thay đổi, vui lòng thử lại')
            }
        } finally {
            setSubmitting(false)
        }
    }

    const inputProps = (name) => ({
        id: name,
        name,
        value: values[name],
        onChange: handleChange,
        onBlur: handleBlur,
        'aria-invalid': Boolean(showError(name)),
        'aria-describedby': showError(name) ? `${name}-error` : undefined,
    })

    return (
        <form className="auth__form profile__form" onSubmit={handleSubmit} noValidate>
            <h2 className="profile__panel-title">Chỉnh sửa hồ sơ</h2>
            <p className="profile__panel-desc">Thông tin này dùng để hiển thị tên của bạn khi bình luận.</p>

            {formError && <div className="auth__alert" role="alert">{formError}</div>}
            <p className="profile__success" role="status">{saved ? 'Đã lưu thay đổi.' : ''}</p>

            <Field id="name" label="Họ và tên" error={showError('name')}>
                <input
                    type="text"
                    autoComplete="name"
                    maxLength={NAME_MAX_LENGTH + 10}
                    {...inputProps('name')}
                />
            </Field>

            <Field id="email" label="Email" error={showError('email')}>
                <input
                    type="email"
                    autoComplete="email"
                    disabled={isGoogle}
                    {...inputProps('email')}
                />
                {isGoogle && (
                    <p className="profile__hint">Email của tài khoản Google không thể thay đổi.</p>
                )}
            </Field>

            <Field id="phone" label="Số điện thoại (không bắt buộc)" error={showError('phone')}>
                <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0912 345 678"
                    {...inputProps('phone')}
                />
            </Field>

            <div className="profile__actions">
                <button type="submit" className="auth__submit" disabled={!dirty || submitting}>
                    {submitting && <span className="auth__spinner" aria-hidden="true" />}
                    {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
                <button
                    type="button"
                    className="profile__secondary"
                    onClick={handleReset}
                    disabled={!dirty || submitting}
                >
                    Hoàn tác
                </button>
            </div>
        </form>
    )
}
