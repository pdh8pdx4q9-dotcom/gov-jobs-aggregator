import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const {
  formatAuditError,
  hasFallbackIssues,
  summarizeJobs,
  toSerializableSummary,
} = require('../../server/audit-apply-urls')

describe('audit-apply-urls', () => {
  it('summarizes fallback and missing apply URLs for audit follow-up', () => {
    const summary = summarizeJobs([
      {
        title: 'นักวิชาการ',
        department: 'ก.พ.',
        source: 'ก.พ.',
        url: 'javascript:alert(1)',
      },
      {
        title: 'เจ้าหน้าที่',
        department: 'Unknown source',
        source: 'Unknown source',
      },
      {
        title: 'วิศวกร',
        department: 'MEA',
        source: 'mea.or.th',
        apply_url: 'https://apply.mea.or.th/jobs/55',
      },
    ])

    expect(summary.total).toBe(3)
    expect(summary.strategyCounts).toEqual([
      ['apply_url', 1],
      ['missing', 1],
      ['official_source', 1],
    ])
    expect(summary.fallbackCounts).toEqual([
      ['ก.พ.', 1],
      ['Unknown source', 1],
    ])
    expect(hasFallbackIssues(summary)).toBe(true)
  })

  it('serializes summary into a JSON-friendly shape', () => {
    const serialized = toSerializableSummary({
      total: 2,
      strategyCounts: [['url', 1], ['missing', 1]],
      fallbackCounts: [['Unknown source', 1]],
      flaggedJobs: [{ title: 'เจ้าหน้าที่', strategy: 'missing' }],
    }, 'database')

    expect(serialized).toEqual({
      label: 'database',
      total: 2,
      strategyCounts: {
        url: 1,
        missing: 1,
      },
      fallbackCounts: {
        'Unknown source': 1,
      },
      flaggedJobs: [{ title: 'เจ้าหน้าที่', strategy: 'missing' }],
    })
  })

  it('formats EPERM errors with an actionable hint', () => {
    expect(formatAuditError({
      message: 'operation not permitted',
      code: 'EPERM',
    })).toContain('database access is blocked by the current environment permissions')
  })
})
