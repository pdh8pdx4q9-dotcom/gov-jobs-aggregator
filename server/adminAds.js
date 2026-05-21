const VALID_PLACEMENTS = new Set(['home_top', 'home_middle', 'detail_sidebar', 'footer'])
const VALID_STATUSES = new Set(['draft', 'active', 'paused'])

function normalizeAdPayload(input = {}) {
  return {
    title: String(input.title || '').trim(),
    advertiser: String(input.advertiser || '').trim(),
    placement: String(input.placement || '').trim(),
    targetUrl: String(input.targetUrl || input.target_url || '').trim(),
    imageUrl: String(input.imageUrl || input.image_url || '').trim(),
    startsAt: String(input.startsAt || input.starts_at || '').trim() || null,
    endsAt: String(input.endsAt || input.ends_at || '').trim() || null,
    status: String(input.status || 'draft').trim(),
  }
}

function validateAdPayload(input = {}) {
  const ad = normalizeAdPayload(input)
  const errors = {}

  if (!ad.title) errors.title = 'Title is required'
  if (ad.title.length > 120) errors.title = 'Title must be 120 characters or fewer'
  if (!ad.advertiser) errors.advertiser = 'Advertiser is required'
  if (ad.advertiser.length > 120) errors.advertiser = 'Advertiser must be 120 characters or fewer'
  if (!VALID_PLACEMENTS.has(ad.placement)) errors.placement = 'Placement is invalid'
  if (!ad.targetUrl) errors.targetUrl = 'Target URL is required'
  if (ad.targetUrl && !isAllowedUrl(ad.targetUrl)) errors.targetUrl = 'Target URL must be https:// or mailto:'
  if (ad.imageUrl && !ad.imageUrl.startsWith('https://')) errors.imageUrl = 'Image URL must use https://'
  if (ad.startsAt && !isDate(ad.startsAt)) errors.startsAt = 'Start date must be YYYY-MM-DD'
  if (ad.endsAt && !isDate(ad.endsAt)) errors.endsAt = 'End date must be YYYY-MM-DD'
  if (ad.startsAt && ad.endsAt && ad.endsAt < ad.startsAt) errors.endsAt = 'End date must not be before start date'
  if (!VALID_STATUSES.has(ad.status)) errors.status = 'Status is invalid'

  return { ad, errors }
}

function mapDbAd(row) {
  return {
    id: row.id,
    title: row.title,
    advertiser: row.advertiser,
    placement: row.placement,
    targetUrl: row.target_url,
    imageUrl: row.image_url || '',
    startsAt: row.starts_at ? row.starts_at.toISOString?.().slice(0, 10) || String(row.starts_at).slice(0, 10) : '',
    endsAt: row.ends_at ? row.ends_at.toISOString?.().slice(0, 10) || String(row.ends_at).slice(0, 10) : '',
    status: row.status,
    impressions: Number(row.impressions) || 0,
    clicks: Number(row.clicks) || 0,
  }
}

function isAllowedUrl(value) {
  return value.startsWith('https://') || value.startsWith('mailto:')
}

function isDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

module.exports = {
  VALID_PLACEMENTS,
  normalizeAdPayload,
  validateAdPayload,
  mapDbAd,
}
