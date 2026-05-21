import { useEffect, useMemo, useState } from 'react'
import {
  AD_PLACEMENTS,
  createBlankAd,
  createAdminAd,
  deleteAdminAd,
  fetchAdminAds,
  getPlacementLabel,
  getAdminToken,
  loadAds,
  loginAdmin,
  normalizeAd,
  saveAds,
  saveAdminToken,
  toggleAdminAd,
  updateAdminAd,
  validateAd,
} from '../services/ads'

export default function AdminAds() {
  const [ads, setAds] = useState(() => loadAds())
  const [draft, setDraft] = useState(() => createBlankAd())
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState({})
  const [mode, setMode] = useState(() => getAdminToken() ? 'api' : 'local')
  const [loginDraft, setLoginDraft] = useState({ username: '', password: '' })
  const [loginError, setLoginError] = useState('')

  useEffect(() => {
    if (mode === 'local') saveAds(ads)
  }, [ads, mode])

  useEffect(() => {
    let cancelled = false
    if (mode !== 'api') return undefined

    fetchAdminAds()
      .then(nextAds => {
        if (!cancelled) setAds(nextAds)
      })
      .catch(() => {
        if (!cancelled) setMode('local')
      })

    return () => {
      cancelled = true
    }
  }, [mode])

  const stats = useMemo(() => {
    const active = ads.filter(ad => ad.status === 'active').length
    const impressions = ads.reduce((sum, ad) => sum + ad.impressions, 0)
    const clicks = ads.reduce((sum, ad) => sum + ad.clicks, 0)
    const ctr = impressions > 0 ? ((clicks / impressions) * 100).toFixed(1) : '0.0'
    return { active, impressions, clicks, ctr }
  }, [ads])

  function resetForm() {
    setDraft(createBlankAd())
    setEditingId(null)
    setErrors({})
  }

  async function submitAd(event) {
    event.preventDefault()
    const nextErrors = validateAd(draft)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const normalized = normalizeAd(draft, ads)
    try {
      if (mode === 'api') {
        const saved = editingId
          ? await updateAdminAd(editingId, normalized)
          : await createAdminAd(normalized)
        setAds(current => editingId
          ? current.map(ad => ad.id === editingId ? saved : ad)
          : [saved, ...current])
      } else if (editingId) {
        setAds(current => current.map(ad => ad.id === editingId ? normalized : ad))
      } else {
        setAds(current => [normalized, ...current])
      }
    } catch {
      setMode('local')
      if (editingId) {
        setAds(current => current.map(ad => ad.id === editingId ? normalized : ad))
      } else {
        setAds(current => [normalized, ...current])
      }
    }
    resetForm()
  }

  function editAd(ad) {
    setDraft({ ...ad })
    setEditingId(ad.id)
    setErrors({})
  }

  async function deleteAd(id) {
    if (mode === 'api') {
      try {
        await deleteAdminAd(id)
      } catch {
        setMode('local')
      }
    }
    setAds(current => current.filter(ad => ad.id !== id))
    if (editingId === id) resetForm()
  }

  async function toggleStatus(id) {
    if (mode === 'api') {
      try {
        const saved = await toggleAdminAd(id)
        setAds(current => current.map(ad => ad.id === id ? saved : ad))
        return
      } catch {
        setMode('local')
      }
    }
    setAds(current => current.map(ad => ad.id === id ? { ...ad, status: ad.status === 'active' ? 'paused' : 'active' } : ad))
  }

  async function submitLogin(event) {
    event.preventDefault()
    setLoginError('')
    try {
      await loginAdmin(loginDraft)
      setMode('api')
      setLoginDraft({ username: '', password: '' })
    } catch {
      setLoginError('เข้าสู่ระบบ API ไม่สำเร็จ ระบบยังใช้ local fallback ได้')
    }
  }

  function useLocalMode() {
    saveAdminToken('')
    setMode('local')
    setLoginError('')
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 page-in">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-thai-blue">Admin</p>
        <h1 className="text-2xl font-bold text-gray-900">จัดการโฆษณา</h1>
        <p className="text-sm text-gray-500 mt-1">จัดการแคมเปญผ่าน JWT API เมื่อพร้อม หรือใช้ local fallback ระหว่างพัฒนา</p>
      </div>

      <form onSubmit={submitLogin} className="card mb-6 grid grid-cols-1 md:grid-cols-[1fr_1fr_auto_auto] gap-3 items-end">
        <FormField label="Admin username">
          <input
            value={loginDraft.username}
            onChange={event => setLoginDraft({ ...loginDraft, username: event.target.value })}
            className="input-field"
            placeholder="ADMIN_USERNAME"
          />
        </FormField>
        <FormField label="Admin password">
          <input
            type="password"
            value={loginDraft.password}
            onChange={event => setLoginDraft({ ...loginDraft, password: event.target.value })}
            className="input-field"
            placeholder="ADMIN_PASSWORD"
          />
        </FormField>
        <button type="submit" className="btn-primary justify-center">ใช้ API</button>
        <button type="button" onClick={useLocalMode} className="btn-secondary justify-center">Local</button>
        <p className={`text-xs md:col-span-4 ${mode === 'api' ? 'text-green-600' : 'text-amber-600'}`}>
          โหมดปัจจุบัน: {mode === 'api' ? 'JWT API + PostgreSQL' : 'localStorage fallback'}
        </p>
        {loginError && <p className="text-xs text-red-500 md:col-span-4">{loginError}</p>}
      </form>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard label="แคมเปญทั้งหมด" value={ads.length.toLocaleString()} />
        <StatCard label="กำลังแสดง" value={stats.active.toLocaleString()} />
        <StatCard label="Impressions" value={stats.impressions.toLocaleString()} />
        <StatCard label="CTR" value={`${stats.ctr}%`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5 items-start">
        <form onSubmit={submitAd} className="card space-y-4">
          <div>
            <h2 className="text-base font-bold text-gray-900">{editingId ? 'แก้ไขแคมเปญ' : 'เพิ่มแคมเปญ'}</h2>
            <p className="text-xs text-gray-400">ข้อมูลจะบันทึกตามโหมดที่เลือกด้านบน</p>
          </div>

          <FormField label="ชื่อแคมเปญ" error={errors.title}>
            <input
              value={draft.title}
              onChange={event => setDraft({ ...draft, title: event.target.value })}
              className="input-field"
              placeholder="เช่น โฆษณาคอร์สเตรียมสอบ"
            />
          </FormField>

          <FormField label="ผู้ลงโฆษณา" error={errors.advertiser}>
            <input
              value={draft.advertiser}
              onChange={event => setDraft({ ...draft, advertiser: event.target.value })}
              className="input-field"
              placeholder="ชื่อแบรนด์หรือช่องทางติดต่อ"
            />
          </FormField>

          <FormField label="ตำแหน่งแสดงผล" error={errors.placement}>
            <select
              value={draft.placement}
              onChange={event => setDraft({ ...draft, placement: event.target.value })}
              className="input-field"
            >
              {AD_PLACEMENTS.map(item => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </FormField>

          <FormField label="ลิงก์ปลายทาง" error={errors.targetUrl}>
            <input
              value={draft.targetUrl}
              onChange={event => setDraft({ ...draft, targetUrl: event.target.value })}
              className="input-field"
              placeholder="https://... หรือ mailto:siseof@gmail.com"
            />
          </FormField>

          <FormField label="รูปภาพโฆษณา" error={errors.imageUrl}>
            <input
              value={draft.imageUrl}
              onChange={event => setDraft({ ...draft, imageUrl: event.target.value })}
              className="input-field"
              placeholder="URL รูปภาพ หรือเว้นว่างเพื่อใช้ text banner"
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="เริ่ม">
              <input
                type="date"
                value={draft.startsAt}
                onChange={event => setDraft({ ...draft, startsAt: event.target.value })}
                className="input-field"
              />
            </FormField>
            <FormField label="สิ้นสุด" error={errors.endsAt}>
              <input
                type="date"
                value={draft.endsAt}
                onChange={event => setDraft({ ...draft, endsAt: event.target.value })}
                className="input-field"
              />
            </FormField>
          </div>

          <FormField label="สถานะ">
            <select
              value={draft.status}
              onChange={event => setDraft({ ...draft, status: event.target.value })}
              className="input-field"
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          </FormField>

          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1 justify-center">
              {editingId ? 'บันทึกการแก้ไข' : 'เพิ่มโฆษณา'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className="btn-secondary">
                ยกเลิก
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3">
          {ads.length === 0 ? (
            <div className="card text-center py-12 text-gray-400">ยังไม่มีแคมเปญโฆษณา</div>
          ) : ads.map(ad => (
            <article key={ad.id} className="card">
              <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h2 className="font-bold text-gray-900">{ad.title}</h2>
                    <StatusBadge status={ad.status} />
                  </div>
                  <p className="text-sm text-gray-500">{ad.advertiser}</p>
                  <p className="text-xs text-gray-400 mt-1">{getPlacementLabel(ad.placement)} · {ad.startsAt || 'ไม่ระบุ'} ถึง {ad.endsAt || 'ไม่ระบุ'}</p>
                  <p className="text-xs text-gray-400 truncate mt-1">{ad.targetUrl}</p>
                </div>

                <div className="flex sm:flex-col gap-2 sm:min-w-[120px]">
                  <button onClick={() => toggleStatus(ad.id)} className="btn-secondary justify-center">
                    {ad.status === 'active' ? 'พัก' : 'เปิด'}
                  </button>
                  <button onClick={() => editAd(ad)} className="btn-secondary justify-center">แก้ไข</button>
                  <button onClick={() => deleteAd(ad.id)} className="btn-secondary justify-center text-red-600 hover:text-red-700">ลบ</button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                <MiniMetric label="Views" value={ad.impressions} />
                <MiniMetric label="Clicks" value={ad.clicks} />
                <MiniMetric label="CTR" value={ad.impressions > 0 ? `${((ad.clicks / ad.impressions) * 100).toFixed(1)}%` : '0.0%'} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  )
}

function FormField({ label, error = '', children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-gray-500 mb-1">{label}</span>
      {children}
      {error && <span className="text-xs text-red-500 mt-1 block">{error}</span>}
    </label>
  )
}

function StatusBadge({ status }) {
  const styles = {
    active: 'bg-green-100 text-green-700',
    paused: 'bg-amber-100 text-amber-700',
    draft: 'bg-gray-100 text-gray-500',
  }
  return <span className={`badge ${styles[status] ?? styles.draft}`}>{status}</span>
}

function MiniMetric({ label, value }) {
  return (
    <div className="rounded-lg bg-gray-50 px-3 py-2">
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm font-semibold text-gray-800">{value}</p>
    </div>
  )
}
