const fs = require('fs/promises')
const path = require('path')

const AGENCY_RULES = [
  {
    id: 'police',
    category: 'police',
    logoUrl: '/logos/police.svg',
    keywords: [
      'สำนักงานตำรวจแห่งชาติ',
      'กองการสอบ',
      'กองบัญชาการศึกษา',
      'ตำรวจภูธร',
      'ตำรวจนครบาล',
      'ตำรวจตระเวนชายแดน',
      'นายสิบตำรวจ',
      'นายร้อยตำรวจ',
      'ข้าราชการตำรวจ',
      'สอบตำรวจ',
      'ตำรวจ',
      'edupol.org',
      'policeadmission',
      'royalthaipolice.go.th',
      'police.go.th',
    ],
  },
  {
    id: 'rta',
    category: 'police',
    logoUrl: '/logos/rta.svg',
    keywords: [
      'กองทัพบก',
      'กองทัพเรือ',
      'กองทัพอากาศ',
      'กองบัญชาการกองทัพไทย',
      'กระทรวงกลาโหม',
      'สำนักงานปลัดกระทรวงกลาโหม',
      'ทหาร',
      'rta.mi.th',
      'navy.mi.th',
      'rtaf.mi.th',
      'rtarf.mi.th',
      '.mi.th',
    ],
  },
  {
    id: 'coj',
    category: 'judge',
    logoUrl: '/logos/coj.svg',
    keywords: [
      'สำนักงานศาลยุติธรรม',
      'ศาลยุติธรรม',
      'ศาลปกครอง',
      'ศาลรัฐธรรมนูญ',
      'ศาลทหาร',
      'ผู้ช่วยผู้พิพากษา',
      'ผู้พิพากษา',
      'สำนักงานอัยการสูงสุด',
      'อัยการ',
      'ตุลาการ',
      'กระทรวงยุติธรรม',
      'กรมสอบสวนคดีพิเศษ',
      'คดีพิเศษ',
      'กรมราชทัณฑ์',
      'กรมคุมประพฤติ',
      'กรมบังคับคดี',
      'กรมพินิจและคุ้มครองเด็ก',
      'สถาบันนิติวิทยาศาสตร์',
      'สำนักงาน ป.ป.ช.',
      'สำนักงาน ป.ป.ท.',
      'coj.go.th',
      'coj.thaijobjob.com',
      'op.thaijobjob.com',
      'ago.go.th',
      'ago.thaijobjob.com',
      'admincourt.go.th',
      'admincourt.thaijobjob.com',
      'moj.go.th',
      'moj.thaijobjob.com',
      'dsi.go.th',
      'dsi.thaijobjob.com',
      'correct.thaijobjob.com',
    ],
  },
  {
    id: 'moph',
    category: 'hospital',
    logoUrl: '/logos/moph.svg',
    keywords: [
      'กระทรวงสาธารณสุข',
      'โรงพยาบาล',
      'สำนักการแพทย์',
      'สำนักอนามัย',
      'กรมควบคุมโรค',
      'กรมการแพทย์',
      'กรมอนามัย',
      'กรมสุขภาพจิต',
      'กรมวิทยาศาสตร์การแพทย์',
      'กรมสนับสนุนบริการสุขภาพ',
      'สำนักงานคณะกรรมการอาหารและยา',
      'สำนักงานหลักประกันสุขภาพแห่งชาติ',
      'สาธารณสุข',
      'พยาบาลวิชาชีพ',
      'เภสัชกร',
      'นายแพทย์',
      'ทันตแพทย์',
      'สถาบันการแพทย์ฉุกเฉิน',
      'สภากาชาดไทย',
      'moph.go.th',
    ],
  },
  {
    id: 'edu',
    category: 'edu',
    logoUrl: '/logos/edu.svg',
    keywords: [
      'กระทรวงศึกษาธิการ',
      'สำนักงานคณะกรรมการการศึกษาขั้นพื้นฐาน',
      'สำนักงานเขตพื้นที่การศึกษา',
      'สพฐ.',
      'สพป.',
      'สพม.',
      'สำนักงานคณะกรรมการการอาชีวศึกษา',
      'อาชีวศึกษา',
      'ก.ค.ศ.',
      'กรมส่งเสริมการเรียนรู้',
      'กศน.',
      'สถาบันบัณฑิตพัฒนบริหารศาสตร์',
      'nida',
      'มหาวิทยาลัย',
      'ราชภัฏ',
      'ราชมงคล',
      'วิทยาลัย',
      'โรงเรียน',
      'ครูผู้ช่วย',
      'กระทรวงการอุดมศึกษา',
      'อว.',
      'obec.go.th',
      'otepc.go.th',
      'otepc.thaijobjob.com',
      'vec.go.th',
      'moe.go.th',
      'mhesi.go.th',
      '.ac.th',
    ],
  },
  {
    id: 'bma',
    category: 'local',
    logoUrl: '/logos/bma.svg',
    keywords: [
      'กรุงเทพมหานคร (กทม.)',
      'กรุงเทพมหานคร',
      'สำนักงาน ก.ก.',
      'ข้าราชการกรุงเทพมหานคร',
      'สำนักงานเขต',
      'bangkok.go.th',
      'bangkok.thaijobjob.com',
    ],
  },
  {
    id: 'dla',
    category: 'local',
    logoUrl: '/logos/agencies/dla.go.th.png?v=3',
    keywords: [
      'กรมส่งเสริมการปกครองท้องถิ่น',
      'องค์การบริหารส่วนตำบล',
      'องค์การบริหารส่วนจังหวัด',
      'อบต.',
      'อบจ.',
      'เทศบาล',
      'เมืองพัทยา',
      'ท้องถิ่น',
      'dla.go.th',
    ],
  },
  {
    id: 'dopa',
    category: 'central',
    logoUrl: '/logos/dopa.svg',
    keywords: [
      'กรมการปกครอง',
      'ปลัดอำเภอ',
      'กระทรวงมหาดไทย',
      'dopa.go.th',
      'moi.go.th',
    ],
  },
  {
    id: 'doe',
    category: 'central',
    logoUrl: '/logos/agencies/doe.go.th.png?v=3',
    keywords: [
      'กรมการจัดหางาน',
      'สำนักงานจัดหางาน',
      'กระทรวงแรงงาน',
      'doe.go.th',
      'mol.go.th',
    ],
  },
  {
    id: 'moac',
    category: 'central',
    logoUrl: '/logos/moac.svg',
    keywords: [
      'กระทรวงเกษตรและสหกรณ์',
      'กรมส่งเสริมการเกษตร',
      'กรมปศุสัตว์',
      'กรมประมง',
      'กรมชลประทาน',
      'กรมพัฒนาที่ดิน',
      'กรมวิชาการเกษตร',
      'moac.go.th',
    ],
  },
  {
    id: 'dwr',
    category: 'central',
    logoUrl: '/logos/dwr.svg',
    keywords: [
      'กรมทรัพยากรน้ำ',
      'กระทรวงทรัพยากรธรรมชาติ',
      'กรมอุทยาน',
      'กรมป่าไม้',
      'dwr.go.th',
      'mnre.go.th',
    ],
  },
  {
    id: 'mea',
    category: 'soe',
    logoUrl: '/logos/agencies/mea.or.th.png',
    keywords: ['การไฟฟ้านครหลวง', 'กฟน.', 'mea.or.th', 'mea.thaijobjob.com', 'พนักงาน mea'],
  },
  {
    id: 'pea',
    category: 'soe',
    logoUrl: '/logos/agencies/pea.co.th.png',
    keywords: ['การไฟฟ้าส่วนภูมิภาค', 'กฟภ.', 'pea.co.th', 'pea.thaijobjob.com'],
  },
  {
    id: 'baac',
    category: 'soe',
    logoUrl: '/logos/baac.svg',
    keywords: ['ธนาคารเพื่อการเกษตรและสหกรณ์', 'ธ.ก.ส.', 'baac.or.th', 'baac.thaijobjob.com'],
  },
  {
    id: 'tpbs',
    category: 'soe',
    logoUrl: '/logos/agencies/thaipbs.or.th.png?v=2',
    keywords: ['thai pbs', 'thaipbs', 'องค์การกระจายเสียงและแพร่ภาพสาธารณะ'],
  },
  {
    id: 'egat',
    category: 'soe',
    logoUrl: '/logos/agencies/egat.co.th.png',
    keywords: ['การไฟฟ้าฝ่ายผลิต', 'กฟผ.', 'egat.co.th'],
  },
  {
    id: 'aerothai',
    category: 'soe',
    logoUrl: '/logos/agencies/recruitment.aerothai.co.th.png',
    keywords: ['วิทยุการบิน', 'aerothai.co.th'],
  },
  {
    id: 'soe_generic',
    category: 'soe',
    logoUrl: '/logos/gov-default.svg',
    keywords: [
      'การไฟฟ้าฝ่ายผลิต',
      'กฟผ.',
      'egat.co.th',
      'การประปานครหลวง',
      'กปน.',
      'mwa.co.th',
      'mwa.thaijobjob.com',
      'การประปาส่วนภูมิภาค',
      'กปภ.',
      'pwa.co.th',
      'วิทยุการบิน',
      'aerothai.co.th',
      'การทางพิเศษ',
      'exat.co.th',
      'โทรคมนาคมแห่งชาติ',
      'ntplc.co.th',
      'รถไฟฟ้าขนส่งมวลชน',
      'mrta.co.th',
      'การประปา',
      'การรถไฟ',
      'การท่าเรือ',
      'ท่าอากาศยานไทย',
      'ไปรษณีย์ไทย',
      'ธนาคารออมสิน',
      'ธนาคารอาคารสงเคราะห์',
      'สถาบันการบินพลเรือน',
      'รัฐวิสาหกิจ',
      '.or.th',
    ],
  },
  {
    id: 'ocsc',
    category: 'central',
    logoUrl: '/logos/ocsc.svg',
    keywords: ['สำนักงาน ก.พ.', 'สำนักงานคณะกรรมการข้าราชการพลเรือน', 'job.ocsc.go.th', 'ocsc.go.th', 'job ocsc'],
  },
]

