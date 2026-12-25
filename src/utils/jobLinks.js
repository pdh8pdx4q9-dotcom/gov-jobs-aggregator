const COMPETITOR_DOMAINS = [
  'ratchakarnjobs.com',
  'jobthai.com',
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

export function isCompetitorUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false

  try {
    const hostname = new URL(value.trim()).hostname.toLowerCase().replace(/^www\./, '')
    if (hostname === 'jobthaigov.com') return true
    return COMPETITOR_DOMAINS.some(domain => hostname === domain || hostname.endsWith(`.${domain}`))
  } catch {
    return false
  }
}

export function sanitizeExternalUrl(value) {
  if (typeof value !== 'string') return ''

  const trimmed = value.trim()
  if (!trimmed) return ''

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
    if (isCompetitorUrl(parsed.toString())) return ''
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
