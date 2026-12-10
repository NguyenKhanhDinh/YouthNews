import { useEffect, useId, useRef, useState } from 'react'
import { MAX_COMMENT_LENGTH } from '../../api'
import Avatar from './Avatar'

export default function CommentForm({
                                        user,
                                        onSubmit,
                                        onCancel,
                                        label = 'Viết bình luận',
                                        placeholder = 'Chia sẻ ý kiến của bạn…',
                                        submitLabel = 'Gửi bình luận',
                                        autoFocus = false,
                                        compact = false,
                                    }) {
    const [value, setValue] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const textareaRef = useRef(null)
    const fieldId = useId()
    const errorId = `${fieldId}-error`

    useEffect(() => {
        if (autoFocus) textareaRef.current?.focus()
    }, [autoFocus])

    const canSubmit = value.trim().length > 0 && !submitting

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (!canSubmit) return
        setSubmitting(true)
        setError('')
        try {
            await onSubmit(value)
            setValue('')
        } catch (err) {
            setError(err.message || 'Không thể gửi bình luận. Vui lòng thử lại.')
        } finally {
            setSubmitting(false)
        }
    }

    const handleKeyDown = (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') handleSubmit(event)
    }

    return (
        <form
            className={`comment-form${compact ? ' comment-form--compact' : ''}`}
            onSubmit={handleSubmit}
        >
            <Avatar name={user.name} size={compact ? 32 : 40} />
            <div className="comment-form__field">
                <label className="comment-form__label" htmlFor={fieldId}>{label}</label>
                <textarea
                    id={fieldId}
                    ref={textareaRef}
                    value={value}
                    rows={compact ? 2 : 3}
                    maxLength={MAX_COMMENT_LENGTH}
                    placeholder={placeholder}
                    disabled={submitting}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? errorId : undefined}
                    onChange={(event) => {
                        setValue(event.target.value)
                        if (error) setError('')
                    }}
                    onKeyDown={handleKeyDown}
                />
                {error && (
                    <p className="comment-form__error" id={errorId} role="alert">{error}</p>
                )}
                <div className="comment-form__footer">
                    <span className="comment-form__counter" aria-hidden="true">
                        {value.length}/{MAX_COMMENT_LENGTH}
                    </span>
                    {onCancel && (
                        <button
                            type="button"
                            className="comment-form__cancel"
                            onClick={onCancel}
                            disabled={submitting}
                        >
                            Hủy
                        </button>
                    )}
                    <button type="submit" className="comment-form__submit" disabled={!canSubmit}>
                        {submitting ? 'Đang gửi…' : submitLabel}
                    </button>
                </div>
            </div>
        </form>
    )
}
