import { describe, expect, it } from 'vitest'
import { getEmbeddablePdfUrl, getJobPdfDocument } from '../utils/jobDocuments'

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

  it('recognizes Google Drive PDF announcements and DOE download_by_pool_file PDFs', () => {
    const gdriveDoc = getJobPdfDocument({
      url: 'https://drive.google.com/file/d/1SUpbQ71FFfMyOxWvKgJ04JTaz8E9j7ZW/view?usp=sharing',
    })
    expect(gdriveDoc).toEqual({
      title: 'ประกาศรับสมัครฉบับ PDF',
      url: 'https://drive.google.com/file/d/1SUpbQ71FFfMyOxWvKgJ04JTaz8E9j7ZW/view?usp=sharing',
    })
    expect(getEmbeddablePdfUrl(gdriveDoc.url)).toBe(
      'https://drive.google.com/file/d/1SUpbQ71FFfMyOxWvKgJ04JTaz8E9j7ZW/preview',
    )

    const doeDoc = getJobPdfDocument({
      url: 'https://www.doe.go.th/prd/download/download_by_pool_file/123456',
    })
    expect(doeDoc).toEqual({
      title: 'ประกาศรับสมัครฉบับ PDF',
      url: 'https://www.doe.go.th/prd/download/download_by_pool_file/123456',
    })
  })

  it('ignores unsafe and non-PDF URLs', () => {
    expect(getJobPdfDocument({
      pdf_url: 'javascript:alert(1)',
      document_url: 'https://example.go.th/jobs/notice.html',
    })).toBeNull()
  })
})
