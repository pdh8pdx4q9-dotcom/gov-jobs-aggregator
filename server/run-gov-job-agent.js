require('dotenv').config()
const { Pool } = require('pg')
const path = require('path')
const { loadSourcesFromFile, runIntelligenceAgent } = require('./govJobIntelligence')

function parseAgentOptions(argv = process.argv, env = process.env) {
  const preflight = argv.includes('--preflight')
  const production = argv.includes('--production')
  const dryRun = preflight || argv.includes('--dry-run')
  const strict = preflight || production || argv.includes('--strict') || env.JOB_SOURCES_STRICT === '1'
  const continueOnError = production || argv.includes('--continue-on-error')
  const sourcesFlagIndex = argv.indexOf('--sources')
  const sourcesFlagValue = argv[sourcesFlagIndex + 1]
  const sourcesFile = sourcesFlagIndex >= 0
    ? sourcesFlagValue
    : env.JOB_SOURCES_FILE || ((preflight || production) ? 'job-sources.production.json' : undefined)
  const missingSourcesFlagValue = sourcesFlagIndex >= 0 && (!sourcesFlagValue || sourcesFlagValue.startsWith('--'))

  return {
    dryRun,
    preflight,
    production,
    strict,
    continueOnError,
    sourcesFile,
    missingSourcesFlagValue,
  }
}

async function main({ argv = process.argv, env = process.env } = {}) {
  const options = parseAgentOptions(argv, env)

  if (options.missingSourcesFlagValue) {
    throw new Error('--sources requires a JSON file path')
  }

  const pool = options.dryRun ? null : new Pool({
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT) || 5432,
    database: env.DB_NAME || 'gov_jobs',
    user: env.DB_USER || 'postgres',
    password: env.DB_PASS,
  })

  try {
    const sources = options.sourcesFile
      ? await loadSourcesFromFile(path.resolve(__dirname, options.sourcesFile), {
        strict: options.strict || !options.dryRun,
      })
      : undefined
    const summary = await runIntelligenceAgent({
      pool,
      dryRun: options.dryRun,
      continueOnError: options.continueOnError,
      sources,
    })
    return {
      ...summary,
      preflight: options.preflight,
      strictSourceCatalog: Boolean(options.sourcesFile && (options.strict || !options.dryRun)),
      sourcesFile: options.sourcesFile || null,
    }
  } finally {
    if (pool) await pool.end()
  }
}

if (require.main === module) {
  main()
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
}

module.exports = {
  main,
  parseAgentOptions,
}
