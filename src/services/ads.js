const STORAGE_KEY = 'gov-jobs-admin-ads'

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
