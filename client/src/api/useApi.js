import { useCallback, useEffect, useMemo, useState } from 'react'

export function useApi(fetcher, params) {
    const paramsKey = JSON.stringify(params)
    const requestParams = useMemo(
        () => (paramsKey === undefined ? undefined : JSON.parse(paramsKey)),
        [paramsKey],
    )
    const [attempt, setAttempt] = useState(0)
    const requestKey = `${paramsKey}|${attempt}`
    const [result, setResult] = useState({ key: null, data: null, error: null })

    useEffect(() => {
        let active = true
        fetcher(requestParams).then(
            (data) => active && setResult({ key: requestKey, data, error: null }),
            (error) => active && setResult({ key: requestKey, data: null, error }),
        )
        return () => {
            active = false
        }
    }, [fetcher, requestKey, requestParams])

    const refetch = useCallback(() => setAttempt((n) => n + 1), [])
    const loading = result.key !== requestKey
    return {
        data: loading ? null : result.data,
        error: loading ? null : result.error,
        loading,
        refetch,
    }
}
