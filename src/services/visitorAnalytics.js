import { getLiveApiBase } from '../utils/apiConfig'

const CONSENT_KEY = 'hgr_cookie_consent_v1'
const VISITOR_ID_KEY = 'hgr_visitor_id_v1'
const PROFILE_KEY = 'hgr_visitor_profile_v1'
const STORE_KEY = 'hgr_visitor_analytics_store_v1'
const CONSENT_EVENT = 'hgr:open-cookie-settings'

export const AGE_GROUPS = [
  { id: '18-24', label: '18–24 ปี (นักศึกษาจบใหม่ / สอบบรรจุต้น)' },
  { id: '25-34', label: '25–34 ปี (วัยทำงานตอนต้น)' },
  { id: '35-44', label: '35–44 ปี (ระดับชำนาญการ / หัวหน้างาน)' },
  { id: '45-54', label: '45–54 ปี (ระดับอาวุโส / บริหาร)' },
  { id: '55+', label: '55 ปีขึ้นไป' },
]

export const GENDERS = [
  { id: 'male', label: 'ชาย' },
  { id: 'female', label: 'หญิง' },
  { id: 'lgbtq_other', label: 'LGBTQ+ / อื่นๆ' },
  { id: 'unspecified', label: 'ไม่ระบุ' },
]

export const EDUCATION_LEVELS = [
  { id: 'highschool_vocational', label: 'ม.6 / ปวช. / ปวส.' },
  { id: 'bachelor', label: 'ปริญญาตรี' },
  { id: 'master_phd', label: 'ปริญญาโท / เอก' },
]

export function getAgeLabel(id) {
  if (!id || id === 'unknown') return 'ยังไม่ระบุ'
  const found = AGE_GROUPS.find(a => a.id === id)
  return found ? found.id + ' ปี' : id
}

export function getGenderLabel(id) {
  if (!id || id === 'unknown' || id === 'unspecified') return 'ไม่ระบุ'
  return GENDERS.find(g => g.id === id)?.label || id
}

export function getEducationLabel(id) {
  if (!id || id === 'unknown') return 'ไม่ระบุ'
  return EDUCATION_LEVELS.find(e => e.id === id)?.label || id
}

export function getCookieConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return parsed
  } catch {
    return null
  }
}

export function saveCookieConsent({ analytics = true, personalization = true } = {}) {
  const status = analytics ? 'all' : 'essential'
  const payload = {
    status,
    analytics: Boolean(analytics),
    personalization: Boolean(personalization),
    consentedAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(payload))
    setBrowserCookie('hgr_consent', status, 365)
    if (!analytics) {
      deleteBrowserCookie('hgr_vid')
    } else {
      getOrCreateVisitorId()
    }
  } catch {
    // ignore storage quota errors
  }
  return payload
}

export function openCookieSettingsModal() {
  if (typeof globalThis.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    globalThis.dispatchEvent(new CustomEvent(CONSENT_EVENT))
  }
}

export function onOpenCookieSettings(handler) {
  if (typeof globalThis.addEventListener !== 'function') return () => {}
  globalThis.addEventListener(CONSENT_EVENT, handler)
  return () => globalThis.removeEventListener(CONSENT_EVENT, handler)
}

export function getVisitorProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function saveVisitorProfile(partial = {}) {
  const current = getVisitorProfile()
  const next = {
    ...current,
    ...partial,
    profileSource:
      partial.ageGroup || partial.gender || partial.educationLevel
        ? 'self_reported'
        : current.profileSource || 'behavioral_inferred',
    updatedAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
  const consent = getCookieConsent()
  if (consent?.analytics) {
    trackVisitorEvent({ eventType: 'profile_update', path: globalThis.location?.pathname || '/' })
  }
  return next
}

export function getOrCreateVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_ID_KEY) || readBrowserCookie('hgr_vid')
    if (!id) {
      id = generateVisitorId()
      localStorage.setItem(VISITOR_ID_KEY, id)
    }
    setBrowserCookie('hgr_vid', id, 365)
    return id
  } catch {
    return generateVisitorId()
  }
}

