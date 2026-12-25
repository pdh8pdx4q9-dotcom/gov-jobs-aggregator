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
  'xn--12c4cbf7aots1ayx.com', // ประกาศผลสอบ.com / สมัครงานราชการ.com
  'xn--12cr1cvbc1bv6bc.com', // สอบราชการ.com
  'xn--12cby2dg3bnec6ac1b0bb1fc7vmf.com',
]

const OFFICIAL_APPLY_URLS = [
  {
    match: ['ก.พ.', 'ocsc', 'job.ocsc.go.th'],
    url: 'https://job.ocsc.go.th/',
  },
  {
    match: ['กองการสอบ', 'สำนักงานตำรวจแห่งชาติ', 'ตำรวจ', 'edupol.org', 'royalthaipolice.go.th', 'police.go.th'],
    url: 'https://admission.edupol.org/',
  },
  {
    match: ['กรมการจัดหางาน', 'doe.go.th'],
    url: 'https://www.doe.go.th/prd/main',
  },
  {
    match: ['กรมส่งเสริมการปกครองท้องถิ่น', 'dla.go.th'],
    url: 'https://www.dla.go.th/',
  },
  {
    match: ['กรมการปกครอง', 'dopa.go.th'],
    url: 'https://www.dopa.go.th/',
  },
  {
    match: ['กระทรวงเกษตรและสหกรณ์', 'moac.go.th'],
    url: 'https://www.moac.go.th/',
  },
  {
    match: ['กรมทรัพยากรน้ำ', 'dwr.go.th'],
    url: 'https://www.dwr.go.th/',
  },
  {
    match: ['สำนักงานศาลยุติธรรม', 'ศาลยุติธรรม', 'coj.go.th'],
    url: 'https://op.coj.go.th/',
  },
  {
    match: ['กองทัพบก', 'rta.mi.th'],
    url: 'https://www.rta.mi.th/',
  },
  {
    match: ['ธ.ก.ส.', 'ธนาคารเพื่อการเกษตรและสหกรณ์', 'baac.or.th'],
    url: 'https://www.baac.or.th/',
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
]

function isCompetitorUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false

  try {
    const hostname = new URL(value.trim()).hostname.toLowerCase().replace(/^www\./, '')
    if (hostname === 'jobthaigov.com') return true
    return COMPETITOR_DOMAINS.some(domain => hostname === domain || hostname.endsWith(`.${domain}`))
  } catch {
    return false
  }
}

function sanitizeExternalUrl(value) {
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
  COMPETITOR_DOMAINS,
  getCanonicalApplyUrl,
  isCompetitorUrl,
  resolveCanonicalApplyUrl,
  sanitizeExternalUrl,
  withCanonicalApplyUrl,
}
