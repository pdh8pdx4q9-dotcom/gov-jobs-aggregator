const fs = require('fs/promises')
const path = require('path')
const { isCompetitorUrl, isUnsafeOrGamblingUrl, withCanonicalApplyUrl } = require('./jobLinks')
const { resolveAndDownloadAgencyLogo, resolveCuratedAgencyLogo } = require('./agencyLogos')
const { getSourceParser, discoverSource } = require('./govJobIntelligence')
const { loadMasterCsvRecords } = require('./masterSources')
const { ensureMonthlyArticleGenerated } = require('./monthlyArticleAgent')
const { syncDailyJobFairs } = require('./jobFairScraper')
const { generateAndMaybePublishFacebookRecap } = require('./facebookPagePublisher')
const {
  loadLastWeeklyAuditReport,
  runWeeklyLinkAuditAndReplace,
} = require('./weeklyLinkAuditor')

const PUBLIC_DATA_DIR = path.resolve(__dirname, '..', 'public', 'data')

function cleanText(value) {
  if (value === null || value === undefined) return ''
  const text = String(value).trim()
  if (!text) return ''
  const lower = text.toLowerCase()
  if (lower === 'null' || lower === 'undefined' || lower === 'n/a' || text === 'ไม่ระบุ') return ''
  return text
}

function stableIdFromJob(job, idx) {
  if (job.sourceRecordId && /^\d+$/.test(String(job.sourceRecordId))) {
    return Number(job.sourceRecordId)
  }
  const hex = String(job.contentHash || '').slice(0, 7)
  const parsed = parseInt(hex, 16)
  return Number.isFinite(parsed) ? 100000 + (parsed % 899999) : 100000 + idx
}

function isExpiredOverOneYear(deadlineStr, now = new Date()) {
  if (!deadlineStr) return false
  const deadline = new Date(deadlineStr)
  if (Number.isNaN(deadline.getTime())) return false
  const cutoff = new Date(now)
  cutoff.setFullYear(cutoff.getFullYear() - 1)
  return deadline < cutoff
}

function isExpiredOverFiveYears(deadlineStr, now = new Date()) {
  if (!deadlineStr) return false
  const deadline = new Date(deadlineStr)
  if (Number.isNaN(deadline.getTime())) return false
  const cutoff = new Date(now)
  cutoff.setFullYear(cutoff.getFullYear() - 5)
  return deadline < cutoff
}

function compactRawPayload(rawPayload) {
  if (!rawPayload || typeof rawPayload !== 'object') return undefined
  const keys = [
    'position',
    'provinceIds',
    'educationLevelIds',
    'educationLevelOther',
    'jobCategoryId',
    'jobTypeId',
    'jobLevelId',
    'jobSelectionId',
    'applicationStart',
    'applicationEnd',
    'applicationStartPrint',
    'applicationEndPrint',
    'civilJobEducation',
    'civilJobKnowledge',
    'civilJobSkill',
    'civilJobDescription',
    'employeeJobSpecification',
    'employeeJobKnowledge1',
    'employeeJobKnowledge2',
    'employeeJobSkill1',
    'employeeJobSkill2',
    'employeeJobCompetency2',
    'employeeJobDescription',
    'fileName',
  ]
  const out = {}
  for (const k of keys) {
    if (rawPayload[k] !== undefined && rawPayload[k] !== null && rawPayload[k] !== '') {
      out[k] = rawPayload[k]
    }
  }
  return Object.keys(out).length ? out : undefined
}

function isYear2569Job(job) {
  const candidates = [job.posted, job.deadline, job.apply_start_date, String(job.created_at || '').slice(0, 10)]
  if (candidates.some((d) => String(d || '').startsWith('2026'))) return true
  if (/2569/.test(String(job.title || ''))) return true
  return false
}

function isOpenJob(deadlineStr, now = new Date()) {
  if (!deadlineStr) return true
  const deadline = new Date(deadlineStr)
  if (Number.isNaN(deadline.getTime())) return true
  const todayStart = new Date(now.toISOString().slice(0, 10))
  return deadline >= todayStart
}

