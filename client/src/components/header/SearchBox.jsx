import { useEffect, useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../api'
import { useLanguage } from '../../i18n/context'
import { clearSearchHistory, getSearchHistory } from '../../utils/searchHistory'
import Highlight from '../highlight/Highlight'
import './SearchBox.css'

const MIN_LENGTH = 2
const DEBOUNCE_MS = 250
const MAX_SUGGESTIONS = 5

const searchPath = (q) => `/tim-kiem?q=${encodeURIComponent(q)}`

function SearchIcon() {
    return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
        </svg>
    )
}

export default function SearchBox({ onNavigate }) {
    const { t } = useLanguage()
    const navigate = useNavigate()
    const listId = useId()
    const [keyword, setKeyword] = useState('')
    const [open, setOpen] = useState(false)
    const [activeIndex, setActiveIndex] = useState(-1)
    const [history, setHistory] = useState([])
    const [suggestions, setSuggestions] = useState({ query: '', items: [] })

    const query = keyword.trim()
    const mode = query.length >= MIN_LENGTH ? 'suggest' : query.length === 0 ? 'history' : 'none'
    const loaded = suggestions.query === query

    useEffect(() => {
        if (query.length < MIN_LENGTH) return
        let active = true
        const timer = setTimeout(() => {
            api.getSearchSuggestions({ q: query, limit: MAX_SUGGESTIONS }).then(
                (items) => active && setSuggestions({ query, items }),
                () => active && setSuggestions({ query, items: [] }),
            )
        }, DEBOUNCE_MS)
        return () => {
            active = false
            clearTimeout(timer)
        }
    }, [query])

    let options = []
    if (mode === 'suggest') {
        options = [
            ...suggestions.items.map((a) => ({ key: a.slug, type: 'article', to: `/bai-viet/${a.slug}`, article: a })),
            { key: 'all', type: 'all', to: searchPath(query) },
        ]
    } else if (mode === 'history') {
        options = history.map((text) => ({ key: `h-${text}`, type: 'history', to: searchPath(text), text }))
    }

    const visible = open && options.length > 0

    const go = (to) => {
        setOpen(false)
        setActiveIndex(-1)
        navigate(to)
        onNavigate?.()
    }

    const handleChange = (e) => {
        const value = e.target.value
        setKeyword(value)
        setActiveIndex(-1)
        setOpen(true)
        if (!value.trim()) setHistory(getSearchHistory())
    }

    const handleFocus = () => {
        setHistory(getSearchHistory())
        setOpen(true)
    }

    const handleBlur = (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
            setOpen(false)
            setActiveIndex(-1)
        }
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
            setOpen(false)
            setActiveIndex(-1)
            return
        }
        if (options.length === 0) return
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setOpen(true)
            setActiveIndex((i) => (i + 1) % options.length)
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setOpen(true)
            setActiveIndex((i) => (i <= 0 ? options.length - 1 : i - 1))
        }
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        if (visible && activeIndex >= 0 && options[activeIndex]) {
            go(options[activeIndex].to)
            return
        }
        if (query) go(searchPath(query))
    }

    const handleClearHistory = () => {
        clearSearchHistory()
        setHistory([])
    }

    const optionId = (index) => `${listId}-${index}`

    return (
        <div className="search-box" onBlur={handleBlur}>
            <form className="header__search" onSubmit={handleSubmit} role="search">
                <input
                    type="search"
                    value={keyword}
                    onChange={handleChange}
                    onFocus={handleFocus}
                    onKeyDown={handleKeyDown}
                    placeholder={t('Tìm kiếm tin tức...')}
                    aria-label={t('Tìm kiếm')}
                    role="combobox"
                    aria-expanded={visible}
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={visible && activeIndex >= 0 ? optionId(activeIndex) : undefined}
                    autoComplete="off"
                />
                <button type="submit" aria-label={t('Tìm')}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <circle cx="11" cy="11" r="7" />
                        <path d="M20 20l-3.5-3.5" />
                    </svg>
                </button>
            </form>

            {visible && (
                <div className="search-box__panel">
                    {mode === 'history' && (
                        <div className="search-box__label">
                            <span>{t('Tìm kiếm gần đây')}</span>
                            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleClearHistory}>
                                {t('Xóa')}
                            </button>
                        </div>
                    )}
                    {mode === 'suggest' && loaded && suggestions.items.length === 0 && (
                        <p className="search-box__empty">{t('Không có gợi ý phù hợp')}</p>
                    )}
                    <ul id={listId} className="search-box__list" role="listbox">
                        {options.map((option, index) => (
                            <li
                                key={option.key}
                                id={optionId(index)}
                                role="option"
                                aria-selected={index === activeIndex}
                                className={`search-box__option${index === activeIndex ? ' is-active' : ''}`}
                                onMouseDown={(e) => e.preventDefault()}
                                onMouseEnter={() => setActiveIndex(index)}
                                onClick={() => go(option.to)}
                            >
                                {option.type === 'article' && (
                                    <span className="search-box__text">
                                        <span className="search-box__title">
                                            <Highlight text={option.article.title} keyword={query} />
                                        </span>
                                        <span className="search-box__meta">{option.article.category}</span>
                                    </span>
                                )}
                                {option.type === 'history' && (
                                    <>
                                        <SearchIcon />
                                        <span className="search-box__title">{option.text}</span>
                                    </>
                                )}
                                {option.type === 'all' && (
                                    <>
                                        <SearchIcon />
                                        <span className="search-box__title search-box__title--all">
                                            {t('Xem tất cả kết quả cho')} “{query}”
                                        </span>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    )
}