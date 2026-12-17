import { ApiError } from './client'

export const WEATHER_CITIES = [
    { id: 'hcm', name: 'TP.HCM', lat: 10.82, lon: 106.63 },
    { id: 'hn', name: 'Hà Nội', lat: 21.03, lon: 105.85 },
    { id: 'dn', name: 'Đà Nẵng', lat: 16.05, lon: 108.21 },
    { id: 'hp', name: 'Hải Phòng', lat: 20.86, lon: 106.68 },
    { id: 'ct', name: 'Cần Thơ', lat: 10.05, lon: 105.75 },
]

export async function getWeather({ cityId } = {}) {
    const city = WEATHER_CITIES.find((c) => c.id === cityId) ?? WEATHER_CITIES[0]
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code&timezone=auto`
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) throw new ApiError('Không tải được thời tiết', res.status)
    const { current } = await res.json()
    return { temperature: Math.round(current.temperature_2m), code: current.weather_code }
}
