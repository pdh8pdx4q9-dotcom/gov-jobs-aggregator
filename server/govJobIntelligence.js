const crypto = require('crypto')
const fs = require('fs/promises')
const path = require('path')
const { isCompetitorUrl, isUnsafeOrGamblingUrl } = require('./jobLinks')
const {
  inferJobCategory,
  resolveAndDownloadAgencyLogo,
  resolveCuratedAgencyLogo,
} = require('./agencyLogos')

const ALLOWLISTED_OFFICIAL_GOV_HOSTS = new Set([
  'edupol.org',
  'www.edupol.org',
  'admission.edupol.org',
  'policehospital.org',
  'www.policehospital.org',
  'policeadmission.thaijobjob.com',
  'dla.thaijobjob.com',
  'pea.thaijobjob.com',
  'mea.thaijobjob.com',
  'mwa.thaijobjob.com',
  'baac.thaijobjob.com',
  'pea.co.th',
  'www.pea.co.th',
  'egat.co.th',
  'www.egat.co.th',
  'exat.co.th',
  'www.exat.co.th',
  'e-services.exat.co.th',
  'mwa.co.th',
  'www.mwa.co.th',
  'pwa.co.th',
  'www.pwa.co.th',
  'aerothai.co.th',
  'www.aerothai.co.th',
  'recruitment.aerothai.co.th',
  'airportthai.co.th',
  'www.airportthai.co.th',
  'corporate.airportthai.co.th',
  'thailandpost.co.th',
  'www.thailandpost.co.th',
  'thaipost.co.th',
  'www.thaipost.co.th',
  'ntplc.co.th',
  'www.ntplc.co.th',
  'mrta.co.th',
  'www.mrta.co.th',
  'bmta.co.th',
  'www.bmta.co.th',
  'railway.co.th',
  'www.railway.co.th',
  'drive.google.com',
])

const SOURCE_PRIORITY = {
  official_api: 1,
  rss_feed: 2,
  structured_json: 3,
  xml_feed: 4,
  html_page: 5,
  pdf_announcement: 6,
  social_media: 7,
}

const DEFAULT_SOURCES = [
  {
    name: 'JOB OCSC',
    baseUrl: 'https://job.ocsc.go.th',
    officialApi: 'https://jobapp.ocsc.go.th/jobapi/portal/jobs',
    organization: 'สำนักงาน ก.พ.',
    parser: 'ocsc_api',
  },
]

function validateSource(source, index = 0) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    throw new Error(`Invalid source at index ${index}: expected object`)
  }
  for (const key of ['name', 'baseUrl']) {
    if (!normalizeWhitespace(source[key])) {
      throw new Error(`Invalid source at index ${index}: missing ${key}`)
    }
  }
  const parserName = source.parser || 'ocsc_api'
  if (!SOURCE_PARSERS[parserName]) {
    throw new Error(`Invalid source at index ${index}: unsupported parser "${parserName}"`)
  }
  const baseUrl = normalizeWhitespace(source.baseUrl)
  const officialApi = normalizeWhitespace(source.officialApi || '')
  if (!isHttpUrl(baseUrl)) {
    throw new Error(`Invalid source at index ${index}: baseUrl must be an http(s) URL`)
  }
  if (officialApi && !isHttpUrl(officialApi)) {
    throw new Error(`Invalid source at index ${index}: officialApi must be an http(s) URL`)
  }
  if (isCompetitorUrl(baseUrl) || (officialApi && isCompetitorUrl(officialApi))) {
    throw new Error(`Invalid source at index ${index}: competitor website "${officialApi || baseUrl}" is not allowed`)
  }
  return {
    ...source,
    name: normalizeWhitespace(source.name),
    baseUrl,
    officialApi,
    parser: parserName,
  }
}

function validateSourceCatalog(sources, { strict = false } = {}) {
  if (!Array.isArray(sources)) {
    throw new Error('Source catalog must be an array or an object with a sources array')
  }
  if (!sources.length) {
    throw new Error('Source catalog must include at least one source')
  }

  const names = new Set()
  const endpoints = new Set()
  return sources.map((source, index) => {
    const validated = validateSource(source, index)
    const nameKey = validated.name.toLowerCase()
    const endpointKey = (validated.officialApi || validated.baseUrl).toLowerCase()
    if (names.has(nameKey)) {
      throw new Error(`Invalid source at index ${index}: duplicate source name "${validated.name}"`)
    }
    if (endpoints.has(endpointKey)) {
      throw new Error(`Invalid source at index ${index}: duplicate source endpoint "${validated.officialApi || validated.baseUrl}"`)
    }
    if (strict) {
      const productionUrl = validated.officialApi || validated.baseUrl
      if (isPlaceholderUrl(productionUrl)) {
        throw new Error(`Invalid source at index ${index}: placeholder endpoint "${productionUrl}" is not allowed in strict mode`)
      }
      if (!isOfficialThaiSourceUrl(productionUrl)) {
        throw new Error(`Invalid source at index ${index}: endpoint must be an official .go.th or .or.th URL in strict mode`)
      }
    }
    names.add(nameKey)
    endpoints.add(endpointKey)
    return validated
  })
}

async function loadSourcesFromFile(filePath, { fsApi = fs, strict = false } = {}) {
  const raw = await fsApi.readFile(filePath, 'utf8')
  const parsed = JSON.parse(raw)
  const sources = Array.isArray(parsed) ? parsed : parsed.sources
  return validateSourceCatalog(sources, { strict })
}

const THAI_PROVINCES = [
  'กรุงเทพมหานคร',
  'กระบี่',
  'กาญจนบุรี',
  'กาฬสินธุ์',
  'กำแพงเพชร',
  'ขอนแก่น',
  'จันทบุรี',
  'ฉะเชิงเทรา',
  'ชลบุรี',
  'ชัยนาท',
  'ชัยภูมิ',
  'ชุมพร',
  'เชียงราย',
  'เชียงใหม่',
  'ตรัง',
  'ตราด',
  'ตาก',
  'นครนายก',
  'นครปฐม',
  'นครพนม',
  'นครราชสีมา',
  'นครศรีธรรมราช',
  'นครสวรรค์',
  'นนทบุรี',
  'นราธิวาส',
  'น่าน',
  'บึงกาฬ',
  'บุรีรัมย์',
  'ปทุมธานี',
  'ประจวบคีรีขันธ์',
  'ปราจีนบุรี',
  'ปัตตานี',
  'พระนครศรีอยุธยา',
  'พะเยา',
  'พังงา',
  'พัทลุง',
  'พิจิตร',
  'พิษณุโลก',
  'เพชรบุรี',
  'เพชรบูรณ์',
  'แพร่',
  'ภูเก็ต',
  'มหาสารคาม',
  'มุกดาหาร',
  'แม่ฮ่องสอน',
  'ยโสธร',
  'ยะลา',
  'ร้อยเอ็ด',
  'ระนอง',
  'ระยอง',
  'ราชบุรี',
  'ลพบุรี',
  'ลำปาง',
  'ลำพูน',
  'เลย',
  'ศรีสะเกษ',
  'สกลนคร',
  'สงขลา',
  'สตูล',
  'สมุทรปราการ',
  'สมุทรสงคราม',
  'สมุทรสาคร',
  'สระแก้ว',
  'สระบุรี',
  'สิงห์บุรี',
  'สุโขทัย',
  'สุพรรณบุรี',
  'สุราษฎร์ธานี',
  'สุรินทร์',
  'หนองคาย',
  'หนองบัวลำภู',
  'อ่างทอง',
  'อำนาจเจริญ',
  'อุดรธานี',
  'อุตรดิตถ์',
  'อุทัยธานี',
  'อุบลราชธานี',
]

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex')
}

function normalizeWhitespace(value = '') {
  return String(value).replace(/\s+/g, ' ').trim()
}

