import { useEffect, useState } from 'react'
import { getLiveApiBase, getStaticDataUrl } from '../utils/apiConfig'
import BrandLogo from './BrandLogo'

const DISMISS_STORAGE_KEY = 'hgr_job_fair_popup_dismissed_v1'
const DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000 // 24 hours unless a bigger event overrides

function getTodayBangkokIso() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date())
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
    return `${map.year}-${map.month}-${map.day}`
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

function shouldSuppressForDismissal(fair) {
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY)
    if (!raw) return false
    const saved = JSON.parse(raw)
    if (!saved || typeof saved !== 'object') return false

    const ageMs = Date.now() - Number(saved.dismissedAt || 0)
    if (ageMs >= DISMISS_COOLDOWN_MS) return false

    // If a bigger/higher-priority Job Fair appears ("หรือจนกว่าจะมีงานที่ใหญ่กว่า"), show the bigger event!
    if ((Number(fair.priorityScore) || 0) > (Number(saved.priorityScore) || 0) && fair.id !== saved.fairId) {
      return false
    }
    return saved.fairId === fair.id
  } catch {
    return false
  }
}

function recordDismissal(fair) {
  try {
    localStorage.setItem(
      DISMISS_STORAGE_KEY,
      JSON.stringify({
        fairId: fair.id,
        priorityScore: Number(fair.priorityScore) || 0,
        dismissedAt: Date.now(),
      }),
    )
  } catch {
    // ignore storage error
  }
}

function formatThaiDateRange(startDate, endDate) {
  if (!startDate) return ''
  const fmt = (iso) => {
    const d = new Date(`${iso}T00:00:00`)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })
  }
  return startDate === endDate || !endDate ? fmt(startDate) : `${fmt(startDate)} – ${fmt(endDate)}`
}

export default function JobFairPopup() {
  const [fairData, setFairData] = useState(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadJobFairs() {
      const apiBase = getLiveApiBase()
      const urls = apiBase
        ? [`${apiBase}/api/job-fairs`, getStaticDataUrl('job-fairs.json')]
        : [getStaticDataUrl('job-fairs.json')]

      for (const url of urls) {
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(3500) })
          if (!res.ok) continue
          const data = await res.json()
          if (cancelled) return

          const todayIso = getTodayBangkokIso()
          const validUpcoming = (Array.isArray(data?.upcomingFairs) ? data.upcomingFairs : []).filter(
            (f) => f?.endDate && f.endDate >= todayIso,
          )
          const featured =
            data?.activePopupFair && data.activePopupFair.endDate >= todayIso
              ? data.activePopupFair
              : validUpcoming[0] || null

          // Truth-first: if no verified upcoming event exists or it already ended, render NO popup
          if (!featured) {
            setFairData(null)
            setOpen(false)
            return
          }

          setFairData({
            featured,
            others: validUpcoming.filter((f) => f.id !== featured.id).slice(0, 3),
          })

          if (!shouldSuppressForDismissal(featured)) {
            setOpen(true)
          }
          return
        } catch {
          // try fallback
        }
      }
    }

    loadJobFairs()
    return () => {
      cancelled = true
    }
  }, [])

  if (!open || !fairData?.featured) {
    return null
  }

  const { featured, others } = fairData

  const handleClose = () => {
    recordDismissal(featured)
    setOpen(false)
  }

  const badgeLabel = featured.isHappeningNow
    ? '🟢 กำลังจัดงานวันนี้!'
    : featured.daysUntilStart === 1
      ? '⚡ จัดงานพรุ่งนี้!'
      : `📅 อีก ${featured.daysUntilStart} วันถึงวันจัดงาน`

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-fair-popup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-5 bg-slate-950/60 backdrop-blur-xs page-in"
    >
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-blue-100 overflow-hidden">
        {/* Top Royal Civic Header */}
        <div className="bg-gradient-to-br from-[#002b60] via-[#004699] to-[#1363c6] px-5 py-4 text-white relative">
          <button
            type="button"
            aria-label="ปิดหน้าต่างแจ้งเตือนงาน Job Fair"
            onClick={handleClose}
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-sm font-bold transition-colors cursor-pointer"
          >
            ✕
          </button>

          <div className="flex items-center gap-2 mb-2">
            <BrandLogo className="w-6 h-6" />
            <span className="text-[11px] font-semibold bg-amber-400/25 text-amber-100 border border-amber-300/30 px-2.5 py-0.5 rounded-full">
              {badgeLabel}
            </span>
            <span className="text-[11px] font-semibold bg-white/15 text-blue-50 px-2.5 py-0.5 rounded-full">
              📍 {featured.province || 'กรุงเทพมหานคร'}
            </span>
          </div>

          <h2 id="job-fair-popup-title" className="text-base sm:text-lg font-extrabold leading-snug pr-7">
            🎪 {featured.title}
          </h2>
          <p className="text-xs text-blue-100 mt-1">
            จัดโดย {featured.organizer || 'กรมการจัดหางาน กระทรวงแรงงาน'}
          </p>
        </div>

        {/* Event Body */}
        <div className="p-5 space-y-3.5 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div>
              <span className="block text-[11px] text-slate-500 font-medium">🗓️ วันที่จัดงาน</span>
              <span className="font-bold text-slate-900">
                {formatThaiDateRange(featured.startDate, featured.endDate)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 font-medium">⏰ เวลา</span>
              <span className="font-bold text-slate-900">{featured.timeText || '09:00 – 16:00 น.'}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="block text-[11px] text-slate-500 font-medium">📍 สถานที่จัดงาน</span>
              <span className="font-semibold text-slate-800">{featured.venue || featured.province}</span>
            </div>
          </div>

          {featured.summary && (
            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
              {featured.summary}
            </p>
          )}

          {others.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                งานนัดพบแรงงานจังหวัดอื่นที่กำลังจะจัดเร็วๆ นี้:
              </p>
              <div className="space-y-1.5">
                {others.map((o) => (
                  <a
                    key={o.id}
                    href={o.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 text-xs bg-blue-50/50 hover:bg-blue-50 px-3 py-1.5 rounded-lg text-slate-700 transition-colors"
                  >
                    <span className="truncate font-medium">
                      📍 {o.province}: {o.title}
                    </span>
                    <span className="text-[11px] text-thai-blue font-semibold shrink-0">
                      {formatThaiDateRange(o.startDate, o.startDate)} ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
            <a
              href={featured.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleClose}
              className="btn-primary flex-1 justify-center text-xs sm:text-sm py-2.5"
            >
              ดูรายละเอียดงาน & ลงทะเบียนที่เพจต้นทาง ↗
            </a>
            <button
              type="button"
              onClick={handleClose}
              className="btn-secondary justify-center text-xs py-2.5 cursor-pointer"
            >
              ปิดหน้าต่างนี้
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
