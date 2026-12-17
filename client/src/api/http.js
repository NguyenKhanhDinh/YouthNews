import { ApiError } from './client'
const BASE = String(import.meta.env.VITE_API_URL ?? '/api').replace(/\/+$/, '')

const CONNECTION_MESSAGE = 'Không kết nối được Fake API. Hãy chạy "npm run api" (hoặc "npm run dev:all") rồi thử lại.'

function buildUrl(path, params = {}) {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null || value === '') continue
        if (Array.isArray(value)) value.forEach((item) => query.append(key, item))
        else query.append(key, value)
    }
    const text = query.toString()
    return `${BASE}${path}${text ? `?${text}` : ''}`
}

export async function getList(path, params) {
    let response
    try {
        response = await fetch(buildUrl(path, params), { headers: { Accept: 'application/json' } })
    } catch {
        throw new ApiError(CONNECTION_MESSAGE, 503)
    }
    if (response.status >= 500) throw new ApiError(CONNECTION_MESSAGE, 503)
    if (!response.ok) throw new ApiError(`Fake API trả về lỗi ${response.status}`, response.status)

    let rows
    try {
        rows = await response.json()
    } catch {
        throw new ApiError(CONNECTION_MESSAGE, 503)
    }
    if (!Array.isArray(rows)) throw new ApiError('Fake API trả về dữ liệu không đúng định dạng', 502)
    const header = response.headers.get('X-Total-Count')
    return { rows, total: header === null ? rows.length : Number(header) }
}
