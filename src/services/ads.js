const STORAGE_KEY = 'gov-jobs-admin-ads'
const TOKEN_KEY = 'gov-jobs-admin-token'
const REFRESH_TOKEN_KEY = 'gov-jobs-admin-refresh-token'
const SESSION_KEY = 'gov-jobs-admin-session'
const SESSION_EXPIRED_KEY = 'gov-jobs-admin-session-expired'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000'

export const AD_PLACEMENTS = [
  { id: 'home_top', label: 'หน้าแรกด้านบน' },
  { id: 'home_middle', label: 'กลางรายการงาน' },
  { id: 'detail_sidebar', label: 'หน้ารายละเอียดงาน' },
  { id: 'footer', label: 'ท้ายเว็บ' },
]

export const DEFAULT_ADS = [
  {
    id: 1,
    title: 'พื้นที่โฆษณาหน้าแรก',
    advertiser: 'เปิดรับผู้สนับสนุน',
    placement: 'home_top',
    targetUrl: 'mailto:siseof@gmail.com',
    imageUrl: '',
    startsAt: '2026-05-20',
    endsAt: '2026-06-20',
    status: 'active',
    impressions: 0,
    clicks: 0,
  },
  {
    id: 2,
    title: 'แคมเปญกลางรายการงาน',
    advertiser: 'ติดต่อ Line sinjugu',
    placement: 'home_middle',
    targetUrl: 'mailto:siseof@gmail.com',
    imageUrl: '',
    startsAt: '2026-05-20',
    endsAt: '2026-06-20',
    status: 'draft',
    impressions: 0,
    clicks: 0,
  },
]

export function loadAds() {
  const stored = safeParse(localStorage.getItem(STORAGE_KEY))
  return Array.isArray(stored) && stored.length > 0 ? stored : DEFAULT_ADS
}

export function saveAds(ads) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ads))
}

export function getAdminToken() {
  const token = localStorage.getItem(TOKEN_KEY) || ''
  if (token && isJwtExpired(token)) {
    localStorage.removeItem(TOKEN_KEY)
    if (!localStorage.getItem(REFRESH_TOKEN_KEY)) expireAdminSession()
    return ''
  }
  return token
}

export function saveAdminToken(token) {
  if (token) {
    if (isJwtExpired(token)) {
      expireAdminSession()
      return
    }
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(SESSION_KEY, 'api')
    localStorage.removeItem(SESSION_EXPIRED_KEY)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export function saveAdminRefreshToken(refreshToken) {
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  } else {
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  }
}

export function getAdminMode() {
  const mode = localStorage.getItem(SESSION_KEY)
  if (mode === 'api' && getAdminToken()) return 'api'
  if (mode === 'local') return 'local'
  return ''
}

export function hasAdminSession() {
  return Boolean(getAdminMode())
}

export function startLocalAdminSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.setItem(SESSION_KEY, 'local')
  localStorage.removeItem(SESSION_EXPIRED_KEY)
}

export function clearAdminSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(SESSION_KEY)
  localStorage.removeItem(SESSION_EXPIRED_KEY)
}

export function consumeAdminSessionExpired() {
  const wasExpired = localStorage.getItem(SESSION_EXPIRED_KEY) === 'true'
  localStorage.removeItem(SESSION_EXPIRED_KEY)
  return wasExpired
}

export async function loginAdmin(credentials) {
  const response = await fetch(`${API_BASE_URL}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })
  if (!response.ok) throw new Error('Login failed')
  const data = await response.json()
  saveAdminToken(data.token)
  saveAdminRefreshToken(data.refreshToken)
  return data.token
}

export async function logoutAdmin() {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY) || ''
  if (refreshToken) {
    await fetch(`${API_BASE_URL}/api/admin/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => {})
  }
  clearAdminSession()
}

export async function fetchAdminAds() {
  const data = await apiRequest('/api/admin/ads')
  return Array.isArray(data.ads) ? data.ads : []
}

export async function createAdminAd(ad) {
  return apiRequest('/api/admin/ads', {
    method: 'POST',
    body: JSON.stringify(ad),
  })
}

export async function updateAdminAd(id, ad) {
  return apiRequest(`/api/admin/ads/${id}`, {
    method: 'PUT',
    body: JSON.stringify(ad),
  })
}

export async function toggleAdminAd(id) {
  return apiRequest(`/api/admin/ads/${id}/toggle`, {
    method: 'PATCH',
  })
}

export async function deleteAdminAd(id) {
  await apiRequest(`/api/admin/ads/${id}`, {
    method: 'DELETE',
  })
}

export function createBlankAd() {
  return {
    id: null,
    title: '',
    advertiser: '',
    placement: 'home_top',
    targetUrl: '',
    imageUrl: '',
    startsAt: today(),
    endsAt: '',
    status: 'draft',
    impressions: 0,
    clicks: 0,
  }
}