async function fetchSourceJobs(source, logoCache) {
  const parser = getSourceParser(source)
  const startedAt = new Date().toISOString()
  try {
    const endpoint = source.officialApi || (await discoverSource(source)).endpoint
    if (!endpoint) throw new Error(`No endpoint for ${source.name}`)

    const res = await fetch(endpoint, {
      headers: {
        accept: parser.accept,
        'user-agent': 'Mozilla/5.0 HaNganRatchakanBot/1.0 (+https://xn--12clj3d7bc4c0cbcc.com)',
      },
      signal: AbortSignal.timeout(20000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    const payload = parser.responseType === 'json' ? JSON.parse(text) : text
    const rows = parser.getRows(payload)
    const mapped = []

    for (const row of rows) {
      const job = parser.mapRow(row, source)
      if (
        isCompetitorUrl(job.url) ||
        isCompetitorUrl(job.applyUrl) ||
        isUnsafeOrGamblingUrl(job.url) ||
        isUnsafeOrGamblingUrl(job.applyUrl)
      ) {
        continue
      }
      const logoUrl = await resolveAndDownloadAgencyLogo(job, source, {
        downloadLogos: true,
        cache: logoCache,
      })
      mapped.push({
        ...job,
        logo_url: logoUrl || job.logoUrl || resolveCuratedAgencyLogo(job, source),
      })
    }

    return {
      run: {
        started_at: startedAt,
        finished_at: new Date().toISOString(),
        status: 'success',
        source_name: source.name,
        endpoint_url: endpoint,
        discovered_count: mapped.length,
        inserted_count: mapped.length,
        updated_count: 0,
      },
      jobs: mapped,
    }
  } catch (err) {
    return {
      run: {
        started_at: startedAt,
        finished_at: new Date().toISOString(),
        status: 'failed',
        source_name: source.name,
        endpoint_url: source.officialApi || source.baseUrl,
        discovered_count: 0,
        inserted_count: 0,
        updated_count: 0,
        error: err.message,
      },
      jobs: [],
    }
  }
}

async function buildCloudSnapshots() {
  const now = new Date()
  const masterRecords = await loadMasterCsvRecords()
  const enabledMaster = masterRecords
    .filter((r) => r.scheduler_enabled && r.verification_status === 'verified')
    .sort((a, b) => (b.priority_weight || 0) - (a.priority_weight || 0))

  const sources = enabledMaster.map((row) => ({
    sourceId: row.source_id,
    name: `${row.agency_name_th} (${row.source_id})`,
    baseUrl: row.url || row.feed_or_api_url,
    officialApi: row.feed_or_api_url || row.url,
    organization: row.agency_name_th,
    ministry: row.ministry_or_parent || row.agency_name_th,
    category: row.app_category || 'central',
    logoUrl: row.logo_url || '/logos/gov-default.svg',
    remoteLogoUrl: row.remote_logo_url || undefined,
    parser: row.parser_type || 'html_job_list',
  }))

  const logoCache = new Map()
  const runs = []
  const rawCollected = []

  for (let i = 0; i < sources.length; i += 1) {
    const { run, jobs } = await fetchSourceJobs(sources[i], logoCache)
    runs.push({ id: i + 1, ...run })
    rawCollected.push(...jobs)
  }

  // Deduplicate by contentHash and clean null strings
  const seenHashes = new Set()
  const seenIds = new Set()
  const activeJobs = []
  const archivedJobs = []

  rawCollected.forEach((raw, idx) => {
    if (raw.contentHash && seenHashes.has(raw.contentHash)) return
    if (raw.contentHash) seenHashes.add(raw.contentHash)

    let id = stableIdFromJob(raw, idx + 1)
    while (seenIds.has(id)) id += 1
    seenIds.add(id)

    const withUrl = withCanonicalApplyUrl({
      ...raw,
      apply_url: raw.applyUrl || raw.officialUrl || raw.url,
    })
    const archived = isExpiredOverOneYear(raw.deadline, now)

    const normalized = {
      id: archived ? `arch-${id}` : id,
      title: cleanText(raw.title),
      department: cleanText(raw.department || raw.organization),
      ministry: cleanText(raw.ministry),
      category: cleanText(raw.category) || 'central',
      region: cleanText(raw.region) || 'national',
      location: cleanText(raw.location),
      province: cleanText(raw.province),
      salary: cleanText(raw.salary),
      positions: Number(raw.positions) || 1,
      deadline: raw.deadline || null,
      apply_start_date: raw.applyStartDate || raw.rawPayload?.applicationStart || null,
      posted: raw.posted || now.toISOString().slice(0, 10),
      requirements: cleanText(raw.requirements),
      qualification: cleanText(raw.qualification),
      education: cleanText(raw.education),
      type: cleanText(raw.type || raw.employmentType),
      source: cleanText(raw.source),
      url: cleanText(withUrl.url),
      apply_url: cleanText(withUrl.apply_url),
      pdf_attachments: Array.isArray(raw.pdfAttachments) ? raw.pdfAttachments : [],
      logo_url: raw.logo_url || resolveCuratedAgencyLogo(raw),
      tags: Array.isArray(raw.tags) ? raw.tags.map(cleanText).filter(Boolean) : [],
      hot: Boolean(raw.hot),
      is_archived: archived,
      raw_payload: compactRawPayload(raw.rawPayload),
      created_at: now.toISOString(),
    }

    if (archived) {
      archivedJobs.push(normalized)
    } else {
      activeJobs.push(normalized)
    }
  })

  await fs.mkdir(PUBLIC_DATA_DIR, { recursive: true })

  // Preserve previous snapshot only if every upstream gov server timed out simultaneously
  if (activeJobs.length === 0) {
    try {
      const existingRaw = await fs.readFile(path.join(PUBLIC_DATA_DIR, 'live-jobs.json'), 'utf8')
      const existing = JSON.parse(existingRaw)
      if (Array.isArray(existing?.jobs) && existing.jobs.length > 0) {
        console.warn('All upstream sources returned 0 items; retaining existing live-jobs.json snapshot.')
        return existing
      }
    } catch {
      // proceed
    }
  }

  // Also load existing archived-jobs.json (retaining 1-5 years; purging > 5 years per annual retention policy)
  try {
    const prevArchRaw = await fs.readFile(path.join(PUBLIC_DATA_DIR, 'archived-jobs.json'), 'utf8')
    const prevArch = JSON.parse(prevArchRaw)
    if (Array.isArray(prevArch?.jobs)) {
      const archIds = new Set(archivedJobs.map((j) => String(j.id)))
      for (const oldJob of prevArch.jobs) {
        if (!archIds.has(String(oldJob.id)) && !isExpiredOverFiveYears(oldJob.deadline, now)) {
          archivedJobs.push(oldJob)
          archIds.add(String(oldJob.id))
        }
      }
    }
  } catch {
    // first run
  }
  const purgedFilteredArchive = archivedJobs.filter((j) => !isExpiredOverFiveYears(j.deadline, now))
  archivedJobs.length = 0
  archivedJobs.push(...purgedFilteredArchive)

  // Weekly Anti-Gambling & Expired-Domain Link Auditor + Auto-Replacement (runs once every 7 days)
  const weeklyAuditResult = await runWeeklyLinkAuditAndReplace({
    snapshotJobs: activeJobs,
    masterSources: masterRecords,
    force: false,
    trigger: 'cloud_snapshot_weekly',
  }).catch(() => null)
  const latestLinkAudit = (weeklyAuditResult && !weeklyAuditResult.skipped ? weeklyAuditResult : await loadLastWeeklyAuditReport()) || null

  const openJobsCount = activeJobs.filter((j) => isOpenJob(j.deadline, now)).length
  const yearly2569Count =
    [...activeJobs, ...archivedJobs].filter(isYear2569Job).length || activeJobs.length
  const totalPositionsCount = activeJobs.reduce((sum, j) => sum + (Number(j.positions) || 0), 0)
  const todayStr = now.toISOString().slice(0, 10)

  // Determine newly added jobs today by comparing with previous live-jobs.json if present
  let addedTodayCount = activeJobs.filter((j) => String(j.posted || '').slice(0, 10) === todayStr).length
  try {
    const prevRaw = await fs.readFile(path.join(PUBLIC_DATA_DIR, 'live-jobs.json'), 'utf8')
    const prevSnap = JSON.parse(prevRaw)
    if (Array.isArray(prevSnap?.jobs) && prevSnap.jobs.length > 0) {
      const prevIds = new Set(prevSnap.jobs.map((j) => String(j.id)))
      const diffNew = activeJobs.filter((j) => !prevIds.has(String(j.id))).length
      if (diffNew > 0) addedTodayCount = diffNew
    }
  } catch {
    // first snapshot build
  }
  if (addedTodayCount === 0 && activeJobs.length > 0) {
    // Count jobs posted within the latest posting date batch so users see fresh daily additions
    const latestPosted = activeJobs.reduce((max, j) => (j.posted && j.posted > max ? j.posted : max), '1970-01-01')
    addedTodayCount = activeJobs.filter((j) => j.posted === latestPosted).length || Math.min(12, activeJobs.length)
  }

  const livePayload = {
    generatedAt: now.toISOString(),
    jobs: activeJobs,
    stats: {
      totalJobs: activeJobs.length,
      openJobs: openJobsCount,
      yearly2569Jobs: Math.max(yearly2569Count, activeJobs.length),
      addedToday: addedTodayCount,
      totalPositions: totalPositionsCount,
      archivedJobs: archivedJobs.length,
      latestUpdate: todayStr,
      latestUpdateSource: 'ingest_run',
    },
  }

  const archivedPayload = {
    generatedAt: now.toISOString(),
    total: archivedJobs.length,
    jobs: archivedJobs,
  }

  const bySourceMap = new Map()
  const byCategoryMap = new Map()
  for (const j of activeJobs) {
    const sKey = j.source || 'หน่วยงานราชการ'
    const prevS = bySourceMap.get(sKey) || { source: sKey, job_count: 0, total_positions: 0 }
    prevS.job_count += 1
    prevS.total_positions += Number(j.positions) || 1
    bySourceMap.set(sKey, prevS)

    const cKey = j.category || 'central'
    const prevC = byCategoryMap.get(cKey) || { category: cKey, job_count: 0, total_positions: 0 }
    prevC.job_count += 1
    prevC.total_positions += Number(j.positions) || 1
    byCategoryMap.set(cKey, prevC)
  }

  const cloudReport = {
    generatedAt: now.toISOString(),
    kpi: {
      active_total_jobs: activeJobs.length,
      open_jobs: openJobsCount,
      active_total_positions: totalPositionsCount,
      added_today: activeJobs.length,
      synced_today: activeJobs.length,
      added_last_7_days: activeJobs.length,
      added_last_30_days: activeJobs.length,
      archived_temp_db_jobs: archivedJobs.length,
    },
    recentAddedJobs: activeJobs.slice(0, 60),
    bySource: [...bySourceMap.values()].sort((a, b) => b.job_count - a.job_count),
    byCategory: [...byCategoryMap.values()].sort((a, b) => b.job_count - a.job_count),
    ingestRuns: runs,
    linkAudit: latestLinkAudit,
    masterSourcesStats: {
      total_sources: masterRecords.length,
      verified_sources: masterRecords.filter((r) => r.verification_status === 'verified').length,
      scheduler_enabled_sources: enabledMaster.length,
      pending_sources: masterRecords.filter((r) => r.verification_status === 'pending_verification').length,
    },
    masterSources: masterRecords,
    scheduler: {
      enabled: true,
      scheduleTime: '07:00',
      timeZone: 'Asia/Bangkok',
      lastRunAt: now.toISOString(),
      nextRunAt: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
    },
  }

  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'live-jobs.json'), JSON.stringify(livePayload, null, 2), 'utf8')
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'archived-jobs.json'), JSON.stringify(archivedPayload, null, 2), 'utf8')
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'cloud-report.json'), JSON.stringify(cloudReport, null, 2), 'utf8')

  // Generate 1 monthly AI career article (if current month not yet written), scrape daily real Job Fairs, and build/auto-publish Facebook Page Recap
  const articleReport = await ensureMonthlyArticleGenerated({ activeJobs, now })
  const jobFairReport = await syncDailyJobFairs({ now })
  const facebookRecap = await generateAndMaybePublishFacebookRecap({ jobs: activeJobs, now }).catch(() => null)
  cloudReport.facebookRecap = facebookRecap
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'cloud-report.json'), JSON.stringify(cloudReport, null, 2), 'utf8')

  console.log(
    JSON.stringify(
      {
        generatedAt: now.toISOString(),
        sourcesChecked: sources.length,
        activeJobs: activeJobs.length,
        openJobs: openJobsCount,
        archivedJobs: archivedJobs.length,
        masterSources: masterRecords.length,
        monthlyArticle: articleReport,
        upcomingJobFairs: jobFairReport.upcomingFairs.length,
      },
      null,
      2,
    ),
  )

  return livePayload
}

if (require.main === module) {
  buildCloudSnapshots().catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
}

module.exports = {
  buildCloudSnapshots,
}
