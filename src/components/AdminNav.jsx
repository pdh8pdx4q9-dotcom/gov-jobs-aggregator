import { Link, useLocation } from 'react-router-dom'

export default function AdminNav() {
  const { pathname } = useLocation()

  const tabs = [
    { to: '/admin/dashboard', label: '📊 รายงานตำแหน่งที่เพิ่ม (Dashboard)' },
    { to: '/admin/ads', label: '📢 จัดการโฆษณา (Ads)' },
  ]

  return (
    <div className="flex flex-wrap items-center gap-2 mb-6 border-b border-gray-200 pb-3">
      {tabs.map((tab) => {
        const active = pathname === tab.to
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              active
                ? 'bg-thai-blue text-white shadow-sm'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-thai-blue hover:text-thai-blue'
            }`}
          >
            {tab.label}
          </Link>
        )
      })}
    </div>
  )
}
