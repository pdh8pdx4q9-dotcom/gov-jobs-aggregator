import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  AGE_GROUPS,
  EDUCATION_LEVELS,
  GENDERS,
  getCookieConsent,
  getVisitorProfile,
  onOpenCookieSettings,
  saveCookieConsent,
  saveVisitorProfile,
  trackVisitorEvent,
} from '../services/visitorAnalytics'

export default function CookieConsent() {
  const location = useLocation()
  const [consent, setConsent] = useState(() => getCookieConsent())
  const [visible, setVisible] = useState(() => !getCookieConsent())
  const [expanded, setExpanded] = useState(false)
  const [analyticsChecked, setAnalyticsChecked] = useState(true)
  const [personalizationChecked, setPersonalizationChecked] = useState(true)
  const [profile, setProfile] = useState(() => {
    const existing = getVisitorProfile()
    return {
      gender: existing.gender || '',
      ageGroup: existing.ageGroup || '',
      educationLevel: existing.educationLevel || '',
    }
  })

  // Listen for manual reopen of cookie settings
  useEffect(() => {
    return onOpenCookieSettings(() => {
      const latest = getCookieConsent()
      if (latest) {
        setAnalyticsChecked(Boolean(latest.analytics))
        setPersonalizationChecked(Boolean(latest.personalization))
      }
      setExpanded(true)
      setVisible(true)
    })
  }, [])

  // Track pageviews automatically whenever analytics cookies have been accepted
  useEffect(() => {
    if (!consent?.analytics) return
    trackVisitorEvent({
      eventType: 'pageview',
      path: location.pathname || '/',
    })
  }, [consent?.analytics, location.pathname])

  function persistProfileIfAny() {
    if (profile.gender || profile.ageGroup || profile.educationLevel) {
      saveVisitorProfile({
        gender: profile.gender || undefined,
        ageGroup: profile.ageGroup || undefined,
        educationLevel: profile.educationLevel || undefined,
      })
    }
  }

  function handleAcceptAll() {
    const saved = saveCookieConsent({ analytics: true, personalization: true })
    persistProfileIfAny()
    setConsent(saved)
    setVisible(false)
    setExpanded(false)
    trackVisitorEvent({
      eventType: 'pageview',
      path: location.pathname || '/',
    })
  }

  function handleSavePreferences() {
    const saved = saveCookieConsent({
      analytics: analyticsChecked,
      personalization: personalizationChecked,
    })
    if (analyticsChecked) {
      persistProfileIfAny()
    }
    setConsent(saved)
    setVisible(false)
    setExpanded(false)
    if (analyticsChecked) {
      trackVisitorEvent({
        eventType: 'pageview',
        path: location.pathname || '/',
      })
    }
  }

  function handleEssentialOnly() {
    const saved = saveCookieConsent({ analytics: false, personalization: false })
    setConsent(saved)
    setVisible(false)
    setExpanded(false)
  }

  // Hide banner on admin login/dashboard unless explicitly opened via settings trigger
  if (!visible || (location.pathname.startsWith('/admin') && !expanded)) {
    return null
  }

  return (
    <aside
      role="region"
      aria-label="การตั้งค่าคุกกี้และความเป็นส่วนตัว"
      className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4 pointer-events-none"
    >
      <div className="max-w-4xl mx-auto pointer-events-auto rounded-2xl bg-white/98 backdrop-blur-md border border-blue-200 shadow-2xl p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-start gap-4 justify-between">
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-lg">🍪</span>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                เว็บไซต์นี้ใช้คุกกี้ (PDPA Cookie Notice)
              </h2>
              <span className="text-[10px] font-semibold bg-blue-50 text-thai-blue px-2 py-0.5 rounded-full border border-blue-100">
                หางานราชการ.com
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              เราใช้คุกกี้เพื่อจดจำการตั้งค่า บันทึกงานที่คุณสนใจ และวิเคราะห์สถิติผู้เข้าชมเว็บไซต์ (เช่น จำนวนผู้เข้าชม อุปกรณ์ ช่วงอายุ และเพศโดยไม่ระบุตัวตน) เพื่อนำมาปรับปรุงการค้นหาประกาศงานราชการให้ตรงใจคุณมากที่สุด
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleEssentialOnly}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              เฉพาะที่จำเป็น
            </button>
            <button
              type="button"
              onClick={() => setExpanded(prev => !prev)}
              className="px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/60 hover:bg-blue-100/70 text-thai-blue text-xs font-semibold transition-colors cursor-pointer"
            >
              {expanded ? 'ซ่อนตั้งค่า' : '⚙️ ตั้งค่า / แนะนำงาน'}
            </button>
            <button
              type="button"
              onClick={handleAcceptAll}
              className="px-4 py-2 rounded-xl bg-thai-blue hover:bg-blue-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              ✓ ยอมรับคุกกี้ทั้งหมด
            </button>
          </div>
        </div>

        {expanded && (
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>1. คุกกี้ที่จำเป็นพื้นฐาน</span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">เปิดเสมอ</span>
                </div>
                <p className="text-slate-500 mt-1">จำเป็นต่อการทำงานของระบบค้นหา บันทึกงานโปรด และความปลอดภัย</p>
              </div>

              <label className="rounded-xl border border-slate-200 bg-white p-3 cursor-pointer hover:border-blue-300 transition-colors">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>2. คุกกี้วิเคราะห์สถิติผู้ชม</span>
                  <input
                    type="checkbox"
                    checked={analyticsChecked}
                    onChange={e => setAnalyticsChecked(e.target.checked)}
                    className="accent-thai-blue w-4 h-4"
                  />
                </div>
                <p className="text-slate-500 mt-1">นับจำนวนผู้เข้าชม วิเคราะห์อุปกรณ์ ช่วงอายุ และเพศในภาพรวมแบบไม่ระบุตัวตน</p>
              </label>

              <label className="rounded-xl border border-slate-200 bg-white p-3 cursor-pointer hover:border-blue-300 transition-colors">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>3. คุกกี้ปรับแต่งตำแหน่งงาน</span>
                  <input
                    type="checkbox"
                    checked={personalizationChecked}
                    onChange={e => setPersonalizationChecked(e.target.checked)}
                    className="accent-thai-blue w-4 h-4"
                  />
                </div>
                <p className="text-slate-500 mt-1">จดจำหมวดหมู่งาน ภูมิภาค และวุฒิการศึกษาที่คุณค้นหาบ่อย</p>
              </label>
            </div>

            {/* Optional 1-click demographic chips so user can share age/gender/education cleanly */}
            <div className="rounded-xl bg-blue-50/50 border border-blue-100 p-3.5 space-y-2.5">
              <p className="font-semibold text-slate-800">
                📊 ข้อมูลผู้ชมเบื้องต้นเพื่อคัดกรองงานราชการที่เหมาะกับคุณ (ไม่บังคับ · ไม่เก็บชื่อหรือข้อมูลระบุตัวตน)
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">เพศ</span>
                  <div className="flex flex-wrap gap-1.5">
                    {GENDERS.map(g => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setProfile(p => ({ ...p, gender: p.gender === g.id ? '' : g.id }))}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                          profile.gender === g.id
                            ? 'bg-thai-blue text-white border-thai-blue'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">ช่วงอายุ</span>
                  <select
                    aria-label="เลือกช่วงอายุ"
                    value={profile.ageGroup}
                    onChange={e => setProfile(p => ({ ...p, ageGroup: e.target.value }))}
                    className="input-field py-1 text-xs bg-white"
                  >
                    <option value="">-- เลือกช่วงอายุ (ไม่บังคับ) --</option>
                    {AGE_GROUPS.map(a => (
                      <option key={a.id} value={a.id}>{a.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">วุฒิการศึกษาที่ใช้สมัครสอบ</span>
                  <select
                    aria-label="เลือกวุฒิการศึกษา"
                    value={profile.educationLevel}
                    onChange={e => setProfile(p => ({ ...p, educationLevel: e.target.value }))}
                    className="input-field py-1 text-xs bg-white"
                  >
                    <option value="">-- เลือกวุฒิการศึกษา (ไม่บังคับ) --</option>
                    {EDUCATION_LEVELS.map(ed => (
                      <option key={ed.id} value={ed.id}>{ed.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs cursor-pointer"
                >
                  บันทึกการตั้งค่าคุกกี้
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
