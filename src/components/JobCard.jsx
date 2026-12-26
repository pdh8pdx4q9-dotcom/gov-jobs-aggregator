import { Link } from 'react-router-dom'
import { getDaysLeft, getStatus } from '../data/jobs'
import { cleanField, cleanJobHeading } from '../utils/formatField'
import { getExamStage } from '../utils/examResults'
import AgencyLogo from './AgencyLogo'

const CAT_COLORS = {
  central:   { bg: 'bg-blue-50',   border: 'border-l-blue-500',   icon: 'bg-blue-100' },
  local:     { bg: 'bg-green-50',  border: 'border-l-green-500',  icon: 'bg-green-100' },
  soe:       { bg: 'bg-purple-50', border: 'border-l-purple-500', icon: 'bg-purple-100' },
  edu:       { bg: 'bg-amber-50',  border: 'border-l-amber-500',  icon: 'bg-amber-100' },
  hospital:  { bg: 'bg-rose-50',   border: 'border-l-rose-500',   icon: 'bg-rose-100' },
  police:    { bg: 'bg-slate-50',  border: 'border-l-slate-500',  icon: 'bg-slate-100' },
  judge:     { bg: 'bg-indigo-50', border: 'border-l-indigo-500', icon: 'bg-indigo-100' },
}

function StatusBadge({ deadline, examStage }) {
  if (examStage === 'result_announced') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
        ประกาศผลสอบ
      </span>
    )
  }
  if (examStage === 'shortlist_announced') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-100 text-indigo-800">
        ประกาศรายชื่อสอบ
      </span>
    )
  }
  const status = getStatus(deadline)
  const days = getDaysLeft(deadline)
  if (status === 'closed') return <span className="tag-closed">หมดเขตรับสมัครแล้ว</span>
  if (days === null) return <span className="tag-open">ดูในประกาศ</span>
  if (status === 'soon') return <span className="tag-soon">⚡ เหลือ {days} วัน</span>
  return <span className="tag-open">เปิดรับ {days} วัน</span>
}

export default function JobCard({ job, isFav, onToggleFav }) {
  const colors = CAT_COLORS[job.category] || { bg: 'bg-white', border: 'border-l-gray-300', icon: 'bg-gray-100' }
  const status = getStatus(job.deadline)
  const examStage = getExamStage(job)
  const isExamAnnouncement = examStage === 'result_announced' || examStage === 'shortlist_announced'
  const isArchived = Boolean(job.is_archived)
  const isClosed = status === 'closed' && !isExamAnnouncement
  const deadlineText = job.deadline
    ? new Date(job.deadline).toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: '2-digit',
      })
    : isExamAnnouncement
      ? 'เช็ครายละเอียดผลสอบ'
      : 'ตามประกาศ'

  return (
    <article
      data-status={status}
      className={`card border-l-4 ${
        isArchived
          ? 'bg-slate-50 border-slate-200 border-l-slate-400'
          : isClosed
            ? 'bg-red-50 border-red-200 border-l-red-600'
            : colors.border
      } hover:shadow-md transition-shadow group relative overflow-hidden`}
    >
      <Link
        to={`/job/${job.id}`}
        aria-label={`ดูรายละเอียดตำแหน่ง ${job.title}`}
        className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-thai-blue focus-visible:ring-offset-2"
      />

      {isArchived ? (
        <span className="absolute top-3 right-3 z-10 text-[11px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-semibold pointer-events-none">
          📦 คลังงานเก่า (&gt;1 ปี)
        </span>
      ) : examStage === 'result_announced' ? (
        <span className="absolute top-3 right-3 z-10 text-[11px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold pointer-events-none">
          🏆 ประกาศผลสอบแล้ว
        </span>
      ) : examStage === 'shortlist_announced' ? (
        <span className="absolute top-3 right-3 z-10 text-[11px] bg-indigo-100 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded-full font-semibold pointer-events-none">
          📋 รายชื่อผู้มีสิทธิ์สอบ
        </span>
      ) : job.hot ? (
        <span className="absolute top-3 right-3 z-10 text-xs bg-red-50 text-red-600 border border-red-100 px-2 py-0.5 rounded-full font-medium pointer-events-none">
          🔥 Hot
        </span>
      ) : null}

      <div className="relative z-10 pointer-events-none flex items-start gap-3 mb-3">
        <AgencyLogo job={job} sizeClass="w-12 h-12" imgClass="w-10 h-10" />
        <div className="flex-1 min-w-0">
          <p className={`text-base font-bold ${isClosed ? 'text-red-950' : 'text-gray-900 group-hover:text-thai-blue'} transition-colors block leading-snug`}>
            {cleanJobHeading(job.title, job.department)}
          </p>
          <p className={`text-sm mt-0.5 font-medium truncate ${isClosed ? 'text-red-700' : 'text-gray-600'}`}>{cleanField(job.department)}</p>
        </div>
      </div>

      <div className={`relative z-10 pointer-events-none grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:text-sm mb-3 ${isClosed ? 'text-red-800' : 'text-gray-600'}`}>
        <span className="flex items-center gap-1 truncate">
          <span>📍</span> {cleanField(job.location)}
        </span>
        <span className="flex items-center gap-1 truncate">
          <span>💰</span> {cleanField(job.salary)}
        </span>
        <span className="flex items-center gap-1">
          <span>👥</span> {job.positions ? `${job.positions} อัตรา` : ''}
        </span>
        <span className="flex items-center gap-1 truncate">
          <span>🎓</span> {cleanField(job.education)}
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="pointer-events-none flex items-center gap-2">
          <StatusBadge deadline={job.deadline} examStage={examStage} />
          <span className={`text-xs ${isClosed ? 'font-medium text-red-700' : 'text-gray-400'}`}>
            {isExamAnnouncement
              ? (job.posted
                  ? `ประกาศเมื่อ ${new Date(job.posted).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })}`
                  : deadlineText)
              : isClosed
                ? `หมดเขต ${deadlineText} รับสมัครแล้ว`
                : `หมดเขต ${deadlineText}`}
          </span>
        </div>
        <button
          onClick={() => onToggleFav(job.id)}
          className={`relative z-20 pointer-events-auto transition-all text-lg leading-none active:scale-95 ${
            isFav ? 'text-yellow-400' : 'text-gray-200 hover:text-yellow-300 group-hover:text-gray-300'
          }`}
          title={isFav ? 'ลบจาก Wishlist' : 'เพิ่มใน Wishlist'}
        >
          {isFav ? '★' : '☆'}
        </button>
      </div>
    </article>
  )
}
