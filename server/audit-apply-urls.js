require('dotenv').config()
const fs = require('fs')
const path = require('path')
const { Pool } = require('pg')
const { resolveCanonicalApplyUrl } = require('./jobLinks')

const args = new Set(process.argv.slice(2))
const useSeed = args.has('--seed')
const useJson = args.has('--json')
const failOnFallback = args.has('--fail-on-fallback')

function formatSourceKey(job = {}) {
  return String(job.raw_source || job.source || job.department || 'unknown').trim() || 'unknown'
}

function summarizeJobs(jobs) {
  const strategyCounts = new Map()
  const fallbackCounts = new Map()
  const flaggedJobs = []

  for (const job of jobs) {
    const resolution = resolveCanonicalApplyUrl(job)
    strategyCounts.set(
      resolution.strategy,
      (strategyCounts.get(resolution.strategy) || 0) + 1
    )

    if (resolution.strategy === 'official_source' || resolution.strategy === 'missing') {
      const key = formatSourceKey(job)
      fallbackCounts.set(key, (fallbackCounts.get(key) || 0) + 1)
      flaggedJobs.push({
        title: job.title,
        department: job.department,
        source: key,
        strategy: resolution.strategy,
        applyUrl: resolution.url || '(none)',
      })
    }
  }

  return {
    total: jobs.length,
    strategyCounts: Array.from(strategyCounts.entries()).sort((a, b) => a[0].localeCompare(b[0])),
    fallbackCounts: Array.from(fallbackCounts.entries()).sort((a, b) => b[1] - a[1]),
    flaggedJobs,
  }
}

function hasFallbackIssues(summary) {
  return summary.flaggedJobs.some(job =>
    job.strategy === 'official_source' || job.strategy === 'missing'
  )
}

function toSerializableSummary(summary, label) {
  return {
    label,
    total: summary.total,
    strategyCounts: Object.fromEntries(summary.strategyCounts),
    fallbackCounts: Object.fromEntries(summary.fallbackCounts),
    flaggedJobs: summary.flaggedJobs,
  }
}

function printSummary(summary, label) {
  console.log(`Apply URL audit: ${label}`)
  console.log(`Total jobs: ${summary.total}`)
  console.log('')
  console.log('Strategy counts:')

  for (const [strategy, count] of summary.strategyCounts) {
    console.log(`- ${strategy}: ${count}`)
  }

  if (!summary.flaggedJobs.length) {
    console.log('')
    console.log('No fallback or missing apply URLs found.')
    return
  }

  console.log('')
  console.log('Fallback sources:')
  for (const [source, count] of summary.fallbackCounts.slice(0, 10)) {
    console.log(`- ${source}: ${count}`)
  }

  console.log('')
  console.log('Sample flagged jobs:')
  for (const job of summary.flaggedJobs.slice(0, 12)) {
    console.log(`- [${job.strategy}] ${job.department} :: ${job.title}`)
    console.log(`  source=${job.source}`)
    console.log(`  apply=${job.applyUrl}`)
  }
}

async function loadJobsFromDatabase() {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'gov_jobs',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASS || '1234',
  })

  try {
    const { rows } = await pool.query(`
      SELECT id, title, department, source, raw_source, url, apply_url
      FROM jobs
      ORDER BY created_at DESC NULLS LAST, id DESC
    `)
    return rows
  } finally {
    await pool.end()
  }
}

function loadJobsFromSeed() {
  const seedPath = path.join(__dirname, 'jobs-seed.json')
  return JSON.parse(fs.readFileSync(seedPath, 'utf8'))
}

async function main() {
  const jobs = useSeed ? loadJobsFromSeed() : await loadJobsFromDatabase()
  const summary = summarizeJobs(jobs)
  const label = useSeed ? 'seed data' : 'database'

  if (useJson) {
    console.log(JSON.stringify(toSerializableSummary(summary, label), null, 2))
  } else {
    printSummary(summary, label)
  }

  if (failOnFallback && hasFallbackIssues(summary)) {
    process.exitCode = 2
  }
}

function formatAuditError(error) {
  const parts = []

  if (error && typeof error.message === 'string' && error.message.trim()) {
    parts.push(error.message.trim())
  }

  if (error && error.code) {
    parts.push(`code=${error.code}`)
  }

  if (error && error.code === 'EPERM') {
    parts.push('database access is blocked by the current environment permissions')
  }

  return parts.join(' | ') || 'Unknown error'
}

if (require.main === module) {
  main().catch(error => {
    console.error('Apply URL audit failed.')
    console.error(formatAuditError(error))
    process.exit(1)
  })
}

module.exports = {
  formatAuditError,
  hasFallbackIssues,
  summarizeJobs,
  toSerializableSummary,
}
