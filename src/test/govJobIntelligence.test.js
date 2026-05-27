import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const {
  SOURCE_PRIORITY,
  createParserFailureArtifact,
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

  it('creates deterministic parser failure artifacts with sanitized file names', async () => {
    const writes = []
    const fsApi = {
      mkdir: async (dir, options) => writes.push({ type: 'mkdir', dir, options }),
      writeFile: async (file, content, encoding) => writes.push({ type: 'writeFile', file, content, encoding }),
    }

    const artifact = await createParserFailureArtifact({
      sourceName: 'JOB OCSC',
      url: 'https://job.ocsc.go.th/search?q=งานราชการ',
      parserStage: 'html fallback',
      errorMessage: 'missing job list',
      rawHtml: '<html><body>unexpected</body></html>',
      payload: { status: 200 },
      artifactsDir: '/tmp/parser-failures',
      now: new Date('2026-05-28T02:30:00.000Z'),
      fsApi,
    })

    expect(writes[0]).toEqual({
      type: 'mkdir',
      dir: '/tmp/parser-failures',
      options: { recursive: true },
    })
    expect(artifact.rawHtmlPath).toContain('2026-05-28T02-30-00-000Z__job-ocsc__html-fallback__job-ocsc-go-th-search-q-งานราชการ.html')
    expect(artifact.screenshotPath).toBe(artifact.rawHtmlPath)
    expect(writes.some((entry) => entry.file === artifact.rawHtmlPath && entry.content.includes('unexpected'))).toBe(true)
    expect(writes.some((entry) => entry.file === artifact.metadataPath && entry.content.includes('"missing job list"'))).toBe(true)
  })
})
