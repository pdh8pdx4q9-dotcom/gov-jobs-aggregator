import { articles } from '../data/articles.js'
import { JOBS } from '../data/jobs.js'
import { toAsciiCanonicalUrl } from './seo.js'

const STATIC_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/results', priority: '0.9', changefreq: 'daily' },
  { path: '/sources', priority: '0.8', changefreq: 'weekly' },
  { path: '/articles', priority: '0.8', changefreq: 'weekly' },
  { path: '/contact', priority: '0.6', changefreq: 'monthly' },
  { path: '/notify', priority: '0.5', changefreq: 'monthly' },
  { path: '/favorites', priority: '0.4', changefreq: 'weekly' },
]

export function buildSitemapEntries({ jobs = JOBS, articleList = articles } = {}) {
  const jobRoutes = jobs
    .filter((job) => job?.id)
    .map((job) => ({
      path: `/job/${job.id}`,
      priority: job.hot ? '0.9' : '0.8',
      changefreq: 'daily',
      lastmod: normalizeDate(job.posted),
    }))

  const articleRoutes = articleList
    .filter((article) => article?.slug)
    .map((article) => ({
      path: `/articles/${article.slug}`,
      priority: '0.7',
      changefreq: 'monthly',
      lastmod: normalizeDate(article.publishedAt),
    }))

  return [...STATIC_ROUTES, ...jobRoutes, ...articleRoutes]
}

export function buildSitemapXml(entries = buildSitemapEntries()) {
  const urls = entries
    .filter((entry) => !String(entry?.path || '').startsWith('/admin'))
    .map((entry) => {
      const lastmod = entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ''
      return `  <url>
    <loc>${escapeXml(toAsciiCanonicalUrl(entry.path))}</loc>${lastmod}
    <changefreq>${escapeXml(entry.changefreq)}</changefreq>
    <priority>${escapeXml(entry.priority)}</priority>
  </url>`
    })

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`
}

function normalizeDate(value) {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString().slice(0, 10)
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}
