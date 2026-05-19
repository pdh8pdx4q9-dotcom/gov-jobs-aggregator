require('dotenv').config()
const express = require('express')
const cors = require('cors')
const { Pool } = require('pg')
const { withCanonicalApplyUrl } = require('./jobLinks')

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
        SELECT
          COUNT(*)::int AS total_jobs,
          COALESCE(SUM(positions), 0)::int AS total_positions,
          COUNT(*) FILTER (WHERE deadline IS NULL OR deadline >= CURRENT_DATE)::int AS open_jobs,
          MAX(created_at)::date AS latest_update
        FROM jobs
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
  } catch (err) {
    res.status(500).json({ error: 'Database error' })
  }
})

app.listen(PORT, () => console.log(`🏛️ Gov Jobs API running on http://localhost:${PORT}`))
