import { useSyncExternalStore } from 'react'

const keyOf = (id) => `youthnews:avatar:${id}`
const EVENT = 'youthnews:avatar'

function subscribe(onChange) {
    window.addEventListener(EVENT, onChange)
    window.addEventListener('storage', onChange)
    return () => {
        window.removeEventListener(EVENT, onChange)
        window.removeEventListener('storage', onChange)
    }
}

function read(id) {
    try {
        return localStorage.getItem(keyOf(id))
    } catch {
        return null
    }
}

export const useAvatar = (id) => useSyncExternalStore(subscribe, () => read(id))

export function saveAvatar(id, dataUrl) {
    if (dataUrl) localStorage.setItem(keyOf(id), dataUrl)
    else localStorage.removeItem(keyOf(id))
    window.dispatchEvent(new Event(EVENT))
}

export async function resizeImage(file, size = 256) {
    const bitmap = await createImageBitmap(file)
    const side = Math.min(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, size, size)
    ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
    return canvas.toDataURL('image/jpeg', 0.85)
}
