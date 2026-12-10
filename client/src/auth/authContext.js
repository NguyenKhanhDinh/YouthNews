import { createContext } from 'react'

export const AuthContext = createContext({
    user: null,
    login: async () => {
        throw new Error('AuthProvider chưa được bọc quanh ứng dụng')
    },
    loginWithGoogle: async () => {
        throw new Error('AuthProvider chưa được bọc quanh ứng dụng')
    },
    logout: () => {},
    updateProfile: async () => {
        throw new Error('AuthProvider chưa được bọc quanh ứng dụng')
    },
})