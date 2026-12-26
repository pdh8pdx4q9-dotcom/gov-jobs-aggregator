import { useState, useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CATEGORIES, REGIONS, getStatus } from '../data/jobs'
import { useFavorites } from '../hooks/useFavorites'
import { useJobs } from '../hooks/useJobs'
import { useArticles } from '../hooks/useArticles'
import JobCard from '../components/JobCard'
import PublicAd from '../components/PublicAd'
import SEOHead from '../components/SEOHead'
import BrandLogo from '../components/BrandLogo'
import JobFairPopup from '../components/JobFairPopup'
import { getExamStage } from '../utils/examResults'
import { SEO_FAQS } from '../utils/seo'
import { copyPrettyThaiLink } from '../utils/shareLink'

const SORT_OPTIONS = [
  { id: 'deadline', label: 'หมดเขตใกล้สุด' },
  { id: 'newest', label: 'ล่าสุด' },
  { id: 'positions', label: 'อัตราว่างมากสุด' },
]

const PAGE_SIZES = [10, 20, 50, 100]

const TRENDING_SEO_TAGS = [
  { label: 'พนักงานราชการ', q: 'พนักงานราชการ' },
  { label: 'นักวิชาการ', q: 'นักวิชาการ' },
  { label: 'เจ้าพนักงาน', q: 'เจ้าพนักงาน' },
  { label: 'วิศวกร / ช่าง', q: 'วิศวกร' },
  { label: 'พยาบาล / สาธารณสุข', cat: 'hospital' },
  { label: 'สอบตำรวจ / ทหาร', cat: 'police' },
  { label: 'ท้องถิ่น / อบต. / เทศบาล', cat: 'local' },
]

