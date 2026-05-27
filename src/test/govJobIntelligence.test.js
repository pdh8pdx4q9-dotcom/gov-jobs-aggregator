import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const {
  SOURCE_PRIORITY,
  generateJobHash,
  getReliability,
  mapOcscJob,
  titleSimilarity,
} = require('../../server/govJobIntelligence')

const source = {
  name: 'JOB OCSC',
  baseUrl: 'https://job.ocsc.go.th',
  officialApi: 'https://jobapp.ocsc.go.th/jobapi/portal/jobs',
}

const ocscRow = {
  id: 10682,
  department: 'สำนักงานนโยบายและแผนการขนส่งและจราจร',
  ministry: 'กระทรวงคมนาคม',
  address: '35 ถนนเพชรบุรี แขวงทุ่งพญาไท เขตราชเทวี กรุงเทพมหานคร 10400',
  applicationEnd: '2026-06-23',
  url: 'www.otp.go.th',
  fileName: 'https://job.ocsc.go.th/upload2/job-10466.pdf',
  position: 'วิศวกรโยธา',
  salaryMin: 21180,
  salaryMax: 23300,
  positionAmount: 4,
  civilJobEducation: 'ได้รับปริญญาโท สาขาวิชาวิศวกรรมศาสตร์',
  civilJobSkill: 'สอบข้อเขียน',
  createDate: '2026-05-26T14:34:03',
}

describe('government job intelligence helpers', () => {
  it('maps official OCSC API rows to project job records', () => {
    const job = mapOcscJob(ocscRow, source)

    expect(job.title).toContain('รับสมัครวิศวกรโยธา')
    expect(job.organization).toBe('สำนักงานนโยบายและแผนการขนส่งและจราจร')
    expect(job.province).toBe('กรุงเทพมหานคร')
    expect(job.salary).toBe('21,180 - 23,300 บาท')
    expect(job.deadline).toBe('2026-06-23')
    expect(job.officialUrl).toBe('https://www.otp.go.th')
    expect(job.pdfAttachments).toEqual(['https://job.ocsc.go.th/upload2/job-10466.pdf'])
    expect(job.sourceRank).toBe(SOURCE_PRIORITY.official_api)
    expect(job.contentHash).toHaveLength(64)
  })

  it('ranks official Thai government domains above third-party domains', () => {
    expect(getReliability('https://job.ocsc.go.th').score).toBe(100)
    expect(getReliability('https://example.com').score).toBeLessThan(50)
  })

  it('uses title similarity and stable hashes for deduplication', () => {
    const job = mapOcscJob(ocscRow, source)
    const sameJob = { ...job }

    expect(generateJobHash(job)).toBe(generateJobHash(sameJob))
    expect(titleSimilarity(job.title, 'สำนักงานนโยบายและแผนการขนส่งและจราจร รับสมัครวิศวกรโยธา')).toBeGreaterThan(0.7)
  })
})