export function detectClientTraits() {
  const nav = globalThis.navigator || {}
  const ua = String(nav.userAgent || '')
  const screenObj = globalThis.screen || {}
  const doc = globalThis.document || {}

  let deviceType = 'Desktop'
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    deviceType = 'Tablet'
  } else if (/Mobile|iPhone|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    deviceType = 'Mobile'
  }

  let os = 'Other'
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS'
  else if (/Android/i.test(ua)) os = 'Android'
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS'
  else if (/Windows/i.test(ua)) os = 'Windows'
  else if (/Linux/i.test(ua)) os = 'Linux'

  let browser = 'Other'
  if (/Line\//i.test(ua)) browser = 'LINE In-App'
  else if (/FBAN|FBAV/i.test(ua)) browser = 'Facebook In-App'
  else if (/Edg\//i.test(ua)) browser = 'Edge'
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome'
  else if (/Firefox\//i.test(ua)) browser = 'Firefox'
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari'

  const rawReferrer = String(doc.referrer || '')
  let referrerSource = 'เข้าเว็บโดยตรง (Direct)'
  if (/google\./i.test(rawReferrer)) referrerSource = 'Google Search'
  else if (/bing\.|yahoo\.|duckduckgo\./i.test(rawReferrer)) referrerSource = 'Search Engine อื่นๆ'
  else if (/facebook\.com|fb\.com|l\.facebook/i.test(rawReferrer)) referrerSource = 'Facebook'
  else if (/line\.me/i.test(rawReferrer)) referrerSource = 'LINE'
  else if (/tiktok\.com/i.test(rawReferrer)) referrerSource = 'TikTok'
  else if (rawReferrer && !rawReferrer.includes(globalThis.location?.hostname || 'localhost')) {
    referrerSource = 'เว็บไซต์ภายนอก (Referral)'
  }

  const width = Number(screenObj.width) || Number(globalThis.innerWidth) || 0
  const height = Number(screenObj.height) || Number(globalThis.innerHeight) || 0

  return {
    deviceType,
    os,
    browser,
    screenResolution: width && height ? `${width}x${height}` : 'ไม่ระบุ',
    language: String(nav.language || 'th-TH'),
    timezone: Intl.DateTimeFormat().resolvedOptions?.().timeZone || 'Asia/Bangkok',
    referrerSource,
    rawReferrer: rawReferrer.slice(0, 300),
  }
}

export function inferDemographicHintFromJob(job) {
  if (!job) return {}
  const text = `${job.title || ''} ${job.qualification || ''} ${job.requirements || ''}`
  const hint = {}
  if (/ปวช|ปวส|มัธยม|นักเรียนนายสิบ/i.test(text)) {
    hint.inferredAgeGroup = '18-24'
    hint.inferredEducation = 'highschool_vocational'
  } else if (/อำนวยการ|เชี่ยวชาญ|ทรงคุณวุฒิ|ผู้อำนวยการ/i.test(text)) {
    hint.inferredAgeGroup = '35-44'
    hint.inferredEducation = 'master_phd'
  } else {
    hint.inferredAgeGroup = '25-34'
    hint.inferredEducation = 'bachelor'
  }
  if (job.category) {
    hint.interestCategory = job.category
  }
  return hint
}

export async function trackVisitorEvent({ eventType = 'pageview', path = '/', job = null } = {}) {
  const consent = getCookieConsent()
  if (!consent?.analytics) return null

  // Do not count admin dashboard views as public visitor traffic
  if (String(path).startsWith('/admin')) return null

  const visitorId = getOrCreateVisitorId()
  const traits = detectClientTraits()
  const currentProfile = getVisitorProfile()
  const jobHint = inferDemographicHintFromJob(job)

  const effectiveAgeGroup = currentProfile.ageGroup || jobHint.inferredAgeGroup || currentProfile.inferredAgeGroup || ''
  const effectiveGender = currentProfile.gender || 'unspecified'
  const effectiveEducation = currentProfile.educationLevel || jobHint.inferredEducation || currentProfile.inferredEducation || ''
  const effectiveInterest = job?.category || currentProfile.interestCategory || ''
  const profileSource = currentProfile.ageGroup || currentProfile.gender
    ? 'self_reported'
    : effectiveAgeGroup
      ? 'behavioral_inferred'
      : 'unknown'

  if (jobHint.inferredAgeGroup && !currentProfile.ageGroup) {
    try {
      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({
          ...currentProfile,
          inferredAgeGroup: jobHint.inferredAgeGroup,
          inferredEducation: jobHint.inferredEducation,
          interestCategory: effectiveInterest || currentProfile.interestCategory,
        }),
      )
    } catch {
      // ignore
    }
  }

  const payload = {
    visitorId,
    eventType,
    path,
    jobId: job?.id ? String(job.id) : '',
    jobTitle: job?.title ? String(job.title).slice(0, 140) : '',
    jobCategory: job?.category || '',
    ageGroup: effectiveAgeGroup,
    gender: effectiveGender,
    educationLevel: effectiveEducation,
    interestCategory: effectiveInterest,
    profileSource,
    consentStatus: consent.status,
    ...traits,
    timestamp: new Date().toISOString(),
  }

  recordLocalVisitorStore(payload)

  const apiBase = getLiveApiBase()
  if (apiBase) {
    fetch(`${apiBase}/api/analytics/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {})
  }

  return payload
}

function recordLocalVisitorStore(event) {
  try {
    const store = loadLocalAnalyticsStore()
    const now = event.timestamp || new Date().toISOString()
    const today = now.slice(0, 10)

    let visitor = store.visitors.find(v => v.visitor_id === event.visitorId)
    if (!visitor) {
      visitor = {
        visitor_id: event.visitorId,
        age_group: event.ageGroup || '',
        gender: event.gender || 'unspecified',
        education_level: event.educationLevel || '',
        interest_category: event.interestCategory || '',
        profile_source: event.profileSource || 'unknown',
        device_type: event.deviceType,
        os: event.os,
        browser: event.browser,
        screen_resolution: event.screenResolution,
        language: event.language,
        timezone: event.timezone,
        referrer_source: event.referrerSource,
        landing_path: event.path,
        last_path: event.path,
        pageview_count: 0,
        job_view_count: 0,
        viewed_categories: [],
        consent_status: event.consentStatus || 'all',
        first_seen_at: now,
        last_seen_at: now,
      }
      store.visitors.unshift(visitor)
    }

    if (event.ageGroup) visitor.age_group = event.ageGroup
    if (event.gender && event.gender !== 'unspecified') visitor.gender = event.gender
    if (event.educationLevel) visitor.education_level = event.educationLevel
    if (event.interestCategory) visitor.interest_category = event.interestCategory
    if (event.profileSource && event.profileSource !== 'unknown') visitor.profile_source = event.profileSource
    visitor.device_type = event.deviceType || visitor.device_type
    visitor.os = event.os || visitor.os
    visitor.browser = event.browser || visitor.browser
    visitor.screen_resolution = event.screenResolution || visitor.screen_resolution
    visitor.last_path = event.path || visitor.last_path
    visitor.last_seen_at = now

    if (event.eventType === 'pageview' || event.eventType === 'job_view') {
      visitor.pageview_count = (Number(visitor.pageview_count) || 0) + 1
      store.totalPageviews = (Number(store.totalPageviews) || 0) + 1
      store.dailyPageviews[today] = (Number(store.dailyPageviews[today]) || 0) + 1
      store.pageCounts[event.path] = (Number(store.pageCounts[event.path]) || 0) + 1
    }
    if (event.eventType === 'job_view') {
      visitor.job_view_count = (Number(visitor.job_view_count) || 0) + 1
    }
    if (event.jobCategory && !visitor.viewed_categories.includes(event.jobCategory)) {
      visitor.viewed_categories = [...visitor.viewed_categories, event.jobCategory].slice(0, 8)
    }

    const dailyVisitorsList = store.dailyVisitors[today] || []
    if (!dailyVisitorsList.includes(event.visitorId)) {
      store.dailyVisitors[today] = [...dailyVisitorsList, event.visitorId]
    }

    store.visitors = store.visitors
      .sort((a, b) => String(b.last_seen_at).localeCompare(String(a.last_seen_at)))
      .slice(0, 250)

    localStorage.setItem(STORE_KEY, JSON.stringify(store))
  } catch {
    // ignore localStorage failures
  }
}

export function loadLocalAnalyticsStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (parsed && Array.isArray(parsed.visitors)) {
      return {
        totalPageviews: Number(parsed.totalPageviews) || 0,
        visitors: parsed.visitors,
        dailyPageviews: parsed.dailyPageviews || {},
        dailyVisitors: parsed.dailyVisitors || {},
        pageCounts: parsed.pageCounts || {},
      }
    }
  } catch {
    // fall through
  }
  return {
    totalPageviews: 0,
    visitors: [],
    dailyPageviews: {},
    dailyVisitors: {},
    pageCounts: {},
  }
}

export function buildLocalVisitorAnalyticsReport() {
  const store = loadLocalAnalyticsStore()
  const visitors = store.visitors || []
  const today = new Date().toISOString().slice(0, 10)
  const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString()

  const totalUnique = visitors.length
  const totalPageviews = store.totalPageviews || visitors.reduce((sum, v) => sum + (Number(v.pageview_count) || 0), 0)
  const visitorsToday = (store.dailyVisitors[today] || []).length ||
    visitors.filter(v => String(v.last_seen_at || '').slice(0, 10) === today).length
  const pageviewsToday = Number(store.dailyPageviews[today]) || 0
  const visitors7d = visitors.filter(v => String(v.last_seen_at || '') >= sevenDaysAgo).length
  const returningVisitors = visitors.filter(v => (Number(v.pageview_count) || 0) > 1).length
  const profiledVisitors = visitors.filter(v => v.profile_source === 'self_reported').length

  const countGroup = (getter, labeler) => {
    const map = new Map()
    for (const v of visitors) {
      const key = getter(v) || 'unknown'
      map.set(key, (map.get(key) || 0) + 1)
    }
    const denom = Math.max(1, totalUnique)
    return Array.from(map.entries())
      .map(([key, count]) => ({
        key,
        label: labeler ? labeler(key) : key,
        count,
        pct: Math.round((count / denom) * 100),
      }))
      .sort((a, b) => b.count - a.count)
  }

  const dailyTrend = []
  for (let i = 13; i >= 0; i--) {
    const day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
    const vCount = (store.dailyVisitors[day] || []).length
    const pvCount = Number(store.dailyPageviews[day]) || 0
    if (vCount > 0 || pvCount > 0 || i < 7) {
      dailyTrend.push({ day, visitors: vCount, pageviews: pvCount })
    }
  }

  const topPages = Object.entries(store.pageCounts || {})
    .map(([path, views]) => ({ path, views: Number(views) || 0 }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10)

  return {
    overview: {
      total_unique_visitors: totalUnique,
      total_pageviews: totalPageviews,
      visitors_today: visitorsToday,
      pageviews_today: pageviewsToday,
      visitors_7d: visitors7d,
      returning_visitors: returningVisitors,
      profiled_visitors: profiledVisitors,
      avg_pages_per_visitor: totalUnique > 0 ? Number((totalPageviews / totalUnique).toFixed(1)) : 0,
    },
    byGender: countGroup(v => v.gender || 'unspecified', getGenderLabel),
    byAgeGroup: countGroup(v => v.age_group || 'unknown', getAgeLabel),
    byEducation: countGroup(v => v.education_level || 'unknown', getEducationLabel),
    byDevice: countGroup(v => v.device_type || 'Desktop'),
    byBrowser: countGroup(v => v.browser || 'Other'),
    byOS: countGroup(v => v.os || 'Other'),
    byReferrer: countGroup(v => v.referrer_source || 'เข้าเว็บโดยตรง (Direct)'),
    dailyVisits: dailyTrend,
    topPages,
    recentVisitors: visitors.slice(0, 100),
  }
}

export function exportVisitorsToCsv(visitors = []) {
  const headers = [
    'รหัสผู้เข้าชม (Visitor ID)',
    'เข้าชมครั้งแรก',
    'เข้าชมล่าสุด',
    'เพศ',
    'ช่วงอายุ',
    'วุฒิการศึกษา',
    'ที่มาข้อมูลโปรไฟล์',
    'หมวดงานที่สนใจ',
    'อุปกรณ์',
    'ระบบปฏิบัติการ (OS)',
    'เบราว์เซอร์',
    'ขนาดหน้าจอ',
    'ช่องทางที่เข้ามา',
    'จำนวนหน้าที่เปิดดู',
    'จำนวนงานที่คลิกอ่าน',
    'หน้าล่าสุด',
  ]

  const escapeCsv = val => `"${String(val ?? '').replaceAll('"', '""')}"`
  const rows = visitors.map(v => [
    v.visitor_id,
    v.first_seen_at,
    v.last_seen_at,
    getGenderLabel(v.gender),
    getAgeLabel(v.age_group),
    getEducationLabel(v.education_level),
    v.profile_source === 'self_reported' ? 'ผู้ใช้ระบุเอง' : v.profile_source === 'behavioral_inferred' ? 'วิเคราะห์จากพฤติกรรม' : 'ทั่วไป',
    v.interest_category || (Array.isArray(v.viewed_categories) ? v.viewed_categories.join(', ') : ''),
    v.device_type,
    v.os,
    v.browser,
    v.screen_resolution,
    v.referrer_source,
    v.pageview_count,
    v.job_view_count,
    v.last_path,
  ].map(escapeCsv).join(','))

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `hanganratchakan-visitors-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function generateVisitorId() {
  if (globalThis.crypto?.randomUUID) {
    return 'v_' + globalThis.crypto.randomUUID().replaceAll('-', '').slice(0, 16)
  }
  return 'v_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36)
}

function setBrowserCookie(name, value, days = 365) {
  if (typeof document === 'undefined') return
  const maxAge = days * 24 * 60 * 60
  const secure = globalThis.location?.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`
}

function deleteBrowserCookie(name) {
  if (typeof document === 'undefined') return
  document.cookie = `${encodeURIComponent(name)}=; Max-Age=0; Path=/; SameSite=Lax`
}

function readBrowserCookie(name) {
  if (typeof document === 'undefined' || !document.cookie) return ''
  const target = `${encodeURIComponent(name)}=`
  const parts = document.cookie.split(';')
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith(target)) {
      return decodeURIComponent(trimmed.slice(target.length))
    }
  }
  return ''
}
