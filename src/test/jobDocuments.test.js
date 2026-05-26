import { describe, expect, it } from 'vitest'
import { getJobPdfDocument } from '../utils/jobDocuments'

describe('getJobPdfDocument', () => {
  it('returns a direct PDF document field', () => {
    expect(getJobPdfDocument({
      document_title: 'ประกาศกรมตัวอย่าง',
      pdf_url: 'https://example.go.th/jobs/notice.pdf',
    })).toEqual({
      title: 'ประกาศกรมตัวอย่าง',
      url: 'https://example.go.th/jobs/notice.pdf',
    })
  })

  it('returns the first PDF document from a documents list', () => {
    expect(getJobPdfDocument({
      documents: [
        { title: 'รายละเอียดหน้าเว็บ', url: 'https://example.go.th/jobs/notice.html' },
        { title: 'ใบสมัคร', url: 'https://example.go.th/jobs/form.pdf' },
      ],
    })).toEqual({
      title: 'ใบสมัคร',
      url: 'https://example.go.th/jobs/form.pdf',
    })
  })

  it('ignores unsafe and non-PDF URLs', () => {
    expect(getJobPdfDocument({
      pdf_url: 'javascript:alert(1)',
      document_url: 'https://example.go.th/jobs/notice.html',
    })).toBeNull()
  })
})
