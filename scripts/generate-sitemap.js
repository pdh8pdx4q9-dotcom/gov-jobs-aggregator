import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { buildSitemapEntries, buildSitemapXml } from '../src/utils/sitemap.js'

const outputPath = resolve('public/sitemap.xml')
let liveJobs = undefined

try {
  const raw = await readFile(resolve('public/data/live-jobs.json'), 'utf8')
  const parsed = JSON.parse(raw)
  if (Array.isArray(parsed?.jobs) && parsed.jobs.length > 0) {
    liveJobs = parsed.jobs
  }
} catch {
  // fall back to built-in seed jobs when snapshot does not exist yet
}

const entries = buildSitemapEntries(liveJobs ? { jobs: liveJobs } : {})
await writeFile(outputPath, buildSitemapXml(entries), 'utf8')

console.log(`Generated ${outputPath} (${entries.length} URLs)`)
