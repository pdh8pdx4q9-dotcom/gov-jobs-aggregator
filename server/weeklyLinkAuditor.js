const fs = require('fs/promises')
const fsSync = require('fs')
const path = require('path')
const {
  BLOCKED_UNSAFE_DOMAINS,
  getOfficialApplyUrl,
  isCompetitorUrl,
  isUnsafeOrGamblingUrl,
  registerDynamicBlockedDomain,
} = require('./jobLinks')

const DATA_DIR = path.resolve(__dirname, 'data')
const PUBLIC_DATA_DIR = path.resolve(__dirname, '..', 'public', 'data')
const BLOCKED_DOMAINS_FILE = path.join(DATA_DIR, 'blocked-domains.json')
const AUDIT_REPORT_FILE = path.join(DATA_DIR, 'link-audit-report.json')
const PUBLIC_AUDIT_REPORT_FILE = path.join(PUBLIC_DATA_DIR, 'link-audit-report.json')

const WEEKLY_AUDIT_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000

const PARKED_OR_FOR_SALE_HTML_RE =
  /abovedomains\.com|forsale\.min\.js|sedoparking\.com|bodis\.com|parkingcrew\.net|hugedomains\.com|afternic\.com|dan\.com\/buy-domain|this domain is for sale|domain may be for sale/i

const GAMBLING_HTML_OR_URL_RE =
  /ufabet|pgslot|slotxo|betflik|joker123|1xbet|sbobet|gclub|sagaming|sexybaccarat|สล็อตเว็บตรง|เว็บพนัน|คาสิโนออนไลน์|บาคาร่าออนไลน์|แทงบอลออนไลน์|หวยออนไลน์/i

const CATEGORY_FALLBACK_PORTALS = {
  central: 'https://job.ocsc.go.th/',
  local: 'https://dla.thaijobjob.com/',
  soe: 'https://job.ocsc.go.th/',
  edu: 'https://www.moe.go.th/',
  hospital: 'https://hr.moph.go.th/',
  police: 'https://admission.edupol.org/',
  judge: 'https://op.coj.go.th/',
}

function loadDynamicBlockedDomainsSync() {
  try {
    const raw = fsSync.readFileSync(BLOCKED_DOMAINS_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed?.domains) ? parsed.domains : []
  } catch {
    return []
  }
}

async function saveDynamicBlockedDomains(domainsList = []) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  const merged = [...new Set([
    ...BLOCKED_UNSAFE_DOMAINS,
    ...loadDynamicBlockedDomainsSync(),
    ...domainsList,
  ].map((d) => String(d || '').trim().toLowerCase().replace(/^www\./, '')).filter(Boolean))]

  for (const d of merged) {
    registerDynamicBlockedDomain(d)
  }

  await fs.writeFile(
    BLOCKED_DOMAINS_FILE,
    `${JSON.stringify({ updatedAt: new Date().toISOString(), domains: merged }, null, 2)}\n`,
    'utf8',
  )
  return merged
}

