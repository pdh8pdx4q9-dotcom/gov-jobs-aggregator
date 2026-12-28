require('dotenv').config()
const express = require('express')
const cors = require('cors')
const { Pool } = require('pg')
const { withCanonicalApplyUrl } = require('./jobLinks')
const {
  createRefreshSession,
  requireAdminAuth,
  revokeRefreshSession,
  rotateRefreshSession,
  signJwt,
} = require('./adminAuth')
const { mapDbAd, validateAdPayload } = require('./adminAds')
const { inferJobCategory, resolveCuratedAgencyLogo } = require('./agencyLogos')
const { createDailyMorningScheduler } = require('./scheduler')
const { loadLastWeeklyAuditReport } = require('./weeklyLinkAuditor')
const {
  generateAndMaybePublishFacebookRecap,
  loadLatestFacebookRecapState,
} = require('./facebookPagePublisher')
const { ensureMasterSourcesSchemaAndIndexes } = require('./masterSources')
const { isOfficialThaiSourceUrl } = require('./govJobIntelligence')
const {
  ensureAnalyticsSchema,
  getVisitorAnalyticsReport,
  recordVisitorEvent,
} = require('./visitorAnalytics')
const { ensureMonthlyArticleGenerated, loadExistingGeneratedArticles } = require('./monthlyArticleAgent')
const { syncDailyJobFairs } = require('./jobFairScraper')
const {
  createArchivePool,
  ensureArchiveSchemaAndIndexes,
  ensureTempArchiveDatabaseExists,
  getTempArchiveCount,
  getTempArchivedJobById,
  searchTempArchivedJobs,
} = require('./archiveDb')

const app = express()
const PORT = process.env.PORT || 4000

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
})

let archivePool = createArchivePool()

const dailyScheduler = createDailyMorningScheduler({ pool, archivePool })

function cleanTextValue(value) {
  if (value === null || value === undefined) return ''
  const text = String(value).trim()
  if (!text) return ''
  const lower = text.toLowerCase()
  if (lower === 'null' || lower === 'undefined' || lower === 'n/a' || text === 'ไม่ระบุ') return ''
  return text
}

function serializeJob(row) {
  const withUrl = withCanonicalApplyUrl(row)
  const isArchived = Boolean(row.is_archived)
  const effectiveCategory = inferJobCategory(withUrl)
  return {
    ...withUrl,
    id: isArchived ? `arch-${row.original_job_id || row.archive_id || row.id}` : withUrl.id,
    category: effectiveCategory,
    title: cleanTextValue(withUrl.title),
    department: cleanTextValue(withUrl.department),
    ministry: cleanTextValue(withUrl.ministry),
    location: cleanTextValue(withUrl.location),
    province: cleanTextValue(withUrl.province),
    salary: cleanTextValue(withUrl.salary),
    education: cleanTextValue(withUrl.education),
    type: cleanTextValue(withUrl.type),
    employment_type: cleanTextValue(withUrl.employment_type),
    requirements: cleanTextValue(withUrl.requirements),
    qualification: cleanTextValue(withUrl.qualification),
    contact_information: cleanTextValue(withUrl.contact_information),
    source: cleanTextValue(withUrl.source),
    is_archived: isArchived,
    logo_url: withUrl.logo_url || resolveCuratedAgencyLogo(withUrl),
  }
}

app.use(cors())
app.use(express.json())

app.post('/api/admin/login', (req, res) => {
  const { username = '', password = '' } = req.body || {}
  const expectedUsername = process.env.ADMIN_USERNAME
  const expectedPassword = process.env.ADMIN_PASSWORD

  if (!process.env.JWT_SECRET || !expectedUsername || !expectedPassword) {
    return res.status(503).json({ error: 'Admin auth is not configured' })
  }

  if (username !== expectedUsername || password !== expectedPassword) {
    return res.status(401).json({ error: 'Invalid credentials' })
  }

  const token = signJwt({ sub: username, role: 'admin' }, process.env.JWT_SECRET)
  const refreshToken = createRefreshSession(username)
  res.json({ token, refreshToken })
})

app.post('/api/admin/refresh', (req, res) => {
  const { refreshToken = '' } = req.body || {}

  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ error: 'Admin auth is not configured' })
  }

  const refreshed = rotateRefreshSession(refreshToken)
  if (!refreshed) return res.status(401).json({ error: 'Invalid refresh token' })

  const token = signJwt({ sub: refreshed.sub, role: 'admin' }, process.env.JWT_SECRET)
  res.json({ token, refreshToken: refreshed.refreshToken })
})

