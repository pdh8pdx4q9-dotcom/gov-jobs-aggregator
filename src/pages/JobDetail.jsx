import { useParams, Link, useNavigate } from 'react-router-dom'
import { CATEGORIES, SOURCES, getDaysLeft, getStatus } from '../data/jobs'
import { useFavorites } from '../hooks/useFavorites'
import { useJob } from '../hooks/useJob'
import { useJobs } from '../hooks/useJobs'
import { getJobPdfDocument } from '../utils/jobDocuments'
import { getApplyUrl } from '../utils/jobLinks'
import SEOHead from '../components/SEOHead'
import PublicAd from '../components/PublicAd'
import FacebookComments from '../components/FacebookComments'

export default function JobDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isFav, toggle } = useFavorites()
  const { job, loading, error, fromApi } = useJob(id)
  const {
    jobs: categoryJobs,
    loading: relatedLoading,
    fromApi: relatedFromApi,
    error: relatedError,
  } = useJobs({ category: job?.category ?? 'all', enabled: Boolean(job?.category) })

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center text-white/60">
        <div className="text-5xl mb-4 animate-pulse">📄</div>
        <p>กำลังโหลดรายละเอียดตำแหน่ง...</p>
      </div>
    )
  }

  if (!job) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="text-5xl mb-4">🔍</div>
        <p className="text-white/60 mb-2">ไม่พบตำแหน่งนี้</p>
        {error && <p className="text-xs text-white/40 mb-4">{error}</p>}
        <Link to="/" className="btn-primary">← กลับหน้าหลัก</Link>
      </div>
    )
  }

  const cat = CATEGORIES.find(c => c.id === job.category)
  const status = getStatus(job.deadline)
  const daysLeft = getDaysLeft(job.deadline)
  const applyUrl = getApplyUrl(job, SOURCES)
  const pdfDocument = getJobPdfDocument(job)
  const relatedJobs = categoryJobs.filter(item => item.id !== job.id).slice(0, 3)

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <SEOHead job={job} />
      <button
        onClick={() => navigate(-1)}
        className="text-sm text-white/40 hover:text-gray-600 mb-4 flex items-center gap-1"
      >
        ← กลับ
      </button>

      <div className="card mb-4">
        {/* Header */}
        <div className="flex items-start gap-4 mb-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center text-3xl shrink-0">
            {cat?.icon || '🏛️'}
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-2">
              <h1 className="text-xl font-bold text-white leading-tight">{job.title}</h1>
              <button
                onClick={() => toggle(job.id)}
                className={`text-2xl transition-colors shrink-0 ${
                  isFav(job.id) ? 'text-yellow-400' : 'text-gray-200 hover:text-yellow-300'
                }`}
              >
                {isFav(job.id) ? '★' : '☆'}
              </button>
            </div>
            <p className="text-white/60 text-sm mt-1">{job.department}</p>
            <p className="text-white/40 text-xs">{job.ministry}</p>
            {fromApi && <p className="text-[11px] text-green-600 mt-2">ข้อมูลล่าสุดจากฐานข้อมูล</p>}
            {!fromApi && error && <p className="text-[11px] text-amber-600 mt-2">{error}</p>}
          </div>
        </div>

        {/* Status */}
        <div className={`flex items-center gap-3 p-3 rounded-xl mb-5 ${
          status === 'closed' ? 'bg-red-50 border border-red-100' :
          status === 'soon' ? 'bg-yellow-50 border border-yellow-100' :
          'bg-green-50 border border-green-100'
        }`}>
          <span className="text-lg">
            {status === 'closed' ? '🔴' : status === 'soon' ? '⚡' : '🟢'}
          </span>
          <div>
            <p className={`text-sm font-semibold ${
              status === 'closed' ? 'text-red-700' :
              status === 'soon' ? 'text-yellow-700' :
              'text-green-700'
            }`}>
              {status === 'closed' ? 'ปิดรับสมัครแล้ว' :
               status === 'soon' ? `เหลือเวลา ${daysLeft} วัน!` :
               'เปิดรับสมัคร'}
            </p>
            <p className="text-xs text-white/60">
              หมดเขต: {new Date(job.deadline).toLocaleDateString('th-TH', {
                weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
              })}
            </p>
          </div>
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          {[
            { icon: '👥', label: 'จำนวนที่รับ', value: `${job.positions} อัตรา` },
            { icon: '💰', label: 'เงินเดือน', value: job.salary },
            { icon: '📍', label: 'สถานที่ปฏิบัติงาน', value: job.location },
            { icon: '🎓', label: 'วุฒิการศึกษา', value: job.education },
            { icon: '🏷️', label: 'ประเภท', value: job.type },
            { icon: '📋', label: 'แหล่งข้อมูล', value: job.source },
          ].map(item => (
            <div key={item.label} className="bg-white/5 rounded-xl p-3">
              <p className="text-xs text-white/40 mb-1 flex items-center gap-1">
                <span>{item.icon}</span> {item.label}
              </p>
              <p className="text-sm font-semibold text-white/90">{item.value}</p>
            </div>
          ))}
        </div>

        {/* Requirements */}
        <div className="mb-5">
          <h3 className="text-sm font-semibold text-white/80 mb-2">📌 คุณสมบัติ</h3>
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3">
            <p className="text-sm text-white/80">{job.requirements}</p>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-5">
          {job.tags.map(tag => (
            <span key={tag} className="badge bg-white/5 text-white/60">#{tag}</span>
          ))}
        </div>

        {pdfDocument && (
          <section className="mb-5 rounded-2xl border border-red-100 bg-red-50 p-4">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-red-800">เอกสารประกาศรับสมัคร PDF</h3>
                <p className="mt-1 text-xs text-red-700">
                  ดูรายละเอียดตำแหน่ง คุณสมบัติ เอกสารที่ต้องเตรียม และเงื่อนไขจากประกาศต้นทาง
                </p>
              </div>
              <a
                href={pdfDocument.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary justify-center border-red-200 glass-panel text-red-700 hover:bg-red-50"
              >
                เปิด PDF
              </a>
            </div>
            <div className="overflow-hidden rounded-xl border border-red-100 glass-panel">
              <iframe
                title={pdfDocument.title}
                src={pdfDocument.url}
                className="h-[420px] w-full"
              />
            </div>
          </section>
        )}

        {/* CTA */}
        <div className="flex gap-3">
          {applyUrl ? (
            <a
              href={applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary flex-1 justify-center"
            >
              📄 สมัครที่เว็บไซต์ต้นสังกัด →
            </a>
          ) : (
            <span className="btn-secondary flex-1 justify-center cursor-not-allowed opacity-70">
              📄 ยังไม่มีลิงก์สมัครโดยตรง
            </span>
          )}
          <button
            onClick={() => toggle(job.id)}
            className="btn-secondary"
          >
            {isFav(job.id) ? '★ บันทึกแล้ว' : '☆ บันทึก'}
          </button>
        </div>

        <p className="text-center text-xs text-white/40 mt-3">
          ⚠️ กรุณาตรวจสอบรายละเอียดและเงื่อนไขกับหน่วยงานต้นสังกัดก่อนสมัคร
        </p>
      </div>

      <FacebookComments job={job} />

      {/* Ad Banner — detail_sidebar */}
      <PublicAd placement="detail_sidebar" />

      {/* Related */}
      <div>
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white/60">
          <h2>ตำแหน่งอื่นๆ ในหมวดเดียวกัน</h2>
          {relatedFromApi && !relatedLoading && (
            <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded text-[10px] font-medium">
              🗄️ DB
            </span>
          )}
          {relatedError && !relatedLoading && (
            <span className="text-[10px] text-amber-500" title={relatedError}>
              ⚠️ Offline
            </span>
          )}
        </div>

        {relatedLoading ? (
          <div className="rounded-2xl border border-dashed border-white/10 glass-panel px-4 py-5 text-sm text-white/40">
            กำลังโหลดตำแหน่งที่เกี่ยวข้อง...
          </div>
        ) : relatedJobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 glass-panel px-4 py-5 text-sm text-white/40">
            ยังไม่มีตำแหน่งอื่นในหมวดนี้
          </div>
        ) : (
          <div className="space-y-2">
            {relatedJobs.map(j => (
              <Link
                key={j.id}
                to={`/job/${j.id}`}
                className="flex items-center gap-3 p-3 glass-panel border border-white/10 rounded-xl hover:border-blue-200 transition-colors"
              >
                <span className="text-lg">{cat?.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white/90 truncate">{j.title}</p>
                  <p className="text-xs text-white/40 truncate">{j.department}</p>
                </div>
                <span className="text-xs text-gray-300 shrink-0">→</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
