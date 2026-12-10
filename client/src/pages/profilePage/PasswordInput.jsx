import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons'

export default function PasswordInput({ show, onToggle, ...props }) {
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
