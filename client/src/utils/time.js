const MINUTE = 60
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export function formatRelativeTime(isoDate, now = Date.now()) {
    const seconds = Math.max(0, Math.floor((now - new Date(isoDate).getTime()) / 1000))
    if (seconds < MINUTE) return 'Vừa xong'
    if (seconds < HOUR) return `${Math.floor(seconds / MINUTE)} phút trước`
    if (seconds < DAY) return `${Math.floor(seconds / HOUR)} giờ trước`
    if (seconds < 7 * DAY) return `${Math.floor(seconds / DAY)} ngày trước`
    return new Date(isoDate).toLocaleDateString('vi-VN')
}