function isHttpUrl(value = '') {
  try {
    const url = new URL(normalizeWhitespace(value))
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function isPlaceholderUrl(value = '') {
  try {
    const hostname = new URL(normalizeWhitespace(value)).hostname.toLowerCase()
    return hostname === 'example.com'
      || hostname === 'example.org'
      || hostname === 'example.net'
      || hostname.includes('example.')
      || hostname.endsWith('.example.go.th')
  } catch {
    return false
  }
}

function isOfficialThaiSourceUrl(value = '') {
  try {
    if (isCompetitorUrl(value) || isUnsafeOrGamblingUrl(value)) return false
    const hostname = new URL(normalizeWhitespace(value)).hostname.toLowerCase()
    return hostname.endsWith('.go.th')
      || hostname.endsWith('.or.th')
      || hostname.endsWith('.mi.th')
      || hostname.endsWith('.ac.th')
      || hostname.endsWith('.thaijobjob.com')
      || ALLOWLISTED_OFFICIAL_GOV_HOSTS.has(hostname)
  } catch {
    return false
  }
}

function sanitizeArtifactPart(value = '') {
  return normalizeWhitespace(value)
    .toLowerCase()
    .replace(/https?:\/\//g, '')
    .replace(/[^a-z0-9ก-๙]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'unknown'
}

async function createParserFailureArtifact({
  sourceName = 'unknown-source',
  url = 'unknown-url',
  parserStage = 'unknown-stage',
  errorMessage = '',
  rawHtml = '',
  payload = {},
  artifactsDir = path.join(process.cwd(), 'server', 'artifacts', 'parser-failures'),
  now = new Date(),
  fsApi = fs,
} = {}) {
  const timestamp = now.toISOString().replace(/[:.]/g, '-')
  const baseName = [
    timestamp,
    sanitizeArtifactPart(sourceName),
    sanitizeArtifactPart(parserStage),
    sanitizeArtifactPart(url),
  ].join('__')
  await fsApi.mkdir(artifactsDir, { recursive: true })

  const metadataPath = path.join(artifactsDir, `${baseName}.json`)
  const htmlPath = rawHtml ? path.join(artifactsDir, `${baseName}.html`) : null
  const metadata = {
    sourceName,
    url,
    parserStage,
    errorMessage,
    rawHtmlPath: htmlPath,
    payload,
    capturedAt: now.toISOString(),
  }

  if (htmlPath) {
    await fsApi.writeFile(htmlPath, rawHtml, 'utf8')
  }
  await fsApi.writeFile(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`, 'utf8')

  return {
    metadataPath,
    rawHtmlPath: htmlPath,
    screenshotPath: htmlPath || metadataPath,
    metadata,
  }
}

function generateJobHash(job) {
  return sha256([
    normalizeWhitespace(job.title).toLowerCase(),
    normalizeWhitespace(job.organization || job.department).toLowerCase(),
    job.publishDate || job.posted || '',
    job.deadline || '',
    job.sourceRecordId || job.officialUrl || job.url || '',
  ].join('|'))
}

function titleSimilarity(a = '', b = '') {
  const left = new Set(normalizeWhitespace(a).toLowerCase().split(/\s+/).filter(Boolean))
  const right = new Set(normalizeWhitespace(b).toLowerCase().split(/\s+/).filter(Boolean))
  if (!left.size || !right.size) return 0
  const intersection = [...left].filter((token) => right.has(token)).length
  const union = new Set([...left, ...right]).size
  return intersection / union
}

function getReliability(url) {
  if (isCompetitorUrl(url)) {
    return { label: 'competitor_blocked', score: 0 }
  }
  const hostname = new URL(url).hostname.toLowerCase()
  if (hostname.endsWith('.go.th') || hostname.endsWith('.mi.th') || ALLOWLISTED_OFFICIAL_GOV_HOSTS.has(hostname)) {
    return { label: 'official_government', score: 100 }
  }
  if (hostname.endsWith('.or.th') || hostname.endsWith('.ac.th')) {
    return { label: 'official_public_organization', score: 95 }
  }
  if (hostname.includes('ocsc.go.th')) {
    return { label: 'government_agency_subdomain', score: 100 }
  }
  return { label: 'third_party', score: 40 }
}

function inferProvince(address = '') {
  const text = normalizeWhitespace(address)
  if (!text) return 'ไม่ระบุ'
  const province = THAI_PROVINCES.find((name) => text.includes(name))
  return province || 'ไม่ระบุ'
}

function inferRegion(province) {
  if (!province || province === 'ไม่ระบุ') return 'national'
  if (province === 'กรุงเทพมหานคร' || province === 'นนทบุรี' || province === 'ปทุมธานี' || province === 'สมุทรปราการ') return 'central'
  return 'regional'
}

function buildSalary(row) {
  if (row.salaryMin && row.salaryMax && row.salaryMin !== row.salaryMax) return `${row.salaryMin.toLocaleString('th-TH')} - ${row.salaryMax.toLocaleString('th-TH')} บาท`
  if (row.salaryMin || row.salaryMax) return `${Number(row.salaryMin || row.salaryMax).toLocaleString('th-TH')} บาท`
  return null
}

function normalizeUrl(value) {
  const text = normalizeWhitespace(value)
  if (!text || text === '-') return null

  // Extract URL tokens when fields contain multiple URLs (e.g. "http://doa.thaijobjob.com และ www.doa.go.th")
  const tokens = text.split(/[\s,;|]+/).map((t) => t.trim()).filter(Boolean)
  const candidates = []
  for (const token of tokens) {
    let candidate = null
    if (/^https?:\/\//i.test(token)) {
      candidate = token
    } else if (/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s]*)?$/i.test(token)) {
      candidate = `https://${token}`
    }
    if (!candidate) continue
    try {
      const parsed = new URL(candidate)
      if (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        !isCompetitorUrl(parsed.toString()) &&
        !isUnsafeOrGamblingUrl(parsed.toString())
      ) {
        candidates.push(parsed.toString().replace(/\/$/, candidate.endsWith('/') ? '/' : ''))
      }
    } catch {
      // ignore invalid token
    }
  }

  if (!candidates.length) return null
  // Prefer official .go.th / .or.th / .mi.th URL if multiple URLs were listed, or keep first valid application portal
  const officialGov = candidates.find((u) => isOfficialThaiSourceUrl(u))
  return officialGov || candidates[0]
}

function resolveUrl(value, baseUrl) {
  const text = normalizeWhitespace(decodeXmlEntities(value))
  if (!text || text === '-') return null
  const normalized = normalizeUrl(text)
  if (normalized) return normalized
  try {
    return new URL(text, baseUrl).toString()
  } catch {
    return null
  }
}

function compactText(parts) {
  return parts.map(normalizeWhitespace).filter(Boolean).join('\n\n')
}

const OCSC_PROVINCE_MAP = {
  1: 'กระบี่', 2: 'กรุงเทพมหานคร', 3: 'กาญจนบุรี', 4: 'กาฬสินธุ์', 5: 'กำแพงเพชร',
  6: 'ขอนแก่น', 7: 'จันทบุรี', 8: 'ฉะเชิงเทรา', 9: 'ชลบุรี', 10: 'ชัยนาท',
  11: 'ชัยภูมิ', 12: 'ชุมพร', 13: 'เชียงราย', 14: 'เชียงใหม่', 15: 'ตรัง',
  16: 'ตราด', 17: 'ตาก', 18: 'นครนายก', 19: 'นครปฐม', 20: 'นครพนม',
  21: 'นครราชสีมา', 22: 'นครศรีธรรมราช', 23: 'นครสวรรค์', 24: 'นนทบุรี', 25: 'นราธิวาส',
  26: 'น่าน', 27: 'บึงกาฬ', 28: 'บุรีรัมย์', 29: 'ปทุมธานี', 30: 'ประจวบคีรีขันธ์',
  31: 'ปราจีนบุรี', 32: 'ปัตตานี', 33: 'พระนครศรีอยุธยา', 34: 'พะเยา', 35: 'พังงา',
  36: 'พัทลุง', 37: 'พิจิตร', 38: 'พิษณุโลก', 39: 'เพชรบุรี', 40: 'เพชรบูรณ์',
  41: 'แพร่', 42: 'ภูเก็ต', 43: 'มหาสารคาม', 44: 'มุกดาหาร', 45: 'แม่ฮ่องสอน',
  46: 'ยโสธร', 47: 'ยะลา', 48: 'ร้อยเอ็ด', 49: 'ระนอง', 50: 'ระยอง',
  51: 'ราชบุรี', 52: 'ลพบุรี', 53: 'ลำปาง', 54: 'ลำพูน', 55: 'เลย',
  56: 'ศรีสะเกษ', 57: 'สกลนคร', 58: 'สงขลา', 59: 'สตูล', 60: 'สมุทรปราการ',
  61: 'สมุทรสงคราม', 62: 'สมุทรสาคร', 63: 'สระแก้ว', 64: 'สระบุรี', 65: 'สิงห์บุรี',
  66: 'สุโขทัย', 67: 'สุพรรณบุรี', 68: 'สุราษฎร์ธานี', 69: 'สุรินทร์', 70: 'หนองคาย',
  71: 'หนองบัวลำภู', 72: 'อ่างทอง', 73: 'อำนาจเจริญ', 74: 'อุดรธานี', 75: 'อุตรดิตถ์',
  76: 'อุทัยธานี', 77: 'อุบลราชธานี',
}

const OCSC_EDUCATION_MAP = {
  1: 'ปวช.',
  2: 'ปวท.',
  3: 'ปวส.',
  4: 'ประกาศนียบัตร',
  5: 'ประกาศนียบัตรบัณฑิต',
  6: 'ประกาศนียบัตรบัณฑิตชั้นสูง',
  7: 'อนุปริญญา',
  8: 'ปริญญาตรี',
  9: 'ปริญญาโท',
  10: 'ปริญญาเอก',
  11: 'วุฒิบัตร / หนังสือรับรอง',
}

const OCSC_CATEGORY_MAP = {
  1: 'ข้าราชการพลเรือนสามัญ',
  2: 'พนักงานราชการ',
  99: 'บุคลากรภาครัฐ',
}

const OCSC_TYPE_MAP = {
  1: 'ประเภททั่วไป',
  2: 'ประเภทวิชาการ',
  3: 'ประเภทอำนวยการ',
  4: 'ประเภทบริหาร',
  5: 'กลุ่มงานบริการ',
  6: 'กลุ่มงานเทคนิค',
  7: 'กลุ่มงานบริหารทั่วไป',
  8: 'กลุ่มงานวิชาชีพเฉพาะ',
  9: 'กลุ่มงานเชี่ยวชาญเฉพาะ',
  10: 'กลุ่มงานเชี่ยวชาญพิเศษ',
}

const OCSC_LEVEL_MAP = {
  1: 'ปฏิบัติงาน',
  2: 'ชำนาญงาน',
  3: 'อาวุโส',
  4: 'ทักษะพิเศษ',
  5: 'ปฏิบัติการ',
  6: 'ชำนาญการ',
  7: 'ชำนาญการพิเศษ',
  8: 'เชี่ยวชาญ',
  9: 'ทรงคุณวุฒิ',
  10: 'ระดับต้น',
  11: 'ระดับสูง',
}

function decodeOcscProvinces(row = {}) {
  const ids = Array.isArray(row.provinceIds) ? row.provinceIds : []
  const names = ids.map((id) => OCSC_PROVINCE_MAP[Number(id)]).filter(Boolean)
  if (names.length === 1) {
    return { province: names[0], location: names[0], region: inferRegion(names[0]) }
  }
  if (names.length > 1 && names.length <= 3) {
    return {
      province: names[0],
      location: names.join(', '),
      region: names.length > 1 ? 'national' : inferRegion(names[0]),
    }
  }
  if (names.length > 3) {
    return {
      province: names.includes('กรุงเทพมหานคร') ? 'กรุงเทพมหานคร' : names[0],
      location: `${names.slice(0, 3).join(', ')} และอีก ${names.length - 3} จังหวัด`,
      region: 'national',
    }
  }
  const fromAddress = inferProvince(row.address)
  if (fromAddress && fromAddress !== 'ไม่ระบุ') {
    return { province: fromAddress, location: fromAddress, region: inferRegion(fromAddress) }
  }
  const fallbackAddr = normalizeWhitespace(row.address)
  return {
    province: 'ไม่ระบุ',
    location: fallbackAddr || 'ตามประกาศหน่วยงาน',
    region: 'national',
  }
}

function decodeOcscEducation(row = {}) {
  const ids = Array.isArray(row.educationLevelIds) ? row.educationLevelIds : []
  const mapped = ids.map((id) => OCSC_EDUCATION_MAP[Number(id)]).filter(Boolean)
  const other = normalizeWhitespace(row.educationLevelOther || '')
  if (mapped.length) return mapped.join(' / ')
  if (other && other !== '-' && other.toLowerCase() !== 'null') return other
  const eduText = `${row.civilJobEducation || ''} ${row.employeeJobSpecification || ''}`
  const found = []
  if (/ปวช\.|ประกาศนียบัตรวิชาชีพ\s*\(ปวช/i.test(eduText)) found.push('ปวช.')
  if (/ปวท\.|วิชาชีพเทคนิค/i.test(eduText)) found.push('ปวท.')
  if (/ปวส\.|วิชาชีพชั้นสูง/i.test(eduText)) found.push('ปวส.')
  if (/อนุปริญญา/i.test(eduText)) found.push('อนุปริญญา')
  if (/ปริญญาตรี/i.test(eduText)) found.push('ปริญญาตรี')
  if (/ปริญญาโท/i.test(eduText)) found.push('ปริญญาโท')
  if (/ปริญญาเอก/i.test(eduText)) found.push('ปริญญาเอก')
  if (/มัธยมศึกษา|ม\.3|ม\.6/i.test(eduText)) found.push('มัธยมศึกษา')
  return found.length ? found.join(' / ') : null
}

function decodeOcscEmploymentType(row = {}) {
  const cat = OCSC_CATEGORY_MAP[Number(row.jobCategoryId)] || normalizeWhitespace(row.jobCategoryOther || '')
  const jType = OCSC_TYPE_MAP[Number(row.jobTypeId)] || normalizeWhitespace(row.jobTypeOther || '')
  const level = OCSC_LEVEL_MAP[Number(row.jobLevelId)] || normalizeWhitespace(row.jobLevelOther || '')
  const cleanPart = (v) => (v && v !== '-' && v.toLowerCase() !== 'null' && v !== 'ไม่มีข้อมูล' ? v : '')
  const c = cleanPart(cat)
  const t = cleanPart(jType)
  const l = cleanPart(level)
  if (c && (t || l)) {
    return `${c} (${[t, l].filter(Boolean).join(' · ')})`
  }
  if (c) return c
  if (t) return t
  return row.jobTypeId ? 'ข้าราชการ/พนักงานราชการ' : 'ไม่ระบุ'
}

function isPdfLikeDocumentUrl(url = '') {
  if (!url) return false
  return /\.pdf($|\?)/i.test(url)
    || /drive\.google\.com\/file\/d\/[a-zA-Z0-9_-]+/i.test(url)
    || /\/prd\/download\/download_by_pool_file\/\d+/i.test(url)
}

function mapOcscJob(row, source) {
  const decodedLoc = decodeOcscProvinces(row)
  const province = decodedLoc.province
  const employmentType = decodeOcscEmploymentType(row)
  const decodedEdu = decodeOcscEducation(row)
  const title = `${row.department} รับสมัคร${row.position || 'งานราชการ'}`
  const officialUrl = normalizeUrl(row.url) || source.baseUrl
  const reliability = getReliability(source.officialApi || source.baseUrl)
  const category = inferJobCategory(
    { title, department: row.department, ministry: row.ministry, officialUrl },
    source,
  )
  const logoUrl = resolveCuratedAgencyLogo(
    { title, department: row.department, ministry: row.ministry, officialUrl, rawPayload: row },
    source,
  )
  const cleanBlock = (val) => {
    const s = normalizeWhitespace(val || '')
    return s && s !== '-' && s.toLowerCase() !== 'null' ? s : ''
  }
  const job = {
    title,
    organization: row.department,
    department: row.department,
    ministry: row.ministry || row.department,
    category,
    region: decodedLoc.region,
    location: decodedLoc.location,
    province,
    salary: buildSalary(row),
    positions: Number(row.positionAmount) || 1,
    deadline: row.applicationEnd || null,
    applyStartDate: row.applicationStart || null,
    publishDate: row.createDate ? row.createDate.slice(0, 10) : null,
    posted: row.createDate ? row.createDate.slice(0, 10) : null,
    qualification: compactText([
      cleanBlock(row.civilJobEducation),
      cleanBlock(row.employeeJobSpecification),
      cleanBlock(row.educationLevelOther),
    ]),
    requirements: compactText([
      cleanBlock(row.civilJobEducation),
      cleanBlock(row.employeeJobSpecification),
      cleanBlock(row.civilJobKnowledge),
      cleanBlock(row.employeeJobKnowledge1),
      cleanBlock(row.civilJobSkill),
      cleanBlock(row.employeeJobSkill1),
      cleanBlock(row.employeeJobSkill2),
      cleanBlock(row.employeeJobCriteria),
    ]),
    contactInformation: normalizeWhitespace(row.address),
    education: decodedEdu,
    type: employmentType,
    employmentType,
    source: source.name,
    url: officialUrl,
    officialUrl,
    applyUrl: normalizeUrl(String(row.url || '').split(/[\s,;|]+/)[0]) || officialUrl,
    pdfAttachments: row.fileName ? [row.fileName] : [],
    logoUrl: normalizeUrl(row.seal) && category !== 'police' ? normalizeUrl(row.seal) : logoUrl,
    downloadedFiles: [],
    sourceRank: SOURCE_PRIORITY.official_api,
    sourceReliability: reliability.label,
    sourceEndpoint: source.officialApi,
    sourceRecordId: String(row.id),
    rawPayload: row,
    tags: ['JOB OCSC', row.department, row.ministry, employmentType, decodedEdu].filter(Boolean),
    hot: Number(row.positionAmount) >= 20,
  }
  job.contentHash = generateJobHash(job)
  return job
}

function getFirstValue(row, keys, fallback = null) {
  for (const key of keys) {
    const value = row && row[key]
    if (value !== undefined && value !== null && normalizeWhitespace(value) !== '') return value
  }
  return fallback
}

function normalizeDate(value) {
  const text = normalizeWhitespace(value)
  if (!text) return null
  const isoMatch = text.match(/\d{4}-\d{2}-\d{2}/)
  if (isoMatch) return isoMatch[0]
  const slashMatch = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/)
  if (slashMatch) {
    const [, day, month, rawYear] = slashMatch
    let yearNum = Number(rawYear)
    if (rawYear.length === 2) {
      // 2-digit Thai Buddhist Era year (e.g. 69 -> 2569 -> 2026)
      yearNum = (yearNum >= 40 ? 2500 + yearNum : 2000 + yearNum)
    }
    const year = yearNum > 2400 ? yearNum - 543 : yearNum
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  }
  const parsed = new Date(text)
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10)
  }
  return null
}

function normalizeTags(value) {
  if (Array.isArray(value)) return value.map(normalizeWhitespace).filter(Boolean)
  return normalizeWhitespace(value).split(/[,|]/).map(normalizeWhitespace).filter(Boolean)
}

function decodeXmlEntities(value = '') {
  const namedEntities = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  }
  return String(value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name) => namedEntities[name] || match)
}