async function loadLastWeeklyAuditReport() {
  try {
    const raw = await fs.readFile(AUDIT_REPORT_FILE, 'utf8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function isWeeklyAuditDue(lastReport, now = new Date()) {
  if (!lastReport?.auditedAt) return true
  const lastTs = new Date(lastReport.auditedAt).getTime()
  if (Number.isNaN(lastTs)) return true
  return now.getTime() - lastTs >= WEEKLY_AUDIT_INTERVAL_MS
}

function isTrustedCoreGovHost(hostname = '') {
  const h = hostname.toLowerCase()
  return (
    h === 'job.ocsc.go.th' ||
    h === 'jobapp.ocsc.go.th' ||
    h === 'drive.google.com' ||
    h === 'docs.google.com' ||
    h.endsWith('.thaijobjob.com')
  )
}

async function inspectUrlHealth(sampleUrl, { fetchImpl = globalThis.fetch, timeoutMs = 6500 } = {}) {
  if (!sampleUrl || typeof sampleUrl !== 'string') {
    return { healthy: false, reason: 'empty_url' }
  }

  let parsed
  try {
    parsed = new URL(sampleUrl.trim().split(/[\s,;|]+/)[0])
  } catch {
    return { healthy: false, reason: 'invalid_url' }
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '')

  if (isCompetitorUrl(parsed.toString())) {
    return { healthy: false, reason: 'competitor_domain', host }
  }
  if (isUnsafeOrGamblingUrl(parsed.toString())) {
    return { healthy: false, reason: 'blocked_gambling_or_expired_domain', host }
  }
  if (isTrustedCoreGovHost(host)) {
    return { healthy: true, reason: 'trusted_core_host', host }
  }

  if (typeof fetchImpl !== 'function') {
    return { healthy: true, reason: 'fetch_unavailable', host }
  }

  try {
    const res = await fetchImpl(parsed.toString(), {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'user-agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
        accept: 'text/html,application/xhtml+xml,application/pdf,*/*',
      },
      signal: AbortSignal.timeout(timeoutMs),
    })

    const finalUrl = res.url || parsed.toString()
    const finalHost = new URL(finalUrl).hostname.toLowerCase().replace(/^www\./, '')

    if (isCompetitorUrl(finalUrl) || isUnsafeOrGamblingUrl(finalUrl)) {
      return {
        healthy: false,
        reason: 'redirected_to_blocked_or_gambling_domain',
        host,
        finalUrl,
        finalHost,
      }
    }

    const ct = (res.headers.get('content-type') || '').toLowerCase()
    if (ct.includes('text/html') || ct.includes('text/plain')) {
      const snippet = (await res.text()).slice(0, 30000)
      if (PARKED_OR_FOR_SALE_HTML_RE.test(snippet) || PARKED_OR_FOR_SALE_HTML_RE.test(finalUrl)) {
        return {
          healthy: false,
          reason: 'expired_parked_domain',
          host,
          finalUrl,
          finalHost,
        }
      }
      const isStrictGovTld =
        finalHost.endsWith('.go.th') ||
        finalHost.endsWith('.mi.th') ||
        finalHost.endsWith('.ac.th')
      if (!isStrictGovTld && (GAMBLING_HTML_OR_URL_RE.test(snippet) || GAMBLING_HTML_OR_URL_RE.test(finalUrl))) {
        return {
          healthy: false,
          reason: 'gambling_content_detected',
          host,
          finalUrl,
          finalHost,
        }
      }
    }

    return { healthy: true, status: res.status, host, finalUrl }
  } catch (err) {
    const code = err?.cause?.code || ''
    if (code === 'ENOTFOUND' || /ENOTFOUND|getaddrinfo/i.test(err?.message || '')) {
      return { healthy: false, reason: 'dns_expired_enotfound', host }
    }
    // Temporary timeout on slow .go.th agency server is not treated as a gambling/expired hijack
    return { healthy: true, reason: 'transient_timeout_retained', host }
  }
}

function findOfficialReplacementForJob(job = {}, masterSources = []) {
  // 1. Official matched agency portal from jobLinks dictionary
  const fromOfficialMap = getOfficialApplyUrl(job)
  if (fromOfficialMap && !isUnsafeOrGamblingUrl(fromOfficialMap)) {
    return { url: fromOfficialMap, source: 'official_agency_portal' }
  }

  // 2. Match against verified master government_sources table by department / ministry name
  const dept = String(job.department || '').trim()
  const ministry = String(job.ministry || '').trim()
  if (dept || ministry) {
    const matchedMaster = masterSources.find((ms) => {
      if (!ms?.url || isUnsafeOrGamblingUrl(ms.url) || isCompetitorUrl(ms.url)) return false
      const th = String(ms.agency_name_th || '')
      return (dept && (th.includes(dept) || dept.includes(th))) ||
             (ministry && th === ministry)
    })
    if (matchedMaster?.url) {
      return { url: matchedMaster.url, source: `master_source:${matchedMaster.source_id}` }
    }
  }

  // 3. Official OCSC announcement PDF if available
  const pdfFile =
    (Array.isArray(job.pdf_attachments) && job.pdf_attachments[0]) ||
    job.raw_payload?.fileName
  if (pdfFile && /^https:\/\/job\.ocsc\.go\.th\//i.test(pdfFile)) {
    return { url: 'https://job.ocsc.go.th/', source: 'ocsc_portal_fallback' }
  }

  // 4. Category official portal fallback
  const fallback = CATEGORY_FALLBACK_PORTALS[job.category] || 'https://job.ocsc.go.th/'
  return { url: fallback, source: 'category_portal_fallback' }
}

async function runWeeklyLinkAuditAndReplace({
  pool = null,
  snapshotJobs = null,
  masterSources = [],
  fetchImpl = globalThis.fetch,
  force = false,
  trigger = 'weekly_scheduler',
} = {}) {
  const now = new Date()
  const prevReport = await loadLastWeeklyAuditReport()
  if (!force && !isWeeklyAuditDue(prevReport, now)) {
    return {
      skipped: true,
      reason: 'not_due_yet',
      nextAuditAt: new Date(new Date(prevReport.auditedAt).getTime() + WEEKLY_AUDIT_INTERVAL_MS).toISOString(),
      lastReport: prevReport,
    }
  }

  let dbMasterSources = masterSources
  let dbJobs = []

  if (pool) {
    const [jobsRes, msRes] = await Promise.all([
      pool.query(`SELECT id, title, department, ministry, category, source, url, apply_url, pdf_attachments, raw_payload FROM jobs`),
      dbMasterSources.length
        ? Promise.resolve({ rows: dbMasterSources })
        : pool.query(`SELECT source_id, agency_name_th, ministry_or_parent, url, feed_or_api_url, verification_status FROM government_sources`).catch(() => ({ rows: [] })),
    ])
    dbJobs = jobsRes.rows
    dbMasterSources = msRes.rows
  } else if (Array.isArray(snapshotJobs)) {
    dbJobs = snapshotJobs
  }

  // Collect distinct origins -> sample URL to probe efficiently in batches
  const originSamples = new Map()
  for (const job of dbJobs) {
    for (const rawField of [job.apply_url, job.url]) {
      if (!rawField) continue
      const token = String(rawField).trim().split(/[\s,;|]+/)[0]
      try {
        const u = new URL(token)
        if (!originSamples.has(u.origin)) {
          originSamples.set(u.origin, token)
        }
      } catch {
        // invalid URL will be replaced below
      }
    }
  }

  const unhealthyOrigins = new Map()
  const newlyBlockedHosts = []
  const entries = [...originSamples.entries()]

  for (let i = 0; i < entries.length; i += 12) {
    const batch = entries.slice(i, i + 12)
    await Promise.all(
      batch.map(async ([origin, sampleUrl]) => {
        const result = await inspectUrlHealth(sampleUrl, { fetchImpl })
        if (!result.healthy) {
          unhealthyOrigins.set(origin, result)
          if (
            result.host &&
            !result.host.endsWith('.go.th') &&
            (result.reason.includes('gambling') || result.reason.includes('parked') || result.reason.includes('enotfound'))
          ) {
            newlyBlockedHosts.push(result.host)
          }
        }
      }),
    )
  }

  if (newlyBlockedHosts.length > 0) {
    await saveDynamicBlockedDomains(newlyBlockedHosts)
  }

  const replacements = []
  for (const job of dbJobs) {
    const checkField = (rawVal) => {
      if (!rawVal) return { bad: false }
      const token = String(rawVal).trim().split(/[\s,;|]+/)[0]
      try {
        const parsed = new URL(token)
        if (isCompetitorUrl(token) || isUnsafeOrGamblingUrl(token)) {
          return { bad: true, reason: 'blocked_domain', url: rawVal }
        }
        if (unhealthyOrigins.has(parsed.origin)) {
          return { bad: true, reason: unhealthyOrigins.get(parsed.origin).reason, url: rawVal }
        }
        return { bad: false }
      } catch {
        return { bad: true, reason: 'malformed_url', url: rawVal }
      }
    }

    const urlCheck = checkField(job.url)
    const applyCheck = checkField(job.apply_url)

    if (urlCheck.bad || applyCheck.bad) {
      const replacement = findOfficialReplacementForJob(job, dbMasterSources)
      const nextUrl = urlCheck.bad ? replacement.url : job.url
      const nextApplyUrl = applyCheck.bad ? replacement.url : (job.apply_url || nextUrl)

      if (pool && job.id && !String(job.id).startsWith('arch-')) {
        await pool.query(
          `UPDATE jobs SET url = $1, apply_url = $2, updated_at = NOW() WHERE id = $3`,
          [nextUrl, nextApplyUrl, job.id],
        )
      } else {
        job.url = nextUrl
        job.apply_url = nextApplyUrl
      }

      replacements.push({
        jobId: job.id,
        title: String(job.title || '').slice(0, 90),
        department: job.department,
        oldUrl: applyCheck.bad ? job.apply_url : job.url,
        reason: applyCheck.reason || urlCheck.reason,
        replacedWith: replacement.url,
        replacementStrategy: replacement.source,
      })
    }
  }

  // Also disable or replace any unhealthy master government_sources URLs
  let masterSourcesUpdated = 0
  if (pool && unhealthyOrigins.size > 0) {
    for (const ms of dbMasterSources) {
      if (!ms.url) continue
      try {
        const origin = new URL(ms.url).origin
        if (unhealthyOrigins.has(origin)) {
          const fallback = getOfficialApplyUrl({
            department: ms.agency_name_th,
            ministry: ms.ministry_or_parent,
          })
          await pool.query(
            `UPDATE government_sources
             SET url = COALESCE($1, url),
                 verification_status = CASE WHEN $1 IS NOT NULL THEN verification_status ELSE 'inactive' END,
                 scheduler_enabled = CASE WHEN $1 IS NOT NULL THEN scheduler_enabled ELSE FALSE END,
                 last_error = $2,
                 updated_at = NOW()
             WHERE source_id = $3`,
            [fallback || null, `Weekly audit blocked: ${unhealthyOrigins.get(origin).reason}`, ms.source_id],
          )
          masterSourcesUpdated += 1
        }
      } catch {
        // ignore invalid master row
      }
    }
  }

  const nextAuditAt = new Date(now.getTime() + WEEKLY_AUDIT_INTERVAL_MS).toISOString()
  const report = {
    auditedAt: now.toISOString(),
    nextAuditAt,
    schedulePolicy: 'weekly (ทุก 7 วัน)',
    trigger,
    distinctOriginsChecked: originSamples.size,
    unhealthyOriginsFound: unhealthyOrigins.size,
    newlyBlockedDomains: [...new Set(newlyBlockedHosts)],
    jobsAutoReplacedCount: replacements.length,
    masterSourcesUpdatedCount: masterSourcesUpdated,
    replacements: replacements.slice(0, 50),
  }

  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.mkdir(PUBLIC_DATA_DIR, { recursive: true })
  await fs.writeFile(AUDIT_REPORT_FILE, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
  await fs.writeFile(PUBLIC_AUDIT_REPORT_FILE, `${JSON.stringify(report, null, 2)}\n`, 'utf8')

  return report
}

module.exports = {
  WEEKLY_AUDIT_INTERVAL_MS,
  findOfficialReplacementForJob,
  inspectUrlHealth,
  isWeeklyAuditDue,
  loadDynamicBlockedDomainsSync,
  loadLastWeeklyAuditReport,
  runWeeklyLinkAuditAndReplace,
  saveDynamicBlockedDomains,
}
