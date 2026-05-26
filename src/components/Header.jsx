import { Link, useLocation } from 'react-router-dom'
import { useFavorites } from '../hooks/useFavorites'
import { hasAdminSession } from '../services/ads'

export default function Header() {
  const { pathname } = useLocation()
  const { favorites } = useFavorites()
  const favCount = favorites.size
  const isAdmin = hasAdminSession()

  const navLink = (to, label, badge = null) => (
    <Link
      to={to}
      className={`relative px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
        pathname === to
          ? 'bg-white/20 text-white'
          : 'text-white/75 hover:text-white hover:bg-white/10'
      }`}
    >
      {label}
      {badge !== null && badge > 0 && (
        <span className="absolute -top-1.5 -right-1 bg-thai-red text-white text-[10px] font-bold
          min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center leading-none">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </Link>
  )

  return (
    <header className="sticky top-0 z-50 bg-thai-blue shadow-md">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <span className="text-2xl">🏛️</span>
          <div className="hidden sm:block">
            <span className="text-white text-base font-bold">งานราชการ</span>
            <span className="text-thai-gold text-base font-bold">ไทย</span>
          </div>
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto">
          {navLink('/', 'งานทั้งหมด')}
          {navLink('/favorites', '★ Wishlist', favCount)}
          {navLink('/articles', 'บทความ')}
          {navLink('/sources', 'แหล่งสมัคร')}
          {navLink('/notify', '🔔 แจ้งเตือน')}
          {isAdmin ? navLink('/admin/ads', '⚙️ Ads') : navLink('/admin/login', 'Admin')}
        </nav>
      </div>
    </header>
  )
}
