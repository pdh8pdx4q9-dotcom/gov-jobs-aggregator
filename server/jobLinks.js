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
  'xn--12c4cbf7aots1ayx.com', // ประกาศผลสอบ.com / สมัครงานราชการ.com
  'xn--12cr1cvbc1bv6bc.com', // สอบราชการ.com
  'xn--12cby2dg3bnec6ac1b0bb1fc7vmf.com',
]

// Expired, parked, hijacked, ad-redirect, or non-recruitment domains that can redirect to gambling/spam sites
const BLOCKED_UNSAFE_DOMAINS = [
  'policeadmission.org', // Expired & parked on AboveDomains (redirects mobile browsers to gambling ads)
  'bangkokexpressway.com', // Expired DNS
  'sscthailand.org', // Suspicious popup page
  'thailandpost.com', // Non-official; official is thailandpost.co.th
  'job.pea.co.th', // Dead DNS; official is pea.thaijobjob.com / pea.co.th
  'nfe.go.th', // Dead DNS; renamed to dole.go.th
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

const dynamicBlockedDomains = new Set()

function registerDynamicBlockedDomain(domain) {
  const clean = String(domain || '').trim().toLowerCase().replace(/^www\./, '')
  if (clean && !clean.endsWith('.go.th')) {
    dynamicBlockedDomains.add(clean)
  }
}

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
    url: 'https://dla.thaijobjob.com/',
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
    match: ['กรมวิชาการเกษตร', 'doa.go.th'],
    url: 'https://www.doa.go.th/',
  },
  {
    match: ['กรมการค้าภายใน', 'dit.go.th'],
    url: 'https://www.dit.go.th/',
  },
  {
    match: ['กศน.', 'กรมส่งเสริมการเรียนรู้', 'dole.go.th'],
    url: 'https://dole.go.th/',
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
    match: ['กองบัญชาการกองทัพไทย', 'กองทัพไทย', 'rtarf.mi.th'],
    url: 'https://www.rtarf.mi.th/',
  },
  {
    match: ['ธ.ก.ส.', 'ธนาคารเพื่อการเกษตรและสหกรณ์', 'baac.or.th', 'baac.thaijobjob.com'],
    url: 'https://baac.thaijobjob.com/',
  },
  {
    match: ['mea', 'mea.or.th', 'การไฟฟ้านครหลวง'],
    url: 'https://mea.thaijobjob.com/',
  },
  {
    match: ['pea', 'pea.co.th', 'การไฟฟ้าส่วนภูมิภาค'],
    url: 'https://pea.thaijobjob.com/',
  },
  {
    match: ['egat', 'egat.co.th', 'การไฟฟ้าฝ่ายผลิต', 'กฟผ.'],
    url: 'https://www.egat.co.th/home/recruitment/',
  },
  {
    match: ['mwa', 'mwa.co.th', 'การประปานครหลวง', 'กปน.'],
    url: 'https://mwa.thaijobjob.com/',
  },
  {
    match: ['aerothai', 'วิทยุการบิน'],
    url: 'https://recruitment.aerothai.co.th/web/announcement/job',
  },
  {
    match: ['exat', 'การทางพิเศษ', 'bem'],
    url: 'https://www.exat.co.th/',
  },
  {
    match: ['ไปรษณีย์ไทย', 'thailandpost'],
    url: 'https://www.thailandpost.co.th/',
  },
  {
    match: ['thaipbs', 'thai pbs', 'กระจายเสียงและแพร่ภาพสาธารณะ'],
    url: 'https://www.thaipbs.or.th/org/careers/opening/',
  },
  {
    match: ['moph', 'moph.go.th', 'กระทรวงสาธารณสุข'],
    url: 'https://hr.moph.go.th/',
  },
]

function extractFirstUrlToken(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed) return ''
  // Handle strings containing multiple URLs like "https://www.doa.go.th/oard6 และ www.doa.go.th"
  return trimmed.split(/[\s,;|]+/)[0].trim()
}

function isUnsafeOrGamblingUrl(value) {
  const firstToken = extractFirstUrlToken(value)
  if (!firstToken) return false

  try {
    const parsed = new URL(firstToken)
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '')
    if (
      BLOCKED_UNSAFE_DOMAINS.some(domain => hostname === domain || hostname.endsWith(`.${domain}`)) ||
      [...dynamicBlockedDomains].some(domain => hostname === domain || hostname.endsWith(`.${domain}`))
    ) {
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
    // Specific dead subdomains discovered in audit
    if (hostname === 'oard3.doa.go.th' || hostname === 'surin.dit.go.th') {
      return true
    }
    return false
  } catch {
    return false
  }
}

function isCompetitorUrl(value) {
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

function sanitizeExternalUrl(value) {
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
  BLOCKED_UNSAFE_DOMAINS,
  COMPETITOR_DOMAINS,
  getCanonicalApplyUrl,
  getOfficialApplyUrl,
  isCompetitorUrl,
  isUnsafeOrGamblingUrl,
  registerDynamicBlockedDomain,
  resolveCanonicalApplyUrl,
  sanitizeExternalUrl,
  withCanonicalApplyUrl,
}