function stripHtml(value = '') {
  return normalizeWhitespace(decodeXmlEntities(value).replace(/<[^>]+>/g, ' '))
}

function getXmlTagValue(xml = '', tagName) {
  const match = String(xml).match(new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i'))
  return match ? stripHtml(match[1]) : ''
}

function getXmlAttributeValue(xml = '', tagName, attributeName) {
  const match = String(xml).match(new RegExp(`<${tagName}\\b([^>]*)>`, 'i'))
  if (!match) return ''
  const attributeMatch = match[1].match(new RegExp(`${attributeName}=["']([^"']+)["']`, 'i'))
  return attributeMatch ? decodeXmlEntities(attributeMatch[1]) : ''
}

function getHtmlAttributeValue(attributes = '', attributeName) {
  const match = String(attributes).match(new RegExp(`${attributeName}\\s*=\\s*["']([^"']+)["']`, 'i'))
  return match ? decodeXmlEntities(match[1]) : ''
}

function parseHtmlAnchor(match) {
  const href = getHtmlAttributeValue(match[1], 'href')
  const title = normalizeWhitespace(getHtmlAttributeValue(match[1], 'title')) || stripHtml(match[2]) || href
  return {
    title,
    link: href,
    description: title,
    category: '',
  }
}

const THAI_MONTH_MAP = {
  'มกราคม': '01', 'ม.ค.': '01',
  'กุมภาพันธ์': '02', 'ก.พ.': '02',
  'มีนาคม': '03', 'มี.ค.': '03',
  'เมษายน': '04', 'เม.ย.': '04',
  'พฤษภาคม': '05', 'พ.ค.': '05',
  'มิถุนายน': '06', 'มิ.ย.': '06',
  'กรกฎาคม': '07', 'ก.ค.': '07',
  'สิงหาคม': '08', 'ส.ค.': '08',
  'กันยายน': '09', 'ก.ย.': '09',
  'ตุลาคม': '10', 'ต.ค.': '10',
  'พฤศจิกายน': '11', 'พ.ย.': '11',
  'ธันวาคม': '12', 'ธ.ค.': '12',
}

function extractThaiDatesFromText(rawText = '') {
  const normalized = normalizeWhitespace(String(rawText))
    .replace(/[๐-๙]/g, (d) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(d)))
  const monthAlternation = Object.keys(THAI_MONTH_MAP)
    .sort((a, b) => b.length - a.length)
    .map((m) => m.replace(/\./g, '\\.'))
    .join('|')
  const re = new RegExp(`(\\d{1,2})\\s*(${monthAlternation})\\s*(?:พ\\.ศ\\.\\s*)?(\\d{2,4})`, 'g')
  const dates = []
  let m
  while ((m = re.exec(normalized)) !== null) {
    const day = m[1].padStart(2, '0')
    const month = THAI_MONTH_MAP[m[2]]
    let yearNum = Number(m[3])
    if (m[3].length === 2) {
      yearNum = yearNum >= 40 ? 2500 + yearNum : 2000 + yearNum
    }
    if (yearNum > 2400) yearNum -= 543
    if (month && yearNum >= 2018 && yearNum <= 2035) {
      dates.push(`${yearNum}-${month}-${day}`)
    }
  }
  return dates
}

