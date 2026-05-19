const OFFICIAL_APPLY_URLS = [
  {
    match: ['ก.พ.', 'ocsc', 'job.ocsc.go.th'],
    url: 'https://job.ocsc.go.th/',
  },
  {
    match: ['mea', 'mea.or.th', 'การไฟฟ้านครหลวง'],
    url: 'https://www.mea.or.th/career',
  },
  {
    match: ['pea', 'pea.co.th', 'การไฟฟ้าส่วนภูมิภาค'],
    url: 'https://www.pea.co.th/career',
  },
  {
    match: ['moph', 'moph.go.th', 'กระทรวงสาธารณสุข'],
    url: 'https://www.moph.go.th/',
  },
  {
    match: ['ratchakarnjobs.com'],
    url: 'https://www.ratchakarnjobs.com/',
  },
  {
    match: ['xn--12c4cbf7aots1ayx.com', 'สมัครงานราชการ.com'],
    url: 'https://www.xn--12c4cbf7aots1ayx.com/',
  },
]

function sanitizeExternalUrl(value) {
  if (typeof value !== 'string') return ''

  const trimmed = value.trim()
  if (!trimmed) return ''

  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : ''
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

function getOfficialApplyUrl(job = {}) {
  const candidates = [
    job.source,
    job.raw_source,
    job.department,
    job.ministry,
  ].map(normalizeSourceText).filter(Boolean)

  const matched = OFFICIAL_APPLY_URLS.find(source =>
    source.match.some(pattern => {
      const normalizedPattern = normalizeSourceText(pattern)
      return candidates.some(candidate =>
        candidate.includes(normalizedPattern) || normalizedPattern.includes(candidate)
      )
    })
  )

  return sanitizeExternalUrl(matched && matched.url)
}

function resolveCanonicalApplyUrl(job = {}) {
  const canonicalApplyUrl = sanitizeExternalUrl(job.apply_url)
  if (canonicalApplyUrl) {
    return {
      url: canonicalApplyUrl,
      strategy: 'apply_url',
    }
  }

  const directUrl = sanitizeExternalUrl(job.url)
  if (directUrl) {
    return {
      url: directUrl,
      strategy: 'url',
    }
  }

  const officialSourceUrl = getOfficialApplyUrl(job)
  if (officialSourceUrl) {
    return {
      url: officialSourceUrl,
      strategy: 'official_source',
    }
  }

  return {
    url: '',
    strategy: 'missing',
  }
}

function getCanonicalApplyUrl(job = {}) {
  return resolveCanonicalApplyUrl(job).url
}

function withCanonicalApplyUrl(job = {}) {
  return {
    ...job,
    apply_url: getCanonicalApplyUrl(job),
  }
}

module.exports = {
  getCanonicalApplyUrl,
  resolveCanonicalApplyUrl,
  sanitizeExternalUrl,
  withCanonicalApplyUrl,
}
