const KEY_PREFIX = 'youthnews:reading-history:'
const KEY_RE = new RegExp(`^${KEY_PREFIX}`)
export const MAX_HISTORY_ITEMS = 100

const listeners = new Set()

const storageKey = (userId) => `${KEY_PREFIX}${userId}`

function isValidEntry(entry) {
    return Boolean(entry)
        && typeof entry.slug === 'string'
        && typeof entry.readAt === 'string'
        && !Number.isNaN(new Date(entry.readAt).getTime())
}

export function getReadingHistory(userId) {
    try {
        const raw = localStorage.getItem(storageKey(userId))
        if (!raw) return []
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) return []
        const seen = new Set()
        return parsed.filter((entry) => {
            if (!isValidEntry(entry) || seen.has(entry.slug)) return false
            seen.add(entry.slug)
            return true
        })
    } catch {
        return []
    }
}

function write(userId, entries) {
    try {
        localStorage.setItem(storageKey(userId), JSON.stringify(entries))
    } catch (error) {
        throw new Error('Không thể cập nhật lịch sử đọc trên thiết bị.', { cause: error })
    }
    listeners.forEach((listener) => listener(userId))
}

export function recordArticleRead(userId, slug) {
    if (userId == null || !slug) return
    const rest = getReadingHistory(userId).filter((entry) => entry.slug !== slug)
    const next = [{ slug, readAt: new Date().toISOString() }, ...rest].slice(0, MAX_HISTORY_ITEMS)
    try {
        write(userId, next)
    } catch {
        return
    }
}

export function removeFromReadingHistory(userId, slug) {
    write(userId, getReadingHistory(userId).filter((entry) => entry.slug !== slug))
}

export function clearReadingHistory(userId) {
    try {
        localStorage.removeItem(storageKey(userId))
    } catch (error) {
        throw new Error('Không thể xóa lịch sử đọc trên thiết bị.', { cause: error })
    }
    listeners.forEach((listener) => listener(userId))
}

export function subscribeToReadingHistory(listener) {
    listeners.add(listener)
    const onStorage = (event) => {
        if (event.key === null) listener(null)
        else if (KEY_RE.test(event.key)) listener(event.key.slice(KEY_PREFIX.length))
    }
    window.addEventListener('storage', onStorage)
    return () => {
        listeners.delete(listener)
        window.removeEventListener('storage', onStorage)
    }
}
