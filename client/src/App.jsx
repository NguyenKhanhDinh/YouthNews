import Header from './components/header/Header'
import Footer from './components/footer/Footer'
import CategoryPage from './pages/categoryPage/CategoryPage'
import AuthLayout from './pages/AuthLayout'
import Login from './pages/login/Login'
import Register from './pages/register/Register'
import SearchPage from './pages/SearchPage'
import HomePage from './pages/HomePage/HomePage.jsx'
import ArticleDetailPage from './pages/articleDetailPage/ArticleDetailPage'
import SavedArticlesPage from './pages/SavedArticlesPage'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import NotFoundPage from './pages/notFoundPage/NotFoundPage'
import InfoPage from './pages/infoPage/InfoPage'
import ContactPage from './pages/infoPage/ContactPage'
import { infoPages } from './data/infoPages'
import VideoPage from './pages/videoPage/VideoPage'
import VideoDetailPage from './pages/videoPage/VideoDetailPage'
import PodcastPage from "./pages/podcastPage/PodcastPage.jsx";
import PodcastDetailPage from "./pages/podcastPage/PodcastDetailPage.jsx";
import MagazinePage from "./pages/magazinePage/MagazinePage.jsx";
import MagazineDetailPage from "./pages/magazinePage/MagazineDetailPage.jsx";
import './App.css'
import {Route, Routes} from "react-router-dom";
import BackToTop from './components/backToTop/BackToTop'
import ScrollToTop from './components/scrollToTop/ScrollToTop'

const CategoryPage = lazy(() => import('./pages/categoryPage/CategoryPage'))
const AuthLayout = lazy(() => import('./pages/AuthLayout'))
const Login = lazy(() => import('./pages/login/Login'))
const Register = lazy(() => import('./pages/register/Register'))
const SearchPage = lazy(() => import('./pages/SearchPage'))
const HomePage = lazy(() => import('./pages/HomePage/HomePage.jsx'))
const ArticleDetailPage = lazy(() => import('./pages/articleDetailPage/ArticleDetailPage'))
const SavedArticlesPage = lazy(() => import('./pages/SavedArticlesPage'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const NotFoundPage = lazy(() => import('./pages/notFoundPage/NotFoundPage'))
const InfoPage = lazy(() => import('./pages/infoPage/InfoPage'))
const ContactPage = lazy(() => import('./pages/infoPage/ContactPage'))
const VideoPage = lazy(() => import('./pages/videoPage/VideoPage'))
const VideoDetailPage = lazy(() => import('./pages/videoPage/VideoDetailPage'))
const PodcastPage = lazy(() => import('./pages/podcastPage/PodcastPage.jsx'))
const PodcastDetailPage = lazy(() => import('./pages/podcastPage/PodcastDetailPage.jsx'))
const MagazinePage = lazy(() => import('./pages/magazinePage/MagazinePage.jsx'))
const MagazineDetailPage = lazy(() => import('./pages/magazinePage/MagazineDetailPage.jsx'))

function App() {
    return (
        <div className="app">
            <ScrollToTop />
            <Header />
            <main className="app__main">
                <Routes>
                    <Route path = "/" element={<HomePage />} />
                    <Route path="/chuyen-muc/:slug/:sub" element={<CategoryPage />} />
                    <Route path="/chuyen-muc/:slug" element={<CategoryPage />} />
                    <Route path="/video" element={<VideoPage />} />
                    <Route path="/video/:slug" element={<VideoDetailPage />} />
                    <Route path="/podcast" element={<PodcastPage />} />
                    <Route path="/podcast/:slug" element={<PodcastDetailPage />} />
                    <Route path="/magazine" element={<MagazinePage />} />
                    <Route path="/magazine/:slug" element={<MagazineDetailPage />} />
                    <Route path="/tim-kiem" element={<SearchPage />} />
                    <Route path="/bai-viet/:slug" element={<ArticleDetailPage />} />
                    <Route path="/tin-da-luu" element={<SavedArticlesPage />} />
                    <Route element={<AuthLayout />}>
                        <Route path="/dang-nhap" element={<Login />} />
                        <Route path="/dang-ky" element={<Register />} />
                    </Route>
                    <Route path="/lien-he" element={<ContactPage />} />
                    {infoPages.map((p) => (
                        <Route key={p.path} path={`/${p.path}`} element={<InfoPage page={p} />} />
                    ))}
                    <Route path="/quen-mat-khau" element={<ForgotPassword />} />
                    <Route path="/dat-lai-mat-khau" element={<ResetPassword />} />
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </main>
            <Footer />
            <BackToTop />
        </div>
    )
}

export default App