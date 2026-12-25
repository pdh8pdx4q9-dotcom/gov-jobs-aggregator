import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { articles as staticArticles } from '../src/data/articles.js'
import { buildSitemapEntries, buildSitemapXml } from '../src/utils/sitemap.js'

const outputPath = resolve('public/sitemap.xml')
let liveJobs = undefined
let mergedArticles = [...staticArticles]

try {
  const raw = await readFile(resolve('public/data/live-jobs.json'), 'utf8')
  const parsed = JSON.parse(raw)
  if (Array.isArray(parsed?.jobs) && parsed.jobs.length > 0) {
    liveJobs = parsed.jobs
  }
} catch {
  // fall back to built-in seed jobs when snapshot does not exist yet
}

try {
  const rawArticles = await readFile(resolve('public/data/generated-articles.json'), 'utf8')
  const parsedArticles = JSON.parse(rawArticles)
  const genList = Array.isArray(parsedArticles?.articles) ? parsedArticles.articles : []
  const seenSlugs = new Set(mergedArticles.map((a) => a.slug))
  for (const item of genList) {
    if (item?.slug && !seenSlugs.has(item.slug)) {
      mergedArticles.unshift(item)
      seenSlugs.add(item.slug)
    }
  }
} catch {
  // no generated monthly articles file yet
}

const entries = buildSitemapEntries({
  ...(liveJobs ? { jobs: liveJobs } : {}),
  articleList: mergedArticles,
})
await writeFile(outputPath, buildSitemapXml(entries), 'utf8')

console.log(`Generated ${outputPath} (${entries.length} URLs, including ${mergedArticles.length} SEO articles)`)
