import { useEffect, useMemo, useState } from 'react'

const API_URL = 'http://localhost:8000/toxicity'
const THRESHOLD = 0.6

async function isToxic(text) {
    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        })
        if (!res.ok) return false
        const data = await res.json()
        return String(data.label).toLowerCase() === 'toxic' && data.score >= THRESHOLD
    } catch {
        return false
    }
}

export default function useModeration(comments) {
    const [results, setResults] = useState({})

    useEffect(() => {
        let active = true
        comments
            .filter((c) => !(c.content in results))
            .forEach((c) => {
                isToxic(c.content).then((value) => {
                    if (active) setResults((current) => ({ ...current, [c.content]: value }))
                })
            })
        return () => {
            active = false
        }
    }, [comments, results])

    return useMemo(() => {
        const shown = comments.filter((c) => c.isMine || results[c.content] === false)
        const ids = new Set(shown.map((c) => c.id))
        return shown
            .filter((c) => !c.parentId || ids.has(c.parentId))
            .map((c) => ({ ...c, flagged: c.isMine && results[c.content] === true }))
    }, [comments, results])
}   