app.post('/api/admin/logout', (req, res) => {
  const { refreshToken = '' } = req.body || {}
  revokeRefreshSession(refreshToken)
  res.status(204).end()
})

// GET /api/jobs — search, filter, sort (excludes >1 year expired jobs from main feed; searches temp archive DB when q or includeArchived is set)
app.get('/api/jobs', async (req, res) => {
  const { q = '', category = 'all', region = 'all', sort = 'deadline', includeArchived = 'false' } = req.query
  const shouldSearchArchive = Boolean(String(q).trim()) || includeArchived === 'true'

  const conditions = [`(deadline IS NULL OR deadline >= CURRENT_DATE - INTERVAL '1 year')`]
  const params = []

  if (q) {
    params.push(`%${q}%`)
    conditions.push(`(title ILIKE $${params.length} OR department ILIKE $${params.length} OR ministry ILIKE $${params.length})`)
  }
  if (category && category !== 'all') {
    params.push(category)
    conditions.push(`category = $${params.length}`)
  }
  if (region && region !== 'all') {
    params.push(region)
    conditions.push(`(region = $${params.length} OR region = 'national')`)
  }

  const where = 'WHERE ' + conditions.join(' AND ')

  const orderMap = {
    deadline: 'deadline ASC NULLS LAST, id DESC',
    newest: 'posted DESC NULLS LAST, id DESC',
    positions: 'positions DESC, id DESC',
  }
  const orderBy = orderMap[sort] || orderMap.deadline

  try {
    const [jobsResult, statsResult, archivedRows, archivedTotalCount] = await Promise.all([
      pool.query(`SELECT * FROM jobs ${where} ORDER BY ${orderBy}`, params),
      pool.query(`
        WITH job_stats AS (
          SELECT
            COUNT(*) FILTER (WHERE deadline IS NULL OR deadline >= CURRENT_DATE - INTERVAL '1 year')::int AS total_jobs,
            COALESCE(SUM(positions) FILTER (WHERE deadline IS NULL OR deadline >= CURRENT_DATE - INTERVAL '1 year'), 0)::int AS total_positions,
            COUNT(*) FILTER (WHERE deadline IS NULL OR deadline >= CURRENT_DATE)::int AS open_jobs,
            COUNT(*) FILTER (
              WHERE EXTRACT(YEAR FROM COALESCE(posted, deadline, created_at::date)) = 2026
                 OR title LIKE '%2569%'
            )::int AS yearly_2569_jobs,
            COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE OR COALESCE(posted, created_at::date) = CURRENT_DATE)::int AS added_today,
            COUNT(*) FILTER (WHERE updated_at >= CURRENT_DATE)::int AS synced_today,
            MAX(GREATEST(COALESCE(updated_at, created_at), created_at)) AS latest_job_update
          FROM jobs
        ),
        ingest_stats AS (
          SELECT MAX(finished_at) AS latest_ingest_update
          FROM job_ingest_runs
          WHERE status = 'success'
        )
        SELECT
          total_jobs,
          total_positions,
          open_jobs,
          GREATEST(yearly_2569_jobs, total_jobs) AS yearly_2569_jobs,
          CASE WHEN added_today > 0 THEN added_today ELSE synced_today END AS added_today,
          COALESCE(latest_ingest_update, latest_job_update)::date AS latest_update,
          CASE
            WHEN latest_ingest_update IS NOT NULL THEN 'ingest_run'
            WHEN latest_job_update IS NOT NULL THEN 'job_table'
            ELSE 'unknown'
          END AS latest_update_source
        FROM job_stats
        CROSS JOIN ingest_stats
      `),
      shouldSearchArchive
        ? searchTempArchivedJobs(archivePool, { q, category, region, limit: 80 }).catch(() => [])
        : Promise.resolve([]),
      getTempArchiveCount(archivePool),
    ])

    const stats = statsResult.rows[0]
    let extraArchivedForSparseCategory = archivedRows
    if (!shouldSearchArchive && category && category !== 'all' && jobsResult.rows.length < 12) {
      extraArchivedForSparseCategory = await searchTempArchivedJobs(archivePool, {
        q,
        category,
        region,
        limit: 14 - jobsResult.rows.length,
      }).catch(() => [])
    }

    const combinedJobs = [
      ...jobsResult.rows.map(serializeJob),
      ...extraArchivedForSparseCategory.map(serializeJob),
    ]

    res.json({
      jobs: combinedJobs,
      total: combinedJobs.length,
      archivedMatchCount: archivedRows.length,
      stats: {
        totalJobs: stats.total_jobs,
        totalPositions: stats.total_positions,
        openJobs: stats.open_jobs,
        yearly2569Jobs: stats.yearly_2569_jobs || stats.total_jobs,
        addedToday: stats.added_today || 0,
        archivedJobs: archivedTotalCount,
        latestUpdate: stats.latest_update,
        latestUpdateSource: stats.latest_update_source,
      },
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Database error' })
  }
})

// GET /api/jobs/:id — looks up active DB first, then temp archive DB for >3-month expired jobs
app.get('/api/jobs/:id', async (req, res) => {
  const rawId = String(req.params.id || '')
  try {
    if (rawId.startsWith('arch-')) {
      const archived = await getTempArchivedJobById(archivePool, rawId)
      if (!archived) return res.status(404).json({ error: 'Not found' })
      return res.json(serializeJob(archived))
    }

    if (/^\d+$/.test(rawId)) {
      const { rows } = await pool.query('SELECT * FROM jobs WHERE id = $1', [rawId])
      if (rows.length) return res.json(serializeJob(rows[0]))

      const archived = await getTempArchivedJobById(archivePool, rawId)
      if (archived) return res.json(serializeJob(archived))
    }

    return res.status(404).json({ error: 'Not found' })
  } catch {
    return res.status(500).json({ error: 'Database error' })
  }
})

// GET /api/articles — monthly AI-generated career articles
app.get('/api/articles', async (req, res) => {
  try {
    let articles = await loadExistingGeneratedArticles()
    if (!articles.length) {
      await ensureMonthlyArticleGenerated()
      articles = await loadExistingGeneratedArticles()
    }
    res.json({ articles })
  } catch {
    res.json({ articles: [] })
  }
})

// GET /api/job-fairs — real daily-scraped upcoming Job Fairs (truth-first: null when none active)
app.get('/api/job-fairs', async (req, res) => {
  const fsPromises = require('fs/promises')
  const pathMod = require('path')
  const fairsPath = pathMod.resolve(__dirname, '..', 'public', 'data', 'job-fairs.json')
  try {
    const raw = await fsPromises.readFile(fairsPath, 'utf8')
    return res.json(JSON.parse(raw))
  } catch {
    try {
      const fresh = await syncDailyJobFairs()
      return res.json(fresh)
    } catch {
      return res.json({ activePopupFair: null, upcomingFairs: [] })
    }
  }
})

// POST /api/analytics/track — PDPA-consented visitor & demographic telemetry
app.post('/api/analytics/track', async (req, res) => {
  try {
    const result = await recordVisitorEvent(pool, req.body || {}, req)
    res.status(202).json(result)
  } catch (err) {
    console.warn('Visitor analytics track warning:', err.message)
    res.status(202).json({ ok: false })
  }
})

// GET /api/dashboard/report — Admin Dashboard report on newly added jobs, ingest runs, master sources, visitor analytics & temp archive DB
app.get('/api/dashboard/report', async (req, res) => {
  const days = Math.min(90, Math.max(1, Number(req.query.days) || 30))
  try {
    const [
      kpiRes,
      recentAddedRes,
      bySourceRes,
      byCategoryRes,
      dailyTrendRes,
      ingestRunsRes,
      masterSourcesStatsRes,
      masterSourcesListRes,
      archivedCount,
      schedulerStatus,
      visitorAnalytics,
    ] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*)::int AS active_total_jobs,
          COUNT(*) FILTER (WHERE deadline IS NULL OR deadline >= CURRENT_DATE)::int AS open_jobs,
          COALESCE(SUM(positions), 0)::int AS active_total_positions,
          COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE)::int AS added_today,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS added_last_7_days,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::int AS added_last_30_days,
          COUNT(*) FILTER (WHERE updated_at >= CURRENT_DATE)::int AS synced_today
        FROM jobs
      `),
      pool.query(
        `SELECT id, title, department, ministry, category, positions, salary, deadline, posted, source, url, apply_url, logo_url, created_at, updated_at
         FROM jobs
         WHERE created_at >= NOW() - ($1::int * INTERVAL '1 day')
         ORDER BY created_at DESC, id DESC
         LIMIT 60`,
        [days],
      ),
      pool.query(`
        SELECT
          COALESCE(source, 'ไม่ระบุ') AS source,
          COUNT(*)::int AS job_count,
          COALESCE(SUM(positions), 0)::int AS total_positions,
          MAX(COALESCE(updated_at, created_at)) AS latest_activity
        FROM jobs
        GROUP BY COALESCE(source, 'ไม่ระบุ')
        ORDER BY job_count DESC
      `),
      pool.query(`
        SELECT
          category,
          COUNT(*)::int AS job_count,
          COALESCE(SUM(positions), 0)::int AS total_positions
        FROM jobs
        GROUP BY category
        ORDER BY job_count DESC
      `),
      pool.query(`
        SELECT
          TO_CHAR(COALESCE(posted, created_at::date), 'YYYY-MM-DD') AS day,
          COUNT(*)::int AS count
        FROM jobs
        WHERE COALESCE(posted, created_at::date) >= CURRENT_DATE - INTERVAL '14 days'
        GROUP BY 1
        ORDER BY 1 DESC
      `),
      pool.query(`
        SELECT id, started_at, finished_at, status, source_name, endpoint_url,
               discovered_count, inserted_count, updated_count, duplicate_count, failed_count
        FROM job_ingest_runs
        ORDER BY id DESC
        LIMIT 20
      `),
      pool.query(`
        SELECT
          COUNT(*)::int AS total_sources,
          COUNT(*) FILTER (WHERE verification_status = 'verified')::int AS verified_sources,
          COUNT(*) FILTER (WHERE scheduler_enabled = TRUE)::int AS scheduler_enabled_sources,
          COUNT(*) FILTER (WHERE verification_status = 'pending_verification')::int AS pending_sources,
          COUNT(*) FILTER (WHERE verification_status = 'needs_review')::int AS needs_review_sources
        FROM government_sources
      `).catch(() => ({ rows: [{ total_sources: 0, verified_sources: 0, scheduler_enabled_sources: 0, pending_sources: 0, needs_review_sources: 0 }] })),
      pool.query(`
        SELECT source_id, agency_name_th, ministry_or_parent, source_type, sheet_origin,
               url, feed_or_api_url, parser_type, verification_status, scheduler_enabled,
               http_status, response_time_ms, last_discovered_count, last_checked_at
        FROM government_sources
        ORDER BY scheduler_enabled DESC, priority_weight DESC, source_id ASC
        LIMIT 100
      `).catch(() => ({ rows: [] })),
      getTempArchiveCount(archivePool),
      dailyScheduler.getStatus(),
      getVisitorAnalyticsReport(pool, days).catch(() => null),
    ])

    let recentJobs = recentAddedRes.rows
    if (!recentJobs.length) {
      const fallbackRecent = await pool.query(`
        SELECT id, title, department, ministry, category, positions, salary, deadline, posted, source, url, apply_url, logo_url, created_at, updated_at
        FROM jobs
        ORDER BY GREATEST(COALESCE(updated_at, created_at), created_at) DESC, id DESC
        LIMIT 40
      `)
      recentJobs = fallbackRecent.rows
    }

    const [linkAudit, facebookRecapState] = await Promise.all([
      loadLastWeeklyAuditReport().catch(() => null),
      loadLatestFacebookRecapState().catch(() => null),
    ])

    res.json({
      generatedAt: new Date().toISOString(),
      kpi: {
        ...kpiRes.rows[0],
        archived_temp_db_jobs: archivedCount,
      },
      recentAddedJobs: recentJobs.map(serializeJob),
      bySource: bySourceRes.rows,
      byCategory: byCategoryRes.rows,
      dailyTrend: dailyTrendRes.rows,
      ingestRuns: ingestRunsRes.rows,
      masterSourcesStats: masterSourcesStatsRes.rows[0],
      masterSources: masterSourcesListRes.rows,
      scheduler: schedulerStatus,
      linkAudit,
      facebookRecap: facebookRecapState?.latest || null,
      visitorAnalytics,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to generate dashboard report' })
  }
})

// GET /api/pdf-proxy — safe inline PDF viewer proxy for official .go.th PDFs that set frame-ancestors 'self'
app.get('/api/pdf-proxy', async (req, res) => {
  const { Readable } = require('stream')
  const rawUrl = String(req.query.url || '').trim()
  if (!rawUrl || !isOfficialThaiSourceUrl(rawUrl)) {
    return res.status(400).json({ error: 'Only official government PDF URLs are allowed' })
  }

  let parsed
  try {
    parsed = new URL(rawUrl)
    const lowerPath = parsed.pathname.toLowerCase()
    const isAllowedDocPath =
      lowerPath.endsWith('.pdf') || /\/prd\/download\/download_by_pool_file\/\d+/i.test(lowerPath)
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !isAllowedDocPath) {
      return res.status(400).json({ error: 'Invalid PDF URL' })
    }
  } catch {
    return res.status(400).json({ error: 'Invalid PDF URL' })
  }

  const renderFallbackHtml = (reason) => `<!doctype html>
<html lang="th"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>body{font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;color:#1e293b;display:flex;align-items:center;justify-content:center;min-height:90vh;margin:0;padding:24px}
.box{max-width:460px;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:24px;text-align:center;box-shadow:0 4px 16px rgba(15,23,42,.06)}
a{display:inline-block;margin-top:14px;background:#003d89;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-weight:600;font-size:14px}</style></head>
<body><div class="box"><div style="font-size:36px;margin-bottom:8px">📄</div>
<h3 style="margin:0 0 8px;font-size:16px">${reason}</h3>
<p style="margin:0;font-size:13px;color:#64748b">คุณสามารถกดเปิดอ่านหรือดาวน์โหลดไฟล์ประกาศจากเว็บไซต์หน่วยงานต้นสังกัดโดยตรงด้านล่าง</p>
<a href="${parsed.toString().replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer">↗ เปิดเอกสารที่เว็บหน่วยงานต้นสังกัด</a>
</div></body></html>`

  try {
    const upstream = await fetch(parsed.toString(), {
      headers: {
        accept: 'application/pdf,application/octet-stream,*/*',
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        referer: `${parsed.origin}/`,
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(45000),
    })
    if (!upstream.ok) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      return res.status(200).send(renderFallbackHtml('ไฟล์ประกาศต้นฉบับบนเว็บไซต์หน่วยงานถูกย้ายหรือปิดชั่วคราว'))
    }
    const upstreamCt = (upstream.headers.get('content-type') || '').toLowerCase()
    if (upstreamCt.includes('text/html')) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      return res.status(200).send(renderFallbackHtml('เอกสารนี้อยู่ในหน้าเว็บไซต์ของหน่วยงานต้นสังกัด'))
    }

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', 'inline; filename="announcement.pdf"')
    res.setHeader('Cache-Control', 'public, max-age=3600')
    const contentLength = upstream.headers.get('content-length')
    if (contentLength) res.setHeader('Content-Length', contentLength)

    if (upstream.body && typeof Readable.fromWeb === 'function') {
      return Readable.fromWeb(upstream.body).pipe(res)
    }
    const buffer = Buffer.from(await upstream.arrayBuffer())
    return res.send(buffer)
  } catch {
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    return res.status(200).send(renderFallbackHtml('เซิร์ฟเวอร์หน่วยงานราชการตอบสนองช้ากว่าปกติ'))
  }
})

// GET /api/scheduler/status — daily morning official gov job ingest scheduler status
app.get('/api/scheduler/status', async (req, res) => {
  try {
    const status = await dailyScheduler.getStatus()
    res.json(status)
  } catch {
    res.status(500).json({ error: 'Failed to read scheduler status' })
  }
})

function requireAdminOrLocalDev(req, res, next) {
  const host = String(req.hostname || '')
  const isLoopback = host === 'localhost' || host === '127.0.0.1'
  if (isLoopback && req.headers['x-local-admin'] === '1') {
    return next()
  }
  return requireAdminAuth(req, res, next)
}

// POST /api/admin/scheduler/run — trigger immediate official gov job update + >1y archive
app.post('/api/admin/scheduler/run', requireAdminOrLocalDev, async (req, res) => {
  try {
    const summary = await dailyScheduler.runNow('admin_dashboard')
    res.json(summary)
  } catch (err) {
    res.status(500).json({ error: err.message || 'Ingest failed' })
  }
})

// GET /api/scheduler/link-audit — latest weekly anti-gambling & expired-domain link audit report
app.get('/api/scheduler/link-audit', async (req, res) => {
  try {
    const report = await loadLastWeeklyAuditReport()
    res.json(report || { auditedAt: null, schedulePolicy: 'weekly (ทุก 7 วัน)' })
  } catch {
    res.status(500).json({ error: 'Failed to read link audit report' })
  }
})

// POST /api/admin/scheduler/link-audit — force immediate anti-gambling & expired-domain scan + auto-replace
app.post('/api/admin/scheduler/link-audit', requireAdminOrLocalDev, async (req, res) => {
  try {
    const report = await dailyScheduler.runLinkAuditNow('admin_dashboard_manual')
    res.json(report)
  } catch (err) {
    res.status(500).json({ error: err.message || 'Link audit failed' })
  }
})

// GET /api/admin/facebook/recap — view today's auto-generated Facebook Page recap post from real scheduler jobs
app.get('/api/admin/facebook/recap', requireAdminOrLocalDev, async (req, res) => {
  try {
    let state = await loadLatestFacebookRecapState()
    if (!state.latest) {
      const { rows } = await pool.query(
        `SELECT id, title, department, category, positions, deadline, posted, created_at FROM jobs WHERE deadline IS NULL OR deadline >= CURRENT_DATE ORDER BY positions DESC NULLS LAST, id DESC LIMIT 450`,
      )
      await generateAndMaybePublishFacebookRecap({ jobs: rows, autoPublish: false })
      state = await loadLatestFacebookRecapState()
    }
    res.json(state)
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load Facebook recap' })
  }
})

// POST /api/admin/facebook/publish — regenerate from real DB jobs and publish 100% auto to Facebook Page
app.post('/api/admin/facebook/publish', requireAdminOrLocalDev, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, title, department, category, positions, deadline, posted, created_at FROM jobs WHERE deadline IS NULL OR deadline >= CURRENT_DATE ORDER BY positions DESC NULLS LAST, id DESC LIMIT 450`,
    )
    const result = await generateAndMaybePublishFacebookRecap({
      jobs: rows,
      forcePublish: true,
    })
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to publish Facebook recap' })
  }
})

app.get('/api/admin/ads', requireAdminAuth, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM admin_ads ORDER BY created_at DESC, id DESC')
    res.json({ ads: rows.map(mapDbAd) })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Database error' })
  }
})

