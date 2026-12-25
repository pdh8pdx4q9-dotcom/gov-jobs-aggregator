import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES, REGIONS, getStatus } from '../data/jobs'
import { useFavorites } from '../hooks/useFavorites'
import { useJobs } from '../hooks/useJobs'
import JobCard from '../components/JobCard'
import PublicAd from '../components/PublicAd'

const SORT_OPTIONS = [
  { id: 'deadline', label: 'หมดเขตใกล้สุด' },
  { id: 'newest', label: 'ล่าสุด' },
  { id: 'positions', label: 'อัตราว่างมากสุด' },
]

const PAGE_SIZES = [10, 20, 50, 100]

export default function Home() {
  const { isFav, toggle } = useFavorites()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [region, setRegion] = useState('all')
  const [sort, setSort] = useState('deadline')
  const [showClosed, setShowClosed] = useState(false)
  const [includeArchived, setIncludeArchived] = useState(false)
  const [pageSize, setPageSize] = useState(20)
  const [page, setPage] = useState(1)

  const searchRef = useRef(null)
  const jobListRef = useRef(null)

  const { jobs: apiJobs, stats, archivedMatchCount, loading, error, fromApi } = useJobs({
    search,
    category,
    region,
    sort,
    includeArchived,
  })

  const showClosedOrArchived = showClosed || includeArchived || Boolean(search.trim())
  const filtered = showClosedOrArchived
    ? apiJobs
    : apiJobs.filter(j => getStatus(j.deadline) !== 'closed')
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)
  const latestUpdateLabel = formatThaiDate(stats.latestUpdate)
  const latestUpdateSourceLabel = getLatestUpdateSourceLabel(stats.latestUpdateSource, fromApi)

  useEffect(() => { setPage(1) }, [search, category, region, sort, showClosed, includeArchived, pageSize])

  const scrollToSearch = () => searchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const scrollToJobs = () => jobListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 page-in">
      {/* Hero */}
      <div className="relative text-center mb-4 bg-gradient-to-br from-[#00316e] via-[#004a9f] to-[#1363c6] rounded-2xl py-8 px-6 overflow-hidden shadow-premium border border-blue-900/30">
        <div className="absolute -top-6 -left-6 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-8 -right-8 w-40 h-40 bg-[#f5a623]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-2 right-10 w-16 h-16 bg-white/5 rounded-full blur-xl pointer-events-none" />

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-blue-100 text-[11px] font-medium mb-3 relative z-10">
          🛡️ หางานราชการ.com · คัดกรองเฉพาะประกาศจากเว็บไซต์หน่วยงานภาครัฐโดยตรง
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 relative z-10">
          🏛️ รวมงานราชการไทย
        </h1>
        <button
          onClick={scrollToSearch}
          className="text-blue-100 text-sm relative z-10 hover:text-white transition-colors underline-offset-2 hover:underline cursor-pointer"
        >
          ค้นหาตำแหน่งงานราชการ รัฐวิสาหกิจ และท้องถิ่นทั่วประเทศ พร้อมลิงก์และเอกสารต้นสังกัด
        </button>
        <div className="flex justify-center flex-wrap gap-3 mt-4 relative z-10">
          <button
            onClick={() => { setShowClosed(false); setIncludeArchived(false); setCategory('all'); setRegion('all'); scrollToJobs() }}
            className="flex items-center gap-1 bg-white/15 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm border border-white/20 hover:bg-white/25 hover:scale-105 transition-all cursor-pointer"
          >
            🟢 {stats.openJobs.toLocaleString()} ตำแหน่งเปิดรับ
          </button>
          <button
            onClick={() => { setShowClosed(true); setCategory('all'); setRegion('all'); scrollToJobs() }}
            className="flex items-center gap-1 bg-white/15 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm border border-white/20 hover:bg-white/25 hover:scale-105 transition-all cursor-pointer"
          >
            📋 รวม {stats.totalJobs.toLocaleString()} ตำแหน่ง
          </button>
          <button
            onClick={() => { setSort('positions'); setShowClosed(false); scrollToJobs() }}
            className="flex items-center gap-1 bg-[#f5a623]/30 text-yellow-100 text-xs px-3 py-1.5 rounded-full backdrop-blur-sm border border-yellow-400/30 hover:bg-[#f5a623]/50 hover:scale-105 transition-all cursor-pointer"
          >
            👥 {stats.totalPositions.toLocaleString()} อัตราว่าง
          </button>
          <span className="flex items-center gap-1 bg-white/15 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm border border-white/20" title={latestUpdateSourceLabel.title}>
            📅 อัปเดตล่าสุด {latestUpdateLabel}
            <span className={`ml-1 text-[9px] px-1 rounded ${latestUpdateSourceLabel.className}`}>
              {latestUpdateSourceLabel.badge}
            </span>
          </span>
          <span
            className="flex items-center gap-1 bg-emerald-400/20 text-emerald-100 text-xs px-3 py-1.5 rounded-full backdrop-blur-sm border border-emerald-300/30"
            title="ระบบดึงข้อมูลจากเว็บไซต์ทางการของหน่วยงานราชการโดยตรงทุกเช้า เวลา 07:00 น."
          >
            ⏰ อัปเดตทุกเช้า 07:00 น.
          </span>
        </div>
      </div>

      {/* Official Trust & Contact Strip */}
      <div className="mb-5 rounded-xl bg-white border border-blue-100 shadow-xs px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="flex items-center gap-1 font-medium text-slate-800">
            <span className="text-emerald-600">✓</span> แหล่งข้อมูลราชการแท้ (.go.th / .or.th)
          </span>
          <span className="hidden sm:inline text-slate-300">|</span>
          <span>ไม่เก็บค่าธรรมเนียมสมัครสอบ · เชื่อมตรงสู่เว็บต้นสังกัด</span>
        </div>
        <Link
          to="/contact"
          className="font-semibold text-thai-blue hover:underline inline-flex items-center gap-1"
        >
          📞 ติดต่อเรา / แจ้งประกาศสอบ →
        </Link>
      </div>

      {/* Ad Banner — home_top */}
      <PublicAd placement="home_top" />

      {/* Search */}
      <div className="mb-4" ref={searchRef}>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍 ค้นหาตำแหน่ง หน่วยงาน หรือกระทรวง..."
          className="input-field text-base"
        />
      </div>

      {/* Category pills */}
      <div className="flex flex-wrap gap-2 mb-4">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              category === cat.id
                ? 'bg-thai-blue text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-thai-blue hover:text-thai-blue'
            }`}
          >
            <span>{cat.icon}</span>
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Filters row */}
      <div className="flex flex-wrap items-center gap-3 mb-6 pb-4 border-b border-gray-200">
        <select
          value={region}
          onChange={e => setRegion(e.target.value)}
          className="input-field w-auto py-1.5 text-xs"
        >
          {REGIONS.map(r => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>

        <select
          value={sort}
          onChange={e => setSort(e.target.value)}
          className="input-field w-auto py-1.5 text-xs"
        >
          {SORT_OPTIONS.map(s => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>

        <label className="flex items-center gap-1.5 text-xs text-gray-700 font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={showClosed}
            onChange={e => setShowClosed(e.target.checked)}
            className="rounded"
          />
          แสดงที่ปิดรับแล้ว
        </label>

        <label
          className="flex items-center gap-1.5 text-xs text-gray-700 font-medium cursor-pointer"
          title="ค้นหารวมประกาศที่หมดเขตเกิน 3 เดือนซึ่งถูกย้ายไปเก็บใน Temp Archive Database"
        >
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={e => setIncludeArchived(e.target.checked)}
            className="rounded"
          />
          📦 ค้นหาคลังงานเก่า (&gt;3 เดือน{stats.archivedJobs ? `: ${stats.archivedJobs}` : ''})
        </label>

        <div className="flex items-center gap-1.5 text-xs text-gray-600">
          <span>แสดง</span>
          <select
            value={pageSize}
            onChange={e => setPageSize(Number(e.target.value))}
            className="input-field w-auto py-1 text-xs"
          >
            {PAGE_SIZES.map(n => (
              <option key={n} value={n}>{n} รายการ</option>
            ))}
          </select>
        </div>

        <span className="ml-auto flex items-center gap-2 text-xs text-gray-600 font-medium">
          {loading ? '⏳ กำลังโหลด...' : `${filtered.length} ตำแหน่ง`}
          {fromApi && !loading && <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded text-[10px] font-medium">🗄️ DB</span>}
          {error && <span className="text-amber-600 text-[10px]" title={error}>⚠️ Offline</span>}
        </span>
      </div>

      {/* Job grid */}
      <div ref={jobListRef} />
      {archivedMatchCount > 0 && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-2.5 text-xs text-slate-700 flex items-center justify-between gap-2">
          <span>
            📦 รวมผลค้นหาจาก <strong>คลังงานเก่า (หมดเขตเกิน 3 เดือน ใน Temp Database)</strong> จำนวน {archivedMatchCount.toLocaleString()} รายการ
          </span>
          {includeArchived && !search.trim() && (
            <button
              type="button"
              onClick={() => setIncludeArchived(false)}
              className="text-thai-blue font-semibold hover:underline"
            >
              ซ่อนคลังงานเก่า
            </button>
          )}
        </div>
      )}
      {loading ? (
        <div className="text-center py-20 text-gray-500">
          <div className="text-4xl mb-3 animate-pulse">🔍</div>
          <p>กำลังโหลดข้อมูลจากฐานข้อมูล...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-600">
          <div className="text-5xl mb-3">🔍</div>
          <p className="text-lg font-medium text-gray-800">ไม่พบตำแหน่งที่ตรงกับเงื่อนไข</p>
          <button
            onClick={() => { setSearch(''); setCategory('all'); setRegion('all') }}
            className="btn-secondary mt-4"
          >
            ล้างตัวกรอง
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginated.map(job => (
              <JobCard
                key={job.id}
                job={job}
                isFav={isFav(job.id)}
                onToggleFav={toggle}
              />
            ))}
          </div>

          {/* Ad Banner — home_middle */}
          <PublicAd placement="home_middle" className="mt-6 mb-2" />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2 flex-wrap">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg text-sm border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ← ก่อนหน้า
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                .reduce((acc, p, idx, arr) => {
                  if (idx > 0 && p - arr[idx - 1] > 1) acc.push('…')
                  acc.push(p)
                  return acc
                }, [])
                .map((item, idx) =>
                  item === '…' ? (
                    <span key={`ellipsis-${idx}`} className="px-2 text-gray-400 text-sm">…</span>
                  ) : (
                    <button
                      key={item}
                      onClick={() => setPage(item)}
                      className={`min-w-[36px] px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                        item === page
                          ? 'bg-thai-blue text-white border-thai-blue'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}

              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 rounded-lg text-sm border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ถัดไป →
              </button>

              <span className="text-xs text-gray-500 ml-2">
                หน้า {page}/{totalPages} ({filtered.length} รายการ)
              </span>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function formatThaiDate(value) {
  if (!value) return 'ไม่ระบุ'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'ไม่ระบุ'

  return new Intl.DateTimeFormat('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function getLatestUpdateSourceLabel(source, fromApi) {
  if (!fromApi) {
    return {
      badge: 'Offline',
      title: 'ข้อมูลล่าสุดจากชุดข้อมูล Offline',
      className: 'bg-white/20 text-blue-100',
    }
  }

  if (source === 'ingest_run') {
    return {
      badge: '🗄️ DB ingest',
      title: 'ข้อมูลล่าสุดจากรอบรันสคริปต์อัปเดตงานในฐานข้อมูล',
      className: 'bg-green-400/30 text-green-100',
    }
  }

  return {
    badge: '🗄️ DB jobs',
    title: 'ข้อมูลล่าสุดจากตารางงานในฐานข้อมูล',
    className: 'bg-green-400/30 text-green-100',
  }
}