export default function Home() {
  const { isFav, toggle } = useFavorites()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(() => searchParams.get('q') || '')
  const [category, setCategory] = useState(() => searchParams.get('category') || 'all')
  const [onlyToday, setOnlyToday] = useState(() => searchParams.get('filter') === 'today')
  const [region, setRegion] = useState('all')
  const [sort, setSort] = useState('deadline')
  const [showClosed, setShowClosed] = useState(false)
  const [onlyClosedMode, setOnlyClosedMode] = useState(false)
  const [includeArchived, setIncludeArchived] = useState(false)
  const [copiedShare, setCopiedShare] = useState(false)
  const [pageSize, setPageSize] = useState(20)
  const [page, setPage] = useState(1)

  const searchRef = useRef(null)
  const jobListRef = useRef(null)

  const { jobs: apiJobs, stats, archivedMatchCount, loading, error, fromApi } = useJobs({
    search,
    category,
    region,
    sort: onlyToday ? 'newest' : sort,
    showClosed,
    includeArchived,
  })
  const { articles: matchedArticles } = useArticles(search)

  // Identify exact newly added jobs for today / latest batch so badge count & click filter match 100%
  const todayTargetList = useMemo(() => {
    const openActive = apiJobs.filter((j) => !j.is_archived && getStatus(j.deadline) !== 'closed')
    const todayIso = new Date().toISOString().slice(0, 10)
    const latestIso = String(stats.latestUpdate || '').slice(0, 10)

    const byToday = openActive.filter(
      (j) =>
        String(j.posted || '').slice(0, 10) === todayIso ||
        String(j.created_at || '').slice(0, 10) === todayIso,
    )
    if (byToday.length > 0) return byToday

    if (latestIso) {
      const byLatest = openActive.filter(
        (j) =>
          String(j.posted || '').slice(0, 10) === latestIso ||
          String(j.created_at || '').slice(0, 10) === latestIso,
      )
      if (byLatest.length > 0) return byLatest
    }

    const latestJobPosted = openActive.reduce((max, j) => {
      const p = String(j.posted || '').slice(0, 10)
      return p > max ? p : max
    }, '')
    if (latestJobPosted) {
      return openActive.filter((j) => String(j.posted || '').slice(0, 10) === latestJobPosted)
    }
    return openActive.slice(0, Math.min(10, openActive.length))
  }, [apiJobs, stats.latestUpdate])

  const addedTodayIds = useMemo(() => new Set(todayTargetList.map((j) => String(j.id))), [todayTargetList])
  const addedTodayCount = stats.addedToday && !search && category === 'all' && region === 'all'
    ? Number(stats.addedToday)
    : todayTargetList.length

  // Point #1: When an upstream source has NO active open recruitment, automatically show its official exam result / shortlist announcements in place of open recruitment (keeping menus separate!)
  const sourcesWithOpenRecruitment = useMemo(() => {
    const openSources = new Set()
    for (const j of apiJobs) {
      if (j.is_archived) continue
      const stage = getExamStage(j)
      if (getStatus(j.deadline) !== 'closed' && stage === 'open') {
        openSources.add(String(j.source || j.department || ''))
      }
    }
    return openSources
  }, [apiJobs])

  const { baseFiltered, closedOrWaitingCount, includesRecentClosedFallback } = useMemo(() => {
    const isClosedOrExamItem = (j) => {
      const stage = getExamStage(j)
      return (
        getStatus(j.deadline) === 'closed' ||
        stage === 'awaiting_result' ||
        stage === 'result_announced' ||
        stage === 'shortlist_announced'
      )
    }

    // 1. When user checks "📦 ค้นหาคลังงานเก่า (1-5 ปี)" without search text, place archived items right on Page 1 so the table updates visibly!
    if (includeArchived && !showClosed) {
      const archFirst = apiJobs.filter((j) => j.is_archived)
      const openRest = apiJobs.filter((j) => !j.is_archived && getStatus(j.deadline) !== 'closed')
      return {
        baseFiltered: search.trim() ? apiJobs : [...archFirst, ...openRest],
        closedOrWaitingCount: archFirst.length,
        includesRecentClosedFallback: false,
      }
    }

    // 2. When user checks "แสดงที่ปิดรับแล้ว / รอผลสอบ", immediately refresh Page 1 with closed / awaiting-result announcements on top!
    if (showClosed) {
      const closedAndExam = apiJobs
        .filter((j) => !j.is_archived && isClosedOrExamItem(j))
        .sort((a, b) => String(b.deadline || b.posted || '').localeCompare(String(a.deadline || a.posted || '')))
      const openItems = apiJobs.filter((j) => !j.is_archived && !isClosedOrExamItem(j))
      const archItems = includeArchived ? apiJobs.filter((j) => j.is_archived) : []
      return {
        baseFiltered: onlyClosedMode
          ? [...closedAndExam, ...archItems]
          : [...closedAndExam, ...openItems, ...archItems],
        closedOrWaitingCount: closedAndExam.length,
        includesRecentClosedFallback: false,
      }
    }

    // 3. When user types a search query, search across all returned jobs
    if (search.trim()) {
      return {
        baseFiltered: apiJobs,
        closedOrWaitingCount: apiJobs.filter(isClosedOrExamItem).length,
        includesRecentClosedFallback: false,
      }
    }

    // 4. Default unchecked view: show currently-open jobs + exam-result fallback when a source has 0 open jobs
    const activeNonArchived = apiJobs.filter((j) => !j.is_archived)
    const archivedSupplementalPool = category !== 'all' ? apiJobs.filter((j) => j.is_archived) : []
    const primaryOpenOrExam = []
    const closedPoolByCategory = new Map()

    for (const j of activeNonArchived) {
      const stage = getExamStage(j)
      const isExamNotice = stage === 'result_announced' || stage === 'shortlist_announced'
      const isOpen = getStatus(j.deadline) !== 'closed' && !isExamNotice
      const sourceKey = String(j.source || j.department || '')

      if (
        isOpen ||
        (isExamNotice && (category !== 'all' || !sourcesWithOpenRecruitment.has(sourceKey)))
      ) {
        primaryOpenOrExam.push(j)
      } else {
        const catKey = j.category || 'central'
        if (!closedPoolByCategory.has(catKey)) closedPoolByCategory.set(catKey, [])
        closedPoolByCategory.get(catKey).push(j)
      }
    }
    for (const archJob of archivedSupplementalPool) {
      const catKey = archJob.category || category
      if (!closedPoolByCategory.has(catKey)) closedPoolByCategory.set(catKey, [])
      closedPoolByCategory.get(catKey).push(archJob)
    }

    if (category !== 'all') {
      primaryOpenOrExam.sort((a, b) => {
        const aExam = ['result_announced', 'shortlist_announced'].includes(getExamStage(a)) ? 1 : 0
        const bExam = ['result_announced', 'shortlist_announced'].includes(getExamStage(b)) ? 1 : 0
        return aExam - bExam
      })
    }

    // Supplement recent closed announcements ONLY when a selected category has few open/exam items (< 6)
    const supplementalClosed = []
    if (category !== 'all' && primaryOpenOrExam.length < 6) {
      const candidates = (closedPoolByCategory.get(category) || []).slice().sort((a, b) => {
        const da = String(a.deadline || a.posted || '')
        const db = String(b.deadline || b.posted || '')
        return db.localeCompare(da)
      })
      supplementalClosed.push(...candidates.slice(0, 12 - primaryOpenOrExam.length))
    }

    return {
      baseFiltered: [...primaryOpenOrExam, ...supplementalClosed],
      closedOrWaitingCount: activeNonArchived.filter(isClosedOrExamItem).length,
      includesRecentClosedFallback: category !== 'all' && supplementalClosed.length > 0,
    }
  }, [apiJobs, showClosed, onlyClosedMode, includeArchived, search, sourcesWithOpenRecruitment, category])

  const yearly2569Count = Number(stats.yearly2569Jobs || stats.totalJobs || 0)

  const filtered = useMemo(() => {
    if (!onlyToday) return baseFiltered
    if (todayTargetList.length > 0) {
      return baseFiltered.filter((j) => addedTodayIds.has(String(j.id)))
    }
    return baseFiltered.slice(0, Math.max(1, Number(stats.addedToday) || 10))
  }, [onlyToday, baseFiltered, todayTargetList.length, addedTodayIds, stats.addedToday])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)
  const latestUpdateLabel = formatThaiDate(stats.latestUpdate)

  useEffect(() => { setPage(1) }, [search, category, region, sort, showClosed, includeArchived, pageSize, onlyToday])

  // Sync deep-link URL query parameters for shareable & crawlable SEO filters
  useEffect(() => {
    const next = new URLSearchParams()
    if (search.trim()) next.set('q', search.trim())
    if (category && category !== 'all') next.set('category', category)
    if (onlyToday) next.set('filter', 'today')
    setSearchParams(next, { replace: true })
  }, [search, category, onlyToday, setSearchParams])

  const scrollToSearch = () => searchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const scrollToJobs = () => jobListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const handleOpenTodayJobs = () => {
    setSearch('')
    setCategory('all')
    setRegion('all')
    setShowClosed(false)
    setIncludeArchived(false)
    setOnlyToday(true)
    setTimeout(() => scrollToJobs(), 40)
  }

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-4 py-3.5 sm:py-6 page-in">
      <SEOHead pathname="/" jobs={filtered.slice(0, 12)} yearly2569Count={yearly2569Count} />
      <JobFairPopup />

      {/* Compact Mobile-Friendly Hero Banner */}
      <div className="relative text-center mb-3 bg-gradient-to-br from-[#002b60] via-[#004699] to-[#1261c4] rounded-2xl py-3.5 px-3.5 sm:py-6 sm:px-6 overflow-hidden shadow-premium border border-blue-900/30">
        <div className="absolute -top-6 -left-6 w-28 h-28 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-8 -right-8 w-36 h-36 bg-[#f5a623]/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-center gap-2 relative z-10 mb-0.5">
          <BrandLogo className="w-6 h-6 sm:w-8 sm:h-8" />
          <h1 className="text-lg sm:text-3xl font-extrabold text-white tracking-tight">
            รวมงานราชการไทย
          </h1>
        </div>

        {/* Google SERP Sub-Label Anchor (#4): xxx ตำแหน่งที่เปิดรับทั้งปี 2569 */}
        {yearly2569Count > 0 && (
          <h2 className="relative z-10 text-[11px] sm:text-xs font-bold text-amber-200 tracking-wide mb-1">
            {yearly2569Count.toLocaleString()} ตำแหน่งที่เปิดรับทั้งปี 2569
          </h2>
        )}

        {/* Strictly Centered Subtitle (#2) */}
        <div className="w-full flex justify-center relative z-10">
          <button
            type="button"
            onClick={scrollToSearch}
            className="mx-auto inline-block text-center text-blue-100 text-[11px] sm:text-sm hover:text-white transition-colors underline-offset-2 hover:underline cursor-pointer"
          >
            ค้นหาตำแหน่งงานราชการ รัฐวิสาหกิจ ท้องถิ่น และเช็คประกาศผลสอบทั่วประเทศ
          </button>
        </div>

        {/* Stats Pills: Open Jobs + Today's New Updates Link + Total Positions + Latest Date */}
        <div className="flex justify-center flex-wrap gap-1.5 sm:gap-2.5 mt-2.5 sm:mt-3.5 relative z-10">
          <button
            type="button"
            onClick={() => {
              setOnlyToday(false)
              setShowClosed(false)
              setIncludeArchived(false)
              setCategory('all')
              setRegion('all')
              scrollToJobs()
            }}
            className={`flex items-center gap-1 text-white text-[11px] sm:text-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full backdrop-blur-sm border transition-all cursor-pointer font-medium ${
              !onlyToday ? 'bg-white/25 border-white/40' : 'bg-white/15 border-white/20 hover:bg-white/25'
            }`}
          >
            🟢 {stats.openJobs.toLocaleString()} ตำแหน่งเปิดรับ
          </button>

          <button
            type="button"
            onClick={handleOpenTodayJobs}
            className={`flex items-center gap-1 text-[11px] sm:text-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full backdrop-blur-sm border transition-all cursor-pointer font-semibold ${
              onlyToday
                ? 'bg-emerald-400 text-slate-950 border-emerald-200 shadow-sm'
                : 'bg-emerald-400/25 text-emerald-50 border-emerald-300/35 hover:bg-emerald-400/35'
            }`}
          >
            ✨ วันนี้อัปเดตใหม่ {addedTodayCount.toLocaleString()} ตำแหน่ง
          </button>

          <button
            type="button"
            onClick={() => {
              setOnlyToday(false)
              setSort('positions')
              setShowClosed(false)
              scrollToJobs()
            }}
            className="flex items-center gap-1 bg-[#f5a623]/30 text-yellow-100 text-[11px] sm:text-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full backdrop-blur-sm border border-yellow-400/30 hover:bg-[#f5a623]/45 transition-all cursor-pointer font-medium"
          >
            👥 {stats.totalPositions.toLocaleString()} อัตราว่าง
          </button>

          <span className="flex items-center gap-1 bg-white/15 text-white text-[11px] sm:text-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full backdrop-blur-sm border border-white/20">
            📅 อัปเดตล่าสุด {latestUpdateLabel}
          </span>

          <button
            type="button"
            onClick={async () => {
              const res = await copyPrettyThaiLink('/', window.location.search)
              if (res.ok) {
                setCopiedShare(true)
                setTimeout(() => setCopiedShare(false), 2500)
              }
            }}
            className={`flex items-center gap-1 text-[11px] sm:text-xs px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full backdrop-blur-sm border transition-all cursor-pointer font-semibold ${
              copiedShare
                ? 'bg-amber-300 text-slate-950 border-amber-100'
                : 'bg-white/15 text-amber-200 border-amber-300/35 hover:bg-white/25'
            }`}
          >
            {copiedShare ? '✓ คัดลอก www.หางานราชการ.com แล้ว!' : '🔗 คัดลอกลิงก์ www.หางานราชการ.com'}
          </button>
        </div>

        {/* Small subtle trust caption inside banner (#4) */}
        <p className="mt-2 sm:mt-2.5 text-[10px] sm:text-[11px] text-blue-100/85 relative z-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
          <span>✓ แหล่งข้อมูลราชการแท้ (.go.th / .or.th)</span>
          <span className="opacity-50">·</span>
          <span>อัปเดตทุกเช้า 07:00 น.</span>
          <span className="opacity-50">·</span>
          <Link to="/results" className="text-amber-200 hover:text-white font-semibold underline underline-offset-2">
            📋 ติดตามประกาศผลสอบ →
          </Link>
        </p>
      </div>

      {/* Slim Showcase Sponsor Ad — home_top */}
      <PublicAd placement="home_top" />

      {/* Search + High-CTR Trending SEO Quick Filters */}
      <div className="mb-3" ref={searchRef}>
        <input
          type="text"
          value={search}
          onChange={e => {
            setSearch(e.target.value)
            if (onlyToday) setOnlyToday(false)
          }}
          placeholder="🔍 ค้นหาตำแหน่ง หน่วยงาน วุฒิการศึกษา หรือบทความเตรียมสอบ..."
          className="input-field text-sm sm:text-base"
        />
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 pb-0.5">
          <span className="text-[11px] text-slate-400 font-medium shrink-0">ยอดฮิต:</span>
          {TRENDING_SEO_TAGS.map(tag => (
            <button
              key={tag.label}
              type="button"
              onClick={() => {
                setOnlyToday(false)
                if (tag.q) {
                  setSearch(prev => (prev === tag.q ? '' : tag.q))
                } else if (tag.cat) {
                  setCategory(prev => (prev === tag.cat ? 'all' : tag.cat))
                }
              }}
              className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-thai-blue border border-slate-200/80 whitespace-nowrap transition-colors cursor-pointer shrink-0"
            >
              {tag.label}
            </button>
          ))}
        </div>
      </div>

      {/* Matching Career & Monthly AI Articles when user searches on website (#6) */}
      {search.trim() && matchedArticles.length > 0 && (
        <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-thai-blue">
              📚 บทความเตรียมสอบที่เกี่ยวข้องกับ &ldquo;{search.trim()}&rdquo; ({matchedArticles.length})
            </span>
            <Link to={`/articles?q=${encodeURIComponent(search.trim())}`} className="text-[11px] font-semibold text-thai-blue hover:underline">
              ดูบทความทั้งหมด →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {matchedArticles.slice(0, 2).map((art) => (
              <Link
                key={art.slug}
                to={`/articles/${art.slug}`}
                className="rounded-lg bg-white border border-blue-100 hover:border-thai-blue px-3 py-2 transition-colors block"
              >
                <p className="text-xs font-bold text-slate-900 line-clamp-1">{art.title}</p>
                <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{art.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Category pills */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-3.5">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setCategory(cat.id)
              if (onlyToday) setOnlyToday(false)
            }}
            className={`flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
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
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mb-5 pb-3.5 border-b border-gray-200">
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

        <label className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-800 font-medium cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showClosed}
            onChange={e => {
              const checked = e.target.checked
              setShowClosed(checked)
              setOnlyClosedMode(checked)
              if (checked) setOnlyToday(false)
              setPage(1)
            }}
            className="rounded w-4 h-4 accent-thai-blue"
          />
          แสดงที่ปิดรับแล้ว / รอผลสอบ
        </label>

        <label
          className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-800 font-medium cursor-pointer select-none"
          title="ค้นหารวมประกาศในคลังงานเก่า (หมดเขตเกิน 1 ปี และเก็บไว้ไม่เกิน 5 ปี ก่อนระบบกวาดลบอัตโนมัติรอบปี)"
        >
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={e => {
              const checked = e.target.checked
              setIncludeArchived(checked)
              if (checked) setOnlyToday(false)
              setPage(1)
            }}
            className="rounded w-4 h-4 accent-thai-blue"
          />
          📦 ค้นหาคลังงานเก่า (1–5 ปี{stats.archivedJobs ? `: ${stats.archivedJobs}` : ''})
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
          {!fromApi && error && <span className="text-amber-600 text-[10px]" title={error}>⚠️ Offline</span>}
        </span>
      </div>

      {/* Dedicated Today's Newly Added Jobs Section Header when ✨ วันนี้อัปเดตใหม่ is clicked (#1) */}
      <div id="today-jobs-section" ref={jobListRef} />
      {showClosed && (
        <div className="mb-3.5 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs sm:text-sm text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <span>
            📋 กำลังแสดง <strong>ตำแหน่งที่ปิดรับสมัครแล้ว / อยู่ระหว่างรอและประกาศผลสอบ</strong> ({closedOrWaitingCount.toLocaleString()} รายการ)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyClosedMode(prev => !prev)}
              className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-xs font-semibold cursor-pointer"
            >
              {onlyClosedMode ? 'แสดงรวมงานที่เปิดรับด้วย' : 'ดูเฉพาะที่ปิดรับ/รอผลสอบเท่านั้น'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowClosed(false)
                setOnlyClosedMode(false)
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-700 text-white hover:bg-amber-800 text-xs font-semibold cursor-pointer"
            >
              ✕ กลับไปดูงานที่เปิดรับ
            </button>
          </div>
        </div>
      )}
      {includesRecentClosedFallback && !onlyToday && (
        <div className="mb-3.5 rounded-xl border border-blue-200 bg-blue-50/75 px-3.5 py-2.5 text-xs text-blue-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            📋 หมวดนี้แสดงทั้ง <strong>ตำแหน่งที่กำลังเปิดรับสมัคร</strong>, <strong>ประกาศผลสอบ</strong> และ <strong>ประกาศรอบล่าสุดที่เพิ่งปิดรับ</strong> ร่วมกัน เพื่อดูแนวทางตำแหน่งและเตรียมสอบรอบถัดไปได้ครบถ้วน
          </span>
        </div>
      )}
      {onlyToday && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs sm:text-sm font-bold text-emerald-900">
              ✨ รายการตำแหน่งงานใหม่ที่เพิ่งเพิ่ม/อัปเดตล่าสุด ({filtered.length.toLocaleString()} ตำแหน่ง)
            </p>
            <p className="text-[11px] text-emerald-700">
              ดึงข้อมูลตรงจากเว็บไซต์หน่วยงานราชการในรอบอัปเดตล่าสุด ({latestUpdateLabel})
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOnlyToday(false)}
            className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            ← ดูตำแหน่งที่เปิดรับทั้งหมด ({stats.openJobs.toLocaleString()})
          </button>
        </div>
      )}

      {archivedMatchCount > 0 && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-2.5 text-xs text-slate-700 flex items-center justify-between gap-2">
          <span>
            📦 รวมผลค้นหาจาก <strong>คลังงานเก่า (เก็บย้อนหลัง 1–5 ปี ใน Temp Database)</strong> จำนวน {archivedMatchCount.toLocaleString()} รายการ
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
          <p>กำลังโหลดข้อมูลประกาศรับสมัครงานราชการ...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-600">
          <div className="text-5xl mb-3">🔍</div>
          <p className="text-lg font-medium text-gray-800">ไม่พบตำแหน่งที่ตรงกับเงื่อนไข</p>
          <button
            type="button"
            onClick={() => { setSearch(''); setCategory('all'); setRegion('all'); setOnlyToday(false) }}
            className="btn-secondary mt-4"
          >
            ล้างตัวกรอง
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginated.slice(0, 6).map(job => (
              <JobCard
                key={job.id}
                job={job}
                isFav={isFav(job.id)}
                onToggleFav={toggle}
              />
            ))}
          </div>

          {/* Native Slim In-Feed Ad Slot — home_middle */}
          {paginated.length > 6 && (
            <>
              <div className="my-3.5">
                <PublicAd placement="home_middle" className="mb-0" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginated.slice(6).map(job => (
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8 flex-wrap">
              <button
                type="button"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg text-sm border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ← ก่อนหน้า
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(n => n === 1 || n === totalPages || Math.abs(n - page) <= 2)
                .reduce((acc, n, idx, arr) => {
                  if (idx > 0 && n - arr[idx - 1] > 1) acc.push('...')
                  acc.push(n)
                  return acc
                }, [])
                .map((item, idx) =>
                  item === '...' ? (
                    <span key={`ellipsis-${idx}`} className="px-2 text-gray-400 text-sm">…</span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item)}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                        page === item
                          ? 'bg-thai-blue text-white'
                          : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}

              <button
                type="button"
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

      {/* Advanced On-Page SEO Hub: Crawl Links, Monthly AI Articles Link & Structured FAQ */}
      <section aria-label="คำถามที่พบบ่อยและหมวดหมู่หางานราชการยอดนิยม" className="mt-10 pt-8 border-t border-slate-200/80 space-y-6">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            🔎 หมวดหมู่หางานราชการ สนามสอบยอดนิยม และบทความเตรียมสอบรายเดือน
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
            ศูนย์รวมประกาศรับสมัครงานราชการล่าสุด พนักงานราชการ ลูกจ้างชั่วคราว รัฐวิสาหกิจ ท้องถิ่น (อบจ. เทศบาล อบต.) สถาบันการศึกษา โรงพยาบาลสังกัดกระทรวงสาธารณสุข สอบตำรวจ และศาลยุติธรรม พร้อมระบบติดตามประกาศผลสอบ 1 ปีเต็ม คลังงานเก่าย้อนหลังสูงสุด 5 ปี และบทความวิเคราะห์สนามสอบอัปเดตทุกเดือน
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            {[
              { label: 'สอบราชการส่วนกลาง (ก.พ.)', cat: 'central' },
              { label: 'สอบท้องถิ่น / อบต. / เทศบาล', cat: 'local' },
              { label: 'หางานรัฐวิสาหกิจ', cat: 'soe' },
              { label: 'งานมหาวิทยาลัย / ครูผู้ช่วย', cat: 'edu' },
              { label: 'งานโรงพยาบาล / กระทรวงสาธารณสุข', cat: 'hospital' },
              { label: 'สอบตำรวจ / ทหาร', cat: 'police' },
              { label: 'งานศาล / องค์กรอิสระ / อัยการ', cat: 'judge' },
            ].map((tag) => (
              <button
                key={tag.cat}
                type="button"
                onClick={() => {
                  setOnlyToday(false)
                  setCategory(tag.cat)
                  setShowClosed(false)
                  scrollToJobs()
                }}
                className="text-xs px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-thai-blue hover:text-thai-blue transition-colors cursor-pointer"
              >
                {tag.label}
              </button>
            ))}
            <Link
              to="/results"
              className="text-xs px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold hover:bg-emerald-100 transition-colors"
            >
              📋 เช็คประกาศผลสอบราชการ →
            </Link>
            <Link
              to="/articles"
              className="text-xs px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-thai-blue font-medium hover:bg-blue-100 transition-colors"
            >
              📚 บทความเตรียมสอบรายเดือน →
            </Link>
            <Link
              to="/sources"
              className="text-xs px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-thai-blue font-medium hover:bg-blue-100 transition-colors"
            >
              🏛️ รวมเว็บหน่วยงานราชการต้นทาง →
            </Link>
          </div>
        </div>

        <div className="card bg-white/90 space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            ❓ คำถามที่พบบ่อยเกี่ยวกับการสมัครสอบและเช็คผลสอบงานราชการ (FAQ)
          </h2>
          <div className="divide-y divide-slate-100">
            {SEO_FAQS.map((faq) => (
              <details key={faq.question} className="group py-2.5">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-slate-800 hover:text-thai-blue">
                  <span>{faq.question}</span>
                  <span className="text-slate-400 group-open:rotate-180 transition-transform">▾</span>
                </summary>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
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
