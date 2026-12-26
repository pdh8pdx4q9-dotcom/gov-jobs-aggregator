const COMPETITOR_DOMAINS = [
  'ratchakarnjobs.com',
  'jobthai.com',
  'jobthai108.com',
  'thaijobsgov.com',
  'job-108.com',
  'jobsruth.com',
  'kruwandee.com',
  'jobtopgun.com',
  'jobsdb.com',
  'thaijob.com',
  'jobpub.com',
  'jobmyway.com',
  'xn--12c4cbf7aots1ayx.com',
  'xn--12cr1cvbc1bv6bc.com',
  'xn--12cby2dg3bnec6ac1b0bb1fc7vmf.com',
]

// Expired, parked, hijacked, ad-redirect, or non-recruitment domains that can redirect to gambling/spam sites
export const BLOCKED_UNSAFE_DOMAINS = [
  'policeadmission.org', // Expired & parked on AboveDomains (gambling redirect)
  'bangkokexpressway.com',
  'sscthailand.org',
  'thailandpost.com',
  'job.pea.co.th',
  'nfe.go.th',
  'facebook.com',
  'fb.com',
  'twitter.com',
  'x.com',
  'line.me',
  'lineit.line.me',
  'instagram.com',
  'tiktok.com',
  'linkedin.com',
  'abovedomains.com',
  'sedoparking.com',
  'bodis.com',
  'parkingcrew.net',
  'hugedomains.com',
  'dan.com',
  'afternic.com',
  'youtu.be',
  'youtube.com',
  'bit.ly',
  'tinyurl.com',
  'cutt.ly',
  'shorturl.at',
  't.ly',
]

const GAMBLING_HOST_PATTERN =
  /(?:^|[.-])(?:ufa|ufabet|pgslot|slotxo|slot|betflik|joker123|1xbet|sbobet|casino|baccarat|bakara|lotto|huay|poker|roulette|gclub|sagaming|sexybaccarat|777slot|888bet|168bet|789bet)[a-z0-9-]*(?:$|\.)/i

function extractFirstUrlToken(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed) return ''
  return trimmed.split(/[\s,;|]+/)[0].trim()
}

export function isUnsafeOrGamblingUrl(value) {
  const firstToken = extractFirstUrlToken(value)
  if (!firstToken) return false

  try {
    const hostname = new URL(firstToken).hostname.toLowerCase().replace(/^www\./, '')
    if (BLOCKED_UNSAFE_DOMAINS.some(domain => hostname === domain || hostname.endsWith(`.${domain}`))) {
      return true
    }
    const isGovDomain =
      hostname.endsWith('.go.th') ||
      hostname.endsWith('.or.th') ||
      hostname.endsWith('.mi.th') ||
      hostname.endsWith('.ac.th')
    if (!isGovDomain && GAMBLING_HOST_PATTERN.test(hostname)) {
      return true
    }
    if (hostname === 'oard3.doa.go.th' || hostname === 'surin.dit.go.th') {
      return true
    }
    return false
  } catch {
    return false
  }
}

export function isCompetitorUrl(value) {
  const firstToken = extractFirstUrlToken(value)
  if (!firstToken) return false

  try {
    const hostname = new URL(firstToken).hostname.toLowerCase().replace(/^www\./, '')
    if (hostname === 'jobthaigov.com') return true
    return COMPETITOR_DOMAINS.some(domain => hostname === domain || hostname.endsWith(`.${domain}`))
  } catch {
    return false
  }
}

export function sanitizeExternalUrl(value) {
  const firstToken = extractFirstUrlToken(value)
  if (!firstToken) return ''

  try {
    const parsed = new URL(firstToken)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
    if (isCompetitorUrl(parsed.toString())) return ''
    if (isUnsafeOrGamblingUrl(parsed.toString())) return ''
    return parsed.toString()
  } catch {
    return ''
  }
}

function normalizeSourceText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
}

export function getApplyUrl(job, sources = []) {
  const canonicalUrl = sanitizeExternalUrl(job?.apply_url)
  if (canonicalUrl) return canonicalUrl

  const directUrl = sanitizeExternalUrl(job?.url)
  if (directUrl) return directUrl

  const sourceName = normalizeSourceText(job?.source)
  const rawSource = normalizeSourceText(job?.raw_source)
  if (!sourceName && !rawSource) return ''

  const matchedSource = sources.find(source => {
    const candidates = [
      normalizeSourceText(source.name),
      normalizeSourceText(source.id),
      normalizeSourceText(source.url),
    ].filter(Boolean)

    return candidates.some(candidate =>
      (sourceName && (candidate.includes(sourceName) || sourceName.includes(candidate))) ||
      (rawSource && (candidate.includes(rawSource) || rawSource.includes(candidate)))
    )
  })

  return sanitizeExternalUrl(matchedSource?.url)
}
