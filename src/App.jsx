import { useEffect } from 'react'
import { BrowserRouter, Navigate, Routes, Route, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import SEOHead from './components/SEOHead'
import CookieConsent from './components/CookieConsent'
import Home from './pages/Home'
import JobDetail from './pages/JobDetail'
import Favorites from './pages/Favorites'
import Sources from './pages/Sources'
import Notify from './pages/Notify'
import Articles from './pages/Articles'
import ArticleDetail from './pages/ArticleDetail'
import Contact from './pages/Contact'
import ExamResults from './pages/ExamResults'
import AdminAds from './pages/AdminAds'
import AdminDashboard from './pages/AdminDashboard'
import AdminLogin from './pages/AdminLogin'
import { hasAdminSession } from './services/ads'
import { toPrettyThaiShareUrl } from './utils/shareLink'

function PrettyThaiCopyBridge() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    const onCopy = (event) => {
      const activeTag = document.activeElement?.tagName
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return
      const selected = globalThis.getSelection?.()?.toString() || ''
      if (selected.trim()) return
      if (event.clipboardData) {
        event.clipboardData.setData('text/plain', toPrettyThaiShareUrl(pathname, search))
        event.preventDefault()
      }
    }
    document.addEventListener('copy', onCopy)
    return () => document.removeEventListener('copy', onCopy)
  }, [pathname, search])
  return null
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <SEOHead />
      <PrettyThaiCopyBridge />
      <div className="min-h-screen flex flex-col bg-transparent text-gray-900 font-sans">
        <Header />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/job/:id" element={<JobDetail />} />
            <Route path="/results" element={<ExamResults />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/sources" element={<Sources />} />
            <Route path="/notify" element={<Notify />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/articles" element={<Articles />} />
            <Route path="/articles/:slug" element={<ArticleDetail />} />
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
            <Route path="/admin/ads" element={<RequireAdmin><AdminAds /></RequireAdmin>} />
          </Routes>
        </main>
        <Footer />
        <CookieConsent />
      </div>
    </BrowserRouter>
  )
}

function RequireAdmin({ children }) {
  const location = useLocation()
  if (!hasAdminSession()) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />
  }
  return children
}
