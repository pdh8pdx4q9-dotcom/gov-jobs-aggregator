const fs = require('fs/promises')
const path = require('path')

const DATA_DIR = path.resolve(__dirname, 'data')
const PUBLIC_DATA_DIR = path.resolve(__dirname, '..', 'public', 'data')
const HISTORY_FILE = path.join(DATA_DIR, 'facebook-recap-history.json')
const LATEST_PUBLIC_FILE = path.join(PUBLIC_DATA_DIR, 'facebook-recap-latest.json')

const SITE_PUBLIC_URL = 'https://www.หางานราชการ.com'
const GRAPH_API_VERSION = 'v20.0'

const CATEGORY_ORDER = [
  { id: 'central', label: '🏛️ ราชการส่วนกลาง' },
  { id: 'local', label: '🏘️ ท้องถิ่น / อบต. / เทศบาล / กทม.' },
  { id: 'soe', label: '⚡ รัฐวิสาหกิจ' },
  { id: 'hospital', label: '🏥 โรงพยาบาล / สาธารณสุข' },
  { id: 'police', label: '👮 ตำรวจ / ทหาร' },
  { id: 'edu', label: '🎓 สถาบันการศึกษา' },
  { id: 'judge', label: '⚖️ ฝ่ายตุลาการ / อัยการ' },
]