const EXCLUDED_NON_JOB_PATTERNS = [
  'จัดซื้อจัดจ้าง',
  'ประกาศจัดซื้อ',
  'ประกาศจัดจ้าง',
  'ผู้ชนะการเสนอราคา',
  'ประกวดราคา',
  'สอบราคา',
  'ราคากลาง',
  'e-bidding',
  'ร่างขอบเขต',
  'แผนการจัดซื้อ',
  'ขายทอดตลาด',
  'แบบประเมินและวิเคราะห์ความเครียด',
  'การเสวนาวิชาการ',
  'no gift policy',
  'thaipbs verify',
  'ประกาศนโยบาย',
  'นโยบายเว็บไซต์',
  'website-policy',
  'privacy-policy',
  'ขั้นตอนการรับสมัครพนักงาน',
  'ตรวจสอบสถานะการรับสมัคร',
  'สมัครงานผ่านระบบ online',
  'ติดต่อเรา',
  'ถาม–ตอบ',
  'ถาม-ตอบ',
  '/web/contact',
  '/web/faq',
  '/web/job_openings',
  '/category/recruitment',
  'สำหรับพนักงาน',
  'สมัครสมาชิก (พนักงาน)',
  'สมัครสมาชิก (ลูกจ้าง)',
  'ขึ้นทะเบียนผู้ผลิต',
  'facebook.com',
  'fb.com',
  'twitter.com',
  'x.com',
  'lineit.line.me',
  'line.me',
  'instagram.com',
  'tiktok.com',
  'share.php',
  'sharer.php',
  'intent/tweet',
  'youtu.be',
  'youtube.com',
]

function cleanAgencyDisplayName(name = '') {
  return normalizeWhitespace(String(name || '').replace(/\s*\((?:WEB|PORT|FB|IG|TT|DIR)\d+\)\s*/gi, ' '))
}

function formatHiringAgencyHeading(rawTitle = '', agencyName = '') {
  let cleanTitle = normalizeWhitespace(
    String(rawTitle || '')
      .replace(/\s*ดูรายละเอียด\s*$/i, '')
      .replace(/\s*คลิกที่นี่\s*$/i, '')
      .replace(/\s*อ่านต่อ\s*$/i, ''),
  )
  const cleanAgency = cleanAgencyDisplayName(agencyName)
  if (!cleanTitle) return cleanAgency ? `${cleanAgency} ประกาศรับสมัครงาน` : ''
  if (!cleanAgency) return cleanTitle

  const shortAgencyToken = cleanAgency
    .replace(/\(.*?\)/g, '')
    .replace(/^(บริษัท|องค์การ|สำนักงาน|กรม|กระทรวง)/, '')
    .trim()
    .slice(0, 12)

  const alreadyMentionsAgency =
    cleanTitle.includes(cleanAgency) ||
    (shortAgencyToken.length >= 4 && cleanTitle.includes(shortAgencyToken)) ||
    /^(ประกาศ|กรม|กระทรวง|สำนักงาน|กอง|ศาล|โรงพยาบาล|มหาวิทยาลัย|เทศบาล|องค์การ|การไฟฟ้า|การประปา|การรถไฟ|ธนาคาร|บริษัท)/.test(cleanTitle)

  if (alreadyMentionsAgency) return cleanTitle
  return `${cleanAgency} — ${cleanTitle}`
}

function isExcludedNonJobAnnouncement({ title = '', href = '' } = {}) {
  const text = normalizeWhitespace(`${title} ${href}`).toLowerCase()
  if (!text) return true
  if (EXCLUDED_NON_JOB_PATTERNS.some((kw) => text.includes(kw))) return true
  const cleanTitle = normalizeWhitespace(title)
  if (!cleanTitle || cleanTitle.length < 10 || /^https?:\/\//i.test(cleanTitle)) {
    return true
  }
  if (
    /คณะกรรมการมาตรฐานทางจริยธรรม|เบี้ยยังชีพ|ผู้สูงอายุ|ผู้พิการ.*เบี้ย|จัดซื้อจัดจ้าง/.test(cleanTitle)
  ) {
    return true
  }
  if (/^(facebook|x\s*twitter|twitter|line(?:\s+line)?|egat\s*career|recruitment|career|jobs?)$/i.test(cleanTitle)) {
    return true
  }
  // Skip pure navigation hub links that have no specific announcement
  if (
    /^(สมัครงาน\/ฝึกงาน|ร่วมงานกับเรา|ตำแหน่งงานที่เปิดรับ|ตำแหน่งที่เปิดรับสมัคร|ประกาศรับสมัครงาน\s*\/\s*ฝึกงาน(?:\s*กฟผ\.)?|ประกาศการสมัครงาน\/ผลการสมัคร|ข้อมูล\s*\/\s*ประกาศ|ยกเลิกประกาศ|ประกาศอื่น\s*ๆ|ผู้มีสิทธิ์สอบข้อเขียน|ผู้มีสิทธิ์สอบสัมภาษณ์|ประกาศผลการคัดเลือก|ประกาศ\s*\/\s*คำสั่ง\s*\/\s*มาตรการ\/รับสมัคร|ข่าวรับสมัครงาน\/บริการ|-\s*กองการเจ้าหน้าที่\s*รับสมัครงาน\/รับโอน\s*บุคลากร|กองการเจ้าหน้าที่\s*รับสมัครงาน\/รับโอน\s*บุคลากร|-\s*การสรรหาและคัดเลือกบุคลากร|การสรรหาและคัดเลือกบุคลากร)$/i.test(cleanTitle)
  ) {
    return true
  }
  return false
}