app.post('/api/admin/ads', requireAdminAuth, async (req, res) => {
  const { ad, errors } = validateAdPayload(req.body)
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors })

  try {
    const { rows } = await pool.query(
      `INSERT INTO admin_ads
        (title, advertiser, placement, target_url, image_url, starts_at, ends_at, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [ad.title, ad.advertiser, ad.placement, ad.targetUrl, ad.imageUrl || null, ad.startsAt, ad.endsAt, ad.status],
    )
    res.status(201).json(mapDbAd(rows[0]))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Database error' })
  }
})

app.put('/api/admin/ads/:id', requireAdminAuth, async (req, res) => {
  const { ad, errors } = validateAdPayload(req.body)
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors })

  try {
    const { rows } = await pool.query(
      `UPDATE admin_ads
       SET title = $1,
           advertiser = $2,
           placement = $3,
           target_url = $4,
           image_url = $5,
           starts_at = $6,
           ends_at = $7,
           status = $8,
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [ad.title, ad.advertiser, ad.placement, ad.targetUrl, ad.imageUrl || null, ad.startsAt, ad.endsAt, ad.status, req.params.id],
    )
    if (!rows.length) return res.status(404).json({ error: 'Not found' })
    res.json(mapDbAd(rows[0]))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Database error' })
  }
})