function formatThaiDateLabel(date = new Date()) {
  try {
    return new Date(date).toLocaleDateString('th-TH', {
      timeZone: 'Asia/Bangkok',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return new Date(date).toISOString().slice(0, 10)
  }
}

function getBangkokDateKey(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return formatter.format(new Date(date))
}

function cleanLine(value = '') {
  return String(value || '')
    .replace(/\s*\((?:WEB|PORT|FB|IG|TT|DIR)\d+\)\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function formatDeadlineBadge(deadline) {
  if (!deadline) return 'เช็คในประกาศ'
  const d = new Date(deadline)
  if (Number.isNaN(d.getTime())) return 'เช็คในประกาศ'
  return `หมดเขต ${d.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  })}`
}

function isOpenOrRecentExam(job, now = new Date()) {
  if (!job) return false
  if (job.is_archived) return false
  if (!job.deadline) return true
  const d = new Date(job.deadline)
  if (Number.isNaN(d.getTime())) return true
  const todayIso = getBangkokDateKey(now)
  return d.toISOString().slice(0, 10) >= todayIso
}

function generateFacebookRecapPost({
  jobs = [],
  now = new Date(),
  siteUrl = SITE_PUBLIC_URL,
  maxItemsPerCategory = 2,
} = {}) {
  const safeJobs = Array.isArray(jobs) ? jobs : []
  const todayKey = getBangkokDateKey(now)
  const thaiDate = formatThaiDateLabel(now)

  const openJobs = safeJobs.filter((j) => isOpenOrRecentExam(j, now))
  const addedTodayJobs = openJobs.filter(
    (j) =>
      String(j.posted || '').slice(0, 10) === todayKey ||
      String(j.created_at || '').slice(0, 10) === todayKey,
  )

  const totalPositions = openJobs.reduce((sum, j) => sum + (Number(j.positions) || 1), 0)
  const agencyCount = new Set(openJobs.map((j) => cleanLine(j.department)).filter(Boolean)).size

  const lines = [
    `📢 อัปเดตงานราชการ รัฐวิสาหกิจ และท้องถิ่น ประจำวันที่ ${thaiDate}`,
    `✅ รวบรวมตรงจากเว็บไซต์หน่วยงานภาครัฐ (.go.th / .or.th) รวม ${openJobs.length.toLocaleString('th-TH')} ประกาศ (${totalPositions.toLocaleString('th-TH')} อัตรา · ${agencyCount.toLocaleString('th-TH')} หน่วยงาน)`,
  ]

  if (addedTodayJobs.length > 0) {
    lines.push(`✨ อัปเดตเข้าใหม่วันนี้: ${addedTodayJobs.length.toLocaleString('th-TH')} รายการ`)
  }
  lines.push('')

  const highlightedJobs = []
  for (const cat of CATEGORY_ORDER) {
    const catJobs = openJobs
      .filter((j) => (j.category || 'central') === cat.id)
      .sort((a, b) => {
        const aToday = String(a.posted || '').slice(0, 10) === todayKey ? 1 : 0
        const bToday = String(b.posted || '').slice(0, 10) === todayKey ? 1 : 0
        if (aToday !== bToday) return bToday - aToday
        return (Number(b.positions) || 1) - (Number(a.positions) || 1)
      })

    if (!catJobs.length) continue

    lines.push(`${cat.label} (${catJobs.length} ประกาศ)`)
    const picks = catJobs.slice(0, maxItemsPerCategory)
    for (const item of picks) {
      const title = cleanLine(item.title).slice(0, 95)
      const pos = Number(item.positions) > 1 ? ` · รับ ${Number(item.positions).toLocaleString('th-TH')} อัตรา` : ''
      const dl = formatDeadlineBadge(item.deadline)
      lines.push(`• ${title}${pos} (${dl})`)
      highlightedJobs.push({
        id: item.id,
        title,
        department: cleanLine(item.department),
        category: cat.id,
        deadline: item.deadline || null,
        positions: Number(item.positions) || 1,
        url: `${siteUrl}/job/${item.id}`,
      })
    }
    lines.push('')
  }

  lines.push(`🔎 ค้นหาทุกตำแหน่ง วุฒิการศึกษา อ่านเอกสาร PDF ต้นฉบับเต็มจอ และเช็คประกาศผลสอบได้ที่:`)
  lines.push(`👉 ${siteUrl}`)
  lines.push('')
  lines.push('#หางานราชการ #สอบราชการ #พนักงานราชการ #รัฐวิสาหกิจ #สอบท้องถิ่น #งานราชการ2569 #ประกาศผลสอบ')

  return {
    dateKey: todayKey,
    thaiDate,
    generatedAt: new Date(now).toISOString(),
    openJobsCount: openJobs.length,
    addedTodayCount: addedTodayJobs.length,
    totalPositions,
    agencyCount,
    highlightedCount: highlightedJobs.length,
    highlightedJobs,
    message: lines.join('\n').trim(),
    link: `${siteUrl}/`,
  }
}

function getFacebookPageCredentials(env = process.env) {
  const pageId = String(env.FACEBOOK_PAGE_ID || '').trim()
  const accessToken = String(env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim()
  return {
    pageId,
    accessToken,
    configured: Boolean(pageId && accessToken),
  }
}

async function loadRecapHistory() {
  try {
    const raw = await fs.readFile(HISTORY_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed?.posts) ? parsed.posts : []
  } catch {
    return []
  }
}

async function saveRecapState(latestRecord) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.mkdir(PUBLIC_DATA_DIR, { recursive: true })

  const history = await loadRecapHistory()
  const filtered = history.filter((item) => item.dateKey !== latestRecord.dateKey)
  const nextHistory = [latestRecord, ...filtered].slice(0, 30)

  await fs.writeFile(
    HISTORY_FILE,
    `${JSON.stringify({ updatedAt: new Date().toISOString(), posts: nextHistory }, null, 2)}\n`,
    'utf8',
  )
  await fs.writeFile(
    LATEST_PUBLIC_FILE,
    `${JSON.stringify(latestRecord, null, 2)}\n`,
    'utf8',
  )
  return { latest: latestRecord, history: nextHistory }
}

async function publishRecapToFacebookPage({
  recap,
  env = process.env,
  fetchImpl = globalThis.fetch,
} = {}) {
  const creds = getFacebookPageCredentials(env)
  if (!creds.configured) {
    return {
      ok: false,
      status: 'pending_credentials',
      reason: 'ยังไม่ได้ตั้งค่า FACEBOOK_PAGE_ID และ FACEBOOK_PAGE_ACCESS_TOKEN',
    }
  }

  if (typeof fetchImpl !== 'function') {
    return { ok: false, status: 'failed', reason: 'fetch unavailable' }
  }

  const endpoint = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(creds.pageId)}/feed`
  const body = new URLSearchParams({
    message: recap.message,
    link: recap.link || SITE_PUBLIC_URL,
    access_token: creds.accessToken,
  })

  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(15000),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || data?.error) {
      return {
        ok: false,
        status: 'failed',
        httpStatus: res.status,
        reason: data?.error?.message || `HTTP ${res.status}`,
      }
    }
    return {
      ok: true,
      status: 'published',
      facebookPostId: data.id || null,
      publishedAt: new Date().toISOString(),
    }
  } catch (err) {
    return {
      ok: false,
      status: 'failed',
      reason: err.message,
    }
  }
}

async function generateAndMaybePublishFacebookRecap({
  jobs = [],
  forcePublish = false,
  autoPublish = process.env.FACEBOOK_AUTO_PUBLISH !== 'false',
  env = process.env,
  fetchImpl = globalThis.fetch,
  now = new Date(),
} = {}) {
  const recap = generateFacebookRecapPost({ jobs, now })
  const creds = getFacebookPageCredentials(env)
  const history = await loadRecapHistory()
  const alreadyPublishedToday = history.find(
    (p) => p.dateKey === recap.dateKey && p.publishResult?.status === 'published',
  )

  let publishResult
  if (alreadyPublishedToday && !forcePublish) {
    publishResult = {
      ...alreadyPublishedToday.publishResult,
      skippedDuplicate: true,
    }
  } else if (creds.configured && (forcePublish || autoPublish)) {
    publishResult = await publishRecapToFacebookPage({ recap, env, fetchImpl })
  } else {
    publishResult = {
      ok: false,
      status: creds.configured ? 'ready_manual' : 'pending_credentials',
      reason: creds.configured
        ? 'พร้อมโพสต์ (รอคำสั่งโพสต์)'
        : 'สร้างข้อความสรุปจาก Scheduler สำเร็จแล้ว · รอใส่ FACEBOOK_PAGE_ID และ FACEBOOK_PAGE_ACCESS_TOKEN เพื่อยิงโพสต์อัตโนมัติ 100%',
    }
  }

  const record = {
    ...recap,
    autoConnectConfigured: creds.configured,
    pageIdMasked: creds.pageId ? `${creds.pageId.slice(0, 4)}***${creds.pageId.slice(-3)}` : null,
    publishResult,
  }

  const saved = await saveRecapState(record)
  return saved.latest
}

async function loadLatestFacebookRecapState() {
  const creds = getFacebookPageCredentials(process.env)
  const history = await loadRecapHistory()
  if (history.length > 0) {
    return {
      latest: {
        ...history[0],
        autoConnectConfigured: creds.configured,
      },
      history,
      autoConnectConfigured: creds.configured,
    }
  }
  return {
    latest: null,
    history: [],
    autoConnectConfigured: creds.configured,
  }
}

module.exports = {
  generateFacebookRecapPost,
  generateAndMaybePublishFacebookRecap,
  getFacebookPageCredentials,
  loadLatestFacebookRecapState,
  publishRecapToFacebookPage,
}
