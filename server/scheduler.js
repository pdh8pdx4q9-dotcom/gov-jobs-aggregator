require('dotenv').config({ path: require('path').resolve(__dirname, '.env') })
const fs = require('fs/promises')
const path = require('path')
const { Pool } = require('pg')
const { COMPETITOR_DOMAINS, isCompetitorUrl, withCanonicalApplyUrl } = require('./jobLinks')
const { inferJobCategory, resolveAndDownloadAgencyLogo, resolveCuratedAgencyLogo } = require('./agencyLogos')
const { loadSourcesFromFile, runIntelligenceAgent } = require('./govJobIntelligence')
const {
  getSchedulerSourcesFromDb,
  importMasterSourcesToDb,
  probePendingMasterSourcesBatch,
  recordMasterSourceRunResult,
} = require('./masterSources')
const {
  archiveExpiredJobsOverOneYear,
  createArchivePool,
  ensureArchiveSchemaAndIndexes,
  ensureTempArchiveDatabaseExists,
  purgeArchivedJobsOverFiveYears,
} = require('./archiveDb')
const { ensureMonthlyArticleGenerated } = require('./monthlyArticleAgent')
const { syncDailyJobFairs } = require('./jobFairScraper')
const { generateAndMaybePublishFacebookRecap } = require('./facebookPagePublisher')
const {
  loadLastWeeklyAuditReport,
  runWeeklyLinkAuditAndReplace,
} = require('./weeklyLinkAuditor')

const DEFAULT_MORNING_TIME = '07:00'
const DEFAULT_TIMEZONE = 'Asia/Bangkok'
const DEFAULT_SOURCES_FILE = path.resolve(__dirname, 'job-sources.production.json')
const STATIC_SNAPSHOT_FILE = path.resolve(__dirname, '..', 'public', 'data', 'live-jobs.json')

function parseScheduleTime(timeString = DEFAULT_MORNING_TIME) {
  const match = String(timeString).trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!match) {
    throw new Error(`Invalid DAILY_INGEST_TIME "${timeString}": expected HH:MM (24-hour format)`)
  }
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error(`Invalid DAILY_INGEST_TIME "${timeString}": hour must be 0-23 and minute 0-59`)
  }
  return {
    hour,
    minute,
    formatted: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  }
}

function getZonedDateParts(date = new Date(), timeZone = DEFAULT_TIMEZONE) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  )
  return {
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  }
}

function computeNextMorningRun(
  now = new Date(),
  { hour = 7, minute = 0, timeZone = DEFAULT_TIMEZONE } = {},
) {
  const zoned = getZonedDateParts(now, timeZone)
  const nowMinutesOfDay = zoned.hour * 60 + zoned.minute + zoned.second / 60
  const targetMinutesOfDay = hour * 60 + minute

  let deltaMinutes = targetMinutesOfDay - nowMinutesOfDay
  if (deltaMinutes <= 0) {
    deltaMinutes += 24 * 60
  }

  const delayMs = Math.max(1000, Math.round(deltaMinutes * 60 * 1000))
  return {
    delayMs,
    nextRunAt: new Date(now.getTime() + delayMs),
  }
}

async function deleteJobsSafely(pool, jobIds) {
  if (!jobIds.length) return 0
  try {
    await pool.query(`DELETE FROM dedup_hashes WHERE job_id = ANY($1::int[])`, [jobIds])
  } catch {
    // dedup_hashes table only exists in older legacy installations
  }
  const deleted = await pool.query(`DELETE FROM jobs WHERE id = ANY($1::int[])`, [jobIds])
  return deleted.rowCount || 0
}