const VALID_CATEGORIES = new Set(['central', 'local', 'soe', 'edu', 'hospital', 'police', 'judge'])

const GENERIC_PORTAL_HOSTS = new Set([
  'job.ocsc.go.th',
  'jobapp.ocsc.go.th',
  'drive.google.com',
  'docs.google.com',
  'facebook.com',
  'www.facebook.com',
  'twitter.com',
  'x.com',
  'lineit.line.me',
])

const IMAGE_CONTENT_TYPES = {
  'image/svg+xml': 'svg',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
}

function buildSearchCorpus(record = {}, source = {}) {
  // Prioritize hiring-agency identity fields BEFORE job title so e.g. BMA (กรุงเทพมหานคร) recruiting
  // vocational grads or veterans stays 'local' instead of matching 'อาชีวศึกษา' or 'ทหาร' in title
  return {
    agencyOnly: [
      record.department,
      record.organization,
      record.ministry,
      record.officialUrl,
      record.official_url,
      record.applyUrl,
      record.apply_url,
      record.url,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase(),
    specific: [
      record.department,
      record.organization,
      record.ministry,
      record.title,
      record.officialUrl,
      record.official_url,
      record.applyUrl,
      record.apply_url,
      record.url,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase(),
    fallback: [
      record.source,
      source.organization,
      source.ministry,
      source.name,
      source.baseUrl,
      source.officialApi,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase(),
  }
}

function matchAgencyRule(record = {}, source = {}) {
  const corpus = buildSearchCorpus(record, source)

  // Pass 1: match hiring agency / domain first (department, ministry, official URL)
  for (const rule of AGENCY_RULES) {
    if (rule.id === 'ocsc') continue
    if (rule.keywords.some((kw) => corpus.agencyOnly.includes(kw.toLowerCase()))) {
      return rule
    }
  }

  // Pass 2: match including job title (for multi-agency portals like DOE where department is DOE)
  for (const rule of AGENCY_RULES) {
    if (rule.id === 'ocsc') continue
    if (rule.keywords.some((kw) => corpus.specific.includes(kw.toLowerCase()))) {
      return rule
    }
  }

  // Pass 3: check source-level metadata
  for (const rule of AGENCY_RULES) {
    if (rule.keywords.some((kw) => corpus.fallback.includes(kw.toLowerCase()) || corpus.specific.includes(kw.toLowerCase()))) {
      return rule
    }
  }

  return null
}

function inferJobCategory(record = {}, source = {}) {
  // 1. Always check job-specific agency/department/ministry/title rules FIRST so multi-agency portals
  //    (like JOB OCSC and DOE) accurately classify Courts/Prosecutors (judge), Military/Police (police),
  //    Universities/Schools (edu), Hospitals/MOPH (hospital), Municipalities (local), and SOEs (soe)!
  const specificRule = matchAgencyRule(record, {})
  if (specificRule && specificRule.id !== 'ocsc' && VALID_CATEGORIES.has(specificRule.category)) {
    return specificRule.category
  }

  // 2. Next check explicit dedicated source category (non-generic)
  if (source.category && source.category !== 'central' && VALID_CATEGORIES.has(source.category)) {
    return source.category
  }

  // 3. Check full rule including source metadata
  const rule = matchAgencyRule(record, source)
  if (rule && VALID_CATEGORIES.has(rule.category)) {
    return rule.category
  }

  if (source.category && VALID_CATEGORIES.has(source.category)) {
    return source.category
  }
  if (record.category && VALID_CATEGORIES.has(record.category)) {
    return record.category
  }
  return 'central'
}

function resolveCuratedAgencyLogo(record = {}, source = {}) {
  if (record.logo_url || record.logoUrl) return record.logo_url || record.logoUrl
  if (source.logoUrl) {
    // Only use source.logoUrl directly if the source isn't a multi-agency aggregator like JOB OCSC,
    // or if no specific agency matched inside the row
    const specificRule = matchAgencyRule(record, {})
    if (specificRule && specificRule.id !== 'ocsc') return specificRule.logoUrl
    return source.logoUrl
  }
  const rule = matchAgencyRule(record, source)
  return rule ? rule.logoUrl : '/logos/gov-default.svg'
}

function extractLogoCandidatesFromHtml(html = '', pageUrl) {
  const text = String(html)
  const candidates = []

  const pushUrl = (raw) => {
    if (!raw) return
    try {
      const resolved = new URL(raw.trim(), pageUrl).toString()
      if ((resolved.startsWith('https://') || resolved.startsWith('http://')) && !candidates.includes(resolved)) {
        candidates.push(resolved)
      }
    } catch {
      // ignore invalid URL
    }
  }

  // 1. Explicit <img> tags with logo/emblem/brand in src, alt, class, or id
  for (const match of text.matchAll(/<img\b([^>]+)>/gi)) {
    const attrs = match[1]
    if (!/(logo|brand|emblem|crest|seal|ตรา)/i.test(attrs)) continue
    const srcMatch = attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i)
    if (srcMatch) pushUrl(srcMatch[1])
  }

  // 2. Apple touch icon & high-res rel="icon"
  for (const match of text.matchAll(/<link\b([^>]+)>/gi)) {
    const attrs = match[1]
    if (!/\brel\s*=\s*["'][^"']*(apple-touch-icon|icon)[^"']*["']/i.test(attrs)) continue
    const hrefMatch = attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i)
    if (hrefMatch) pushUrl(hrefMatch[1])
  }

  // 3. OpenGraph og:image
  for (const match of text.matchAll(/<meta\b([^>]+)>/gi)) {
    const attrs = match[1]
    if (!/property\s*=\s*["']og:image["']/i.test(attrs)) continue
    const contentMatch = attrs.match(/\bcontent\s*=\s*["']([^"']+)["']/i)
    if (contentMatch) pushUrl(contentMatch[1])
  }

  // 4. Root /favicon.ico fallback
  try {
    pushUrl(new URL('/favicon.ico', pageUrl).toString())
  } catch {
    // ignore
  }

  return candidates
}

function inferImageExtension(contentType = '', url = '') {
  const cleanType = String(contentType).split(';')[0].trim().toLowerCase()
  if (IMAGE_CONTENT_TYPES[cleanType]) return IMAGE_CONTENT_TYPES[cleanType]
  const extMatch = String(url).split('?')[0].match(/\.(svg|png|jpe?g|webp|gif|ico)$/i)
  if (extMatch) return extMatch[1].toLowerCase().replace('jpeg', 'jpg')
  return null
}

async function downloadAgencyLogoFromSite(
  agencyUrl,
  {
    logosDir = path.resolve(__dirname, '..', 'public', 'logos', 'agencies'),
    fetchImpl = globalThis.fetch,
    fsApi = fs,
    cache = new Map(),
    timeoutMs = 4500,
  } = {},
) {
  if (!agencyUrl || typeof fetchImpl !== 'function') return null

  let parsed
  try {
    parsed = new URL(agencyUrl)
  } catch {
    return null
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
  if (!host || GENERIC_PORTAL_HOSTS.has(host)) return null
  if (cache.has(host)) return cache.get(host)

  const safeHost = host.replace(/[^a-z0-9.-]/g, '_')
  await fsApi.mkdir(logosDir, { recursive: true })

  // Reuse already downloaded file on disk if present
  try {
    const existing = await fsApi.readdir(logosDir)
    const found = existing.find((file) => file.startsWith(`${safeHost}.`))
    if (found) {
      const publicPath = `/logos/agencies/${found}`
      cache.set(host, publicPath)
      return publicPath
    }
  } catch {
    // directory read optional
  }

  const origin = `${parsed.protocol}//${parsed.host}`
  let candidates = [`${origin}/favicon.ico`]

  try {
    const pageResp = await fetchImpl(origin, {
      headers: { accept: 'text/html,application/xhtml+xml,*/*' },
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (pageResp.ok) {
      const html = await pageResp.text()
      candidates = extractLogoCandidatesFromHtml(html, origin)
    }
  } catch {
    // fallback to /favicon.ico candidate
  }

  for (const candidateUrl of candidates.slice(0, 4)) {
    try {
      const imgResp = await fetchImpl(candidateUrl, {
        headers: { accept: 'image/*,*/*;q=0.8' },
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!imgResp.ok) continue
      const contentType = imgResp.headers.get('content-type') || ''
      if (contentType && !contentType.toLowerCase().startsWith('image/') && !/\.(svg|png|jpe?g|webp|ico)(\?|$)/i.test(candidateUrl)) {
        continue
      }
      const buffer = Buffer.from(await imgResp.arrayBuffer())
      if (buffer.length < 64 || buffer.length > 1_500_000) continue
      const ext = inferImageExtension(contentType, candidateUrl)
      if (!ext) continue

      const filename = `${safeHost}.${ext}`
      await fsApi.writeFile(path.join(logosDir, filename), buffer)
      const publicPath = `/logos/agencies/${filename}`
      cache.set(host, publicPath)
      return publicPath
    } catch {
      // try next candidate
    }
  }

  cache.set(host, null)
  return null
}

async function downloadDirectImageLogo(
  imageUrl,
  cacheKey,
  {
    logosDir = path.resolve(__dirname, '..', 'public', 'logos', 'agencies'),
    fetchImpl = globalThis.fetch,
    fsApi = fs,
    cache = new Map(),
    timeoutMs = 4500,
  } = {},
) {
  if (!imageUrl || typeof fetchImpl !== 'function') return null
  const safeName = String(cacheKey || 'agency').toLowerCase().replace(/[^a-z0-9.-]/g, '_')
  if (cache.has(`img:${safeName}`)) return cache.get(`img:${safeName}`)

  await fsApi.mkdir(logosDir, { recursive: true })
  try {
    const existing = await fsApi.readdir(logosDir)
    const found = existing.find((file) => file.startsWith(`${safeName}.`))
    if (found) {
      const publicPath = `/logos/agencies/${found}`
      cache.set(`img:${safeName}`, publicPath)
      return publicPath
    }
  } catch {
    // optional
  }

  try {
    const resp = await fetchImpl(imageUrl, {
      headers: { accept: 'image/*,*/*;q=0.8' },
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!resp.ok) return null
    const contentType = resp.headers.get('content-type') || ''
    const ext = inferImageExtension(contentType, imageUrl)
    if (!ext) return null
    const buffer = Buffer.from(await resp.arrayBuffer())
    if (buffer.length < 64 || buffer.length > 2_000_000) return null

    const filename = `${safeName}.${ext}`
    await fsApi.writeFile(path.join(logosDir, filename), buffer)
    const publicPath = `/logos/agencies/${filename}`
    cache.set(`img:${safeName}`, publicPath)
    return publicPath
  } catch {
    cache.set(`img:${safeName}`, null)
    return null
  }
}

const POLICE_OFFICIAL_LOGO_URL = 'https://admission.edupol.org/bootstrap/assets/logoV1.png'

async function resolveAndDownloadAgencyLogo(record = {}, source = {}, options = {}) {
  const matchedRule = matchAgencyRule(record, source)
  const curated = resolveCuratedAgencyLogo(record, source)

  // 1. Police recruitment rule: ALWAYS attach the official Police Exam logo (กองการสอบ ตำรวจ)
  if (matchedRule && matchedRule.id === 'police') {
    if (options.downloadLogos) {
      const downloadedPolice = await downloadDirectImageLogo(
        POLICE_OFFICIAL_LOGO_URL,
        'police-edupol-official',
        options,
      )
      if (downloadedPolice) return downloadedPolice
    }
    return '/logos/police.svg'
  }

  // 2. Explicit remote image logo configured on source (e.g. source.remoteLogoUrl)
  if (options.downloadLogos && source.remoteLogoUrl && /^https?:\/\//i.test(source.remoteLogoUrl)) {
    const hostKey = sanitizeCacheKey(source.name || source.baseUrl)
    const downloadedSourceLogo = await downloadDirectImageLogo(source.remoteLogoUrl, `source-${hostKey}`, options)
    if (downloadedSourceLogo) return downloadedSourceLogo
  }

  // 3. Official OCSC per-department seal (e.g. https://job.ocsc.go.th/content/accreditation/departments/075.png)
  const ocscSeal = record.seal || (record.rawPayload && record.rawPayload.seal)
  if (ocscSeal && /^https?:\/\//i.test(String(ocscSeal))) {
    if (options.downloadLogos) {
      const sealBase = path.basename(new URL(ocscSeal).pathname, path.extname(new URL(ocscSeal).pathname)) || 'dept'
      const downloadedSeal = await downloadDirectImageLogo(ocscSeal, `ocsc-seal-${sealBase}`, options)
      if (downloadedSeal) return downloadedSeal
    }
    return String(ocscSeal).trim()
  }

  // 4. Dedicated agency vector emblem if matched
  if (matchedRule && matchedRule.id !== 'ocsc' && matchedRule.id !== 'soe_generic') {
    return curated
  }

  // 5. Discover & download logo directly from the official agency website
  if (options.downloadLogos) {
    const targetUrl = record.officialUrl || record.url || source.baseUrl
    const downloaded = await downloadAgencyLogoFromSite(targetUrl, options)
    if (downloaded) return downloaded
  }

  return curated
}

function sanitizeCacheKey(value = '') {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'agency'
}

module.exports = {
  AGENCY_RULES,
  downloadAgencyLogoFromSite,
  extractLogoCandidatesFromHtml,
  inferJobCategory,
  matchAgencyRule,
  resolveAndDownloadAgencyLogo,
  resolveCuratedAgencyLogo,
}
