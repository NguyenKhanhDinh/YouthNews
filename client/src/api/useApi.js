import { useCallback, useEffect, useMemo, useState } from 'react'

export function useApi(fetcher, params) {
    const paramsKey = JSON.stringify(params)
    const stableParams = useMemo(
        () => paramsKey === undefined ? undefined : JSON.parse(paramsKey),
        [paramsKey],
    )
    const [attempt, setAttempt] = useState(0)
    const requestKey = `${paramsKey ?? 'undefined'}|${attempt}`
    const [result, setResult] = useState({ key: null, data: null, error: null })

    useEffect(() => {
        let active = true
        Promise.resolve().then(() => fetcher(stableParams)).then(
            (data) => active && setResult({ key: requestKey, fetcher, data, error: null }),
            (error) => active && setResult({ key: requestKey, fetcher, data: null, error }),
        )
        return () => {
            active = false
        }
    }, [fetcher, requestKey, stableParams])

    const refetch = useCallback(() => setAttempt((n) => n + 1), [])
    const loading = result.key !== requestKey || result.fetcher !== fetcher
    return {
        data: loading ? null : result.data,
        error: loading ? null : result.error,
        loading,
        refetch,
    }
}
