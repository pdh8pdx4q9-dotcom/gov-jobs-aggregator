import { useEffect, useMemo, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { SOURCES, getDaysLeft, getStatus } from '../data/jobs'
import { useFavorites } from '../hooks/useFavorites'
import { useJob } from '../hooks/useJob'
import { useJobs } from '../hooks/useJobs'
import {
  extractGoogleDriveFileId,
  getEmbeddablePdfUrl,
  getJobPdfDocument,
  isFrameBlockedPdfHost,
} from '../utils/jobDocuments'
import { cleanField } from '../utils/formatField'
import { getApplyUrl } from '../utils/jobLinks'
import { buildJobDetailInsights } from '../utils/jobRecap'
import { copyPrettyThaiLink } from '../utils/shareLink'
import {
  getExamStage,
  getExamStageMeta,
  getOfficialExamResultUrl,
  useExamWatchlist,
} from '../utils/examResults'
import SEOHead from '../components/SEOHead'
import PublicAd from '../components/PublicAd'
import FacebookComments from '../components/FacebookComments'
import AgencyLogo from '../components/AgencyLogo'
import { trackVisitorEvent } from '../services/visitorAnalytics'

export default function JobDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isFav, toggle } = useFavorites()
  const { isWatching, toggleWatch } = useExamWatchlist()
  const [pdfFullscreen, setPdfFullscreen] = useState(false)
  const [pdfReloadKey, setPdfReloadKey] = useState(0)
  const [copiedJobUrl, setCopiedJobUrl] = useState(false)
  const { job, loading, error, fromApi } = useJob(id)
  const insights = useMemo(() => buildJobDetailInsights(job), [job])

  useEffect(() => {
    if (!job?.id) return
    trackVisitorEvent({
      eventType: 'job_view',
      path: `/job/${job.id}`,
      job,
    })
  }, [job])

  useEffect(() => {
    if (!pdfFullscreen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setPdfFullscreen(false)
    }
    document.body.style.overflow = 'hidden'
    globalThis.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = ''
      globalThis.removeEventListener('keydown', onKeyDown)
    }
  }, [pdfFullscreen])
  const {
    jobs: categoryJobs,
    loading: relatedLoading,
    fromApi: relatedFromApi,
    error: relatedError,
  } = useJobs({ category: job?.category ?? 'all', enabled: Boolean(job?.category) })

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center text-gray-500">
        <div className="text-5xl mb-4 animate-pulse">📄</div>
        <p>กำลังโหลดรายละเอียดตำแหน่ง...</p>
      </div>
    )
  }

  if (!job) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="text-5xl mb-4">🔍</div>
        <p className="text-gray-700 font-medium mb-2">ไม่พบตำแหน่งนี้</p>
        {error && <p className="text-xs text-gray-500 mb-4">{error}</p>}
        <Link to="/" className="btn-primary">← กลับหน้าหลัก</Link>
      </div>
    )
  }

  const status = getStatus(job.deadline)
  const daysLeft = getDaysLeft(job.deadline)
  const applyUrl = getApplyUrl(job, SOURCES)
  const examStage = getExamStage(job)
  const examStageMeta = getExamStageMeta(examStage)
  const officialResultUrl = getOfficialExamResultUrl(job, SOURCES)
  const watchingExam = isWatching(job.id)
  const pdfDocument = getJobPdfDocument(job)
  const embedPdfUrl = pdfDocument ? getEmbeddablePdfUrl(pdfDocument.url) : ''
  const isGoogleDrivePdf = pdfDocument ? Boolean(extractGoogleDriveFileId(pdfDocument.url)) : false
  const isCloudProxiedPdf = pdfDocument
    ? isFrameBlockedPdfHost(pdfDocument.url) && embedPdfUrl.includes('docs.google.com/viewer')
    : false
  const relatedJobs = categoryJobs.filter(item => item.id !== job.id).slice(0, 3)

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <SEOHead job={job} />
      <button
        onClick={() => navigate(-1)}
        className="text-sm text-gray-500 hover:text-thai-blue mb-4 flex items-center gap-1"
      >
        ← กลับ
      </button>

      <div className="card mb-4">
        {/* Header */}
        <div className="flex items-start gap-4 mb-4">
          <AgencyLogo job={job} sizeClass="w-14 h-14" imgClass="w-11 h-11" roundedClass="rounded-2xl" />
          <div className="flex-1">
            <div className="flex items-start justify-between gap-2">
              <h1 className="text-xl font-bold text-gray-900 leading-tight">{job.title}</h1>
              <button
                onClick={() => toggle(job.id)}
                className={`text-2xl transition-colors shrink-0 ${
                  isFav(job.id) ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-400'
                }`}
              >
                {isFav(job.id) ? '★' : '☆'}
              </button>
            </div>
            <p className="text-gray-600 text-sm mt-1">{cleanField(job.department)}</p>
            {cleanField(job.ministry) && (
              <p className="text-gray-500 text-xs">{cleanField(job.ministry)}</p>
            )}
            {job.is_archived && (
              <p className="inline-block mt-2 bg-slate-200 text-slate-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                📦 ข้อมูลย้อนหลังจากคลังงานเก่า (หมดเขตเกิน 1 ปี · Temp Archive DB)
              </p>
            )}
            {fromApi && <p className="text-[11px] text-green-600 mt-2">ข้อมูลล่าสุดจากฐานข้อมูล</p>}
            {!fromApi && error && <p className="text-[11px] text-amber-600 mt-2">{error}</p>}
          </div>
        </div>

        {/* Status */}
        <div className={`flex items-center gap-3 p-3 rounded-xl mb-5 ${
          examStage === 'result_announced' ? 'bg-emerald-50 border border-emerald-200' :
          examStage === 'shortlist_announced' ? 'bg-indigo-50 border border-indigo-200' :
          status === 'closed' ? 'bg-red-50 border border-red-100' :
          status === 'soon' ? 'bg-yellow-50 border border-yellow-100' :
          'bg-green-50 border border-green-100'
        }`}>
          <span className="text-lg">
            {examStage === 'result_announced' ? '🏆' :
             examStage === 'shortlist_announced' ? '📋' :
             status === 'closed' ? '🔴' :
             status === 'soon' ? '⚡' : '🟢'}
          </span>
          <div>
            <p className={`text-sm font-semibold ${
              examStage === 'result_announced' ? 'text-emerald-800' :
              examStage === 'shortlist_announced' ? 'text-indigo-800' :
              status === 'closed' ? 'text-red-700' :
              status === 'soon' ? 'text-yellow-700' :
              'text-green-700'
            }`}>
              {examStage === 'result_announced' ? 'ประกาศผลสอบ / ขึ้นบัญชีผู้ผ่านการคัดเลือกแล้ว' :
               examStage === 'shortlist_announced' ? 'ประกาศรายชื่อผู้มีสิทธิ์สอบ / กำหนดวันสอบแล้ว' :
               status === 'closed' ? 'ปิดรับสมัครแล้ว' :
               status === 'soon' ? `เหลือเวลา ${daysLeft} วัน!` :
               'เปิดรับสมัคร'}
            </p>
            <p className="text-xs text-gray-600">
              {insights?.applicationPeriod
                ? `ช่วงวันรับสมัคร: ${insights.applicationPeriod}`
                : `หมดเขต: ${job.deadline ? new Date(job.deadline).toLocaleDateString('th-TH', {
                    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                  }) : 'ตามประกาศ'}`}
            </p>
          </div>
        </div>

        {/* Info grid (with Application Period, Age, Gender, Education, Location) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          {[
            { icon: '🗓️', label: 'ช่วงวันที่เปิดรับสมัคร', value: insights?.applicationPeriod || '' },
            { icon: '👥', label: 'จำนวนที่รับ', value: job.positions ? `${job.positions} อัตรา` : '' },
            { icon: '🎂', label: 'อายุที่เปิดรับสมัคร', value: insights?.ageRequirement || '' },
            { icon: '⚧️', label: 'เพศที่เปิดรับสมัคร', value: insights?.genderRequirement || '' },
            { icon: '🎓', label: 'วุฒิการศึกษา', value: insights?.educationLabel || cleanField(job.education) },
            { icon: '📍', label: 'สถานที่ปฏิบัติงาน', value: insights?.locationLabel || cleanField(job.location) },
            { icon: '💰', label: 'เงินเดือน / ค่าตอบแทน', value: cleanField(job.salary) || 'ตามโครงสร้างหน่วยงาน' },
            { icon: '🏷️', label: 'ประเภทตำแหน่ง', value: cleanField(job.type) || 'ตามประกาศรับสมัคร' },
          ].map(item => (
            <div key={item.label} className="bg-gray-50 border border-gray-100 rounded-xl p-3">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                <span>{item.icon}</span> {item.label}
              </p>
              <p className="text-sm font-semibold text-gray-900 min-h-[1.25rem]">{item.value}</p>
            </div>
          ))}
        </div>

        {/* Qualification & Career Recap Set (#3 — removed "(Quick Recap)" text per user request) */}
        {insights?.recap && (
          <section className="mb-5 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-blue-50/60 to-white p-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-base sm:text-lg font-extrabold text-thai-blue flex items-center gap-1.5">
                <span>✨</span> สรุปคุณสมบัติ &amp; เส้นทางตำแหน่งแบบย่อ
              </h3>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-thai-blue shrink-0">
                อ่านเข้าใจง่ายใน 30 วินาที
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl bg-white border border-indigo-100 p-3.5">
                <p className="text-sm font-bold text-indigo-900 mb-1">🎖️ ถ้าสอบติดจะได้เป็นอะไร?</p>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {insights.recap.careerOutcome}
                </p>
              </div>

              <div className="rounded-xl bg-white border border-indigo-100 p-3.5">
                <p className="text-sm font-bold text-emerald-900 mb-1">🎓 สาขาที่เปิดรับ &amp; เงื่อนไข ก.พ. ภาค ก.</p>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {insights.recap.acceptedMajors}
                </p>
              </div>

              <div className="rounded-xl bg-white border border-indigo-100 p-3.5">
                <p className="text-sm font-bold text-amber-900 mb-1">📝 วิชาที่ต้องสอบ / หลักสูตรคัดเลือก</p>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {insights.recap.examSubjects}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Requirements */}
        {cleanField(job.requirements) && (
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-gray-800 mb-2">📌 รายละเอียดคุณสมบัติฉบับเต็ม</h3>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 min-h-[2.75rem]">
              <p className="text-sm text-gray-800 whitespace-pre-line leading-relaxed">{cleanField(job.requirements)}</p>
            </div>
          </div>
        )}

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-5">
          {job.tags.map(tag => (
            <span key={tag} className="badge bg-gray-100 text-gray-600">#{tag}</span>
          ))}
        </div>

        {pdfDocument && (
          <section className="mb-5 rounded-2xl border border-red-200 bg-red-50/70 p-4">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-bold text-red-900">📄 เอกสารประกาศรับสมัคร PDF</h3>
                <p className="mt-0.5 text-xs text-red-700">
                  {isGoogleDrivePdf
                    ? 'เอกสารต้นฉบับบน Google Drive ของหน่วยงาน · รองรับขยายอ่านเต็มจอทุกอุปกรณ์'
                    : 'กดปุ่ม “ขยายอ่านเต็มจอ” หรือกด “เปิด PDF” เพื่อเปิดอ่านไฟล์ต้นฉบับโดยตรงทันที'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPdfFullscreen(true)}
                  className="btn-primary bg-red-700 hover:bg-red-800 justify-center shadow-xs"
                >
                  ⛶ ขยายอ่านเต็มจอ
                </button>
                <button
                  type="button"
                  onClick={() => setPdfReloadKey(prev => prev + 1)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold border border-red-200 bg-white text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                >
                  ↻ รีโหลด PDF
                </button>
                <a
                  href={pdfDocument.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary justify-center border border-red-200 bg-white text-red-700 hover:bg-red-100"
                >
                  เปิด PDF ↗
                </a>
              </div>
            </div>

            {isCloudProxiedPdf && (
              <div className="mb-2.5 rounded-xl bg-white/90 border border-red-200 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700">
                <span>
                  💡 หากไฟล์ประกาศจากเซิร์ฟเวอร์ราชการมีขนาดใหญ่เกิน 15 MB จนพรีวิวโหลดช้า สามารถกดเปิดไฟล์ต้นฉบับตรงได้เลย
                </span>
                <a
                  href={pdfDocument.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-red-700 hover:underline shrink-0"
                >
                  📄 เปิดไฟล์ PDF ต้นฉบับตรง (เร็วที่สุด) →
                </a>
              </div>
            )}

            <div className="relative overflow-hidden rounded-xl border border-red-200 bg-white shadow-inner">
              <iframe
                key={`inline-pdf-${pdfReloadKey}`}
                title={pdfDocument.title}
                src={embedPdfUrl}
                className="h-[72vh] min-h-[580px] w-full"
              />
            </div>
          </section>
        )}

        {pdfDocument && pdfFullscreen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`อ่านเต็มจอ ${pdfDocument.title}`}
            className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-sm flex flex-col"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-slate-900 border-b border-slate-800 text-white">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">📄 {job.title}</p>
                <p className="text-xs text-slate-400 truncate">{job.department} · {pdfDocument.title}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={pdfDocument.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 border border-slate-700 transition-colors"
                >
                  ↗ เปิดในแท็บใหม่ / ดาวน์โหลด
                </a>
                <button
                  type="button"
                  onClick={() => setPdfFullscreen(false)}
                  className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  ✕ ปิดเต็มจอ (ESC)
                </button>
              </div>
            </div>
            <div className="flex-1 w-full h-full bg-slate-900 p-1 sm:p-3">
              <iframe
                title={`${pdfDocument.title} (เต็มจอ)`}
                src={embedPdfUrl}
                className="w-full h-full rounded-lg bg-white border-0"
              />
            </div>
          </div>
        )}

        {/* Exam Result Tracking Section (#11) */}
        <div className="mb-5 rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50/70 to-indigo-50/40 p-3.5 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-xs font-bold text-slate-900">📋 ติดตามประกาศผลสอบหน่วยงานนี้</span>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${examStageMeta.badgeClass}`}>
                  {examStageMeta.label}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                ระบบเก็บข้อมูลประกาศไว้ 1 ปีเต็ม เพื่อใช้ตรวจสอบรายชื่อผู้มีสิทธิ์สอบ วันเวลาสถานที่สอบ และผลสอบรอบสุดท้าย
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => toggleWatch(job.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  watchingExam
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-thai-blue'
                }`}
              >
                {watchingExam ? '🔔 กำลังติดตามผลสอบ' : '🔔 กดติดตามผลสอบ'}
              </button>
              <a
                href={officialResultUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
              >
                เช็คผลสอบเว็บหน่วยงาน ↗
              </a>
            </div>
          </div>
        </div>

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
            type="button"
            onClick={async () => {
              const res = await copyPrettyThaiLink(`/job/${job.id}`)
              if (res.ok) {
                setCopiedJobUrl(true)
                setTimeout(() => setCopiedJobUrl(false), 2400)
              }
            }}
            className="btn-secondary"
            title="คัดลอกลิงก์ภาษาไทย www.หางานราชการ.com สำหรับส่งต่อในกลุ่ม"
          >
            {copiedJobUrl ? '✓ คัดลอกลิงก์แล้ว' : '🔗 แชร์'}
          </button>
          <button
            onClick={() => toggle(job.id)}
            className="btn-secondary"
          >
            {isFav(job.id) ? '★ บันทึกแล้ว' : '☆ บันทึก'}
          </button>
        </div>

        <p className="text-center text-xs text-gray-500 mt-3">
          ⚠️ กรุณาตรวจสอบรายละเอียดและเงื่อนไขกับหน่วยงานต้นสังกัดก่อนสมัคร
        </p>
      </div>

      <FacebookComments job={job} />

      {/* Ad Banner — detail_sidebar */}
      <PublicAd placement="detail_sidebar" />

      {/* Related */}
      <div>
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
          <h2>ตำแหน่งอื่นๆ ในหมวดเดียวกัน</h2>
          {relatedFromApi && !relatedLoading && (
            <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded text-[10px] font-medium">
              🗄️ DB
            </span>
          )}
          {relatedError && !relatedLoading && (
            <span className="text-[10px] text-amber-600" title={relatedError}>
              ⚠️ Offline
            </span>
          )}
        </div>

        {relatedLoading ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-4 py-5 text-sm text-gray-500">
            กำลังโหลดตำแหน่งที่เกี่ยวข้อง...
          </div>
        ) : relatedJobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-4 py-5 text-sm text-gray-500">
            ยังไม่มีตำแหน่งอื่นในหมวดนี้
          </div>
        ) : (
          <div className="space-y-2">
            {relatedJobs.map(j => (
              <Link
                key={j.id}
                to={`/job/${j.id}`}
                className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition-all"
              >
                <AgencyLogo job={j} sizeClass="w-9 h-9" imgClass="w-7 h-7" roundedClass="rounded-lg" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{j.title}</p>
                  <p className="text-xs text-gray-500 truncate">{j.department}</p>
                </div>
                <span className="text-xs text-gray-400 shrink-0">→</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
