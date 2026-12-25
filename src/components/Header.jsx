import { Link, useLocation } from 'react-router-dom'
import { useFavorites } from '../hooks/useFavorites'
import { hasAdminSession } from '../services/ads'

export default function Header() {
  const { pathname } = useLocation()
  const { favorites } = useFavorites()
  const favCount = favorites.size
  const isAdmin = hasAdminSession()

  const navLink = (to, label, badge = null, matchPrefix = false) => {
    const isActive = matchPrefix ? pathname.startsWith('/admin') : pathname === to
    return (
      <Link
        to={to}
        className={`relative px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
          isActive
            ? 'bg-white/20 text-white shadow-xs'
            : 'text-white/80 hover:text-white hover:bg-white/10'
        }`}
      >
        {label}
        {badge !== null && badge > 0 && (
          <span className="absolute -top-1.5 -right-1 bg-thai-red text-white text-[10px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center leading-none">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </Link>
    )
  }

  return (
    <header className="sticky top-0 z-50 bg-thai-blue border-b border-blue-900/60 shadow-premium">
      <div className="max-w-6xl mx-auto px-4 h-15 py-2 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-xl">
            🏛️
          </span>
          <div className="leading-tight">
            <div className="flex items-baseline">
              <span className="text-white text-base font-bold tracking-tight">หางานราชการ</span>
              <span className="text-thai-gold text-sm font-bold">.com</span>
            </div>
            <p className="hidden md:block text-[10px] text-blue-200">
              ข้อมูลตรงจากหน่วยงานภาครัฐไทย
            </p>
          </div>
        </Link>
        <nav className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto">
          {navLink('/', 'งานทั้งหมด')}
          {navLink('/favorites', '★ Wishlist', favCount)}
          {navLink('/articles', 'บทความ')}
          {navLink('/sources', 'แหล่งสมัคร')}
          {navLink('/notify', '🔔 แจ้งเตือน')}
          {navLink('/contact', '📞 ติดต่อเรา')}
          {isAdmin
            ? navLink('/admin/dashboard', '📊 Admin', null, true)
            : navLink('/admin/login', 'Admin', null, true)}
        </nav>
      </div>
    </header>
  )
}
