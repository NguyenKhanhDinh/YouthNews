import { getSession } from '../api/authApi'

export const SAVED_ARTICLES_STORAGE_KEY = 'youthnews:saved-articles'

const listeners = new Set()

const ownerKey = () => String(getSession()?.id ?? 'guest')

function readAll() {
    let value
    try {
        value = localStorage.getItem(SAVED_ARTICLES_STORAGE_KEY)
    } catch (error) {
        throw new Error('Không thể truy cập bộ nhớ lưu tin trên thiết bị.', { cause: error })
    }

    if (!value) return {}

    let data
    try {
        data = JSON.parse(value)
    } catch (error) {
        throw new Error('Danh sách tin đã lưu bị lỗi dữ liệu.', { cause: error })
    }

    if (Array.isArray(data)) data = { guest: data }

    const isValid = data
        && typeof data === 'object'
        && Object.values(data).every((list) => Array.isArray(list) && list.every((slug) => typeof slug === 'string'))

    if (!isValid) {
        throw new Error('Danh sách tin đã lưu không đúng định dạng.')
    }

    return data
}

function readSlugs() {
    return [...new Set(readAll()[ownerKey()] ?? [])]
}

function notifyListeners() {
    let snapshot
    try {
        snapshot = { slugs: readSlugs(), error: null }
    } catch (error) {
        snapshot = { slugs: [], error }
    }
    listeners.forEach((listener) => listener(snapshot))
}

export function subscribeToSavedArticles(listener) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

export function getSavedArticleSlugs() {
    return readSlugs()
}

export function isArticleSaved(slug) {
    return readSlugs().includes(slug)
}

export function toggleSavedArticle(slug) {
    const all = readAll()
    const owner = ownerKey()
    const slugs = [...new Set(all[owner] ?? [])]
    const isSaved = slugs.includes(slug)
    const updatedSlugs = isSaved ? slugs.filter((item) => item !== slug) : [...slugs, slug]

    try {
        localStorage.setItem(SAVED_ARTICLES_STORAGE_KEY, JSON.stringify({ ...all, [owner]: updatedSlugs }))
    } catch (error) {
        throw new Error('Không thể cập nhật danh sách tin đã lưu trên thiết bị.', { cause: error })
    }

    notifyListeners()
    return !isSaved
}

export function removeSavedArticle(slug) {
    const all = readAll()
    const owner = ownerKey()
    const updatedSlugs = (all[owner] ?? []).filter((item) => item !== slug)

    try {
        localStorage.setItem(SAVED_ARTICLES_STORAGE_KEY, JSON.stringify({ ...all, [owner]: updatedSlugs }))
    } catch (error) {
        throw new Error('Không thể bỏ lưu bài viết trên thiết bị.', { cause: error })
    }

    notifyListeners()
}

export function clearSavedArticles() {
    let all
    try {
        all = readAll()
    } catch {
        all = {}
    }
    const { [ownerKey()]: removed, ...others } = all

    try {
        if (Object.keys(others).length === 0) localStorage.removeItem(SAVED_ARTICLES_STORAGE_KEY)
        else localStorage.setItem(SAVED_ARTICLES_STORAGE_KEY, JSON.stringify(others))
    } catch (error) {
        throw new Error('Không thể xóa danh sách tin đã lưu trên thiết bị.', { cause: error })
    }

    notifyListeners()
}