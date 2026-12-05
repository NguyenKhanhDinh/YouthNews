import { Navigate, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import './Auth.css'
export default function AuthLayout() {
    const { user } = useAuth()
    if (user) return <Navigate to="/" replace />
    return (
        <div className="auth">
            <div className="auth__inner">
                <nav className="auth__tabs" aria-label="Đăng nhập hoặc đăng ký">
                    <NavLink to="/dang-nhap">Đăng nhập</NavLink>
                    <NavLink to="/dang-ky">Đăng ký</NavLink>
                </nav>
                <Outlet />
            </div>
        </div>
    )
}
