import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AdminNav from '../components/AdminNav'
import AgencyLogo from '../components/AgencyLogo'
import { CATEGORIES, JOBS } from '../data/jobs'
import { getAdminMode, getAdminToken, logoutAdmin } from '../services/ads'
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
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [runningUpdate, setRunningUpdate] = useState(false)
  const [actionMsg, setActionMsg] = useState('')
  const [offlineFallback, setOfflineFallback] = useState(false)

  const loadReport = useCallback(async (selectedDays = days) => {
    setLoading(true)
    try {
      const url = API_BASE
        ? `${API_BASE}/api/dashboard/report?days=${selectedDays}`
        : getStaticDataUrl('cloud-report.json')
      const res = await fetch(url, {
        signal: AbortSignal.timeout(5000),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setReport(data)
      setOfflineFallback(false)
    } catch {
      setReport(buildOfflineReport())
      setOfflineFallback(true)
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
        `อัปเดตสำเร็จ: ตรวจ ${summary.sourcesChecked || 0} แหล่งราชการ · พบ ${summary.discovered || 0} รายการ · เพิ่มใหม่ ${summary.inserted || 0} · ย้ายเข้า Temp DB (>3 เดือน) ${summary.archivedNow || 0} รายการ`,
      )
      await loadReport(days)
    } catch (err) {
      setActionMsg(`แจ้งเตือน: ${err.message}`)
    } finally {
      setRunningUpdate(false)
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
            ติดตามตำแหน่งงานที่ดึงใหม่รายวัน ประวัติการทำงานของ Scheduler รอบเช้า 07:00 น. และคลังข้อมูลชั่วคราว (&gt; 3 เดือน)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTriggerUpdate}
            disabled={runningUpdate || offlineFallback}
            className="btn-primary disabled:opacity-50"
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

      {actionMsg && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 font-medium">
          ✅ {actionMsg}
        </div>
      )}

      {/* Scheduler Status Bar */}
      <div className="card mb-6 bg-gradient-to-r from-slate-900 to-thai-blue text-white border-0">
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
                  {offlineFallback ? 'Offline Demo' : scheduler.enabled ? '🟢 ทำงานอัตโนมัติ' : '⏸️ พักการทำงาน'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-white/15 text-blue-100">
                  โหมดแอดมิน: {mode === 'api' ? 'JWT API' : 'Local Session'}
                </span>
              </div>
              <p className="text-xs text-blue-100 mt-1">
                อัปเดตสำเร็จล่าสุด: {formatDateTime(scheduler.lastRunAt)} · รอบถัดไป: {formatDateTime(scheduler.nextRunAt)}
              </p>
            </div>
          </div>
          <div className="text-xs text-blue-100 sm:text-right">
            <p className="font-semibold text-thai-gold">🛡️ Official Gov Sources Only</p>
            <p>บล็อกเว็บคู่แข่ง 100% · ย้ายงานหมดเขต &gt; 3 เดือนเข้า Temp DB อัตโนมัติ</p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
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
          label="Temp DB (หมดเขต > 3 เดือน)"
          value={(kpi.archived_temp_db_jobs ?? 0).toLocaleString()}
          sub="ซ่อนจากหน้าแรก · ค้นหาได้"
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
            { id: 'runs', label: '🔄 ประวัติการดึงข้อมูล & สถิติแหล่งที่มา' },
            { id: 'sources', label: `🗂️ ทะเบียนแหล่งข้อมูล Master Excel (${report?.masterSources?.length || 0})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                activeTab === t.id
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'added' && (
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

function buildOfflineReport() {
  return {
    kpi: {
      active_total_jobs: JOBS.length,
      open_jobs: JOBS.length,
      added_today: 0,
      added_last_7_days: JOBS.length,
      added_last_30_days: JOBS.length,
      archived_temp_db_jobs: 0,
    },
    recentAddedJobs: JOBS.slice(0, 20),
    bySource: [{ source: 'ข้อมูลตัวอย่าง Offline', job_count: JOBS.length, total_positions: 1340 }],
    byCategory: [],
    ingestRuns: [],
    masterSourcesStats: { total_sources: 81, verified_sources: 7, scheduler_enabled_sources: 6 },
    masterSources: [],
    scheduler: { enabled: false, scheduleTime: '07:00', timeZone: 'Asia/Bangkok' },
  }
}