function isLikelyJobAnnouncement({ title = '', href = '' } = {}) {
  if (isExcludedNonJobAnnouncement({ title, href })) return false
  // Match ONLY on the actual announcement title (never let a share URL containing 'recruitment' pass!)
  const titleLower = normalizeWhitespace(title).toLowerCase()
  if (!titleLower) return false
  return [
    'รับสมัคร',
    'รับโอน',
    'สมัครงาน',
    'การสรรหา',
    'คัดเลือกบุคคล',
    'ผู้ผ่านการคัดเลือก',
    'สอบแข่งขัน',
    'สอบคัดเลือก',
    'งานราชการ',
    'ประกาศรับ',
    'ประกาศผลสอบ',
    'ผลสอบข้อเขียน',
    'ผลสอบสัมภาษณ์',
    'ผลการคัดเลือก',
    'รายชื่อผู้มีสิทธิ',
    'รายชื่อผู้มีสิทธิ์',
    'ผู้ผ่านการประเมิน',
    'ผู้ผ่านการคัดเลือก',
    'ผู้ผ่านการสอบ',
    'ผู้สอบแข่งขันได้',
    'ขึ้นบัญชี',
    'เรียกบรรจุ',
    'ตำแหน่งงานประจำวันที่',
  ].some((keyword) => titleLower.includes(keyword))
}

