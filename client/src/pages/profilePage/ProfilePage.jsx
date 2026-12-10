import { Link, Navigate, useSearchParams } from 'react-router-dom'
import Avatar from '../../components/comments/Avatar'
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
    { id: 'ho-so', label: 'Hồ sơ' },
    { id: 'mat-khau', label: 'Mật khẩu' },
    { id: 'lich-su', label: 'Lịch sử đọc' },
]

export default function ProfilePage() {
    const { user } = useAuth()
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

                <header className="profile__header">
                    <Avatar name={user.name} size={64} />
                    <div className="profile__identity">
                        <h1>{user.name}</h1>
                        <p>
                            {user.email}
                            {user.provider === 'google' && <span className="profile__badge">Google</span>}
                        </p>
                    </div>
                </header>

                <div className="profile__layout">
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
                    </nav>

                    <section className="profile__panel">
                        {activeTab === 'ho-so' && <ProfileForm user={user} />}
                        {activeTab === 'mat-khau' && <PasswordForm user={user} />}
                        {activeTab === 'lich-su' && <ReadingHistory user={user} />}
                    </section>
                </div>
            </div>
        </div>
    )
}
