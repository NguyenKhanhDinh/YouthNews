import { Link, Navigate, useSearchParams } from 'react-router-dom'
import AvatarEditor from './AvatarEditor'
import { useAuth } from '../../auth/useAuth'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import PasswordForm from './PasswordForm'
import ProfileForm from './ProfileForm'
import ReadingHistory from './ReadingHistory'
import '../educationPage/EducationPage.css'
import '../Auth.css'
import '../register/Register.css'
import './ProfilePage.css'

const TABS = [
    { id: 'ho-so', label: 'Thông tin tài khoản' },
    { id: 'mat-khau', label: 'Đổi mật khẩu' },
    { id: 'lich-su', label: 'Lịch sử đọc' },
]

export default function ProfilePage() {
    const { user, logout } = useAuth()
    const [params] = useSearchParams()
    useDocumentTitle('Tài khoản của tôi')

    if (!user) return <Navigate to="/dang-nhap" replace state={{ from: '/tai-khoan' }} />

    const activeTab = TABS.find((tab) => tab.id === params.get('tab'))?.id ?? TABS[0].id

    return (
        <div className="profile">
            <div className="profile__container">
                <div className="education-page__breadcrumb">
                    <Link to="/">Trang chủ</Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">Tài khoản của tôi</span>
                </div>

                <div className="profile__layout">
                    <aside className="profile__side">
                        <AvatarEditor user={user} />
                        <div className="profile__identity">
                            <h1>{user.name}</h1>
                            <p>
                                {user.email}
                                {user.provider === 'google' && <span className="profile__badge">Google</span>}
                            </p>
                        </div>
                        <nav className="profile__tabs" aria-label="Tài khoản">
                            {TABS.map((tab) => (
                                <Link
                                    key={tab.id}
                                    to={{ search: `?tab=${tab.id}` }}
                                    className={tab.id === activeTab ? 'is-active' : ''}
                                    aria-current={tab.id === activeTab ? 'page' : undefined}
                                >
                                    {tab.label}
                                </Link>
                            ))}
                            <Link to="/tin-da-luu">Tin đã lưu</Link>
                            <button type="button" onClick={logout}>Đăng xuất</button>
                        </nav>
                    </aside>

                    <section className="profile__panel">
                        <h2 className="profile__title">{TABS.find((tab) => tab.id === activeTab).label}</h2>
                        {activeTab === 'ho-so' && <ProfileForm user={user} />}
                        {activeTab === 'mat-khau' && <PasswordForm user={user} />}
                        {activeTab === 'lich-su' && <ReadingHistory user={user} />}
                    </section>
                </div>
            </div>
        </div>
    )
}
