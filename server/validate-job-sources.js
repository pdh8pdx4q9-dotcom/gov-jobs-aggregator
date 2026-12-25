const path = require('path')
const { isOfficialThaiSourceUrl, loadSourcesFromFile } = require('./govJobIntelligence')

function parseSourcesFile(argv = process.argv, env = process.env) {
  const sourcesFlagIndex = argv.indexOf('--sources')
  if (sourcesFlagIndex >= 0) return argv[sourcesFlagIndex + 1]
  const positionalFile = argv.slice(2).find((arg) => !arg.startsWith('--'))
  return positionalFile || env.JOB_SOURCES_FILE || 'job-sources.example.json'
}

function parseStrictMode(argv = process.argv, env = process.env) {
  return argv.includes('--strict') || env.JOB_SOURCES_STRICT === '1'
}

function parseReadinessMode(argv = process.argv, env = process.env) {
  return argv.includes('--readiness') || env.JOB_SOURCES_READINESS === '1'
}

function summarizeSources(sources, { strict = false } = {}) {
  const parserCounts = sources.reduce((counts, source) => {
    counts[source.parser] = (counts[source.parser] || 0) + 1
    return counts
  }, {})

  return {
    generatedAt: new Date().toISOString(),
    status: 'valid',
    strict,
    sourceCount: sources.length,
    parserCounts,
    sources: sources.map((source) => ({
      name: source.name,
      parser: source.parser,
      baseUrl: source.baseUrl,
      officialApi: source.officialApi || null,
    })),
  }
}

function getEndpointHostname(source) {
  return new URL(source.officialApi || source.baseUrl).hostname.toLowerCase()
}

function buildSourceReadinessReport(sources, { strict = false } = {}) {
  const summary = summarizeSources(sources, { strict })
  const endpointHosts = sources.map(getEndpointHostname)
  const uniqueEndpointHosts = [...new Set(endpointHosts)]
  const parserCounts = summary.parserCounts
  const warnings = []
  const manualReview = []

  if (!strict) {
    warnings.push({
      code: 'strict_validation_disabled',
      message: 'Run strict validation before using this catalog for live ingest.',
    })
  }
  if (sources.length < 3) {
    warnings.push({
      code: 'limited_source_coverage',
      message: 'Catalog has fewer than 3 sources, so production coverage is still narrow.',
    })
  }
  if (!parserCounts.rss_jobs && !parserCounts.html_job_list && !parserCounts.standard_json_jobs) {
    warnings.push({
      code: 'single_parser_family',
      message: 'Catalog currently depends on one parser family; add verified agency RSS/JSON/HTML sources when network access is available.',
    })
  }

  for (const source of sources) {
    if (source.parser === 'html_job_list') {
      manualReview.push({
        source: source.name,
        code: 'html_selector_verification',
        message: 'Verify the live page structure and announcement selectors before relying on this HTML source.',
      })
    }
    if (source.parser === 'standard_json_jobs') {
      manualReview.push({
        source: source.name,
        code: 'json_schema_verification',
        message: 'Verify the live JSON schema maps title, organization, deadline, and official URL correctly.',
      })
    }
    if (source.parser === 'rss_jobs') {
      manualReview.push({
        source: source.name,
        code: 'feed_item_verification',
        message: 'Verify feed items include usable links and publication metadata.',
      })
    }
  }

  return {
    ...summary,
    status: warnings.length || manualReview.length ? 'ready_with_warnings' : 'ready',
    endpointHostCount: uniqueEndpointHosts.length,
    endpointHosts: uniqueEndpointHosts,
    checks: {
      strictValidation: strict,
      officialEndpointDomains: uniqueEndpointHosts.every((host) => isOfficialThaiSourceUrl(`https://${host}`)),
      parserFamilies: Object.keys(parserCounts).sort(),
      requiresManualReview: manualReview.length > 0,
    },
    warnings,
    manualReview,
  }
}

async function main() {
  const sourcesFile = parseSourcesFile()
  const strict = parseStrictMode()
  const readiness = parseReadinessMode()
  if (!sourcesFile) {
    throw new Error('--sources requires a JSON file path')
  }
  const sources = await loadSourcesFromFile(path.resolve(process.cwd(), sourcesFile), { strict })
  const output = readiness
    ? buildSourceReadinessReport(sources, { strict })
    : summarizeSources(sources, { strict })
  console.log(JSON.stringify(output, null, 2))
}

if (require.main === module) {
  main().catch((error) => {
    console.error(JSON.stringify({
      generatedAt: new Date().toISOString(),
      status: 'failed',
      error: error.message,
    }, null, 2))
    process.exitCode = 1
  })
}

module.exports = {
  buildSourceReadinessReport,
  parseReadinessMode,
  parseSourcesFile,
  parseStrictMode,
  summarizeSources,
}