async function cleanCompetitorsAndBackfillLogos(pool, { downloadLogos = true } = {}) {
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS logo_url TEXT`)
  await pool.query(`ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS downloaded_files TEXT[]`)

  const competitorRows = await pool.query(
    `SELECT id FROM jobs
     WHERE LOWER(COALESCE(source, '')) = ANY($1::text[])
        OR LOWER(COALESCE(url, '')) LIKE '%ratchakarnjobs.com%'
        OR LOWER(COALESCE(url, '')) LIKE '%jobthai.com%'
        OR LOWER(COALESCE(url, '')) LIKE '%thaijobsgov.com%'
        OR LOWER(COALESCE(url, '')) LIKE '%job-108.com%'`,
    [COMPETITOR_DOMAINS.map((d) => d.toLowerCase())],
  )
  let deletedCompetitorUrls = await deleteJobsSafely(
    pool,
    competitorRows.rows.map((r) => r.id),
  )

  const { rows } = await pool.query(
    `SELECT id, title, department, organization, ministry, category, source, url, official_url, apply_url, logo_url, raw_payload
     FROM jobs`,
  )

  let updatedLogos = 0
  const cache = new Map()

  for (const row of rows) {
    if (isCompetitorUrl(row.url) || isCompetitorUrl(row.apply_url)) {
      deletedCompetitorUrls += await deleteJobsSafely(pool, [row.id])
      continue
    }

    const nextCategory = inferJobCategory(row)
    const nextLogo = await resolveAndDownloadAgencyLogo(
      {
        ...row,
        officialUrl: row.official_url || row.url,
        rawPayload: row.raw_payload,
      },
      {},
      { downloadLogos, cache },
    )

    if (row.logo_url !== nextLogo || row.category !== nextCategory) {
      await pool.query(
        `UPDATE jobs SET logo_url = $1, category = $2, updated_at = NOW() WHERE id = $3`,
        [nextLogo, nextCategory, row.id],
      )
      updatedLogos += 1
    }
  }

  return {
    deletedCompetitorRecords: deletedCompetitorUrls,
    updatedLogos,
  }
}

async function exportLiveJobsSnapshot(pool, archivePool, outFile = STATIC_SNAPSHOT_FILE) {
  const [jobsRes, statsRes] = await Promise.all([
    pool.query(
      `SELECT *
       FROM jobs
       WHERE deadline IS NULL OR deadline >= (CURRENT_DATE - INTERVAL '1 year')
       ORDER BY deadline ASC NULLS LAST, id DESC`,
    ),
    pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE deadline IS NULL OR deadline >= (CURRENT_DATE - INTERVAL '1 year'))::int AS total_jobs,
        COALESCE(SUM(positions) FILTER (WHERE deadline IS NULL OR deadline >= (CURRENT_DATE - INTERVAL '1 year')), 0)::int AS total_positions,
        COUNT(*) FILTER (WHERE deadline IS NULL OR deadline >= CURRENT_DATE)::int AS open_jobs,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE OR COALESCE(posted, created_at::date) = CURRENT_DATE)::int AS added_today
      FROM jobs
    `),
  ])

  let archivedCount = 0
  if (archivePool) {
    try {
      const archRes = await archivePool.query(`SELECT COUNT(*)::int AS total FROM archived_jobs`)
      archivedCount = archRes.rows[0]?.total || 0
    } catch {
      archivedCount = 0
    }
  }

  const s = statsRes.rows[0]
  const payload = {
    generatedAt: new Date().toISOString(),
    jobs: jobsRes.rows.map((row) => {
      const withUrl = withCanonicalApplyUrl(row)
      return {
        ...withUrl,
        logo_url: withUrl.logo_url || resolveCuratedAgencyLogo(withUrl),
      }
    }),
    stats: {
      totalJobs: s.total_jobs,
      totalPositions: s.total_positions,
      openJobs: s.open_jobs,
      addedToday: s.added_today || 0,
      archivedJobs: archivedCount,
      latestUpdate: new Date().toISOString().slice(0, 10),
      latestUpdateSource: 'ingest_run',
    },
  }

  await fs.mkdir(path.dirname(outFile), { recursive: true })
  await fs.writeFile(outFile, JSON.stringify(payload, null, 2), 'utf8')
  return outFile
}

async function hasSuccessfulRunToday(pool, timeZone = DEFAULT_TIMEZONE, now = new Date()) {
  const todayKey = getZonedDateParts(now, timeZone).dateKey
  try {
    const { rows } = await pool.query(
      `SELECT finished_at
       FROM job_ingest_runs
       WHERE status = 'success' AND finished_at IS NOT NULL
       ORDER BY finished_at DESC
       LIMIT 1`,
    )
    if (!rows.length) return { ranToday: false, lastRunAt: null }
    const lastRunAt = new Date(rows[0].finished_at)
    const lastDateKey = getZonedDateParts(lastRunAt, timeZone).dateKey
    return {
      ranToday: lastDateKey === todayKey,
      lastRunAt: lastRunAt.toISOString(),
    }
  } catch {
    return { ranToday: false, lastRunAt: null }
  }
}

