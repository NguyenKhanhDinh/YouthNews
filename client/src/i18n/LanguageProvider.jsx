import { useCallback, useEffect, useState } from 'react'
import { LanguageContext } from './context'
import en from './en'

function readLang() {
    try {
        return localStorage.getItem('lang') === 'en' ? 'en' : 'vi'
    } catch {
        return 'vi'
    }
}

export default function LanguageProvider({ children }) {
    const [lang, setLang] = useState(readLang)

    useEffect(() => {
        document.documentElement.lang = lang
        try {
            localStorage.setItem('lang', lang)
        } catch {
            /* bỏ qua (chế độ riêng tư) */
        }
    }, [lang])

    const t = useCallback((text) => (lang === 'en' ? en[text] ?? text : text), [lang])
    const toggleLang = () => setLang((l) => (l === 'vi' ? 'en' : 'vi'))

    return (
        <LanguageContext.Provider value={{ lang, t, toggleLang }}>
            {children}
        </LanguageContext.Provider>
    )
}
