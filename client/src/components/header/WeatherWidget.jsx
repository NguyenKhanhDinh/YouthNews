import { useState } from 'react'
import { useApi } from '../../api'
import { getWeather, WEATHER_CITIES } from '../../api/weatherApi'
import { useLanguage } from '../../i18n/context'
import './WeatherWidget.css'

const KEY = 'youthnews:weather-city'

// Mã thời tiết WMO mà Open-Meteo trả về
function describe(code) {
    if (code === 0) return ['☀️', 'Trời quang']
    if (code <= 2) return ['🌤️', 'Ít mây']
    if (code === 3) return ['☁️', 'Nhiều mây']
    if (code <= 48) return ['🌫️', 'Sương mù']
    if (code <= 67) return ['🌧️', 'Có mưa']
    if (code <= 77) return ['❄️', 'Có tuyết']
    if (code <= 82) return ['🌧️', 'Mưa rào']
    if (code <= 86) return ['❄️', 'Có tuyết']
    return ['⛈️', 'Dông']
}

function readCity() {
    try {
        return localStorage.getItem(KEY) || 'hcm'
    } catch {
        return 'hcm'
    }
}

export default function WeatherWidget() {
    const { t } = useLanguage()
    const [cityId, setCityId] = useState(readCity)
    const { data, error, loading, refetch } = useApi(getWeather, { cityId })
    const [icon, label] = data ? describe(data.code) : []

    const changeCity = (e) => {
        setCityId(e.target.value)
        try {
            localStorage.setItem(KEY, e.target.value)
        } catch {
            /* bỏ qua (chế độ riêng tư) */
        }
    }

    return (
        <div className="weather">
            <select className="weather__city" value={cityId} onChange={changeCity} aria-label={t('Chọn thành phố')}>
                {WEATHER_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                ))}
            </select>
            {loading && <span role="status">…</span>}
            {error && (
                <button type="button" className="weather__retry" onClick={refetch}>{t('Thử lại')}</button>
            )}
            {data && (
                <span title={t(label)}>
                    <span role="img" aria-label={t(label)}>{icon}</span> {data.temperature}°C
                </span>
            )}
        </div>
    )
}
