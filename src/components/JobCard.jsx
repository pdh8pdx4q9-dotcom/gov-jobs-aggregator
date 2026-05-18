import { Link } from 'react-router-dom'
import { getDaysLeft, getStatus, CATEGORIES } from '../data/jobs'

const CAT_COLORS = {
  central:   { bg: 'bg-blue-50',   border: 'border-l-blue-500',   icon: 'bg-blue-100' },
  local:     { bg: 'bg-green-50',  border: 'border-l-green-500',  icon: 'bg-green-100' },
  soe:       { bg: 'bg-purple-50', border: 'border-l-purple-500', icon: 'bg-purple-100' },
  education: { bg: 'bg-amber-50',  border: 'border-l-amber-500',  icon: 'bg-amber-100' },
  health:    { bg: 'bg-rose-50',   border: 'border-l-rose-500',   icon: 'bg-rose-100' },
  military:  { bg: 'bg-slate-50',  border: 'border-l-slate-500',  icon: 'bg-slate-100' },
  judicial:  { bg: 'bg-indigo-50', border: 'border-l-indigo-500', icon: 'bg-indigo-100' },
}

function StatusBadge({ deadline }) {
  const status = getStatus(deadline)
  const days = getDaysLeft(deadline)
  if (status === 'closed') return <span className="tag-closed">ปิดรับแล้ว</span>
  if (status === 'soon') return <span className="tag-soon">⚡ เหลือ {days} วัน</span>
  return <span className="tag-open">เปิดรับ {days} วัน</span>
}

export default function JobCard({ job, isFav, onToggleFav }) {
  const cat = CATEGORIES.find(c => c.id === job.category)
  const colors = CAT_COLORS[job.category] || { bg: 'bg-white', border: 'border-l-gray-300', icon: 'bg-gray-100' }

  return (
    <div className={`card border-l-4 ${colors.border} hover:shadow-md transition-shadow group relative`}>
      {job.hot && (
        <span className="absolute top-3 right-3 text-xs bg-red-50 text-red-600 border border-red-100 px-2 py-0.5 rounded-full font-medium">
          🔥 Hot
        </span>
      )}

      <div className="flex items-start gap-3 mb-3">
        <div className={`w-10 h-10 rounded-xl ${colors.icon} flex items-center justify-center text-xl shrink-0`}>
          {cat?.icon || '🏛️'}
        </div>
        <div className="flex-1 min-w-0">
          <Link
            to={`/job/${job.id}`}
            className="font-semibold text-gray-900 hover:text-thai-blue transition-colors block leading-tight"
          >
            {job.title}
          </Link>
          <p className="text-sm text-gray-500 mt-0.5 truncate">{job.department}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-gray-500 mb-3">
        <span className="flex items-center gap-1">
          <span>📍</span> {job.location}
        </span>
        <span className="flex items-center gap-1">
          <span>💰</span> {job.salary}
        </span>
        <span className="flex items-center gap-1">
          <span>👥</span> {job.positions} อัตรา
        </span>
        <span className="flex items-center gap-1">
          <span>🎓</span> {job.education}
        </span>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StatusBadge deadline={job.deadline} />
          <span className="text-xs text-gray-400">หมดเขต {new Date(job.deadline).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })}</span>
        </div>
        <button
          onClick={() => onToggleFav(job.id)}
          className={`transition-all text-lg leading-none active:scale-95 ${
            isFav ? 'text-yellow-400' : 'text-gray-200 hover:text-yellow-300 group-hover:text-gray-300'
          }`}
          title={isFav ? 'ลบจาก Wishlist' : 'เพิ่มใน Wishlist'}
        >
          {isFav ? '★' : '☆'}
        </button>
      </div>
    </div>
  )
}
