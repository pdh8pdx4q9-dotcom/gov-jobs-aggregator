const fs = require('fs/promises')
const path = require('path')
const crypto = require('crypto')

const PUBLIC_FAIRS_FILE = path.resolve(__dirname, '..', 'public', 'data', 'job-fairs.json')

const DOE_JOB_FAIR_TABLE_URL =
  'https://www.doe.go.th/prd/main/news/param/site/1/cat/10/sub/0/pull/category/view/table-view'
const DOE_PR_NEWS_URL =
  'https://www.doe.go.th/prd/main/news/param/site/1/cat/7/sub/0/pull/category/view/table-list'

const THAI_MONTH_MAP = {
  มกราคม: 1,
  'ม.ค.': 1,
  กุมภาพันธ์: 2,
  'ก.พ.': 2,
  มีนาคม: 3,
  'มี.ค.': 3,
  เมษายน: 4,
  'เม.ย.': 4,
  พฤษภาคม: 5,
  'พ.ค.': 5,
  มิถุนายน: 6,
  'มิ.ย.': 6,
  กรกฎาคม: 7,
  'ก.ค.': 7,
  สิงหาคม: 8,
  'ส.ค.': 8,
  กันยายน: 9,
  'ก.ย.': 9,
  ตุลาคม: 10,
  'ต.ค.': 10,
  พฤศจิกายน: 11,
  'พ.ย.': 11,
  ธันวาคม: 12,
  'ธ.ค.': 12,
}

// Lead-time display policy (days before startDate to start showing popup)
const LEAD_DAYS_MAJOR_OR_BANGKOK = 21
const LEAD_DAYS_PROVINCIAL = 14

function getBangkokDateStr(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return `${map.year}-${map.month}-${map.day}`
}

function normalizeYear(rawYear) {
  let y = Number(rawYear)
  if (!Number.isFinite(y)) return null
  if (y < 100) y += y >= 60 ? 1957 : 2000 // 2-digit BE (e.g. 69 -> 2026, 70 -> 2027)
  else if (y >= 2400) y -= 543 // 4-digit BE -> CE
  return y
}