function parseHtmlJobItems(html = '') {
  const text = String(html)

  // 1. Edupol (กองการสอบ สำนักงานตำรวจแห่งชาติ) news-table announcements (recruitment + exam results)
  const newsTableMatch = text.match(/<tbody\b[^>]*id=["']newsTableBody["'][^>]*>([\s\S]*?)<\/tbody>/i)
    || text.match(/<table\b[^>]*class=["'][^"']*\bnews-table\b[^"']*["'][^>]*>[\s\S]*?<tbody[^>]*>([\s\S]*?)<\/tbody>/i)
  if (newsTableMatch) {
    const rows = [...newsTableMatch[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
    const seenTable = new Set()
    const parsedRows = []
    for (const rowMatch of rows) {
      const cells = [...rowMatch[1].matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/gi)]
      if (cells.length < 2) continue
      const titleText = stripHtml(cells[0][2])
      const dateCell = cells.find((c) => /\bnews-date\b/i.test(c[1]))
      const publishedAt = dateCell ? stripHtml(dateCell[2]) : ''
      const anchorMatch = rowMatch[1].match(/<a\b([^>]*)>([\s\S]*?)<\/a>/i)
      const href = anchorMatch ? getHtmlAttributeValue(anchorMatch[1], 'href') : ''
      const key = `${titleText}|${href}`
      if (!titleText || !href || seenTable.has(key)) continue
      if (isExcludedNonJobAnnouncement({ title: titleText, href })) continue
      seenTable.add(key)
      parsedRows.push({
        title: titleText,
        link: href,
        description: titleText,
        publishedAt,
        category: 'police',
      })
    }
    if (parsedRows.length) return parsedRows
  }

  // 2. PEA landingPea .card-background blocks (heading inside card + "ดูเพิ่มเติม" link)
  const peaCards = [...text.matchAll(/<div\b[^>]*class=["'][^"']*\bcard-background\b[^"']*["'][^>]*>([\s\S]*?)(?=<div\b[^>]*class=["'][^"']*\bcard-background\b|<\/section>|$)/gi)]
  if (peaCards.length) {
    const peaItems = []
    const seenPea = new Set()
    for (const card of peaCards) {
      const block = card[1]
      const headingMatch = block.match(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/i)
      const anchorMatch = block.match(/<a\b([^>]*href=["'][^"']+["'][^>]*)>/i)
      const titleText = headingMatch ? stripHtml(headingMatch[1]) : ''
      const href = anchorMatch ? getHtmlAttributeValue(anchorMatch[1], 'href') : ''
      if (!titleText || !href || seenPea.has(href)) continue
      seenPea.add(href)
      const dates = extractThaiDatesFromText(block)
      peaItems.push({
        title: titleText,
        link: href,
        description: stripHtml(block).slice(0, 600),
        publishedAt: dates[0] || '',
        deadline: dates.length > 1 ? dates[dates.length - 1] : '',
        category: 'soe',
      })
    }
    if (peaItems.length) return peaItems
  }

  // 3. DOE-style .rst-newsandhot-post cards
  const postBlocks = [...text.matchAll(/<div\b[^>]*class=["'][^"']*\brst-newsandhot-post\b[^"']*["'][^>]*>([\s\S]*?)(?=<div\b[^>]*class=["'][^"']*\brst-newsandhot-post\b|<div\b[^>]*class=["'][^"']*\bdoe-pagination\b|<\/div>\s*<\/div>\s*<\/div>\s*<!--|$)/gi)]
    .map((match) => match[1])
  const scopedHtml = postBlocks.length ? postBlocks.join('\n') : text
  const trustScopedList = postBlocks.length > 0
  const links = [...scopedHtml.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
  const seen = new Set()

  return links.map(parseHtmlAnchor).filter((item) => {
    const key = `${item.title}|${item.link}`
    if (!item.link || seen.has(key)) return false
    if (isExcludedNonJobAnnouncement({ title: item.title, href: item.link })) return false
    if (!trustScopedList && !isLikelyJobAnnouncement({ title: item.title, href: item.link })) return false
    seen.add(key)
    return true
  })
}

function parseRssItems(xml = '') {
  const text = String(xml)
  const rssItems = [...text.matchAll(/<item\b[\s\S]*?<\/item>/gi)].map((match) => match[0])
  const items = rssItems.length
    ? rssItems.map((item) => ({
        title: getXmlTagValue(item, 'title'),
        link: getXmlTagValue(item, 'link'),
        guid: getXmlTagValue(item, 'guid'),
        description: getXmlTagValue(item, 'description'),
        publishedAt: getXmlTagValue(item, 'pubDate'),
        category: getXmlTagValue(item, 'category'),
      }))
    : [...text.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)].map((match) => {
        const entry = match[0]
        return {
          title: getXmlTagValue(entry, 'title'),
          link: getXmlAttributeValue(entry, 'link', 'href') || getXmlTagValue(entry, 'link'),
          guid: getXmlTagValue(entry, 'id'),
          description: getXmlTagValue(entry, 'summary') || getXmlTagValue(entry, 'content'),
          publishedAt: getXmlTagValue(entry, 'updated') || getXmlTagValue(entry, 'published'),
          category: getXmlAttributeValue(entry, 'category', 'term') || getXmlTagValue(entry, 'category'),
        }
      })

  return items.filter((it) => !isExcludedNonJobAnnouncement({ title: `${it.title} ${it.category || ''}`, href: it.link }))
}

function mapRssJob(row, source) {
  const organization = cleanAgencyDisplayName(source.organization || source.name)
  const title = formatHiringAgencyHeading(row.title || `${organization} ประกาศรับสมัครงาน`, organization)
  const description = stripHtml(row.description || '')
  const officialUrl = resolveUrl(row.link, source.baseUrl) || source.baseUrl
  const posted = normalizeDate(row.publishedAt)
  const reliability = getReliability(source.officialApi || source.baseUrl)
  const recordSeed = row.guid || row.link || `${title}|${posted || ''}`
  const category = inferJobCategory(
    { title, department: organization, ministry: source.ministry, officialUrl, category: row.category },
    source,
  )
  const logoUrl = resolveCuratedAgencyLogo(
    { title, department: organization, ministry: source.ministry, officialUrl },
    source,
  )
  const job = {
    title,
    organization,
    department: organization,
    ministry: normalizeWhitespace(source.ministry || organization),
    category,
    region: 'national',
    location: 'ไม่ระบุ',
    province: 'ไม่ระบุ',
    salary: null,
    positions: 1,
    deadline: null,
    publishDate: posted,
    posted,
    qualification: '',
    requirements: description,
    contactInformation: '',
    education: null,
    type: 'ไม่ระบุ',
    employmentType: 'ไม่ระบุ',
    source: organization || cleanAgencyDisplayName(source.name),
    url: officialUrl,
    officialUrl,
    applyUrl: officialUrl,
    pdfAttachments: isPdfLikeDocumentUrl(officialUrl) ? [officialUrl] : [],
    logoUrl,
    downloadedFiles: [],
    sourceRank: SOURCE_PRIORITY.rss_feed,
    sourceReliability: reliability.label,
    sourceEndpoint: source.officialApi || source.baseUrl,
    sourceRecordId: sha256(recordSeed).slice(0, 16),
    rawPayload: row,
    tags: normalizeTags([source.name, organization, row.category].filter(Boolean)),
    hot: false,
  }
  job.contentHash = generateJobHash(job)
  return job
}

function mapHtmlJob(row, source) {
  const organization = cleanAgencyDisplayName(source.organization || source.name)
  const title = formatHiringAgencyHeading(row.title || `${organization} ประกาศรับสมัครงาน`, organization)
  const description = stripHtml(row.description || title)
  const officialUrl = resolveUrl(row.link, source.officialApi || source.baseUrl) || source.baseUrl
  const extractedDates = extractThaiDatesFromText(title)
  const posted = normalizeDate(row.publishedAt || row.posted) || extractedDates[0] || null
  const inferredDeadline = normalizeDate(row.deadline) || (extractedDates.length >= 2 ? extractedDates[extractedDates.length - 1] : null)
  const reliability = getReliability(source.officialApi || source.baseUrl)
  const recordSeed = row.id || row.link || `${title}|${posted || ''}`
  const pdfAttachments = isPdfLikeDocumentUrl(officialUrl) ? [officialUrl] : []
  const category = inferJobCategory(
    { title, department: organization, ministry: source.ministry, officialUrl, category: row.category },
    source,
  )
  const logoUrl = resolveCuratedAgencyLogo(
    { title, department: organization, ministry: source.ministry, officialUrl },
    source,
  )
  const job = {
    title,
    organization,
    department: organization,
    ministry: normalizeWhitespace(source.ministry || organization),
    category,
    region: 'national',
    location: 'ไม่ระบุ',
    province: 'ไม่ระบุ',
    salary: null,
    positions: 1,
    deadline: inferredDeadline,
    applyStartDate: extractedDates.length >= 2 ? extractedDates[0] : null,
    publishDate: posted,
    posted,
    qualification: '',
    requirements: description,
    contactInformation: '',
    education: null,
    type: 'ไม่ระบุ',
    employmentType: 'ไม่ระบุ',
    source: organization || cleanAgencyDisplayName(source.name),
    url: officialUrl,
    officialUrl,
    applyUrl: officialUrl,
    pdfAttachments,
    logoUrl,
    downloadedFiles: [],
    sourceRank: SOURCE_PRIORITY.html_page,
    sourceReliability: reliability.label,
    sourceEndpoint: source.officialApi || source.baseUrl,
    sourceRecordId: sha256(recordSeed).slice(0, 16),
    rawPayload: row,
    tags: normalizeTags([source.name, organization, row.category].filter(Boolean)),
    hot: false,
  }
  job.contentHash = generateJobHash(job)
  return job
}

function mapStandardJsonJob(row, source) {
  const organization = normalizeWhitespace(getFirstValue(row, ['organization', 'department', 'agency', 'office'], source.organization || source.name))
  const title = normalizeWhitespace(getFirstValue(row, ['title', 'position', 'name'], `${organization} รับสมัครงานราชการ`))
  const address = normalizeWhitespace(getFirstValue(row, ['address', 'location', 'province'], ''))
  const province = inferProvince(address)
  const officialUrl = normalizeUrl(getFirstValue(row, ['officialUrl', 'url', 'link', 'applyUrl'], source.baseUrl)) || source.baseUrl
  const posted = normalizeDate(getFirstValue(row, ['posted', 'publishDate', 'createdAt', 'created_at', 'date']))
  const deadline = normalizeDate(getFirstValue(row, ['deadline', 'applicationEnd', 'closeDate', 'closedAt', 'endDate']))
  const employmentType = normalizeWhitespace(getFirstValue(row, ['employmentType', 'type', 'jobType'], 'ไม่ระบุ'))
  const reliability = getReliability(source.officialApi || source.baseUrl)
  const rawPositions = getFirstValue(row, ['positions', 'positionAmount', 'vacancy', 'vacancies'], 1)
  const category = inferJobCategory(
    { title, department: organization, ministry: getFirstValue(row, ['ministry', 'parentAgency'], organization), officialUrl, category: getFirstValue(row, ['category'], '') },
    source,
  )
  const logoUrl = resolveCuratedAgencyLogo(
    { title, department: organization, ministry: getFirstValue(row, ['ministry', 'parentAgency'], organization), officialUrl, logoUrl: getFirstValue(row, ['logoUrl', 'logo_url', 'seal'], '') },
    source,
  )
  const job = {
    title,
    organization,
    department: organization,
    ministry: normalizeWhitespace(getFirstValue(row, ['ministry', 'parentAgency'], organization)),
    category,
    region: inferRegion(province),
    location: province === 'ไม่ระบุ' ? address || 'ไม่ระบุ' : province,
    province,
    salary: normalizeWhitespace(getFirstValue(row, ['salary', 'salaryText'], '')) || null,
    positions: Number(rawPositions) || 1,
    deadline,
    publishDate: posted,
    posted,
    qualification: normalizeWhitespace(getFirstValue(row, ['qualification', 'education'], '')),
    requirements: normalizeWhitespace(getFirstValue(row, ['requirements', 'description', 'detail'], '')),
    contactInformation: normalizeWhitespace(getFirstValue(row, ['contactInformation', 'contact', 'address'], '')),
    education: normalizeWhitespace(getFirstValue(row, ['education'], '')) || null,
    type: employmentType,
    employmentType,
    source: source.name,
    url: officialUrl,
    officialUrl,
    applyUrl: normalizeUrl(getFirstValue(row, ['applyUrl', 'apply_url'], officialUrl)) || officialUrl,
    pdfAttachments: normalizeTags(getFirstValue(row, ['pdfAttachments', 'attachments', 'files'], [])),
    logoUrl,
    downloadedFiles: [],
    sourceRank: SOURCE_PRIORITY.structured_json,
    sourceReliability: reliability.label,
    sourceEndpoint: source.officialApi || source.baseUrl,
    sourceRecordId: String(getFirstValue(row, ['id', 'sourceRecordId', 'source_record_id', 'code'], sha256(JSON.stringify(row)).slice(0, 16))),
    rawPayload: row,
    tags: normalizeTags(getFirstValue(row, ['tags'], [source.name, organization, employmentType])),
    hot: Number(rawPositions) >= 20,
  }
  job.contentHash = generateJobHash(job)
  return job
}

const SOURCE_PARSERS = {
  ocsc_api: {
    accept: 'application/json',
    responseType: 'json',
    priorityType: 'official_api',
    getRows: (payload) => (Array.isArray(payload) ? payload : payload.jobs || payload.data || []),
    mapRow: mapOcscJob,
  },
  standard_json_jobs: {
    accept: 'application/json',
    responseType: 'json',
    priorityType: 'structured_json',
    getRows: (payload) => {
      if (Array.isArray(payload)) return payload
      return payload.jobs || payload.items || payload.data || payload.results || []
    },
    mapRow: mapStandardJsonJob,
  },
  rss_jobs: {
    accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
    responseType: 'text',
    priorityType: 'rss_feed',
    getRows: parseRssItems,
    mapRow: mapRssJob,
  },
  html_job_list: {
    accept: 'text/html, application/xhtml+xml',
    responseType: 'text',
    priorityType: 'html_page',
    getRows: parseHtmlJobItems,
    mapRow: mapHtmlJob,
  },
  wp_json_jobs: {
    accept: 'application/json',
    responseType: 'json',
    priorityType: 'structured_json',
    getRows: (payload) => {
      const arr = Array.isArray(payload) ? payload : []
      return arr
        .map((post) => ({
          id: String(post.id || ''),
          title: stripHtml(post.title?.rendered || ''),
          link: post.link || post.guid?.rendered || '',
          description: stripHtml(post.excerpt?.rendered || post.content?.rendered || '').slice(0, 800),
          publishedAt: post.date || '',
        }))
        .filter((it) => isLikelyJobAnnouncement({ title: it.title, href: it.link }))
    },
    mapRow: mapHtmlJob,
  },
}

function getSourceParser(source) {
  return SOURCE_PARSERS[source.parser || 'ocsc_api']
}

function buildResponseSchema(sample) {
  if (Array.isArray(sample)) {
    return {
      type: 'array',
      itemKeys: sample[0] ? Object.keys(sample[0]).sort() : [],
    }
  }
  return {
    type: typeof sample,
    keys: sample && typeof sample === 'object' ? Object.keys(sample).sort() : [],
  }
}

async function fetchText(url, options = {}) {
  const response = await fetch(url, {
    redirect: 'manual',
    headers: {
      accept: options.accept || '*/*',
      'user-agent': 'Mozilla/5.0 HaNganRatchakanBot/1.0 (+https://xn--12clj3d7bc4c0cbcc.com)',
    },
    signal: AbortSignal.timeout(options.timeoutMs || 8000),
  })
  const text = await response.text()
  return {
    ok: response.ok,
    status: response.status,
    contentType: response.headers.get('content-type') || '',
    location: response.headers.get('location') || null,
    text,
  }
}

async function discoverSource(source) {
  const parser = getSourceParser(source)
  // Fast path: when officialApi is already verified and configured, skip slow probing of 8 unused paths
  if (source.officialApi) {
    return {
      source,
      checks: [],
      endpoint: source.officialApi,
      priorityType: parser ? parser.priorityType : null,
      hiddenEndpoints: [],
    }
  }

  const checks = []
  const base = source.baseUrl.replace(/\/$/, '')
  const candidatePaths = ['/api', '/api/v1', '/graphql', '/feed', '/rss', '/wp-json']

  for (const path of ['/robots.txt', '/sitemap.xml', ...candidatePaths]) {
    const url = `${base}${path}`
    try {
      const result = await fetchText(url)
      checks.push({ url, status: result.status, contentType: result.contentType, location: result.location })
    } catch (error) {
      checks.push({ url, error: error.message })
    }
  }

  let hiddenEndpoints
  try {
    const home = await fetchText(base, { accept: 'text/html' })
    hiddenEndpoints = [
      ...home.text.matchAll(/https:\/\/[^\s'"<>]+\/jobapi[^\s'"<>]*/g),
      ...home.text.matchAll(/BASE_API_URL\s*=\s*'([^']+)'/g),
    ].map((match) => match[1] || match[0])
  } catch {
    hiddenEndpoints = []
  }

  const endpoint = hiddenEndpoints.find((url) => url.includes('/jobapi/')) || null
  return {
    source,
    checks,
    endpoint,
    priorityType: endpoint && parser ? parser.priorityType : null,
    hiddenEndpoints: [...new Set(hiddenEndpoints)],
  }
}

async function ensureIntelligenceSchema(pool) {
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS organization TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS province TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS employment_type TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS qualification TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS contact_information TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS official_url TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS pdf_attachments TEXT[]`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS source_rank INTEGER`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS source_reliability TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS source_endpoint TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS source_record_id TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS content_hash TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS raw_payload JSONB`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS logo_url TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS downloaded_files TEXT[]`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW()`)
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_jobs_content_hash ON jobs(content_hash)`)
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_jobs_source_record ON jobs(source, source_record_id)`)
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_unique_content_hash ON jobs(content_hash) WHERE content_hash IS NOT NULL`)
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_unique_source_record ON jobs(source, source_record_id) WHERE source_record_id IS NOT NULL`)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS job_source_endpoints (
      id SERIAL PRIMARY KEY,
      source_name TEXT NOT NULL,
      base_url TEXT NOT NULL,
      endpoint_url TEXT NOT NULL UNIQUE,
      priority_type TEXT NOT NULL,
      priority_rank INTEGER NOT NULL,
      authentication_method TEXT NOT NULL DEFAULT 'none',
      response_schema JSONB,
      reliability_score INTEGER NOT NULL DEFAULT 50,
      reliability_label TEXT NOT NULL DEFAULT 'unknown',
      active BOOLEAN NOT NULL DEFAULT TRUE,
      last_checked_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS job_ingest_runs (
      id SERIAL PRIMARY KEY,
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      finished_at TIMESTAMPTZ,
      status TEXT NOT NULL DEFAULT 'running',
      source_name TEXT,
      endpoint_url TEXT,
      discovered_count INTEGER NOT NULL DEFAULT 0,
      inserted_count INTEGER NOT NULL DEFAULT 0,
      updated_count INTEGER NOT NULL DEFAULT 0,
      duplicate_count INTEGER NOT NULL DEFAULT 0,
      failed_count INTEGER NOT NULL DEFAULT 0,
      summary JSONB
    )
  `)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS job_ingest_failures (
      id SERIAL PRIMARY KEY,
      run_id INTEGER REFERENCES job_ingest_runs(id) ON DELETE SET NULL,
      source_name TEXT,
      url TEXT,
      parser_stage TEXT,
      error_message TEXT,
      raw_html TEXT,
      screenshot_path TEXT,
      payload JSONB,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `)
}

async function saveEndpoint(pool, source, endpointUrl, priorityType, responseSchema) {
  const reliability = getReliability(endpointUrl)
  await pool.query(
    `INSERT INTO job_source_endpoints
      (source_name, base_url, endpoint_url, priority_type, priority_rank, authentication_method, response_schema, reliability_score, reliability_label, last_checked_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
     ON CONFLICT (endpoint_url)
     DO UPDATE SET response_schema = EXCLUDED.response_schema,
                   reliability_score = EXCLUDED.reliability_score,
                   reliability_label = EXCLUDED.reliability_label,
                   last_checked_at = NOW(),
                   updated_at = NOW()`,
    [source.name, source.baseUrl, endpointUrl, priorityType, SOURCE_PRIORITY[priorityType], 'none', responseSchema, reliability.score, reliability.label],
  )
}

async function upsertJob(pool, job) {
  const exactDuplicate = await pool.query(
    `SELECT id, title, department, posted, content_hash
     FROM jobs
     WHERE content_hash = $1
        OR (source = $2 AND source_record_id = $3)
     ORDER BY id DESC
     LIMIT 1`,
    [job.contentHash, job.source, job.sourceRecordId],
  )
  const fuzzyDuplicate = exactDuplicate.rows.length ? { rows: [] } : await pool.query(
    `SELECT id, title, department, posted, content_hash
     FROM jobs
     WHERE department = $1
       AND posted IS NOT DISTINCT FROM $2
     ORDER BY id DESC
     LIMIT 25`,
    [job.department, job.posted],
  )
  const matched = exactDuplicate.rows[0] || fuzzyDuplicate.rows.find((row) => (
    row.content_hash === job.contentHash
    || titleSimilarity(row.title, job.title) >= 0.72
  ))

  const values = [
    job.title,
    job.department,
    job.ministry,
    job.category,
    job.region,
    job.location,
    job.salary,
    job.positions,
    job.deadline,
    job.posted,
    job.requirements,
    job.education,
    job.type,
    job.source,
    job.url,
    job.applyUrl,
    job.tags,
    job.hot,
    job.organization,
    job.province,
    job.employmentType,
    job.qualification,
    job.contactInformation,
    job.officialUrl,
    job.pdfAttachments,
    job.sourceRank,
    job.sourceReliability,
    job.sourceEndpoint,
    job.sourceRecordId,
    job.contentHash,
    job.rawPayload,
    job.logoUrl || null,
    job.downloadedFiles || [],
  ]

  if (matched) {
    // Guard against unique constraint collisions when another row already owns content_hash or (source, source_record_id)
    const hashOwner = await pool.query(
      `SELECT id FROM jobs WHERE content_hash = $1 AND id <> $2 LIMIT 1`,
      [job.contentHash, matched.id],
    )
    const safeContentHash = hashOwner.rows.length ? matched.content_hash : job.contentHash
    const recOwner = await pool.query(
      `SELECT id FROM jobs WHERE source = $1 AND source_record_id = $2 AND id <> $3 LIMIT 1`,
      [job.source, job.sourceRecordId, matched.id],
    )
    const safeValues = [...values]
    safeValues[29] = safeContentHash
    if (recOwner.rows.length) {
      // Keep matched row's existing source/record key when another row owns the incoming pair
      await pool.query(
        `UPDATE jobs
         SET title = $1, department = $2, ministry = $3, category = $4, region = $5, location = $6,
             salary = $7, positions = $8, deadline = $9, posted = $10, requirements = $11,
             education = $12, type = $13, url = $14, apply_url = $15, tags = $16,
             hot = $17, organization = $18, province = $19, employment_type = $20,
             qualification = $21, contact_information = $22, official_url = $23,
             pdf_attachments = $24, source_rank = $25, source_reliability = $26,
             source_endpoint = $27, content_hash = $28,
             raw_payload = $29, logo_url = COALESCE($30, logo_url), downloaded_files = $31,
             updated_at = NOW()
         WHERE id = $32`,
        [
          job.title, job.department, job.ministry, job.category, job.region, job.location,
          job.salary, job.positions, job.deadline, job.posted, job.requirements,
          job.education, job.type, job.url, job.applyUrl, job.tags,
          job.hot, job.organization, job.province, job.employmentType,
          job.qualification, job.contactInformation, job.officialUrl,
          job.pdfAttachments, job.sourceRank, job.sourceReliability,
          job.sourceEndpoint, safeContentHash,
          job.rawPayload, job.logoUrl || null, job.downloadedFiles || [],
          matched.id,
        ],
      )
      return { action: 'updated', id: matched.id }
    }

    await pool.query(
      `UPDATE jobs
       SET title = $1, department = $2, ministry = $3, category = $4, region = $5, location = $6,
           salary = $7, positions = $8, deadline = $9, posted = $10, requirements = $11,
           education = $12, type = $13, source = $14, url = $15, apply_url = $16, tags = $17,
           hot = $18, organization = $19, province = $20, employment_type = $21,
           qualification = $22, contact_information = $23, official_url = $24,
           pdf_attachments = $25, source_rank = $26, source_reliability = $27,
           source_endpoint = $28, source_record_id = $29, content_hash = $30,
           raw_payload = $31, logo_url = COALESCE($32, logo_url), downloaded_files = $33,
           updated_at = NOW()
       WHERE id = $34`,
      [...safeValues, matched.id],
    )
    return { action: 'updated', id: matched.id }
  }

  try {
    const inserted = await pool.query(
      `INSERT INTO jobs
        (title, department, ministry, category, region, location, salary, positions, deadline, posted,
         requirements, education, type, source, url, apply_url, tags, hot, organization, province,
         employment_type, qualification, contact_information, official_url, pdf_attachments,
         source_rank, source_reliability, source_endpoint, source_record_id, content_hash, raw_payload,
         logo_url, downloaded_files)
       VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
         $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
         $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31,
         $32, $33)
       RETURNING id`,
      values,
    )
    return { action: 'inserted', id: inserted.rows[0].id }
  } catch (err) {
    if (err && err.code === '23505') {
      const existing = await pool.query(
        `SELECT id FROM jobs WHERE content_hash = $1 OR (source = $2 AND source_record_id = $3) LIMIT 1`,
        [job.contentHash, job.source, job.sourceRecordId],
      )
      return { action: 'updated', id: existing.rows[0]?.id || null }
    }
    throw err
  }
}

async function saveDownloadedSourceSnapshot({
  source,
  responseText,
  parser,
  downloadsDir = path.resolve(__dirname, 'downloads', 'sources'),
  now = new Date(),
  fsApi = fs,
} = {}) {
  const dateFolder = now.toISOString().slice(0, 10)
  const ext = parser.responseType === 'json' ? 'json' : parser.priorityType === 'rss_feed' ? 'xml' : 'html'
  const dir = path.join(downloadsDir, dateFolder)
  await fsApi.mkdir(dir, { recursive: true })
  const filename = `${sanitizeArtifactPart(source.name)}.${ext}`
  const filePath = path.join(dir, filename)
  await fsApi.writeFile(filePath, responseText, 'utf8')
  return filePath
}

async function ingestSource({
  pool,
  source,
  dryRun = false,
  downloadAssets = !dryRun,
  artifactsDir,
  downloadsDir,
  logoCache = new Map(),
  captureFailureArtifact = createParserFailureArtifact,
}) {
  const parser = getSourceParser(source)
  if (!parser) throw new Error(`Unsupported source parser "${source.parser}" for ${source.name}`)

  const discovery = await discoverSource(source)
  if (!discovery.endpoint) {
    const error = new Error(`No supported API/RSS/JSON endpoint found for ${source.name}`)
    if (pool && !dryRun) {
      await ensureIntelligenceSchema(pool)
      const artifact = await captureFailureArtifact({
        sourceName: source.name,
        url: source.baseUrl,
        parserStage: 'discovery',
        errorMessage: error.message,
        payload: { discovery },
        artifactsDir,
      })
      await pool.query(
        `INSERT INTO job_ingest_failures (source_name, url, parser_stage, error_message, screenshot_path, payload)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [source.name, source.baseUrl, 'discovery', error.message, artifact.screenshotPath, { discovery, artifact: artifact.metadata }],
      )
    }
    throw error
  }

  let response
  let responseText = ''
  let payload
  try {
    response = await fetch(discovery.endpoint, {
      headers: {
        accept: parser.accept,
        'user-agent': 'Mozilla/5.0 HaNganRatchakanBot/1.0 (+https://xn--12clj3d7bc4c0cbcc.com)',
      },
      signal: AbortSignal.timeout(20000),
    })
    responseText = await response.text()
    if (!response.ok) throw new Error(`API request failed ${response.status} for ${discovery.endpoint}`)
    payload = parser.responseType === 'json' ? JSON.parse(responseText) : responseText
  } catch (error) {
    error.rawHtml = responseText
    if (pool && !dryRun) {
      await ensureIntelligenceSchema(pool)
      const artifact = await captureFailureArtifact({
        sourceName: source.name,
        url: discovery.endpoint,
        parserStage: 'fetch',
        errorMessage: error.message,
        rawHtml: error.rawHtml || '',
        payload: { discovery },
        artifactsDir,
      })
      await pool.query(
        `INSERT INTO job_ingest_failures (source_name, url, parser_stage, error_message, raw_html, screenshot_path, payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [source.name, discovery.endpoint, 'fetch', error.message, error.rawHtml || null, artifact.screenshotPath, { discovery, artifact: artifact.metadata }],
      )
    }
    throw error
  }
  const rows = parser.getRows(payload)
  const schema = buildResponseSchema(payload)
  const jobs = rows.map((row) => parser.mapRow(row, source))
  let downloadedSnapshotPath = null

  if (!dryRun && downloadAssets) {
    try {
      downloadedSnapshotPath = await saveDownloadedSourceSnapshot({
        source,
        responseText,
        parser,
        downloadsDir,
      })
    } catch {
      downloadedSnapshotPath = null
    }

    for (const job of jobs) {
      job.logoUrl = await resolveAndDownloadAgencyLogo(job, source, {
        downloadLogos: true,
        cache: logoCache,
      })
      if (downloadedSnapshotPath) {
        job.downloadedFiles = [downloadedSnapshotPath]
      }
    }
  }

  const summary = {
    source: source.name,
    endpoint: discovery.endpoint,
    priorityType: discovery.priorityType,
    authenticationMethod: 'none',
    responseSchema: schema,
    discovered: jobs.length,
    inserted: 0,
    updated: 0,
    duplicates: 0,
    failed: 0,
    downloadedSnapshotPath,
    sampleJobs: jobs.slice(0, 5).map((job) => ({
      title: job.title,
      organization: job.organization,
      province: job.province,
      salary: job.salary,
      employmentType: job.employmentType,
      deadline: job.deadline,
      officialUrl: job.officialUrl,
      pdfAttachments: job.pdfAttachments,
      logoUrl: job.logoUrl,
      contentHash: job.contentHash,
    })),
  }

  if (dryRun || !pool) return summary

  await ensureIntelligenceSchema(pool)
  const run = await pool.query(
    `INSERT INTO job_ingest_runs (source_name, endpoint_url) VALUES ($1, $2) RETURNING id`,
    [source.name, discovery.endpoint],
  )
  const runId = run.rows[0].id

  try {
    await saveEndpoint(pool, source, discovery.endpoint, discovery.priorityType, schema)
    for (const job of jobs) {
      const result = await upsertJob(pool, job)
      if (result.action === 'inserted') summary.inserted += 1
      if (result.action === 'updated') {
        summary.updated += 1
        summary.duplicates += 1
      }
    }
    await pool.query(
      `UPDATE job_ingest_runs
       SET finished_at = NOW(), status = 'success', discovered_count = $1, inserted_count = $2,
           updated_count = $3, duplicate_count = $4, failed_count = $5, summary = $6
       WHERE id = $7`,
      [summary.discovered, summary.inserted, summary.updated, summary.duplicates, summary.failed, summary, runId],
    )
    return summary
  } catch (error) {
    summary.failed += 1
    const artifact = await captureFailureArtifact({
      sourceName: source.name,
      url: discovery.endpoint,
      parserStage: 'ingest',
      errorMessage: error.message,
      rawHtml: error.rawHtml || '',
      payload: { discovery },
      artifactsDir,
    })
    await pool.query(
      `INSERT INTO job_ingest_failures (run_id, source_name, url, parser_stage, error_message, raw_html, screenshot_path, payload)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [runId, source.name, discovery.endpoint, 'ingest', error.message, error.rawHtml || null, artifact.screenshotPath, { discovery, artifact: artifact.metadata }],
    )
    await pool.query(
      `UPDATE job_ingest_runs SET finished_at = NOW(), status = 'failed', failed_count = $1, summary = $2 WHERE id = $3`,
      [summary.failed, summary, runId],
    )
    throw error
  }
}

async function runIntelligenceAgent({
  pool,
  dryRun = false,
  downloadAssets = !dryRun,
  continueOnError = false,
  sources = DEFAULT_SOURCES,
} = {}) {
  const results = []
  const logoCache = new Map()
  for (const source of sources) {
    try {
      results.push(await ingestSource({ pool, source, dryRun, downloadAssets, logoCache }))
    } catch (error) {
      if (!continueOnError) throw error
      results.push({
        source: source.name,
        endpoint: source.officialApi || source.baseUrl,
        status: 'failed',
        error: error.message,
        discovered: 0,
        inserted: 0,
        updated: 0,
        duplicates: 0,
        failed: 1,
      })
    }
  }
  return {
    generatedAt: new Date().toISOString(),
    sourcesChecked: results.length,
    results,
  }
}

module.exports = {
  DEFAULT_SOURCES,
  SOURCE_PRIORITY,
  SOURCE_PARSERS,
  buildResponseSchema,
  cleanAgencyDisplayName,
  createParserFailureArtifact,
  discoverSource,
  formatHiringAgencyHeading,
  generateJobHash,
  getReliability,
  getSourceParser,
  ingestSource,
  isOfficialThaiSourceUrl,
  isPlaceholderUrl,
  loadSourcesFromFile,
  mapHtmlJob,
  mapOcscJob,
  mapRssJob,
  mapStandardJsonJob,
  parseHtmlJobItems,
  parseRssItems,
  resolveUrl,
  runIntelligenceAgent,
  titleSimilarity,
  validateSource,
  validateSourceCatalog,
}
