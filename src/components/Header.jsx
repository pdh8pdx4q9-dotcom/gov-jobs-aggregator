import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useFavorites } from '../hooks/useFavorites'
import { hasAdminSession } from '../services/ads'
import { copyPrettyThaiLink } from '../utils/shareLink'
import BrandLogo from './BrandLogo'

export default function Header() {
  const { pathname, search } = useLocation()
  const { favorites } = useFavorites()
  const [copiedLink, setCopiedLink] = useState(false)
  const favCount = favorites.size
  const isAdmin = hasAdminSession()

  const handleCopyThaiUrl = async () => {
    const res = await copyPrettyThaiLink(pathname, search)
    if (res.ok) {
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2400)
    }
  }

  const navLink = (to, label, badge = null, matchPrefix = false) => {
    const isActive = matchPrefix ? pathname.startsWith('/admin') : pathname === to
    return (
      <Link
        to={to}
        className={`relative px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
          isActive
            ? 'bg-white/20 text-white shadow-xs'
            : 'text-white/85 hover:text-white hover:bg-white/10'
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
      <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 sm:h-15 py-1.5 flex items-center justify-between gap-2.5">
        <Link to="/" className="flex items-center gap-2 shrink-0 group">
          <BrandLogo className="w-8 h-8 sm:w-9 sm:h-9 group-hover:scale-105 transition-transform" />
          <div className="leading-tight">
            <div className="flex items-baseline">
              <span className="text-blue-200 text-[11px] sm:text-xs font-bold mr-0.5">www.</span>
              <span className="text-white text-sm sm:text-base font-extrabold tracking-tight">หางานราชการ</span>
              <span className="text-thai-gold text-xs sm:text-sm font-extrabold">.com</span>
            </div>
            <p className="hidden md:block text-[10px] text-blue-200">
              ศูนย์รวมประกาศงานและผลสอบภาครัฐ
            </p>
          </div>
        </Link>
        <nav className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar">
          {navLink('/', 'งานทั้งหมด')}
          {navLink('/results', '📋 ประกาศผลสอบ')}
          {navLink('/favorites', '★ งานที่บันทึก', favCount)}
          {navLink('/sources', 'แหล่งสมัคร')}
          {navLink('/articles', 'บทความ')}
          {navLink('/notify', '🔔 แจ้งเตือน')}
          {navLink('/contact', '📞 ติดต่อ')}
          {isAdmin
            ? navLink('/admin/dashboard', '📊 Admin', null, true)
            : navLink('/admin/login', 'Admin', null, true)}
          <button
            type="button"
            onClick={handleCopyThaiUrl}
            title="คัดลอกลิงก์ภาษาไทย www.หางานราชการ.com สำหรับส่งในกลุ่ม LINE / Facebook"
            className={`ml-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap cursor-pointer border shrink-0 ${
              copiedLink
                ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                : 'bg-[#f5a623]/25 hover:bg-[#f5a623]/40 text-amber-200 border-amber-300/40'
            }`}
          >
            {copiedLink ? '✓ คัดลอก www.หางานราชการ.com แล้ว' : '🔗 แชร์ลิงก์ไทย'}
          </button>
        </nav>
      </div>
    </header>
  )
}
