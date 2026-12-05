import { useEffect, useState } from 'react'
import { scrollToTop } from '../../utils/scroll'
import './BackToTop.css'

export default function BackToTop() {
    const [visible, setVisible] = useState(() => window.scrollY > 400)

    useEffect(() => {
        const handleScroll = () => {
            setVisible(window.scrollY > 400)
        }

        window.addEventListener('scroll', handleScroll, { passive: true })
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    if (!visible) return null

    return (
        <button
            type="button"
            className="back-to-top"
            onClick={scrollToTop}
            aria-label="Quay lại đầu trang"
        >
            ↑
        </button>
    )
}