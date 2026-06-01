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

const app = express()
const PORT = process.env.PORT || 4000

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
})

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

// GET /api/jobs  — search, filter, sort
app.get('/api/jobs', async (req, res) => {
  const { q = '', category = 'all', region = 'all', sort = 'deadline' } = req.query

  const conditions = []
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

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : ''

  const orderMap = {
    deadline: 'deadline ASC NULLS LAST',
    newest:   'posted DESC NULLS LAST',
    positions: 'positions DESC',
  }
  const orderBy = orderMap[sort] || orderMap.deadline

  try {
    const [jobsResult, statsResult] = await Promise.all([
      pool.query(`SELECT * FROM jobs ${where} ORDER BY ${orderBy}`, params),
      pool.query(`
        WITH job_stats AS (
          SELECT
            COUNT(*)::int AS total_jobs,
            COALESCE(SUM(positions), 0)::int AS total_positions,
            COUNT(*) FILTER (WHERE deadline IS NULL OR deadline >= CURRENT_DATE)::int AS open_jobs,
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
          COALESCE(latest_ingest_update, latest_job_update)::date AS latest_update,
          CASE
            WHEN latest_ingest_update IS NOT NULL THEN 'ingest_run'
            WHEN latest_job_update IS NOT NULL THEN 'job_table'
            ELSE 'unknown'
          END AS latest_update_source
        FROM job_stats
        CROSS JOIN ingest_stats
      `),
    ])

    const stats = statsResult.rows[0]

    res.json({
      jobs: jobsResult.rows.map(withCanonicalApplyUrl),
      total: jobsResult.rows.length,
      stats: {
        totalJobs: stats.total_jobs,
        totalPositions: stats.total_positions,
        openJobs: stats.open_jobs,
        latestUpdate: stats.latest_update,
        latestUpdateSource: stats.latest_update_source,
      },
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Database error' })
  }
})

// GET /api/jobs/:id
app.get('/api/jobs/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM jobs WHERE id = $1', [req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Not found' })
    res.json(withCanonicalApplyUrl(rows[0]))
  } catch {
    res.status(500).json({ error: 'Database error' })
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

app.listen(PORT, () => console.log(`🏛️ Gov Jobs API running on http://localhost:${PORT}`))
