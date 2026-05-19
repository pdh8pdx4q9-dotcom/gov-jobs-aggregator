import { describe, it, expect } from 'vitest'
import { buildSeoMeta } from '../utils/seo'

describe('buildSeoMeta', () => {
  it('builds route metadata for admin ads as noindex', () => {
    const meta = buildSeoMeta('/admin/ads')

    expect(meta.title).toBe('จัดการโฆษณา | รวมงานราชการไทย')
    expect(meta.robots).toBe('noindex,nofollow')
    expect(meta.canonicalPath).toBe('/admin/ads')
  })

  it('builds job detail metadata with deadline context', () => {
    const meta = buildSeoMeta('/job/7', {
      id: 7,
      title: 'เจ้าพนักงานธุรการ',
      department: 'กรมตัวอย่าง',
      positions: 12,
      deadline: '2026-06-15',
    })

    expect(meta.title).toBe('เจ้าพนักงานธุรการ - กรมตัวอย่าง | รวมงานราชการไทย')
    expect(meta.description).toContain('จำนวน 12 อัตรา')
    expect(meta.canonicalPath).toBe('/job/7')
    expect(meta.type).toBe('article')
  })
})
