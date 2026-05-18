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
      <div className="text-center mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
          🏛️ รวมงานราชการไทย
        </h1>
        <p className="text-gray-500 text-sm">ค้นหาตำแหน่งงานราชการ รัฐวิสาหกิจ และท้องถิ่นทั่วประเทศ</p>
        <div className="flex justify-center flex-wrap gap-4 mt-3 text-xs text-gray-400">
          <span>🟢 {openCount} ตำแหน่งเปิดรับ</span>
          <span>📋 รวม {JOBS.length} ตำแหน่ง</span>
          <span>👥 {JOBS.reduce((s, j) => s + j.positions, 0).toLocaleString()} อัตราว่าง</span>
          <span>📅 อัปเดต 2026-05-16</span>
        </div>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(job => (
            <JobCard
              key={job.id}
              job={job}
              isFav={isFav(job.id)}
              onToggleFav={toggle}
            />
          ))}
        </div>
      )}
    </div>
  )
}