export function normalizeAd(input, existingAds = []) {
  const maxId = existingAds.reduce((max, ad) => Math.max(max, Number(ad.id) || 0), 0)
  return {
    ...input,
    id: input.id ?? maxId + 1,
    title: input.title.trim(),
    advertiser: input.advertiser.trim(),
    placement: input.placement,
    targetUrl: input.targetUrl.trim(),
    imageUrl: input.imageUrl.trim(),
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    status: input.status,
    impressions: Number(input.impressions) || 0,
    clicks: Number(input.clicks) || 0,
  }
}

export function validateAd(ad) {
  const errors = {}
  if (!ad.title.trim()) errors.title = 'กรอกชื่อแคมเปญ'
  if (!ad.advertiser.trim()) errors.advertiser = 'กรอกชื่อผู้ลงโฆษณา'
  if (!ad.targetUrl.trim()) errors.targetUrl = 'กรอกลิงก์ปลายทางหรืออีเมลติดต่อ'
  if (ad.targetUrl.trim() && !isAllowedTargetUrl(ad.targetUrl.trim())) errors.targetUrl = 'ลิงก์ต้องขึ้นต้นด้วย https:// หรือ mailto:'
  if (ad.imageUrl.trim() && !ad.imageUrl.trim().startsWith('https://')) errors.imageUrl = 'รูปภาพต้องเป็น https://'
  if (!AD_PLACEMENTS.some(item => item.id === ad.placement)) errors.placement = 'เลือกตำแหน่งโฆษณา'
  if (ad.endsAt && ad.startsAt && ad.endsAt < ad.startsAt) errors.endsAt = 'วันสิ้นสุดต้องไม่ก่อนวันเริ่ม'
  return errors
}

export function getPlacementLabel(placement) {
  return AD_PLACEMENTS.find(item => item.id === placement)?.label ?? placement
}

function safeParse(value) {
  try {
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

async function apiRequest(path, options = {}) {
  const token = await getAuthorizedToken()
  if (!token) throw new Error('Admin token is missing')

  let response = await fetchWithToken(path, options, token)

  if (response.status === 401) {
    const refreshedToken = await refreshAdminSession()
    if (refreshedToken) response = await fetchWithToken(path, options, refreshedToken)
  }

  if (response.status === 204) return null
  if (response.status === 401) {
    expireAdminSession()
    throw new Error('Admin session expired')
  }
  if (!response.ok) throw new Error(`Admin ads API failed: ${response.status}`)
  return response.json()
}

async function fetchWithToken(path, options, token) {
  return fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  })
}

async function getAuthorizedToken() {
  const token = getAdminToken()
  if (token) return token
  return refreshAdminSession()
}

async function refreshAdminSession() {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY) || ''
  if (!refreshToken) return ''

  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    if (!response.ok) throw new Error('Refresh failed')
    const data = await response.json()
    saveAdminToken(data.token)
    saveAdminRefreshToken(data.refreshToken)
    return data.token || ''
  } catch {
    expireAdminSession()
    return ''
  }
}

export function getActiveAds(placement) {
  const todayStr = new Date().toISOString().slice(0, 10)
  return loadAds().filter(
    ad =>
      ad.placement === placement &&
      ad.status === 'active' &&
      ad.startsAt <= todayStr &&
      (!ad.endsAt || ad.endsAt >= todayStr)
  )
}

export function trackImpression(adId) {
  const ads = loadAds()
  const idx = ads.findIndex(a => a.id === adId)
  if (idx === -1) return
  ads[idx] = { ...ads[idx], impressions: (ads[idx].impressions || 0) + 1 }
  saveAds(ads)
}

export function trackClick(adId) {
  const ads = loadAds()
  const idx = ads.findIndex(a => a.id === adId)
  if (idx === -1) return
  ads[idx] = { ...ads[idx], clicks: (ads[idx].clicks || 0) + 1 }
  saveAds(ads)
}

function isAllowedTargetUrl(value) {
  return value.startsWith('https://') || value.startsWith('mailto:')
}

function expireAdminSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(SESSION_KEY)
  localStorage.setItem(SESSION_EXPIRED_KEY, 'true')
}

function isJwtExpired(token) {
  const payload = decodeJwtPayload(token)
  if (!payload || typeof payload.exp !== 'number') return false
  return payload.exp <= Math.floor(Date.now() / 1000)
}

function decodeJwtPayload(token) {
  try {
    const [, encodedPayload] = token.split('.')
    if (!encodedPayload) return null
    const normalized = encodedPayload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(normalized.length + ((4 - normalized.length % 4) % 4), '=')
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}
