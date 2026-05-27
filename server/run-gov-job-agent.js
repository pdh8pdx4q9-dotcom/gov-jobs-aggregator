require('dotenv').config()
const { Pool } = require('pg')
const { runIntelligenceAgent } = require('./govJobIntelligence')

const dryRun = process.argv.includes('--dry-run')

const pool = dryRun ? null : new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'gov_jobs',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || '1234',
})

runIntelligenceAgent({ pool, dryRun })
  .then((summary) => {
    console.log(JSON.stringify(summary, null, 2))
  })
  .catch((error) => {
    console.error(JSON.stringify({
      generatedAt: new Date().toISOString(),
      status: 'failed',
      error: error.message,
    }, null, 2))
    process.exitCode = 1
  })
  .finally(async () => {
    if (pool) await pool.end()
  })