function toIsoDate(year, month, day) {
  const y = normalizeYear(year)
  const m = Number(month)
  const d = Number(day)
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function stripTags(html = '') {
  return String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

function inferProvince(text = '') {
  if (/กรุงเทพ|กทม|เขตดุสิต|เขตจตุจักร|เขตปทุมวัน|เขตบางนา|ศูนย์การประชุมแห่งชาติสิริกิติ์|ไบเทค|QSNCC|BITEC/i.test(text)) {
    return 'กรุงเทพมหานคร'
  }
  const m = String(text).match(/จังหวัด\s*([ก-๙]+)/)
  if (m && m[1]) return m[1].trim()
  const j = String(text).match(/จ\.\s*([ก-๙]+)/)
  if (j && j[1]) return j[1].trim()
  return 'ทั่วประเทศ'
}

function inferVenue(text = '') {
  const m = String(text).match(/ณ\s+([^|]+?)(?:\s+จังหวัด[ก-๙]+|\s+สอบถาม|\s+โทร\.?|$)/)
  if (m && m[1]) return m[1].trim().slice(0, 140)
  return ''
}

function classifyScale(title = '', venue = '', province = '') {
  const hay = `${title} ${venue} ${province}`
  if (/ศูนย์การประชุมแห่งชาติสิริกิติ์|QSNCC|ไบเทค|BITEC|อิมแพ็ค|IMPACT|มหกรรมงาน|Job\s*Expo|นัดพบแรงงานใหญ่/i.test(hay)) {
    return 'national_major'
  }
  if (province === 'กรุงเทพมหานคร') {
    return 'bangkok_metro'
  }
  return 'provincial'
}

function parseDoeTableHtml(html = '') {
  const tbodies = [...String(html).matchAll(/<tbody[\s\S]*?<\/tbody>/gi)].map((m) => m[0])
  const mainBody = tbodies.find((b) => b.length > 400) || ''
  if (!mainBody) return []

  const rows = [...mainBody.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((m) => m[0])
  const events = []

  for (const rowHtml of rows) {
    const tds = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1])
    if (tds.length < 3) continue

    const dateCol = stripTags(tds[0])
    const rawDesc = stripTags(tds[1])
    const organizer = stripTags(tds[2])
    const rawVenueCol = stripTags(tds[3] || '')

    // Match format: 24-12-2026 เวลา 10:00 น. ถึง 24-12-2026 เวลา 16:30 น.
    const dateMatches = [...dateCol.matchAll(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/g)]
    if (dateMatches.length === 0) continue

    const startDate = toIsoDate(dateMatches[0][3], dateMatches[0][2], dateMatches[0][1])
    const endMatch = dateMatches[1] || dateMatches[0]
    const endDate = toIsoDate(endMatch[3], endMatch[2], endMatch[1])
    if (!startDate || !endDate) continue

    const timeMatches = [...dateCol.matchAll(/(\d{1,2}[:.]\d{2})\s*น\./g)].map((m) => m[1].replace('.', ':'))
    const timeText =
      timeMatches.length >= 2
        ? `${timeMatches[0]} – ${timeMatches[1]} น.`
        : timeMatches[0]
          ? `${timeMatches[0]} น.`
          : '09:00 – 16:00 น.'

    const posterMatch = rowHtml.match(/data-path=["']([^"']+\.(?:png|jpg|jpeg|webp))["']/i)
    const posterUrl = posterMatch ? posterMatch[1].trim() : ''

    const province = inferProvince(`${organizer} ${rawDesc} ${rawVenueCol}`)
    const venue = inferVenue(rawDesc) || inferVenue(rawVenueCol) || province
    const namedTitleMatch = rawDesc.match(/(งานนัดพบแรงงาน[^|.]{4,90}|กิจกรรม[^|.]{4,90}|Job\s*Fair[^|.]{3,90})/i)
    const title = namedTitleMatch
      ? namedTitleMatch[1].trim().slice(0, 110)
      : `งานนัดพบแรงงาน Job Fair (${province})`

    const scale = classifyScale(rawDesc, venue, province)
    const id = 'doe-fair-' + crypto.createHash('sha1').update(`${startDate}:${organizer}:${title}`).digest('hex').slice(0, 10)

    events.push({
      id,
      title,
      summary: rawDesc.slice(0, 280),
      organizer: organizer || 'กรมการจัดหางาน กระทรวงแรงงาน',
      province,
      venue,
      startDate,
      endDate,
      timeText,
      scale,
      posterUrl,
      url: DOE_JOB_FAIR_TABLE_URL,
      sourceName: 'กรมการจัดหางาน กระทรวงแรงงาน (doe.go.th)',
    })
  }

  return events
}

function parseThaiDateFromText(text = '') {
  // e.g. วันที่ 15 มกราคม 2570 or 15 - 16 ม.ค. 2570
  const rangeRegex = /(\d{1,2})(?:\s*(?:[-–]|ถึง)\s*(\d{1,2}))?\s*(มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม|ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)\s*(?:พ\.ศ\.\s*)?(\d{2,4})/
  const m = String(text).match(rangeRegex)
  if (!m) return null
  const d1 = Number(m[1])
  const d2 = m[2] ? Number(m[2]) : d1
  const month = THAI_MONTH_MAP[m[3]]
  const year = normalizeYear(m[4])
  if (!month || !year) return null
  return {
    startDate: toIsoDate(year, month, d1),
    endDate: toIsoDate(year, month, d2),
  }
}

function parseDoePrNewsHtml(html = '') {
  const links = [
    ...String(html).matchAll(
      /href=["']([^"']*\/news\/param\/[^"']*object_id\/\d+[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi,
    ),
  ]
  const events = []
  for (const m of links) {
    const url = m[1].startsWith('http') ? m[1] : `https://www.doe.go.th${m[1]}`
    const title = stripTags(m[2])
    if (!/นัดพบแรงงาน|job\s*fair|มหกรรมงาน|มหกรรมอาชีพ|career\s*expo/i.test(title)) continue
    const dates = parseThaiDateFromText(title)
    if (!dates?.startDate || !dates?.endDate) continue
    const province = inferProvince(title)
    const venue = inferVenue(title) || province
    const scale = classifyScale(title, venue, province)
    const id = 'doe-pr-' + crypto.createHash('sha1').update(url).digest('hex').slice(0, 10)
    events.push({
      id,
      title: title.slice(0, 120),
      summary: title,
      organizer: 'กรมการจัดหางาน กระทรวงแรงงาน',
      province,
      venue,
      startDate: dates.startDate,
      endDate: dates.endDate,
      timeText: 'ตามกำหนดการของหน่วยงาน',
      scale,
      posterUrl: '',
      url,
      sourceName: 'ข่าวประชาสัมพันธ์ กรมการจัดหางาน',
    })
  }
  return events
}

function daysBetweenIso(fromIso, toIso) {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime()
  const b = new Date(`${toIso}T00:00:00Z`).getTime()
  return Math.round((b - a) / 86400000)
}

function computePriorityScore(fair, daysUntilStart) {
  const scaleBase =
    fair.scale === 'national_major' ? 100 : fair.scale === 'bangkok_metro' ? 80 : 55
  const urgencyBonus =
    daysUntilStart <= 0 ? 25 : daysUntilStart <= 7 ? 15 : daysUntilStart <= 14 ? 8 : 0
  return scaleBase + urgencyBonus
}

function selectActiveJobFairs(allFairs = [], now = new Date()) {
  const todayStr = getBangkokDateStr(now)
  const seen = new Set()
  const eligible = []

  for (const fair of allFairs) {
    if (!fair?.id || !fair.startDate || !fair.endDate) continue
    if (seen.has(fair.id)) continue
    seen.add(fair.id)

    // Truth-first rule 1: NEVER show an event whose endDate has already passed
    if (fair.endDate < todayStr) continue

    const daysUntilStart = daysBetweenIso(todayStr, fair.startDate)
    const maxLeadDays =
      fair.scale === 'national_major' || fair.province === 'กรุงเทพมหานคร'
        ? LEAD_DAYS_MAJOR_OR_BANGKOK
        : LEAD_DAYS_PROVINCIAL

    // Truth-first rule 2: Show only within the optimal pre-event lead window (21d major/BKK, 14d provincial)
    if (daysUntilStart > maxLeadDays) continue

    const priorityScore = computePriorityScore(fair, daysUntilStart)
    eligible.push({
      ...fair,
      daysUntilStart,
      isHappeningNow: fair.startDate <= todayStr && fair.endDate >= todayStr,
      priorityScore,
    })
  }

  // Rule 3: Sort by priorityScore DESC (bigger event overrides smaller event), then soonest startDate ASC
  eligible.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore
    return String(a.startDate).localeCompare(String(b.startDate))
  })

  return {
    todayStr,
    activePopupFair: eligible[0] || null,
    upcomingFairs: eligible.slice(0, 8),
  }
}

