import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { SESSION_KEY, getSession, logout as clearSession } from '../api/authApi'
import { AuthContext } from './authContext'

export default function AuthProvider({ children }) {

    const [user, setUser] = useState(getSession)

    useEffect(() => {
        const onStorage = (event) => {
            if (event.key === null || event.key === SESSION_KEY) setUser(getSession())
        }
        window.addEventListener('storage', onStorage)
        return () => window.removeEventListener('storage', onStorage)
    }, [])

    const login = useCallback(async (credentials) => {
        const loggedIn = await api.login(credentials)
        setUser(loggedIn)
        return loggedIn
    }, [])

    const loginWithGoogle = useCallback(async (account) => {
        const loggedIn = await api.loginWithGoogle(account)
        setUser(loggedIn)
        return loggedIn
    }, [])

    const logout = useCallback(() => {
        clearSession()
        setUser(null)
    }, [])

    const value = useMemo(
        () => ({ user, login, loginWithGoogle, logout }),
        [user, login, loginWithGoogle, logout],
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
