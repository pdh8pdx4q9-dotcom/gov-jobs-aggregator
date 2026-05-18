import { useState, useMemo } from 'react'
import { JOBS, CATEGORIES, REGIONS, getStatus } from '../data/jobs'
import { useFavorites } from '../hooks/useFavorites'
import JobCard from '../components/JobCard'

const SORT_OPTIONS = [
  { id: 'deadline', label: 'หมดเขตใกล้สุด' },
  { id: 'newest', label: 'ล่าสุด' },
  { id: 'positions', label: 'อัตราว่างมากสุด' },
]

export default function Home() {
  const { isFav, toggle } = useFavorites()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [region, setRegion] = useState('all')
  const [sort, setSort] = useState('deadline')
  const [showClosed, setShowClosed] = useState(false)

  const filtered = useMemo(() => {
    let jobs = [...JOBS]

    if (!showClosed) jobs = jobs.filter(j => getStatus(j.deadline) !== 'closed')
    if (category !== 'all') jobs = jobs.filter(j => j.category === category)
    if (region !== 'all') jobs = jobs.filter(j => j.region === region || j.region === 'national')

    if (search.trim()) {
      const q = search.toLowerCase()
      jobs = jobs.filter(j =>
        j.title.toLowerCase().includes(q) ||
        j.department.toLowerCase().includes(q) ||
        j.ministry.toLowerCase().includes(q) ||
        j.tags.some(t => t.includes(q))
      )
    }

    jobs.sort((a, b) => {
      if (sort === 'deadline') return new Date(a.deadline) - new Date(b.deadline)
      if (sort === 'newest') return new Date(b.posted) - new Date(a.posted)
      if (sort === 'positions') return b.positions - a.positions
      return 0
    })

    return jobs
  }, [search, category, region, sort, showClosed])

  const openCount = JOBS.filter(j => getStatus(j.deadline) !== 'closed').length

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 page-in">
      {/* Hero */}
      <div className="relative text-center mb-8 bg-gradient-to-br from-[#003f87] via-[#0055b3] to-[#1a6fd4] rounded-2xl py-8 px-6 overflow-hidden shadow-lg">
        {/* decorative blobs */}
        <div className="absolute -top-6 -left-6 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-8 -right-8 w-40 h-40 bg-[#f5a623]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-2 right-10 w-16 h-16 bg-white/5 rounded-full blur-xl pointer-events-none" />

        <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 relative z-10">
          🏛️ รวมงานราชการไทย
        </h1>
        <p className="text-blue-100 text-sm relative z-10">ค้นหาตำแหน่งงานราชการ รัฐวิสาหกิจ และท้องถิ่นทั่วประเทศ</p>
        <div className="flex justify-center flex-wrap gap-3 mt-4 relative z-10">
          <span className="flex items-center gap-1 bg-white/15 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm border border-white/20">
            🟢 {openCount} ตำแหน่งเปิดรับ
          </span>
          <span className="flex items-center gap-1 bg-white/15 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm border border-white/20">
            📋 รวม {JOBS.length} ตำแหน่ง
          </span>
          <span className="flex items-center gap-1 bg-[#f5a623]/30 text-yellow-100 text-xs px-3 py-1.5 rounded-full backdrop-blur-sm border border-yellow-400/30">
            👥 {JOBS.reduce((s, j) => s + j.positions, 0).toLocaleString()} อัตราว่าง
          </span>
          <span className="flex items-center gap-1 bg-white/15 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm border border-white/20">
            📅 อัปเดต 2026-05-16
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
      <div className="mb-4">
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

        <span className="ml-auto text-xs text-gray-400">{filtered.length} ตำแหน่ง</span>
      </div>

      {/* Job grid */}
      {filtered.length === 0 ? (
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
            {filtered.slice(0, 9).map(job => (
              <JobCard
                key={job.id}
                job={job}
                isFav={isFav(job.id)}
                onToggleFav={toggle}
              />
            ))}
          </div>

          {filtered.length > 9 && (
            <>
              {/* Mid-page ad */}
              <div className="my-6 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 flex items-center justify-center gap-3 py-3 px-4 text-amber-600 text-xs cursor-pointer hover:bg-amber-50 transition-colors group">
                <span className="text-lg">📢</span>
                <div className="text-center">
                  <p className="font-medium group-hover:text-amber-700">พื้นที่โฆษณา — สนใจลงโฆษณาติดต่อ siseof@gmail.com</p>
                </div>
                <span className="ml-auto bg-amber-200 text-amber-700 text-[10px] px-2 py-0.5 rounded font-medium">AD</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.slice(9).map(job => (
                  <JobCard
                    key={job.id}
                    job={job}
                    isFav={isFav(job.id)}
                    onToggleFav={toggle}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
