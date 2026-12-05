import { ApiError, request } from './client'

const USERS_KEY = 'youthnews_users'
export const SESSION_KEY = 'youthnews_session'

const demoUser = {
    id: 1,
    name: 'Người dùng mẫu',
    email: 'demo@youthnews.vn',
    password: '12345678',
}

let memoryUsers = [demoUser]

const normalizeEmail = (email = '') => email.trim().toLowerCase()

function readUsers() {
    try {
        const raw = localStorage.getItem(USERS_KEY)
        return raw ? JSON.parse(raw) : memoryUsers
    } catch {
        return memoryUsers
    }
}

function writeUsers(users) {
    memoryUsers = users
    try {
        localStorage.setItem(USERS_KEY, JSON.stringify(users))
    } catch {
        return
    }
}

function writeSession(user) {
    try {
        localStorage.setItem(SESSION_KEY, JSON.stringify(user))
    } catch {
        return
    }
}

function isValidSession(value) {
    return Boolean(value)
        && typeof value === 'object'
        && typeof value.id !== 'undefined'
        && typeof value.name === 'string'
        && typeof value.email === 'string'
}

export function getSession() {
    try {
        const raw = localStorage.getItem(SESSION_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        return isValidSession(parsed) ? toPublicUser(parsed) : null
    } catch {
        return null
    }
}

export function logout() {
    try {
        localStorage.removeItem(SESSION_KEY)
    } catch {
        return
    }
}

const toPublicUser = (user) => ({ id: user.id, name: user.name, email: user.email })

export function register({ name, email, password }) {
    return request(() => {
        const users = readUsers()
        const normalized = normalizeEmail(email)
        if (users.some((u) => normalizeEmail(u.email) === normalized)) {
            throw new ApiError('Email này đã được đăng ký', 409)
        }
        const user = {
            id: Date.now(),
            name: name.trim(),
            email: normalized,
            password,
        }
        writeUsers([...users, user])
        return toPublicUser(user)
    })
}

export function login({ email, password }) {
    return request(() => {
        const normalized = normalizeEmail(email)
        const user = readUsers().find((u) => normalizeEmail(u.email) === normalized)
        if (!user || user.password !== password) {
            throw new ApiError('Email hoặc mật khẩu không đúng', 401)
        }
        const publicUser = toPublicUser(user)
        writeSession(publicUser)
        return publicUser
    })
}

export const GOOGLE_ACCOUNTS = [
    { name: 'Nguyễn Minh Anh', email: 'minhanh.nguyen@gmail.com' },
    { name: 'Trần Quốc Bảo', email: 'quocbao.tran@gmail.com' },
]

const GOOGLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function loginWithGoogle({ email, name = '' }) {
    return request(() => {
        const normalized = normalizeEmail(email)
        if (!GOOGLE_EMAIL_RE.test(normalized)) {
            throw new ApiError('Địa chỉ email Google không hợp lệ', 400)
        }

        const users = readUsers()
        let user = users.find((u) => normalizeEmail(u.email) === normalized)
        if (!user) {
            user = {
                id: Date.now(),
                name: name.trim() || normalized.split('@')[0],
                email: normalized,
                password: null,
                provider: 'google',
            }
            writeUsers([...users, user])
        }

        const publicUser = toPublicUser(user)
        writeSession(publicUser)
        return publicUser
    })
}

const RESET_KEY = 'youthnews_reset_tokens'
export const RESET_TTL_MINUTES = 15
export const MIN_PASSWORD_LENGTH = 8

let memoryTokens = []

function readTokens() {
    let list = memoryTokens
    try {
        const raw = localStorage.getItem(RESET_KEY)
        if (raw) list = JSON.parse(raw)
    } catch {
        list = memoryTokens
    }
    return Array.isArray(list) ? list.filter((t) => t.expiresAt > Date.now()) : []
}

function writeTokens(list) {
    memoryTokens = list
    try {
        localStorage.setItem(RESET_KEY, JSON.stringify(list))
    } catch {
        return
    }
}

const createToken = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

const INVALID_LINK = 'Liên kết không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu lại.'

export function requestPasswordReset({ email }) {
    return request(() => {
        const normalized = normalizeEmail(email)
        const user = readUsers().find((u) => normalizeEmail(u.email) === normalized)
        if (!user) return { email: normalized, resetPath: null }

        const token = createToken()
        const others = readTokens().filter((t) => t.email !== normalized)
        writeTokens([
            ...others,
            { token, email: normalized, expiresAt: Date.now() + RESET_TTL_MINUTES * 60 * 1000 },
        ])
        const resetPath = `/dat-lai-mat-khau?token=${token}`
        console.info('[Fake mail] Liên kết đặt lại mật khẩu:', `${window.location.origin}${resetPath}`)
        return { email: normalized, resetPath }
    })
}

export function verifyResetToken({ token }) {
    return request(() => {
        const found = readTokens().find((t) => t.token === token)
        if (!token || !found) throw new ApiError(INVALID_LINK, 410)
        return { email: found.email }
    })
}

export function resetPassword({ token, password }) {
    return request(() => {
        const found = readTokens().find((t) => t.token === token)
        if (!token || !found) throw new ApiError(INVALID_LINK, 410)
        if (!password || password.length < MIN_PASSWORD_LENGTH) {
            throw new ApiError(`Mật khẩu tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`, 400)
        }

        const users = readUsers()
        const user = users.find((u) => normalizeEmail(u.email) === found.email)
        if (!user) throw new ApiError(INVALID_LINK, 410)
        if (user.password === password) {
            throw new ApiError('Mật khẩu mới phải khác mật khẩu cũ', 400)
        }

        writeUsers(users.map((u) => (u.id === user.id ? { ...u, password } : u)))
        writeTokens(readTokens().filter((t) => t.email !== found.email))
        return { ok: true }
    })
}