async function executeMorningUpdate({
  pool,
  archivePool = null,
  sourcesFile = DEFAULT_SOURCES_FILE,
  downloadLogos = true,
  probePendingBatchSize = 6,
  trigger = 'scheduled_morning',
} = {}) {
  let ownArchivePool = null
  try {
    // 1. Ensure master sources table & tuned indexes exist and sync CSV master registry
    const masterImport = await importMasterSourcesToDb(pool)

    // 2. Pull verified scheduler-enabled sources directly from PostgreSQL government_sources
    let sources = await getSchedulerSourcesFromDb(pool)
    if (!sources.length) {
      sources = await loadSourcesFromFile(sourcesFile, { strict: true })
    }

    // 3. Ingest open jobs & download snapshots/logos from official government agencies
    const ingestSummary = await runIntelligenceAgent({
      pool,
      dryRun: false,
      downloadAssets: true,
      continueOnError: true,
      sources,
    })

    // Record per-source telemetry back to government_sources
    for (let i = 0; i < sources.length; i += 1) {
      const src = sources[i]
      const res = ingestSummary.results[i]
      if (src.sourceId && res) {
        await recordMasterSourceRunResult(pool, src.sourceId, {
          ok: !res.failed,
          discovered: res.discovered || 0,
          httpStatus: res.failed ? null : 200,
          error: res.error || null,
        })
      }
    }

    // 4. Probe a small batch of pending_verification master sources to discover new RSS/feeds safely
    const discoveryProbe = probePendingBatchSize > 0
      ? await probePendingMasterSourcesBatch(pool, { batchSize: probePendingBatchSize })
      : { probed: 0, verifiedReachable: 0 }

    // 5. Purge any competitor links and backfill official agency logos
    const maintenance = await cleanCompetitorsAndBackfillLogos(pool, { downloadLogos })

    // 6. Move jobs expired > 1 year into gov_jobs_temp_archive and run annual > 5-year purge sweep
    let targetArchivePool = archivePool
    if (!targetArchivePool) {
      await ensureTempArchiveDatabaseExists()
      ownArchivePool = createArchivePool()
      targetArchivePool = ownArchivePool
    }
    await ensureArchiveSchemaAndIndexes(targetArchivePool)
    const archiveReport = await archiveExpiredJobsOverOneYear(pool, targetArchivePool)
    const annualPurgeReport = await purgeArchivedJobsOverFiveYears(targetArchivePool)

    // 7. Export static JSON feed snapshot for static/CDN/Hostinger fallback
    const snapshotFile = await exportLiveJobsSnapshot(pool, targetArchivePool)

    // 8. Weekly Anti-Gambling & Expired-Domain Link Auditor + Auto-Replacement (runs once every 7 days)
    const weeklyLinkAudit = await runWeeklyLinkAuditAndReplace({
      pool,
      force: trigger === 'manual_link_audit',
      trigger,
    }).catch((err) => ({ skipped: true, error: err.message }))

    // 9. Monthly AI Career Article Writer (1 new article/month) & Daily Real Job Fair Scraper
    const { rows: activeSampleRows } = await pool
      .query(`SELECT id, title, department, category, positions, deadline, posted, created_at FROM jobs WHERE deadline IS NULL OR deadline >= CURRENT_DATE ORDER BY positions DESC NULLS LAST, id DESC LIMIT 450`)
      .catch(() => ({ rows: [] }))
    const articleReport = await ensureMonthlyArticleGenerated({ activeJobs: activeSampleRows })
    const jobFairReport = await syncDailyJobFairs()
    const facebookRecapReport = await generateAndMaybePublishFacebookRecap({
      jobs: activeSampleRows,
    }).catch((err) => ({ publishResult: { status: 'failed', reason: err.message } }))

    const totals = ingestSummary.results.reduce(
      (acc, item) => ({
        discovered: acc.discovered + (item.discovered || 0),
        inserted: acc.inserted + (item.inserted || 0),
        updated: acc.updated + (item.updated || 0),
        failedSources: acc.failedSources + (item.failed ? 1 : 0),
      }),
      { discovered: 0, inserted: 0, updated: 0, failedSources: 0 },
    )

    return {
      trigger,
      finishedAt: new Date().toISOString(),
      masterSourcesTotal: masterImport.imported,
      sourcesChecked: ingestSummary.sourcesChecked,
      ...totals,
      ...maintenance,
      ...archiveReport,
      ...annualPurgeReport,
      weeklyLinkAudit,
      facebookRecap: facebookRecapReport?.publishResult || null,
      monthlyArticle: articleReport,
      activeJobFair: jobFairReport?.activePopupFair?.title || null,
      probedPendingSources: discoveryProbe.probed,
      snapshotFile,
      results: ingestSummary.results,
    }
  } finally {
    if (ownArchivePool) await ownArchivePool.end()
  }
}

