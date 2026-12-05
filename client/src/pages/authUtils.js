export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function focusFirstError(errors) {
    const first = Object.keys(errors)[0]
    if (first) document.getElementById(first)?.focus()
}

export const STRENGTH_LABELS = ['', 'Yếu', 'Trung bình', 'Khá', 'Mạnh']
const CHAR_CLASSES = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/]

export function getStrength(password) {
    if (!password) return 0
    if (password.length < 8) return 1
    const classes = CHAR_CLASSES.filter((re) => re.test(password)).length
    return Math.max(classes, 1)
}
