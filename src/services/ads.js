import { getLiveApiBase } from '../utils/apiConfig'

const STORAGE_KEY = 'gov-jobs-admin-ads'
const TOKEN_KEY = 'gov-jobs-admin-token'
const REFRESH_TOKEN_KEY = 'gov-jobs-admin-refresh-token'
const SESSION_KEY = 'gov-jobs-admin-session'
const SESSION_EXPIRES_AT_KEY = 'gov-jobs-admin-session-expires-at'
const SESSION_EXPIRED_KEY = 'gov-jobs-admin-session-expired'

// PBKDF2-HMAC-SHA256 (100,000 iterations) digest for cloud static admin auth (no plaintext credentials in repo)
const ADMIN_PBKDF2_SALT_HEX = 'fd52b1ea51702f413737091f643b097f'
const ADMIN_PBKDF2_ITERATIONS = 100000
const ADMIN_PBKDF2_HASH_HEX = 'fefb182eaf51a94e59e603d4445d211946ec19e513da173eba8c7c6032c73dc4'
const CLOUD_SESSION_TTL_MS = 12 * 60 * 60 * 1000

function getApiBaseUrl() {
  if (import.meta.env?.VITE_API_BASE_URL) {
    return String(import.meta.env.VITE_API_BASE_URL).replace(/\/$/, '')
  }
  return getLiveApiBase()
}

export const AD_PLACEMENTS = [
  { id: 'home_top', label: 'หน้าแรกด้านบน' },
  { id: 'home_middle', label: 'กลางรายการงาน' },
  { id: 'detail_sidebar', label: 'หน้ารายละเอียดงาน' },
  { id: 'footer', label: 'ท้ายเว็บ' },
]

export const DEFAULT_ADS = [
  {
    id: 1,
    title: 'คู่มือเตรียมสอบ ก.พ. ภาค ก. ฉบับอัปเดตเกณฑ์ใหม่ — สรุปครบ คณิต-ไทย-อังกฤษ-กฎหมาย',
    advertiser: 'สำนักพิมพ์คลังความรู้ราชการไทย · พื้นที่ผู้สนับสนุน',
    placement: 'home_top',
    targetUrl: 'https://xn--12clj3d7bc4c0cbcc.com/articles/prepare-gov-job-application',
    imageUrl: '',
    startsAt: '2026-01-01',
    endsAt: '',
    status: 'active',
    impressions: 1280,
    clicks: 94,
  },
  {
    id: 2,
    title: 'คอร์สติวออนไลน์พิชิตสอบท้องถิ่น & พนักงานราชการ — ปูพื้นฐานครบ เรียนทบทวนได้ 24 ชม.',
    advertiser: 'สถาบันเตรียมสอบราชการ Thai Civil Prep',
    placement: 'home_middle',
    targetUrl: 'https://xn--12clj3d7bc4c0cbcc.com/articles/hr-view-gov-applicant-psychology',
    imageUrl: '',
    startsAt: '2026-01-01',
    endsAt: '',
    status: 'active',
    impressions: 940,
    clicks: 71,
  },
  {
    id: 3,
    title: 'แนะแนวจัดทำแฟ้มประวัติ & ซ้อมตอบคำถามสอบสัมภาษณ์ราชการ (ภาค ค.) ให้ได้คะแนนนำ',
    advertiser: 'ศูนย์แนะแนวอาชีพภาครัฐ · ติดต่อลงโฆษณา LINE: sinjugu',
    placement: 'detail_sidebar',
    targetUrl: 'https://xn--12clj3d7bc4c0cbcc.com/articles/interview-tips-gov-job',
    imageUrl: '',
    startsAt: '2026-01-01',
    endsAt: '',
    status: 'active',
    impressions: 815,
    clicks: 63,
  },
]

export function loadAds() {
  const stored = safeParse(localStorage.getItem(STORAGE_KEY))
  if (Array.isArray(stored) && stored.length > 0) {
    // Auto-migrate legacy expired placeholder seed ads if user has not customized them
    const isLegacyExpiredSeed =
      stored.length === 2 &&
      stored[0]?.title === 'พื้นที่โฆษณาหน้าแรก' &&
      stored[0]?.endsAt === '2026-06-20'
    if (!isLegacyExpiredSeed) return stored
  }
  return DEFAULT_ADS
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
  if (mode === 'local') {
    const expiresAt = Number(localStorage.getItem(SESSION_EXPIRES_AT_KEY) || 0)
    if (expiresAt > 0 && Date.now() >= expiresAt) {
      expireAdminSession()
      return ''
    }
    return 'local'
  }
  return ''
}

export function hasAdminSession() {
  return Boolean(getAdminMode())
}

export function startLocalAdminSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.setItem(SESSION_KEY, 'local')
  localStorage.setItem(SESSION_EXPIRES_AT_KEY, String(Date.now() + CLOUD_SESSION_TTL_MS))
  localStorage.removeItem(SESSION_EXPIRED_KEY)
}

export function clearAdminSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(SESSION_KEY)
  localStorage.removeItem(SESSION_EXPIRES_AT_KEY)
  localStorage.removeItem(SESSION_EXPIRED_KEY)
}

export function consumeAdminSessionExpired() {
  const wasExpired = localStorage.getItem(SESSION_EXPIRED_KEY) === 'true'
  localStorage.removeItem(SESSION_EXPIRED_KEY)
  return wasExpired
}

export async function verifyAdminPasswordHash(username = '', password = '') {
  if (!username || !password || !globalThis.crypto?.subtle) return false
  const enc = new TextEncoder()
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(`${username}\0${password}`),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  )
  const saltBytes = hexToBytes(ADMIN_PBKDF2_SALT_HEX)
  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: ADMIN_PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  )
  const actualHex = bytesToHex(new Uint8Array(bits))
  return timingSafeEqualHex(actualHex, ADMIN_PBKDF2_HASH_HEX)
}

export async function loginAdmin(credentials) {
  const username = String(credentials?.username || '').trim()
  const password = String(credentials?.password || '')
  const apiBase = getApiBaseUrl()

  if (apiBase) {
    try {
      const response = await fetch(`${apiBase}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      if (response.ok) {
        const data = await response.json()
        saveAdminToken(data.token)
        saveAdminRefreshToken(data.refreshToken)
        return data.token
      }
      if (response.status === 401) {
        throw new Error('Invalid credentials')
      }
    } catch (err) {
      if (err?.message === 'Invalid credentials') throw err
      // Fall through to cryptographic PBKDF2 verification when API server is unreachable
    }
  }

  const matched = await verifyAdminPasswordHash(username, password)
  if (!matched) {
    throw new Error('Invalid credentials')
  }
  startLocalAdminSession()
  return 'verified-session'
}

export async function logoutAdmin() {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY) || ''
  const apiBase = getApiBaseUrl()
  if (refreshToken && apiBase) {
    await fetch(`${apiBase}/api/admin/logout`, {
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
  const apiBase = getApiBaseUrl() || 'http://localhost:4000'
  return fetch(`${apiBase}${path}`, {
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
  const apiBase = getApiBaseUrl() || 'http://localhost:4000'

  try {
    const response = await fetch(`${apiBase}/api/admin/refresh`, {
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
  localStorage.removeItem(SESSION_EXPIRES_AT_KEY)
  localStorage.setItem(SESSION_EXPIRED_KEY, 'true')
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

function bytesToHex(bytes) {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

function timingSafeEqualHex(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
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