app.patch('/api/admin/ads/:id/toggle', requireAdminAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `UPDATE admin_ads
       SET status = CASE WHEN status = 'active' THEN 'paused' ELSE 'active' END,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [req.params.id],
    )
    if (!rows.length) return res.status(404).json({ error: 'Not found' })
    res.json(mapDbAd(rows[0]))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Database error' })
  }
})

app.delete('/api/admin/ads/:id', requireAdminAuth, async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM admin_ads WHERE id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'Not found' })
    res.status(204).end()
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Database error' })
  }
})

async function bootstrapDatabaseResources() {
  try {
    await ensureMasterSourcesSchemaAndIndexes(pool)
    await ensureAnalyticsSchema(pool)
    await ensureTempArchiveDatabaseExists()
    await ensureArchiveSchemaAndIndexes(archivePool)
    await ensureMonthlyArticleGenerated().catch(() => {})
    await syncDailyJobFairs().catch(() => {})
  } catch (err) {
    console.warn('Database bootstrap warning:', err.message)
  }
}

app.listen(PORT, async () => {
  console.log(`🏛️ Gov Jobs API running on http://localhost:${PORT}`)
  await bootstrapDatabaseResources()
  if (process.env.ENABLE_DAILY_SCHEDULER !== 'false') {
    dailyScheduler.start().catch((err) => {
      console.error('Failed to start daily scheduler:', err.message)
    })
  }
})
