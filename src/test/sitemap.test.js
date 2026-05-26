import { describe, expect, it } from 'vitest'
import { articles } from '../data/articles'
import { JOBS } from '../data/jobs'
import { buildSitemapEntries, buildSitemapXml } from '../utils/sitemap'

describe('sitemap generation', () => {
  it('exports static, job detail, and article routes', () => {
    const entries = buildSitemapEntries()

    expect(entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: '/', priority: '1.0' }),
        expect.objectContaining({ path: '/articles', priority: '0.8' }),
        expect.objectContaining({ path: `/job/${JOBS[0].id}` }),
        expect.objectContaining({ path: `/articles/${articles[0].slug}` }),
      ]),
    )
  })

  it('renders canonical hash URLs for GitHub Pages routing', () => {
    const xml = buildSitemapXml([
      { path: '/', priority: '1.0', changefreq: 'daily' },
      { path: '/job/7', priority: '0.8', changefreq: 'daily', lastmod: '2026-05-26' },
    ])

    expect(xml).toContain('<loc>https://upthawatchai.github.io/gov-jobs-aggregator/</loc>')
    expect(xml).toContain('<loc>https://upthawatchai.github.io/gov-jobs-aggregator/#/job/7</loc>')
    expect(xml).toContain('<lastmod>2026-05-26</lastmod>')
  })
})
