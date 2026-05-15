import { Link, useLocation } from 'react-router-dom'

export default function Header() {
  const { pathname } = useLocation()

  const navLink = (to, label) => (
    <Link
      to={to}
      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
        pathname === to
          ? 'bg-thai-blue text-white'
          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
      }`}
    >
      {label}
    </Link>
  )

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <span className="text-2xl">🏛️</span>
          <div className="hidden sm:block">
            <span className="text-thai-blue text-base font-bold">งานราชการ</span>
            <span className="text-thai-red text-base font-bold">ไทย</span>
          </div>
        </Link>
        <nav className="flex items-center gap-1">
          {navLink('/', 'งานทั้งหมด')}
          {navLink('/favorites', '★ Wishlist')}
          {navLink('/sources', 'แหล่งสมัคร')}
          {navLink('/notify', '🔔 แจ้งเตือน')}
        </nav>
      </div>
    </header>
  )
}
