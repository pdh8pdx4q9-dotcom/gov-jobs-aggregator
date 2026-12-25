import { describe, it, expect } from 'vitest'
import { buildSeoMeta, buildStructuredData, toCanonicalUrl } from '../utils/seo'

describe('buildSeoMeta & Structured Data', () => {
  it('builds route metadata for admin ads as noindex', () => {
    const meta = buildSeoMeta('/admin/ads')

    expect(meta.title).toBe('จัดการโฆษณา | รวมงานราชการไทย')
    expect(meta.robots).toBe('noindex,nofollow')
    expect(meta.canonicalPath).toBe('/admin/ads')
    expect(buildStructuredData('/admin/ads')).toEqual([])
  })

  it('builds job detail metadata and Google Jobs JobPosting JSON-LD', () => {
    const job = {
      id: 7,
      title: 'เจ้าพนักงานธุรการ',
      department: 'กรมตัวอย่าง',
      positions: 12,
      posted: '2026-05-20',
      deadline: '2026-06-15',
    }
    const meta = buildSeoMeta('/job/7', job)

    expect(meta.title).toBe('เจ้าพนักงานธุรการ - กรมตัวอย่าง | รวมงานราชการไทย')
    expect(meta.description).toContain('จำนวน 12 อัตรา')
    expect(meta.canonicalPath).toBe('/job/7')
    expect(meta.type).toBe('article')
    expect(toCanonicalUrl('/job/7')).toBe('https://หางานราชการ.com/job/7')

    const schemas = buildStructuredData('/job/7', job)
    const jobPosting = schemas.find(s => s['@type'] === 'JobPosting')
    expect(jobPosting).toBeTruthy()
    expect(jobPosting.title).toBe('เจ้าพนักงานธุรการ')
    expect(jobPosting.totalJobOpenings).toBe(12)
    expect(jobPosting.hiringOrganization.name).toBe('กรมตัวอย่าง')
  })

  it('builds FAQPage and WebSite SearchAction JSON-LD on homepage', () => {
    const schemas = buildStructuredData('/')
    expect(schemas.some(s => s['@type'] === 'WebSite')).toBe(true)
    expect(schemas.some(s => s['@type'] === 'FAQPage')).toBe(true)
  })
})
