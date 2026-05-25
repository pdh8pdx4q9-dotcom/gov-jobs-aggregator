import { useState, useEffect, useRef } from 'react'
import { CATEGORIES, REGIONS, getStatus } from '../data/jobs'
import { useFavorites } from '../hooks/useFavorites'
import { useJobs } from '../hooks/useJobs'
import JobCard from '../components/JobCard'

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
  const [pageSize, setPageSize] = useState(20)
  const [page, setPage] = useState(1)

  const searchRef = useRef(null)
  const jobListRef = useRef(null)

  const { jobs: apiJobs, stats, loading, error, fromApi } = useJobs({ search, category, region, sort })

  const filtered = showClosed ? apiJobs : apiJobs.filter(j => getStatus(j.deadline) !== 'closed')
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)
  const latestUpdateLabel = formatThaiDate(stats.latestUpdate)

  useEffect(() => { setPage(1) }, [search, category, region, sort, showClosed, pageSize])

  const scrollToSearch = () => searchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const scrollToJobs = () => jobListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 page-in">
      {/* Hero */}
      <div className="relative text-center mb-8 bg-gradient-to-br from-[#003f87] via-[#0055b3] to-[#1a6fd4] rounded-2xl py-8 px-6 overflow-hidden shadow-lg">
        <div className="absolute -top-6 -left-6 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-8 -right-8 w-40 h-40 bg-[#f5a623]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-2 right-10 w-16 h-16 bg-white/5 rounded-full blur-xl pointer-events-none" />

        <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 relative z-10">
          🏛️ รวมงานราชการไทย
        </h1>
        <button
          onClick={scrollToSearch}
          className="text-blue-100 text-sm relative z-10 hover:text-white transition-colors underline-offset-2 hover:underline cursor-pointer"
        >
          ค้นหาตำแหน่งงานราชการ รัฐวิสาหกิจ และท้องถิ่นทั่วประเทศ
        </button>
        <div className="flex justify-center flex-wrap gap-3 mt-4 relative z-10">
          <button
            onClick={() => { setShowClosed(false); setCategory('all'); setRegion('all'); scrollToJobs() }}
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
          <span className="flex items-center gap-1 bg-white/15 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm border border-white/20" title={`ข้อมูลล่าสุดจาก${fromApi ? 'ฐานข้อมูล' : 'ข้อมูล Offline'}`}>
            📅 อัปเดต {latestUpdateLabel}{fromApi && <span className="ml-1 text-[9px] bg-green-400/30 text-green-200 px-1 rounded">DB</span>}
          </span>
        </div>
      </div>

      {/* Ad Banner */}
      <div className="mb-5 rounded-xl border-2 border-dashed border-gray-200 bg-white/60 flex items-center justify-center gap-3 py-3 px-4 text-gray-400 text-xs hover:border-thai-gold hover:bg-yellow-50/40 transition-colors group cursor-pointer">
        <span className="text-lg">📢</span>
        <div className="text-center">
          <p className="font-medium text-gray-500 group-hover:text-thai-gold transition-colors">พื้นที่โฆษณา</p>
          <p>ติดต่อลงโฆษณา: siseof@gmail.com</p>
        </div>
        <span className="ml-auto bg-gray-100 group-hover:bg-yellow-100 text-gray-400 group-hover:text-thai-gold text-[10px] px-2 py-0.5 rounded font-medium transition-colors">AD</span>
      </div>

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
      <div className="flex flex-wrap items-center gap-3 mb-6 pb-4 border-b border-gray-100">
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

        <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer">
          <input
            type="checkbox"
            checked={showClosed}
            onChange={e => setShowClosed(e.target.checked)}
            className="rounded"
          />
          แสดงที่ปิดรับแล้ว
        </label>

        <div className="flex items-center gap-1.5 text-xs text-gray-500">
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

        <span className="ml-auto flex items-center gap-2 text-xs text-gray-400">
          {loading ? '⏳ กำลังโหลด...' : `${filtered.length} ตำแหน่ง`}
          {fromApi && !loading && <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded text-[10px] font-medium">🗄️ DB</span>}
          {error && <span className="text-amber-500 text-[10px]" title={error}>⚠️ Offline</span>}
        </span>
      </div>

      {/* Job grid */}
      <div ref={jobListRef} />
      {loading ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-4xl mb-3 animate-pulse">🔍</div>
          <p>กำลังโหลดข้อมูลจากฐานข้อมูล...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🔍</div>
          <p className="text-lg">ไม่พบตำแหน่งที่ตรงกับเงื่อนไข</p>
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2 flex-wrap">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg text-sm border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
                className="px-3 py-1.5 rounded-lg text-sm border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ถัดไป →
              </button>

              <span className="text-xs text-gray-400 ml-2">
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
