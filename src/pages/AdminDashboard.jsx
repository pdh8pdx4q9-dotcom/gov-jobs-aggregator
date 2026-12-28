import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AdminNav from '../components/AdminNav'
import AgencyLogo from '../components/AgencyLogo'
import { CATEGORIES } from '../data/jobs'
import { getAdminMode, getAdminToken, logoutAdmin } from '../services/ads'
import {
  buildLocalVisitorAnalyticsReport,
  exportVisitorsToCsv,
  getAgeLabel,
  getEducationLabel,
  getGenderLabel,
} from '../services/visitorAnalytics'
import { getLiveApiBase, getStaticDataUrl } from '../utils/apiConfig'

const API_BASE = getLiveApiBase()

const DAY_RANGES = [
  { value: 1, label: 'วันนี้' },
  { value: 7, label: '7 วันล่าสุด' },
  { value: 30, label: '30 วันล่าสุด' },
  { value: 90, label: '90 วันล่าสุด' },
]

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [days, setDays] = useState(30)
  const [activeTab, setActiveTab] = useState('added')
  const [query, setQuery] = useState('')
  const [visitorQuery, setVisitorQuery] = useState('')
  const [report, setReport] = useState(null)
  const [localAnalytics, setLocalAnalytics] = useState(() => buildLocalVisitorAnalyticsReport())
  const [loading, setLoading] = useState(true)
  const [runningUpdate, setRunningUpdate] = useState(false)
  const [runningLinkAudit, setRunningLinkAudit] = useState(false)
  const [publishingFb, setPublishingFb] = useState(false)
  const [copiedFb, setCopiedFb] = useState(false)
  const [actionMsg, setActionMsg] = useState('')
  const [loadError, setLoadError] = useState('')

  const loadReport = useCallback(async (selectedDays = days) => {
    setLoading(true)
    setLoadError('')
    setLocalAnalytics(buildLocalVisitorAnalyticsReport())
    try {
      let data = null
      if (API_BASE) {
        try {
          const res = await fetch(`${API_BASE}/api/dashboard/report?days=${selectedDays}`, {
            signal: AbortSignal.timeout(5000),
          })
          if (res.ok) data = await res.json()
        } catch {
          data = null
        }
      }
      if (!data) {
        const snapRes = await fetch(getStaticDataUrl('cloud-report.json'), {
          signal: AbortSignal.timeout(5000),
        })
        if (!snapRes.ok) throw new Error(`HTTP ${snapRes.status}`)
        data = await snapRes.json()
      }
      if (!data.facebookRecap) {
        try {
          const fbRes = await fetch(getStaticDataUrl('facebook-recap-latest.json'), {
            signal: AbortSignal.timeout(3000),
          })
          if (fbRes.ok) data.facebookRecap = await fbRes.json()
        } catch {
          // optional snapshot
        }
      }
      setReport(data)
    } catch (err) {
      setReport(buildEmptyRealReport())
      setLoadError(`ไม่สามารถดึงข้อมูลรายงานจริงได้ (${err.message}) — ไม่แสดงตัวเลขจำลอง`)
    } finally {
      setLoading(false)
    }
  }, [days])

  useEffect(() => {
    loadReport(days)
  }, [days, loadReport])

  async function handleTriggerUpdate() {
    setRunningUpdate(true)
    setActionMsg('')
    try {
      const token = getAdminToken()
      const headers = { 'Content-Type': 'application/json' }
      if (token) {
        headers.Authorization = `Bearer ${token}`
      } else {
        headers['x-local-admin'] = '1'
      }
      const res = await fetch(`${API_BASE}/api/admin/scheduler/run`, {
        method: 'POST',
        headers,
      })
      if (!res.ok) throw new Error('ไม่สามารถสั่งรันอัปเดตได้')
      const summary = await res.json()
      setActionMsg(
        `อัปเดตสำเร็จ: ตรวจ ${summary.sourcesChecked || 0} แหล่งราชการ · พบ ${summary.discovered || 0} รายการ · เพิ่มใหม่ ${summary.inserted || 0} · ย้ายเข้า Temp DB (>1 ปี) ${summary.archivedNow || 0} รายการ`,
      )
      await loadReport(days)
    } catch (err) {
      setActionMsg(`แจ้งเตือน: ${err.message}`)
    } finally {
      setRunningUpdate(false)
    }
  }

  async function handleTriggerLinkAudit() {
    setRunningLinkAudit(true)
    setActionMsg('')
    try {
      const token = getAdminToken()
      const headers = { 'Content-Type': 'application/json' }
      if (token) {
        headers.Authorization = `Bearer ${token}`
      } else {
        headers['x-local-admin'] = '1'
      }
      const res = await fetch(`${API_BASE}/api/admin/scheduler/link-audit`, {
        method: 'POST',
        headers,
      })
      if (!res.ok) throw new Error('ไม่สามารถสั่งสแกนตรวจสอบลิงก์ได้')
      const audit = await res.json()
      setActionMsg(
        `สแกนลิงก์สำเร็จ: ตรวจ ${audit.distinctOriginsChecked || 0} โดเมน · พบลิงก์หมดอายุ/พนัน ${audit.unhealthyOriginsFound || 0} โดเมน · แทนที่ด้วยลิงก์ทางการอัตโนมัติ ${audit.jobsAutoReplacedCount || 0} ตำแหน่ง`,
      )
      await loadReport(days)
    } catch (err) {
      setActionMsg(`แจ้งเตือน: ${err.message}`)
    } finally {
      setRunningLinkAudit(false)
    }
  }

  async function handleTriggerFacebookPublish() {
    if (!API_BASE) return
    setPublishingFb(true)
    setActionMsg('')
    try {
      const token = getAdminToken()
      const headers = { 'Content-Type': 'application/json' }
      if (token) headers.Authorization = `Bearer ${token}`
      else headers['x-local-admin'] = '1'

      const res = await fetch(`${API_BASE}/api/admin/facebook/publish`, {
        method: 'POST',
        headers,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'ไม่สามารถโพสต์ลงเพจ Facebook ได้')
      if (data?.publishResult?.ok) {
        setActionMsg(`โพสต์สรุปงานลงเพจ Facebook สำเร็จแล้ว (Post ID: ${data.publishResult.facebookPostId || 'OK'})`)
      } else {
        setActionMsg(data?.publishResult?.reason || 'สร้างข้อความสรุปจากข้อมูลจริงแล้ว (รอตั้งค่า Token เพจ Facebook)')
      }
      await loadReport(days)
    } catch (err) {
      setActionMsg(`แจ้งเตือน: ${err.message}`)
    } finally {
      setPublishingFb(false)
    }
  }

  async function handleLogout() {
    await logoutAdmin()
    navigate('/admin/login', { replace: true })
  }

  const filteredAddedJobs = useMemo(() => {
    const list = report?.recentAddedJobs || []
    if (!query.trim()) return list
    const q = query.toLowerCase()
    return list.filter(
      (j) =>
        String(j.title || '').toLowerCase().includes(q) ||
        String(j.department || '').toLowerCase().includes(q) ||
        String(j.source || '').toLowerCase().includes(q),
    )
  }, [report, query])

  const visitorReport = useMemo(() => {
    const apiVisitor = report?.visitorAnalytics
    if (apiVisitor && (apiVisitor.overview?.total_unique_visitors || 0) > 0) {
      return apiVisitor
    }
    return localAnalytics
  }, [report?.visitorAnalytics, localAnalytics])

  const visitorOverview = visitorReport?.overview || {}
  const filteredVisitors = useMemo(() => {
    const list = visitorReport?.recentVisitors || []
    if (!visitorQuery.trim()) return list
    const q = visitorQuery.toLowerCase()
    return list.filter((v) =>
      String(v.visitor_id || '').toLowerCase().includes(q) ||
      String(getGenderLabel(v.gender)).toLowerCase().includes(q) ||
      String(getAgeLabel(v.age_group)).toLowerCase().includes(q) ||
      String(v.device_type || '').toLowerCase().includes(q) ||
      String(v.os || '').toLowerCase().includes(q) ||
      String(v.browser || '').toLowerCase().includes(q) ||
      String(v.referrer_source || '').toLowerCase().includes(q) ||
      String(v.last_path || '').toLowerCase().includes(q),
    )
  }, [visitorReport, visitorQuery])

  const kpi = report?.kpi || {}
  const srcStats = report?.masterSourcesStats || {}
  const scheduler = report?.scheduler || {}
  const mode = getAdminMode() || 'local'
  const maxSourceCount = Math.max(1, ...(report?.bySource || []).map((s) => Number(s.job_count) || 0))

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 page-in">
      <AdminNav />

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-thai-blue">
            Admin Intelligence Dashboard · หางานราชการ.com
          </p>
          <h1 className="text-2xl font-bold text-gray-900 mt-0.5">
            📊 รายงานตำแหน่งงานที่เพิ่ม & สถานะแหล่งข้อมูลราชการ
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            ติดตามจำนวนผู้เข้าชม วิเคราะห์อายุ-เพศ รายละเอียดผู้ใช้งาน ตำแหน่งงานที่ดึงใหม่รายวัน และ Scheduler รอบเช้า 07:00 น.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTriggerUpdate}
            disabled={runningUpdate || Boolean(loadError) || !API_BASE}
            className="btn-primary disabled:opacity-50"
            title={!API_BASE ? 'บน Cloud ระบบจะอัปเดตอัตโนมัติทุกเช้า 07:00 น. ผ่าน GitHub Actions' : ''}
          >
            {runningUpdate ? '⏳ กำลังดึงข้อมูลล่าสุด...' : '🔄 อัปเดตงานราชการเดี๋ยวนี้'}
          </button>
          <button
            type="button"
            onClick={() => loadReport(days)}
            className="btn-secondary"
          >
            รีเฟรชรายงาน
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-secondary text-red-600 hover:text-red-700"
          >
            ออกจากระบบ
          </button>
        </div>
      </div>

      {loadError && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 font-medium">
          ⚠️ {loadError}
        </div>
      )}

      {actionMsg && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 font-medium">
          ✅ {actionMsg}
        </div>
      )}

      {/* Scheduler Status Bar */}
      <div className="card mb-5 bg-gradient-to-r from-slate-900 to-thai-blue text-white border-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-2xl shrink-0">
              ⏰
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold text-base">
                  Auto-Scheduler รอบเช้า {scheduler.scheduleTime || '07:00'} น. ({scheduler.timeZone || 'Asia/Bangkok'})
                </p>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                  {loadError ? '⚠️ ขาดการเชื่อมต่อ' : scheduler.enabled ? '🟢 ทำงานอัตโนมัติ (ข้อมูลจริง)' : '🟢 Cloud Daily 07:00 (ข้อมูลจริง)'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-white/15 text-blue-100">
                  โหมดแอดมิน: {mode === 'api' ? 'JWT API' : 'Verified Admin Session'}
                </span>
              </div>
              <p className="text-xs text-blue-100 mt-1">
                อัปเดตสำเร็จล่าสุด: {formatDateTime(scheduler.lastRunAt || report?.generatedAt)} · รอบถัดไป: {formatDateTime(scheduler.nextRunAt) !== 'ไม่ระบุ' ? formatDateTime(scheduler.nextRunAt) : '07:00 น. ของทุกวัน'}
              </p>
            </div>
          </div>
          <div className="text-xs text-blue-100 sm:text-right">
            <p className="font-semibold text-thai-gold">🛡️ Official Gov Sources Only</p>
            <p>บล็อกเว็บคู่แข่ง 100% · ย้ายงานหมดเขต &gt; 1 ปีเข้า Temp DB อัตโนมัติ</p>
          </div>
        </div>
      </div>

      {/* Weekly Anti-Gambling & Expired-Domain Auto-Replacement Scheduler Status */}
      <div className="card mb-5 border-emerald-200 bg-gradient-to-r from-emerald-50/90 to-teal-50/60 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-emerald-950">
                🛡️ Scheduler ตรวจบล็อกเว็บพนัน &amp; โดเมนหมดอายุ + หาลิงก์ทางการทดแทนอัตโนมัติ
              </p>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-600 text-white">
                รอบสัปดาห์ละ 1 ครั้ง (ทุก 7 วัน)
              </span>
            </div>
            <p className="text-xs text-emerald-800 mt-1">
              สแกนล่าสุด: {formatDateTime(report?.linkAudit?.auditedAt || scheduler?.lastLinkAudit?.auditedAt)} · ตรวจแล้ว {(report?.linkAudit?.distinctOriginsChecked ?? scheduler?.lastLinkAudit?.distinctOriginsChecked ?? 0).toLocaleString()} โดเมน · แทนที่ลิงก์อัตโนมัติ {(report?.linkAudit?.jobsAutoReplacedCount ?? scheduler?.lastLinkAudit?.jobsAutoReplacedCount ?? 0).toLocaleString()} รายการ
            </p>
          </div>
          {API_BASE && (
            <button
              type="button"
              onClick={handleTriggerLinkAudit}
              disabled={runningLinkAudit}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors cursor-pointer shrink-0 disabled:opacity-60"
            >
              {runningLinkAudit ? '⏳ กำลังสแกนลิงก์...' : '🛡️ สแกนตรวจลิงก์ทันที'}
            </button>
          )}
        </div>
      </div>

      {/* Visitor Analytics Quick Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <button
          type="button"
          onClick={() => setActiveTab('visitors')}
          className="card p-4 text-left border-blue-200 bg-gradient-to-br from-blue-50/70 to-white hover:border-thai-blue transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-thai-blue">ผู้เข้าชมเว็บไซต์ทั้งหมด</span>
            <span className="text-base">👥</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {(visitorOverview.total_unique_visitors ?? 0).toLocaleString()} <span className="text-xs font-normal text-slate-500">คน</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            วันนี้ {(visitorOverview.visitors_today ?? 0).toLocaleString()} คน · 7 วัน {(visitorOverview.visitors_7d ?? 0).toLocaleString()} คน
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('visitors')}
          className="card p-4 text-left border-blue-100 hover:border-thai-blue transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-500">ยอดเปิดดูหน้าเว็บ (Pageviews)</span>
            <span className="text-base">👁️</span>
          </div>
          <p className="text-2xl font-bold text-thai-blue">
            {(visitorOverview.total_pageviews ?? 0).toLocaleString()} <span className="text-xs font-normal text-slate-500">ครั้ง</span>
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            วันนี้ {(visitorOverview.pageviews_today ?? 0).toLocaleString()} ครั้ง · เฉลี่ย {visitorOverview.avg_pages_per_visitor || 0} หน้า/คน
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('visitors')}
          className="card p-4 text-left border-blue-100 hover:border-thai-blue transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-500">ผู้เข้าชมซ้ำ (Returning)</span>
            <span className="text-base">🔁</span>
          </div>
          <p className="text-2xl font-bold text-emerald-700">
            {(visitorOverview.returning_visitors ?? 0).toLocaleString()} <span className="text-xs font-normal text-slate-500">คน</span>
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            คุกกี้ PDPA ยินยอมเก็บสถิติแล้ว
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('visitors')}
          className="card p-4 text-left border-blue-100 hover:border-thai-blue transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-500">วิเคราะห์อายุ & เพศผู้ชม</span>
            <span className="text-base">🧬</span>
          </div>
          <p className="text-lg font-bold text-indigo-700 truncate">
            {visitorReport?.byAgeGroup?.[0]?.key && visitorReport.byAgeGroup[0].key !== 'unknown'
              ? `เด่น: ${visitorReport.byAgeGroup[0].label}`
              : 'คลิกดูข้อมูลเชิงลึก →'}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            ระบุโปรไฟล์ตรง {(visitorOverview.profiled_visitors ?? 0).toLocaleString()} คน · คลิกเพื่อดูกราฟ
          </p>
        </button>
      </div>

      {/* Job KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        <KpiCard
          icon="🟢"
          label="ตำแหน่งเปิดรับปัจจุบัน"
          value={(kpi.open_jobs ?? 0).toLocaleString()}
          sub={`รวมบนหน้าเว็บ ${(kpi.active_total_jobs ?? 0).toLocaleString()} รายการ`}
          accent="text-emerald-700"
        />
        <KpiCard
          icon="✨"
          label="เพิ่ม/ซิงก์วันนี้"
          value={(kpi.synced_today || kpi.added_today || 0).toLocaleString()}
          sub={`เพิ่มใหม่วันนี้ ${(kpi.added_today ?? 0).toLocaleString()} รายการ`}
          accent="text-thai-blue"
        />
        <KpiCard
          icon="📈"
          label="เพิ่มใน 7 วันล่าสุด"
          value={(kpi.added_last_7_days ?? 0).toLocaleString()}
          sub={`30 วัน: ${(kpi.added_last_30_days ?? 0).toLocaleString()} รายการ`}
          accent="text-indigo-700"
        />
        <KpiCard
          icon="📦"
          label="คลังงานเก่า (1–5 ปี)"
          value={(kpi.archived_temp_db_jobs ?? 0).toLocaleString()}
          sub="เก็บไม่เกิน 5 ปี · กวาดลบรอบปีอัตโนมัติ"
          accent="text-amber-700"
        />
        <KpiCard
          icon="🏛️"
          label="ทะเบียนแหล่งข้อมูลราชการ"
          value={(srcStats.total_sources ?? 0).toLocaleString()}
          sub={`เปิดปั่น ${srcStats.scheduler_enabled_sources ?? 0} · ยืนยันแล้ว ${srcStats.verified_sources ?? 0}`}
          accent="text-slate-800"
        />
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'added', label: `📋 ตำแหน่งงานที่เพิ่มล่าสุด (${filteredAddedJobs.length})` },
            { id: 'facebook', label: '📘 โพสต์เพจ Facebook (Recap)' },
            { id: 'visitors', label: `👥 ผู้เข้าชม · อายุ · เพศ & รายละเอียดผู้ใช้ (${visitorOverview.total_unique_visitors ?? 0})` },
            { id: 'runs', label: '🔄 ประวัติการดึงข้อมูล & สถิติแหล่งที่มา' },
            { id: 'sources', label: `🗂️ ทะเบียนแหล่งข้อมูล Master Excel (${report?.masterSources?.length || 0})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                activeTab === t.id
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(activeTab === 'added' || activeTab === 'visitors') && (
          <div className="flex items-center gap-2">
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="input-field w-auto py-1.5 text-xs"
            >
              {DAY_RANGES.map((r) => (
                <option key={r.value} value={r.value}>ช่วงเวลา: {r.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="card text-center py-16 text-gray-500">
          <div className="text-4xl mb-3 animate-pulse">📊</div>
          <p>กำลังสร้างรายงานจากฐานข้อมูล...</p>
        </div>
      ) : activeTab === 'facebook' ? (
        <FacebookRecapPanel
          recap={report?.facebookRecap}
          hasApi={Boolean(API_BASE)}
          publishing={publishingFb}
          copied={copiedFb}
          onCopy={async (text) => {
            try {
              await navigator.clipboard.writeText(text)
              setCopiedFb(true)
              setTimeout(() => setCopiedFb(false), 2400)
            } catch {
              // ignore clipboard restriction
            }
          }}
          onPublish={handleTriggerFacebookPublish}
        />
      ) : activeTab === 'visitors' ? (
        <VisitorAnalyticsPanel
          visitorReport={visitorReport}
          filteredVisitors={filteredVisitors}
          visitorQuery={visitorQuery}
          setVisitorQuery={setVisitorQuery}
        />
      ) : activeTab === 'added' ? (
        <div className="card overflow-hidden p-0">
          <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-gray-900">รายการตำแหน่งงานที่เพิ่ม/อัปเดตล่าสุด</h2>
              <p className="text-xs text-gray-500">คลิกที่ชื่อตำแหน่งเพื่อเปิดดูรายละเอียดและไฟล์ PDF ต้นฉบับ</p>
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="🔍 กรองชื่อตำแหน่ง / หน่วยงาน / แหล่งที่มา..."
              className="input-field sm:w-72 py-1.5 text-xs"
            />
          </div>

          {filteredAddedJobs.length === 0 ? (
            <div className="py-14 text-center text-gray-500 text-sm">
              ไม่พบรายการตำแหน่งงานในช่วงเวลาที่เลือก
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-gray-600 border-b border-gray-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">หน่วยงาน / ตำแหน่ง</th>
                    <th className="py-3 px-3 font-semibold">แหล่งข้อมูลต้นทาง</th>
                    <th className="py-3 px-3 font-semibold text-center">อัตราว่าง</th>
                    <th className="py-3 px-3 font-semibold">วันหมดเขต</th>
                    <th className="py-3 px-4 font-semibold">เวลาที่เพิ่มในระบบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredAddedJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <AgencyLogo job={job} sizeClass="w-9 h-9" imgClass="w-7 h-7" roundedClass="rounded-lg" />
                          <div className="min-w-0">
                            <Link
                              to={`/job/${job.id}`}
                              className="font-semibold text-gray-900 hover:text-thai-blue line-clamp-1"
                            >
                              {job.title}
                            </Link>
                            <p className="text-gray-500 truncate">{job.department}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-gray-600">
                        <span className="inline-block bg-blue-50 text-thai-blue px-2 py-0.5 rounded font-medium">
                          {job.source || 'หน่วยงานราชการ'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-semibold text-gray-800">
                        {(job.positions || 1).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-gray-600 whitespace-nowrap">
                        {formatShortDate(job.deadline) || 'ดูในประกาศ'}
                      </td>
                      <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                        {formatDateTime(job.created_at || job.updated_at || job.posted)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activeTab === 'runs' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Breakdown by Official Source */}
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-3">จำนวนตำแหน่งแยกตามแหล่งข้อมูลราชการ</h2>
              <div className="space-y-3">
                {(report?.bySource || []).map((item) => {
                  const pct = Math.max(4, Math.round(((Number(item.job_count) || 0) / maxSourceCount) * 100))
                  return (
                    <div key={item.source}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-gray-800 truncate pr-2">{item.source}</span>
                        <span className="text-gray-600 shrink-0">
                          {Number(item.job_count).toLocaleString()} ตำแหน่ง ({Number(item.total_positions).toLocaleString()} อัตรา)
                        </span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-thai-blue rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Breakdown by Category */}
            <div className="card">
              <h2 className="font-bold text-gray-900 mb-3">จำนวนตำแหน่งแยกตามหมวดหมู่</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {(report?.byCategory || []).map((item) => {
                  const catMeta = CATEGORIES.find((c) => c.id === item.category)
                  return (
                    <div key={item.category} className="rounded-xl border border-gray-100 bg-slate-50 p-3">
                      <p className="text-xs text-gray-500">
                        {catMeta ? `${catMeta.icon} ${catMeta.label}` : item.category}
                      </p>
                      <p className="text-lg font-bold text-gray-900 mt-0.5">
                        {Number(item.job_count).toLocaleString()} <span className="text-xs font-normal text-gray-500">ตำแหน่ง</span>
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {Number(item.total_positions).toLocaleString()} อัตราว่าง
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Recent Scheduler Runs */}
          <div className="card overflow-hidden p-0">
            <div className="p-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">ประวัติการทำงานของ Scheduler ล่าสุด (20 รอบล่าสุด)</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-gray-600 border-b border-gray-200">
                  <tr>
                    <th className="py-2.5 px-4">เวลาที่รันเสร็จ</th>
                    <th className="py-2.5 px-3">แหล่งข้อมูล</th>
                    <th className="py-2.5 px-3">สถานะ</th>
                    <th className="py-2.5 px-3 text-right">พบทั้งหมด</th>
                    <th className="py-2.5 px-3 text-right">เพิ่มใหม่</th>
                    <th className="py-2.5 px-4 text-right">อัปเดตซ้ำ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(report?.ingestRuns || []).map((run) => (
                    <tr key={run.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 text-gray-600 whitespace-nowrap">
                        {formatDateTime(run.finished_at || run.started_at)}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-gray-900">{run.source_name}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`badge ${
                            run.status === 'success'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {run.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-gray-800">{run.discovered_count}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">+{run.inserted_count}</td>
                      <td className="py-2.5 px-4 text-right text-gray-500">{run.updated_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-bold text-gray-900">
              ทะเบียนแหล่งข้อมูลราชการต้นทาง (นำเข้าจาก Master Excel เข้าตาราง `government_sources`)
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              ปรับจูน GIN Trigram Index และ Partial Scheduler Queue Index เรียบร้อยแล้ว เพื่อรองรับการสแกนรายวันความเร็วสูง
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-gray-600 border-b border-gray-200">
                <tr>
                  <th className="py-2.5 px-4">รหัส</th>
                  <th className="py-2.5 px-3">หน่วยงาน</th>
                  <th className="py-2.5 px-3">ประเภท</th>
                  <th className="py-2.5 px-3">สถานะตรวจสอบ</th>
                  <th className="py-2.5 px-3 text-center">Scheduler</th>
                  <th className="py-2.5 px-4 text-right">ความเร็ว / ล่าสุด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(report?.masterSources || []).map((src) => (
                  <tr key={src.source_id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-semibold text-thai-blue">{src.source_id}</td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-gray-900">{src.agency_name_th}</p>
                      {src.url && (
                        <a
                          href={src.feed_or_api_url || src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-gray-500 hover:text-thai-blue underline truncate block max-w-xs"
                        >
                          {src.feed_or_api_url || src.url}
                        </a>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-gray-600">{src.source_type}</td>
                    <td className="py-2.5 px-3">
                      <VerificationBadge status={src.verification_status} />
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {src.scheduler_enabled ? (
                        <span className="badge bg-emerald-100 text-emerald-800">เปิดดึงทุกเช้า</span>
                      ) : (
                        <span className="text-gray-400">รออนุมัติ feed</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right text-gray-500 whitespace-nowrap">
                      {src.last_discovered_count > 0 ? `${src.last_discovered_count} งาน · ` : ''}
                      {src.http_status ? `HTTP ${src.http_status}` : 'รอตรวจ'}
                      {src.response_time_ms ? ` (${src.response_time_ms}ms)` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function VisitorAnalyticsPanel({ visitorReport, filteredVisitors, visitorQuery, setVisitorQuery }) {
  const byGender = visitorReport?.byGender || []
  const byAgeGroup = visitorReport?.byAgeGroup || []
  const byEducation = visitorReport?.byEducation || []
  const byDevice = visitorReport?.byDevice || []
  const byBrowser = visitorReport?.byBrowser || []
  const byOS = visitorReport?.byOS || []
  const byReferrer = visitorReport?.byReferrer || []
  const topPages = visitorReport?.topPages || []

  return (
    <div className="space-y-5">
      {/* Demographics Row: Age, Gender, Education */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <DemographicBarCard
          title="🚻 วิเคราะห์เพศผู้เข้าชม (Gender)"
          subtitle="ข้อมูลจากผู้ใช้ที่ยินยอมคุกกี้ PDPA"
          items={byGender}
          barColor="bg-thai-blue"
          emptyText="ยังไม่มีข้อมูลผู้เข้าชมที่ยินยอมคุกกี้"
        />
        <DemographicBarCard
          title="🎂 วิเคราะห์ช่วงอายุผู้เข้าชม (Age Group)"
          subtitle="จากการระบุโดยตรง + วิเคราะห์ระดับตำแหน่งที่เปิดดู"
          items={byAgeGroup}
          barColor="bg-indigo-600"
          emptyText="ยังไม่มีข้อมูลช่วงอายุ"
        />
        <DemographicBarCard
          title="🎓 วุฒิการศึกษาเป้าหมาย (Education)"
          subtitle="วุฒิหลักที่ผู้เข้าชมใช้ค้นหาประกาศสอบ"
          items={byEducation}
          barColor="bg-emerald-600"
          emptyText="ยังไม่มีข้อมูลวุฒิการศึกษา"
        />
      </div>

      {/* Tech & Acquisition Row: Device, OS/Browser, Referrer, Top Pages */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <DemographicBarCard
          title="📱 อุปกรณ์ที่ใช้งาน (Device)"
          items={byDevice}
          barColor="bg-sky-600"
          emptyText="รอข้อมูลอุปกรณ์"
        />
        <DemographicBarCard
          title="💻 ระบบปฏิบัติการ (OS)"
          items={byOS}
          barColor="bg-slate-700"
          emptyText="รอข้อมูลระบบปฏิบัติการ"
        />
        <DemographicBarCard
          title="🌐 เบราว์เซอร์ / แอป"
          items={byBrowser}
          barColor="bg-amber-500"
          emptyText="รอข้อมูลเบราว์เซอร์"
        />
        <DemographicBarCard
          title="🔗 ช่องทางที่เข้ามา (Traffic Source)"
          items={byReferrer}
          barColor="bg-teal-600"
          emptyText="รอข้อมูลช่องทางเข้าเว็บ"
        />
      </div>

      {/* Top Viewed Pages */}
      {topPages.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-gray-900 text-sm mb-3">🔥 หน้าเว็บและประกาศงานที่มีผู้เปิดดูสูงสุด</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {topPages.slice(0, 10).map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="rounded-xl border border-gray-100 bg-slate-50 hover:bg-blue-50/50 p-3 transition-colors block"
              >
                <p className="text-xs font-mono text-thai-blue truncate">{item.path}</p>
                <p className="text-base font-bold text-gray-900 mt-1">
                  {Number(item.views || 0).toLocaleString()} <span className="text-xs font-normal text-gray-500">ครั้ง</span>
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Visitor Records Table */}
      <div className="card overflow-hidden p-0">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-gray-900">
              🗂️ รายละเอียดผู้เข้าชมเว็บไซต์รายบุคคล (PDPA Anonymized User Profiles)
            </h2>
            <p className="text-xs text-gray-500">
              เก็บข้อมูลแบบไม่ระบุชื่อ-นามสกุลจริง ตามมาตรฐาน PDPA เพื่อใช้วิเคราะห์กลุ่มเป้าหมายและการตลาด
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={visitorQuery}
              onChange={(e) => setVisitorQuery(e.target.value)}
              placeholder="🔍 ค้นหาเพศ / อายุ / อุปกรณ์ / ช่องทาง..."
              className="input-field sm:w-60 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => exportVisitorsToCsv(filteredVisitors)}
              disabled={filteredVisitors.length === 0}
              className="btn-secondary py-1.5 text-xs disabled:opacity-50 cursor-pointer"
            >
              📥 ส่งออก CSV (Excel)
            </button>
          </div>
        </div>

        {filteredVisitors.length === 0 ? (
          <div className="py-12 text-center text-gray-500 text-sm px-4">
            <p className="font-medium text-gray-700 mb-1">ยังไม่มีรายการผู้เข้าชมที่กดยอมรับคุกกี้วิเคราะห์สถิติ</p>
            <p className="text-xs text-gray-500">
              เมื่อผู้เข้าชมกด &ldquo;ยอมรับคุกกี้ทั้งหมด&rdquo; บนหน้าเว็บไซต์ ข้อมูลจำนวนผู้ชม อายุ เพศ อุปกรณ์ และพฤติกรรมการเปิดดูงานจะแสดงที่นี่ทันที
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-gray-600 border-b border-gray-200">
                <tr>
                  <th className="py-3 px-4 font-semibold">รหัสผู้ชม</th>
                  <th className="py-3 px-3 font-semibold">เพศ</th>
                  <th className="py-3 px-3 font-semibold">ช่วงอายุ</th>
                  <th className="py-3 px-3 font-semibold">วุฒิ / ความสนใจ</th>
                  <th className="py-3 px-3 font-semibold">อุปกรณ์ / ระบบ</th>
                  <th className="py-3 px-3 font-semibold">ช่องทางเข้าเว็บ</th>
                  <th className="py-3 px-3 font-semibold text-center">ยอดเปิดหน้า</th>
                  <th className="py-3 px-4 font-semibold">เข้าชมล่าสุด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredVisitors.map((v) => {
                  const catMeta = CATEGORIES.find((c) => c.id === v.interest_category)
                  return (
                    <tr key={v.visitor_id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                        <div>{v.visitor_id}</div>
                        <span
                          className={`inline-block mt-0.5 text-[10px] px-1.5 py-0.2 rounded ${
                            v.profile_source === 'self_reported'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {v.profile_source === 'self_reported' ? '✓ ผู้ใช้ระบุเอง' : 'วิเคราะห์พฤติกรรม'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-medium text-gray-800">{getGenderLabel(v.gender)}</td>
                      <td className="py-3 px-3 text-gray-700">{getAgeLabel(v.age_group)}</td>
                      <td className="py-3 px-3 text-gray-600">
                        <div>{getEducationLabel(v.education_level)}</div>
                        {catMeta && (
                          <span className="text-[10px] text-thai-blue font-medium">
                            {catMeta.icon} {catMeta.label}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-gray-600">
                        <div className="font-medium text-gray-800">
                          {v.device_type} · {v.os}
                        </div>
                        <div className="text-[11px] text-gray-400">
                          {v.browser} ({v.screen_resolution || '-'})
                        </div>
                      </td>
                      <td className="py-3 px-3 text-gray-600">
                        <span className="inline-block bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                          {v.referrer_source || 'Direct'}
                        </span>
                        <div className="text-[11px] text-gray-400 truncate max-w-[140px] mt-0.5">
                          หน้าล่าสุด: {v.last_path || '/'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-semibold text-thai-blue">
                        {(Number(v.pageview_count) || 1).toLocaleString()} หน้า
                        {Number(v.job_view_count) > 0 && (
                          <div className="text-[10px] font-normal text-emerald-700">
                            ({v.job_view_count} งาน)
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                        {formatDateTime(v.last_seen_at)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function DemographicBarCard({ title, subtitle, items = [], barColor = 'bg-thai-blue', emptyText = 'ยังไม่มีข้อมูล' }) {
  return (
    <div className="card p-4">
      <h3 className="font-bold text-gray-900 text-sm">{title}</h3>
      {subtitle && <p className="text-[11px] text-gray-500 mt-0.5">{subtitle}</p>}
      {items.length === 0 ? (
        <p className="text-xs text-gray-400 py-6 text-center">{emptyText}</p>
      ) : (
        <div className="space-y-2.5 mt-3">
          {items.map((item) => (
            <div key={item.key}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-gray-800 truncate pr-2">{item.label}</span>
                <span className="text-gray-600 shrink-0 font-semibold">
                  {Number(item.count || 0).toLocaleString()} คน ({item.pct || 0}%)
                </span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${barColor} rounded-full transition-all`}
                  style={{ width: `${Math.max(4, item.pct || 0)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function KpiCard({ icon, label, value, sub, accent = 'text-gray-900' }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-gray-500">{label}</span>
        <span className="text-base">{icon}</span>
      </div>
      <p className={`text-2xl font-bold ${accent}`}>{value}</p>
      <p className="text-[11px] text-gray-500 mt-1">{sub}</p>
    </div>
  )
}

function VerificationBadge({ status }) {
  const map = {
    verified: 'bg-green-100 text-green-700',
    needs_review: 'bg-blue-100 text-blue-700',
    pending_verification: 'bg-amber-100 text-amber-700',
    inactive: 'bg-gray-100 text-gray-500',
    rejected: 'bg-red-100 text-red-700',
  }
  return <span className={`badge ${map[status] || map.pending_verification}`}>{status}</span>
}

function formatShortDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })
}

function formatDateTime(value) {
  if (!value) return 'ไม่ระบุ'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return 'ไม่ระบุ'
  return d.toLocaleString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function FacebookRecapPanel({ recap, hasApi, publishing, copied, onCopy, onPublish }) {
  const pubStatus = recap?.publishResult?.status
  const isPublished = pubStatus === 'published'
  const isAutoReady = Boolean(recap?.autoConnectConfigured)

  return (
    <div className="space-y-4">
      <div className="card border-blue-200 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                📘 ระบบสรุปโพสต์เพจ Facebook &ldquo;หางานราชการ&rdquo; จาก Scheduler อัตโนมัติ
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  isPublished
                    ? 'bg-emerald-100 text-emerald-800'
                    : isAutoReady
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                }`}
              >
                {isPublished
                  ? '✓ โพสต์ลงเพจอัตโนมัติแล้ววันนี้'
                  : isAutoReady
                    ? '🟢 เชื่อมต่อ 100% Auto พร้อมโพสต์'
                    : '⚙️ รอใส่ Token เพจเพื่อยิงโพสต์อัตโนมัติ'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              ดึงรายการจริงที่ Scheduler กวาดได้จากหน่วยงานราชการ รัฐวิสาหกิจ และท้องถิ่นทั้งหมด มาจัดรูปแบบพร้อมโพสต์ทุกเช้า 07:00 น.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {recap?.message && (
              <button
                type="button"
                onClick={() => onCopy(recap.message)}
                className="btn-secondary text-xs cursor-pointer"
              >
                {copied ? '✓ คัดลอกโพสต์แล้ว!' : '📋 คัดลอกข้อความโพสต์'}
              </button>
            )}
            {hasApi && (
              <button
                type="button"
                onClick={onPublish}
                disabled={publishing}
                className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#0f62d4] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                {publishing ? '⏳ กำลังโพสต์ลงเพจ...' : '🚀 โพสต์ลงเพจ Facebook ทันที'}
              </button>
            )}
          </div>
        </div>

        {recap?.publishResult?.reason && !isPublished && (
          <div className="rounded-xl bg-white/90 border border-blue-200 p-3 text-xs text-slate-700">
            <p className="font-semibold text-thai-blue mb-1">ℹ️ สถานะการเชื่อมต่อ 100% Auto ผ่าน Meta Graph API (ฟรี ไม่มีค่าใช้จ่าย):</p>
            <p>{recap.publishResult.reason}</p>
            <p className="text-slate-500 mt-1">
              วิธีเปิด Auto-Post 100%: ใส่ค่า <code className="bg-slate-100 px-1 rounded">FACEBOOK_PAGE_ID</code> และ <code className="bg-slate-100 px-1 rounded">FACEBOOK_PAGE_ACCESS_TOKEN</code> (Never-Expiring Page Token) ใน <code className="bg-slate-100 px-1 rounded">server/.env</code> และ GitHub Secrets
            </p>
          </div>
        )}
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-bold text-slate-900 text-sm">
            📝 ตัวอย่างโพสต์ Recap ประจำวันที่ {recap?.thaiDate || 'วันนี้'} (สร้างจากข้อมูลจริงในระบบ)
          </h3>
          {recap && (
            <span className="text-xs text-slate-500">
              รวม {(recap.openJobsCount || 0).toLocaleString()} ประกาศเปิดรับ · {(recap.totalPositions || 0).toLocaleString()} อัตรา · {(recap.agencyCount || 0).toLocaleString()} หน่วยงาน
            </span>
          )}
        </div>
        {recap?.message ? (
          <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-4 leading-relaxed">
            {recap.message}
          </pre>
        ) : (
          <p className="text-sm text-slate-500 py-8 text-center">
            ยังไม่มีข้อความ Recap — กด &ldquo;อัปเดตงานราชการเดี๋ยวนี้&rdquo; เพื่อสร้างจากข้อมูล Scheduler ล่าสุด
          </p>
        )}
      </div>
    </div>
  )
}

function buildEmptyRealReport() {
  return {
    kpi: {
      active_total_jobs: 0,
      open_jobs: 0,
      added_today: 0,
      synced_today: 0,
      added_last_7_days: 0,
      added_last_30_days: 0,
      archived_temp_db_jobs: 0,
    },
    recentAddedJobs: [],
    bySource: [],
    byCategory: [],
    ingestRuns: [],
    masterSourcesStats: { total_sources: 0, verified_sources: 0, scheduler_enabled_sources: 0 },
    masterSources: [],
    scheduler: { enabled: false, scheduleTime: '07:00', timeZone: 'Asia/Bangkok' },
    facebookRecap: null,
  }
}