async function syncDailyJobFairs({ now = new Date(), fetchImpl = globalThis.fetch } = {}) {
  const collected = []

  if (typeof fetchImpl === 'function') {
    const targets = [
      { url: DOE_JOB_FAIR_TABLE_URL, parser: parseDoeTableHtml },
      { url: DOE_PR_NEWS_URL, parser: parseDoePrNewsHtml },
    ]

    for (const target of targets) {
      try {
        const res = await fetchImpl(target.url, {
          headers: {
            'user-agent': 'Mozilla/5.0 HaNganRatchakanJobFairBot/1.0 (+https://xn--12clj3d7bc4c0cbcc.com)',
          },
          signal: AbortSignal.timeout(12000),
        })
        if (!res.ok) continue
        const html = await res.text()
        collected.push(...target.parser(html))
      } catch {
        // non-fatal network timeout on single source
      }
    }
  }

  const selection = selectActiveJobFairs(collected, now)

  const payload = {
    generatedAt: now.toISOString(),
    checkedDate: selection.todayStr,
    truthFirst: true,
    displayPolicy: {
      majorOrBangkokLeadDays: LEAD_DAYS_MAJOR_OR_BANGKOK,
      provincialLeadDays: LEAD_DAYS_PROVINCIAL,
      overrideRule: 'higher_scale_event_takes_priority',
      hideImmediatelyAfterEndDate: true,
      hideWhenNoneFound: true,
    },
    totalScrapedRecords: collected.length,
    activePopupFair: selection.activePopupFair,
    upcomingFairs: selection.upcomingFairs,
  }

  await fs.mkdir(path.dirname(PUBLIC_FAIRS_FILE), { recursive: true })
  await fs.writeFile(PUBLIC_FAIRS_FILE, JSON.stringify(payload, null, 2), 'utf8')

  return payload
}

module.exports = {
  LEAD_DAYS_MAJOR_OR_BANGKOK,
  LEAD_DAYS_PROVINCIAL,
  parseDoePrNewsHtml,
  parseDoeTableHtml,
  selectActiveJobFairs,
  syncDailyJobFairs,
}
