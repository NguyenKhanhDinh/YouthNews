import { categories } from '../data/categories'
import { isValidEmail } from '../utils/email'
import { ApiError, request } from './client'

const LIST_KEY = 'youthnews:newsletter'
const DEVICE_KEY = 'youthnews:newsletter-device'
const CHANGE_EVENT = 'youthnews:newsletter-change'

export const NEWSLETTER_FREQUENCIES = [
    { value: 'daily', label: 'Hằng ngày' },
    { value: 'weekly', label: 'Hằng tuần' },
]

let memoryList = []
let memoryDevice = null

const normalizeEmail = (email = '') => email.trim().toLowerCase()

function readList() {
    try {
        const raw = localStorage.getItem(LIST_KEY)
        const parsed = raw ? JSON.parse(raw) : memoryList
        return Array.isArray(parsed) ? parsed.filter((s) => s && typeof s.email === 'string') : []
    } catch {
        return memoryList
    }
}

function writeList(list) {
    memoryList = list
    try {
        localStorage.setItem(LIST_KEY, JSON.stringify(list))
    } catch {
        /* bỏ qua (chế độ riêng tư): vẫn giữ trong bộ nhớ */
    }
}

function writeDevice(subscription) {
    memoryDevice = subscription ? JSON.stringify(subscription) : null
    try {
        if (memoryDevice) localStorage.setItem(DEVICE_KEY, memoryDevice)
        else localStorage.removeItem(DEVICE_KEY)
    } catch {
        /* bỏ qua */
    }
    window.dispatchEvent(new Event(CHANGE_EVENT))
}

const toPublic = ({ email, frequency, topics, subscribedAt }) => ({
    email,
    frequency,
    topics,
    subscribedAt,
})

export function getDeviceSnapshot() {
    try {
        return localStorage.getItem(DEVICE_KEY) ?? memoryDevice
    } catch {
        return memoryDevice
    }
}

export function subscribeToDeviceChanges(listener) {
    window.addEventListener(CHANGE_EVENT, listener)
    window.addEventListener('storage', listener)
    return () => {
        window.removeEventListener(CHANGE_EVENT, listener)
        window.removeEventListener('storage', listener)
    }
}
export function subscribeNewsletter({ email, frequency = 'daily', topics = [], userId = null } = {}) {
    return request(() => {
        const normalized = normalizeEmail(email)
        if (!isValidEmail(normalized)) {
            throw new ApiError('Email chưa đúng định dạng', 400)
        }
        if (!NEWSLETTER_FREQUENCIES.some((f) => f.value === frequency)) {
            throw new ApiError('Tần suất nhận bản tin không hợp lệ', 400)
        }

        const validSlugs = new Set(categories.map((c) => c.slug))
        const cleanTopics = [...new Set(topics)].filter((slug) => validSlugs.has(slug))

        const list = readList()
        if (list.some((s) => s.email === normalized && s.active)) {
            throw new ApiError('Email này đã đăng ký nhận bản tin', 409)
        }

        const record = {
            email: normalized,
            frequency,
            topics: cleanTopics,
            active: true,
            subscribedAt: new Date().toISOString(),
        }
        writeList([...list.filter((s) => s.email !== normalized), record])
        writeDevice({ ...toPublic(record), ownerId: userId })
        return toPublic(record)
    })
}

export function unsubscribeNewsletter({ email } = {}) {
    return request(() => {
        const normalized = normalizeEmail(email)
        const list = readList()
        const target = list.find((s) => s.email === normalized && s.active)
        if (!target) {
            try {
                if (JSON.parse(getDeviceSnapshot() ?? 'null')?.email === normalized) writeDevice(null)
            } catch {
                /* dữ liệu thiết bị hỏng: bỏ qua */
            }
            throw new ApiError('Email này chưa đăng ký nhận bản tin', 404)
        }

        writeList(
            list.map((s) =>
                s === target ? { ...s, active: false, unsubscribedAt: new Date().toISOString() } : s,
            ),
        )
        writeDevice(null)
        return { ok: true, email: normalized }
    })
}