function createDailyMorningScheduler({
  pool,
  archivePool = null,
  timeString = process.env.DAILY_INGEST_TIME || DEFAULT_MORNING_TIME,
  timeZone = process.env.DAILY_INGEST_TIMEZONE || DEFAULT_TIMEZONE,
  sourcesFile = process.env.JOB_SOURCES_FILE
    ? path.resolve(__dirname, process.env.JOB_SOURCES_FILE)
    : DEFAULT_SOURCES_FILE,
  catchUpOnStart = process.env.DAILY_INGEST_CATCHUP !== 'false',
  logger = console,
} = {}) {
  const schedule = parseScheduleTime(timeString)
  let timer = null
  let running = false
  let lastRunAt = null
  let lastSummary = null
  let lastError = null
  let nextRunAt = null

  async function runNow(trigger = 'manual') {
    if (running) {
      return { skipped: true, reason: 'already_running', lastRunAt, nextRunAt }
    }
    running = true
    lastError = null
    try {
      logger.log(`🌅 [Scheduler] Starting official gov job ingest (${trigger})...`)
      const summary = await executeMorningUpdate({ pool, archivePool, sourcesFile, trigger })
      lastRunAt = summary.finishedAt
      lastSummary = summary
      logger.log(
        `✅ [Scheduler] Completed (${trigger}): ${summary.sourcesChecked} sources, discovered ${summary.discovered}, inserted ${summary.inserted}, archived (>3m): ${summary.archivedNow} (temp DB total: ${summary.totalInTempArchive})`,
      )
      return summary
    } catch (err) {
      lastError = err.message
      logger.error(`❌ [Scheduler] Update failed (${trigger}):`, err.message)
      throw err
    } finally {
      running = false
    }
  }

  function scheduleNextTick() {
    if (timer) clearTimeout(timer)
    const next = computeNextMorningRun(new Date(), {
      hour: schedule.hour,
      minute: schedule.minute,
      timeZone,
    })
    nextRunAt = next.nextRunAt.toISOString()
    timer = setTimeout(async () => {
      try {
        await runNow('scheduled_morning')
      } catch {
        // logged in runNow
      } finally {
        scheduleNextTick()
      }
    }, next.delayMs)
    if (typeof timer.unref === 'function') timer.unref()
  }

  async function start() {
    scheduleNextTick()
    const check = await hasSuccessfulRunToday(pool, timeZone)
    if (check.lastRunAt && !lastRunAt) {
      lastRunAt = check.lastRunAt
    }

    const zonedNow = getZonedDateParts(new Date(), timeZone)
    const isPastMorningWindow =
      zonedNow.hour > schedule.hour ||
      (zonedNow.hour === schedule.hour && zonedNow.minute >= schedule.minute)

    if (catchUpOnStart && isPastMorningWindow && !check.ranToday) {
      runNow('morning_catchup').catch(() => {})
    }

    logger.log(
      `⏰ [Scheduler] Daily morning update active at ${schedule.formatted} (${timeZone}) — next run: ${nextRunAt}`,
    )
  }

  function stop() {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }

  async function getStatus() {
    const [dbCheck, lastLinkAudit] = await Promise.all([
      hasSuccessfulRunToday(pool, timeZone),
      loadLastWeeklyAuditReport(),
    ])
    return {
      enabled: Boolean(timer),
      running,
      scheduleTime: schedule.formatted,
      timeZone,
      cadence: 'daily_morning',
      weeklyLinkAuditCadence: 'weekly_7_days',
      lastLinkAudit,
      officialSourcesOnly: true,
      ranToday: dbCheck.ranToday,
      lastRunAt: lastRunAt || dbCheck.lastRunAt,
      nextRunAt,
      lastError,
      lastSummary: lastSummary
        ? {
            trigger: lastSummary.trigger,
            sourcesChecked: lastSummary.sourcesChecked,
            discovered: lastSummary.discovered,
            inserted: lastSummary.inserted,
            updated: lastSummary.updated,
            archivedNow: lastSummary.archivedNow,
            totalInTempArchive: lastSummary.totalInTempArchive,
          }
        : null,
    }
  }

  async function runLinkAuditNow(trigger = 'admin_manual_audit') {
    const auditReport = await runWeeklyLinkAuditAndReplace({
      pool,
      force: true,
      trigger,
    })
    await exportLiveJobsSnapshot(pool, archivePool).catch(() => {})
    return auditReport
  }

  return {
    getStatus,
    runLinkAuditNow,
    runNow,
    start,
    stop,
  }
}

if (require.main === module) {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'gov_jobs',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASS,
  })

  if (process.argv.includes('--run-now')) {
    executeMorningUpdate({ pool, trigger: 'cli_run_now' })
      .then((summary) => {
        console.log(JSON.stringify(summary, null, 2))
      })
      .catch((error) => {
        console.error(JSON.stringify({ status: 'failed', error: error.message }, null, 2))
        process.exitCode = 1
      })
      .finally(() => pool.end())
  } else {
    const scheduler = createDailyMorningScheduler({ pool })
    scheduler.start()
  }
}

module.exports = {
  DEFAULT_MORNING_TIME,
  DEFAULT_TIMEZONE,
  cleanCompetitorsAndBackfillLogos,
  computeNextMorningRun,
  createDailyMorningScheduler,
  executeMorningUpdate,
  exportLiveJobsSnapshot,
  getZonedDateParts,
  hasSuccessfulRunToday,
  parseScheduleTime,
}
