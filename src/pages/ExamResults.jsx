import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES, SOURCES } from '../data/jobs'
import { useJobs } from '../hooks/useJobs'
import { withBaseUrl } from '../utils/agencyLogos'
import { cleanField } from '../utils/formatField'
import {
  getExamStage,
  getExamStageMeta,
  getOfficialExamResultUrl,
  useExamWatchlist,
} from '../utils/examResults'
import AgencyLogo from '../components/AgencyLogo'
import PublicAd from '../components/PublicAd'
import SEOHead from '../components/SEOHead'

const STAGE_TABS = [
  { id: 'all_tracking', label: '📋 ทั้งหมดที่ติดตามผลสอบ' },
  { id: 'announced', label: '🏆 ประกาศรายชื่อ / ผลสอบแล้ว' },
  { id: 'awaiting_result', label: '⏳ ปิดรับสมัครแล้ว · รอประกาศผล' },
  { id: 'watching', label: '🔔 สนามสอบที่ฉันกดติดตาม' },
]

export default function ExamResults() {
  const [stageFilter, setStageFilter] = useState('all_tracking')
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [failedLogos, setFailedLogos] = useState({})
  const { watchedIds, isWatching, toggleWatch } = useExamWatchlist()

  const { jobs, loading } = useJobs({
    search: query,
    category,
    sort: 'newest',
    includeArchived: false,
  })

  const enrichedJobs = useMemo(() => {
    return jobs.map(job => {
      const stage = getExamStage(job)
      return {
        ...job,
        examStage: stage,
        examStageMeta: getExamStageMeta(stage),
        officialResultUrl: getOfficialExamResultUrl(job, SOURCES),
      }
    })
  }, [jobs])

  const filteredJobs = useMemo(() => {
    return enrichedJobs.filter(job => {
      if (stageFilter === 'watching') return isWatching(job.id)
      if (stageFilter === 'announced') {
        return job.examStage === 'result_announced' || job.examStage === 'shortlist_announced'
      }
      if (stageFilter === 'awaiting_result') {
        return job.examStage === 'awaiting_result'
      }
      // all_tracking: prioritize announced/awaiting_result, plus watched or recent jobs
      return (
        job.examStage !== 'open' ||
        isWatching(job.id)
      )
    })
  }, [enrichedJobs, stageFilter, isWatching])

  // If no jobs have closed yet in the current feed, also show open jobs with their official exam result tracking links
  const displayJobs = filteredJobs.length > 0 || stageFilter !== 'all_tracking'
    ? filteredJobs
    : enrichedJobs.slice(0, 30)

  const featuredPortals = useMemo(() => {
    const filtered = category === 'all' ? SOURCES : SOURCES.filter(s => s.category === category)
    return filtered.slice(0, 12)
  }, [category])

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 page-in">
      <SEOHead pathname="/results" />

      {/* Compact Exam Results Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#002b5e] via-[#004494] to-[#0f5ec2] text-white px-4 py-4 sm:px-6 sm:py-6 mb-3 shadow-premium border border-blue-900/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-emerald-200 font-medium mb-1">
              ✓ เก็บข้อมูลประกาศย้อนหลัง 1 ปีเต็ม เพื่อติดตามรายชื่อผู้มีสิทธิ์สอบและประกาศผลสอบ
            </p>
            <h1 className="text-xl sm:text-2xl font-bold">
              📋 ติดตามประกาศผลสอบราชการ & รายชื่อผู้มีสิทธิ์สอบ
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 mt-1">
              เช็ควันเวลาสถานที่สอบ รายชื่อผู้มีสิทธิ์สอบ และประกาศขึ้นบัญชีผู้สอบแข่งขันได้ตรงจากเว็บไซต์แต่ละหน่วยงาน
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setStageFilter('watching')}
              className="bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold px-3 py-2 rounded-xl transition-colors cursor-pointer"
            >
              🔔 ที่กดติดตามไว้ ({watchedIds.size})
            </button>
          </div>
        </div>
      </div>

      <PublicAd placement="home_top" />

      {/* Official Agency Direct Result Portals (with real agency logos) */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            🏛️ ลิงก์เช็คผลสอบโดยตรงแยกตามหน่วยงานหลัก
          </h2>
          <Link to="/sources" className="text-xs font-semibold text-thai-blue hover:underline">
            ดูครบทุกหน่วยงาน →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {featuredPortals.map(source => {
            const showImg = Boolean(source.logoUrl) && !failedLogos[source.id]
            return (
              <a
                key={source.id}
                href={source.resultUrl || source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="card p-3 flex flex-col items-center text-center hover:border-thai-blue hover:shadow-sm transition-all group"
              >
                <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center p-1 mb-2 overflow-hidden">
                  {showImg ? (
                    <img
                      src={withBaseUrl(source.logoUrl)}
                      alt={source.name}
                      loading="lazy"
                      onError={() => setFailedLogos(prev => ({ ...prev, [source.id]: true }))}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-xl">{source.logo}</span>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-800 group-hover:text-thai-blue line-clamp-2 leading-snug">
                  {source.name}
                </p>
                <span className="mt-1.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  เช็คผลสอบ ↗
                </span>
              </a>
            )
          })}
        </div>
      </section>

      {/* Search & Filter Controls */}
      <div className="card p-4 mb-5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="🔍 ค้นหาผลสอบจากชื่อตำแหน่ง กรม หรือกระทรวง..."
            className="input-field text-sm flex-1"
          />
          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="input-field sm:w-52 text-xs py-2"
          >
            {CATEGORIES.map(c => (
              <option key={c.id} value={c.id}>{c.icon} {c.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STAGE_TABS.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStageFilter(tab.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                stageFilter === tab.id
                  ? 'bg-thai-blue text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-thai-blue'
              }`}
            >
              {tab.label}
              {tab.id === 'watching' && watchedIds.size > 0 ? ` (${watchedIds.size})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Tracked Exam Results List */}
      {loading ? (
        <div className="card text-center py-14 text-gray-500">
          <div className="text-4xl mb-2 animate-pulse">📋</div>
          <p className="text-sm">กำลังโหลดข้อมูลประกาศผลสอบของแต่ละหน่วยงาน...</p>
        </div>
      ) : displayJobs.length === 0 ? (
        <div className="card text-center py-12 text-gray-600">
          <div className="text-4xl mb-2">🔔</div>
          <p className="font-semibold text-gray-800">
            {stageFilter === 'watching'
              ? 'คุณยังไม่ได้กดติดตามสนามสอบใดไว้'
              : 'ยังไม่พบรายการในหมวดที่เลือก'}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            คุณสามารถกดปุ่ม &ldquo;🔔 ติดตามผลสอบ&rdquo; ในหน้าตำแหน่งงานที่คุณสมัครไว้ เพื่อรวมลิงก์เช็คผลสอบไว้ในหน้านี้
          </p>
          {stageFilter !== 'all_tracking' && (
            <button
              type="button"
              onClick={() => setStageFilter('all_tracking')}
              className="btn-secondary text-xs mt-4"
            >
              ดูรายการทั้งหมด
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredJobs.length === 0 && stageFilter === 'all_tracking' && (
            <div className="rounded-xl bg-blue-50 border border-blue-100 px-4 py-2.5 text-xs text-blue-900">
              💡 รายการด้านล่างเป็นสนามสอบที่เปิดรับและอยู่ระหว่างดำเนินการในปีนี้ — กด <strong>🔔 ติดตามผลสอบ</strong> เพื่อบุ๊กมาร์กไว้เช็ครายชื่อผู้มีสิทธิ์สอบและผลสอบได้ตลอด 1 ปีเต็ม
            </div>
          )}

          {displayJobs.map(job => {
            const watching = isWatching(job.id)
            const deadlineLabel = job.deadline
              ? new Date(job.deadline).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })
              : 'ตามประกาศ'
            return (
              <div
                key={job.id}
                className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <AgencyLogo job={job} sizeClass="w-12 h-12" imgClass="w-10 h-10" roundedClass="rounded-xl" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${job.examStageMeta.badgeClass}`}>
                        {job.examStageMeta.shortLabel}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        ปิดรับสมัคร: {deadlineLabel}
                      </span>
                    </div>
                    <Link
                      to={`/job/${job.id}`}
                      className="font-bold text-sm sm:text-base text-slate-900 hover:text-thai-blue line-clamp-1"
                    >
                      {job.title}
                    </Link>
                    <p className="text-xs text-slate-600 truncate">
                      {cleanField(job.department)}
                      {cleanField(job.ministry) ? ` · ${cleanField(job.ministry)}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleWatch(job.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      watching
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-thai-blue'
                    }`}
                  >
                    {watching ? '🔔 กำลังติดตาม' : '🔔 ติดตามผลสอบ'}
                  </button>
                  <Link
                    to={`/job/${job.id}`}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                  >
                    อ่านประกาศ
                  </Link>
                  <a
                    href={job.officialResultUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-thai-blue hover:bg-blue-800 text-white transition-colors"
                  >
                    เช็คผลสอบเว็บหน่วยงาน ↗
                  </a>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
