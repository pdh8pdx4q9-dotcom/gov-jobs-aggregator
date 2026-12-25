import { createRequire } from 'node:module'
import { afterEach, describe, expect, it, vi } from 'vitest'

const require = createRequire(import.meta.url)
const {
  SOURCE_PRIORITY,
  createParserFailureArtifact,
  generateJobHash,
  getReliability,
  ingestSource,
  loadSourcesFromFile,
  mapHtmlJob,
  mapOcscJob,
  mapRssJob,
  mapStandardJsonJob,
  parseHtmlJobItems,
  parseRssItems,
  resolveUrl,
  titleSimilarity,
  validateSource,
  validateSourceCatalog,
} = require('../../server/govJobIntelligence')
const {
  buildSourceReadinessReport,
  parseReadinessMode,
  parseSourcesFile,
  parseStrictMode,
  summarizeSources,
} = require('../../server/validate-job-sources')
const { parseAgentOptions } = require('../../server/run-gov-job-agent')
const {
  computeNextMorningRun,
  getZonedDateParts,
  parseScheduleTime,
} = require('../../server/scheduler')
const {
  inferJobCategory,
  resolveAndDownloadAgencyLogo,
  resolveCuratedAgencyLogo,
} = require('../../server/agencyLogos')
const productionSourceCatalog = require('../../server/job-sources.production.json')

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
  afterEach(() => {
    vi.restoreAllMocks()
  })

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

  it('maps standard JSON source rows without assuming the OCSC schema', () => {
    const standardSource = {
      name: 'MOPH Jobs',
      baseUrl: 'https://www.moph.go.th',
      officialApi: 'https://www.moph.go.th/api/jobs',
      parser: 'standard_json_jobs',
      organization: 'กระทรวงสาธารณสุข',
    }
    const job = mapStandardJsonJob({
      id: 'moph-001',
      title: 'นักวิชาการสาธารณสุข',
      agency: 'โรงพยาบาลสุโขทัย',
      ministry: 'กระทรวงสาธารณสุข',
      province: 'สุโขทัย',
      salary: '18,000 บาท',
      deadline: '30/06/2569',
      url: 'https://www.moph.go.th/jobs/moph-001',
      tags: 'สาธารณสุข, สุโขทัย',
      positions: 24,
    }, standardSource)

    expect(job.title).toBe('นักวิชาการสาธารณสุข')
    expect(job.department).toBe('โรงพยาบาลสุโขทัย')
    expect(job.province).toBe('สุโขทัย')
    expect(job.deadline).toBe('2026-06-30')
    expect(job.sourceRank).toBe(SOURCE_PRIORITY.structured_json)
    expect(job.sourceRecordId).toBe('moph-001')
    expect(job.hot).toBe(true)
  })

  it('uses the configured source parser during dry-run ingest', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (String(url).endsWith('/robots.txt')) {
        return new Response('', { status: 404 })
      }
      if (String(url).endsWith('/sitemap.xml')) {
        return new Response('', { status: 404 })
      }
      if (String(url).includes('/api/jobs')) {
        return new Response(JSON.stringify({
          items: [
            {
              id: 'dept-001',
              title: 'เจ้าพนักงานธุรการ',
              department: 'สำนักงานจังหวัดสุโขทัย',
              province: 'สุโขทัย',
              deadline: '2026-07-15',
              url: 'https://example.go.th/jobs/dept-001',
            },
          ],
        }), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      return new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } })
    }))

    const summary = await ingestSource({
      dryRun: true,
      source: {
        name: 'Sukhothai Province Jobs',
        baseUrl: 'https://example.go.th',
        officialApi: 'https://example.go.th/api/jobs',
        parser: 'standard_json_jobs',
      },
    })

    expect(summary.priorityType).toBe('structured_json')
    expect(summary.discovered).toBe(1)
    expect(summary.sampleJobs[0]).toMatchObject({
      title: 'เจ้าพนักงานธุรการ',
      organization: 'สำนักงานจังหวัดสุโขทัย',
      province: 'สุโขทัย',
    })
  })

  it('loads and validates configured source catalogs from JSON', async () => {
    const fsApi = {
      readFile: vi.fn(async () => JSON.stringify({
        sources: [
          {
            name: '  Department Jobs RSS  ',
            baseUrl: ' https://department.go.th ',
            officialApi: 'https://department.go.th/rss/jobs.xml',
            parser: 'rss_jobs',
            organization: 'กรมทางหลวง',
          },
          {
            name: 'Provincial Jobs',
            baseUrl: 'https://province.go.th',
            officialApi: 'https://province.go.th/jobs',
            parser: 'html_job_list',
          },
        ],
      })),
    }

    const sources = await loadSourcesFromFile('/tmp/job-sources.json', { fsApi })

    expect(fsApi.readFile).toHaveBeenCalledWith('/tmp/job-sources.json', 'utf8')
    expect(sources).toMatchObject([
      {
        name: 'Department Jobs RSS',
        baseUrl: 'https://department.go.th',
        parser: 'rss_jobs',
      },
      {
        name: 'Provincial Jobs',
        parser: 'html_job_list',
      },
    ])
  })

  it('rejects source catalogs with unsupported parser names', async () => {
    const fsApi = {
      readFile: vi.fn(async () => JSON.stringify([
        {
          name: 'Broken Source',
          baseUrl: 'https://broken.go.th',
          parser: 'custom_scraper',
        },
      ])),
    }

    await expect(loadSourcesFromFile('/tmp/broken.json', { fsApi }))
      .rejects
      .toThrow('unsupported parser "custom_scraper"')
  })

  it('rejects source catalogs with non-http URLs', () => {
    expect(() => validateSource({
      name: 'Local File Jobs',
      baseUrl: 'file:///tmp/jobs',
      parser: 'html_job_list',
    })).toThrow('baseUrl must be an http(s) URL')

    expect(() => validateSource({
      name: 'Broken Endpoint',
      baseUrl: 'https://agency.go.th',
      officialApi: 'ftp://agency.go.th/jobs.xml',
      parser: 'rss_jobs',
    })).toThrow('officialApi must be an http(s) URL')
  })

  it('rejects empty or duplicate source catalogs before daily runs', () => {
    expect(() => validateSourceCatalog([])).toThrow('at least one source')

    expect(() => validateSourceCatalog([
      {
        name: 'Department RSS',
        baseUrl: 'https://department.go.th',
        officialApi: 'https://department.go.th/rss/jobs.xml',
        parser: 'rss_jobs',
      },
      {
        name: ' department rss ',
        baseUrl: 'https://department-two.go.th',
        officialApi: 'https://department-two.go.th/rss/jobs.xml',
        parser: 'rss_jobs',
      },
    ])).toThrow('duplicate source name "department rss"')

    expect(() => validateSourceCatalog([
      {
        name: 'Department RSS',
        baseUrl: 'https://department.go.th',
        officialApi: 'https://department.go.th/rss/jobs.xml',
        parser: 'rss_jobs',
      },
      {
        name: 'Department Jobs',
        baseUrl: 'https://department.go.th',
        officialApi: 'https://department.go.th/rss/jobs.xml',
        parser: 'rss_jobs',
      },
    ])).toThrow('duplicate source endpoint "https://department.go.th/rss/jobs.xml"')
  })

  it('rejects placeholder and third-party endpoints in strict source catalog mode', async () => {
    expect(() => validateSourceCatalog([
      {
        name: 'Example Ministry RSS',
        baseUrl: 'https://example.go.th',
        officialApi: 'https://example.go.th/rss/jobs.xml',
        parser: 'rss_jobs',
      },
    ], { strict: true })).toThrow('placeholder endpoint "https://example.go.th/rss/jobs.xml"')

    await expect(loadSourcesFromFile('/tmp/third-party.json', {
      strict: true,
      fsApi: {
        readFile: vi.fn(async () => JSON.stringify([
          {
            name: 'Third Party Jobs',
            baseUrl: 'https://jobs-board.com',
            officialApi: 'https://jobs-board.com/feed.xml',
            parser: 'rss_jobs',
          },
        ])),
      },
    })).rejects.toThrow('endpoint must be an official .go.th or .or.th URL')

    expect(validateSourceCatalog([
      {
        name: 'Official Department RSS',
        baseUrl: 'https://department.go.th',
        officialApi: 'https://department.go.th/rss/jobs.xml',
        parser: 'rss_jobs',
      },
      {
        name: 'Official Public Organization Jobs',
        baseUrl: 'https://agency.or.th',
        officialApi: 'https://agency.or.th/jobs.xml',
        parser: 'rss_jobs',
      },
    ], { strict: true })).toHaveLength(2)
  })

  it('summarizes source catalogs for the validation CLI', () => {
    const summary = summarizeSources([
      validateSource({
        name: 'JOB OCSC',
        baseUrl: 'https://job.ocsc.go.th',
        officialApi: 'https://jobapp.ocsc.go.th/jobapi/portal/jobs',
        parser: 'ocsc_api',
      }),
      validateSource({
        name: 'Department RSS',
        baseUrl: 'https://department.go.th',
        officialApi: 'https://department.go.th/rss/jobs.xml',
        parser: 'rss_jobs',
      }),
    ], { strict: true })

    expect(summary.status).toBe('valid')
    expect(summary.strict).toBe(true)
    expect(summary.sourceCount).toBe(2)
    expect(summary.parserCounts).toEqual({
      ocsc_api: 1,
      rss_jobs: 1,
    })
    expect(summary.sources[0]).toMatchObject({
      name: 'JOB OCSC',
      officialApi: 'https://jobapp.ocsc.go.th/jobapi/portal/jobs',
    })
  })

  it('keeps the production source catalog strict-safe', () => {
    const sources = validateSourceCatalog(productionSourceCatalog.sources, { strict: true })

    expect(sources).toHaveLength(6)
    expect(sources[0]).toMatchObject({
      name: 'JOB OCSC',
      baseUrl: 'https://job.ocsc.go.th',
      officialApi: 'https://jobapp.ocsc.go.th/jobapi/portal/jobs',
      parser: 'ocsc_api',
    })
    expect(sources[1]).toMatchObject({
      name: 'Royal Thai Police Education Bureau Admission',
      baseUrl: 'https://admission.edupol.org',
      officialApi: 'https://admission.edupol.org/',
      parser: 'html_job_list',
    })
    expect(sources[2]).toMatchObject({
      name: 'DOE Samut Sakhon Recruitment News',
      baseUrl: 'https://www.doe.go.th/prd/samutsakhon',
      officialApi: 'https://www.doe.go.th/prd/samutsakhon/news/param/site/156/cat/8/sub/0/pull/category/view/list-label',
      parser: 'html_job_list',
    })
    expect(sources[3]).toMatchObject({
      name: 'DOE Main Recruitment News',
      baseUrl: 'https://www.doe.go.th/prd/main',
      officialApi: 'https://www.doe.go.th/prd/main/news/param/site/1/cat/8/sub/0/pull/category/view/list-label',
      parser: 'html_job_list',
    })
    expect(sources[4]).toMatchObject({
      name: 'MOAC Recruitment News RSS',
      baseUrl: 'https://www.moac.go.th',
      parser: 'rss_jobs',
    })
    expect(sources[5]).toMatchObject({
      name: 'DWR Recruitment News RSS',
      baseUrl: 'https://dwr.go.th',
      parser: 'rss_jobs',
    })
  })

  it('parses source validation CLI file arguments', () => {
    expect(parseSourcesFile(['node', 'validate-job-sources.js', 'catalog.json'], {})).toBe('catalog.json')
    expect(parseSourcesFile(['node', 'validate-job-sources.js', '--sources', 'custom.json'], {})).toBe('custom.json')
    expect(parseSourcesFile(['node', 'validate-job-sources.js', '--strict', 'production.json'], {})).toBe('production.json')
    expect(parseSourcesFile(['node', 'validate-job-sources.js', '--strict', '--readiness', 'production.json'], {})).toBe('production.json')
    expect(parseSourcesFile(['node', 'validate-job-sources.js'], { JOB_SOURCES_FILE: 'env.json' })).toBe('env.json')
    expect(parseStrictMode(['node', 'validate-job-sources.js', '--strict'], {})).toBe(true)
    expect(parseStrictMode(['node', 'validate-job-sources.js'], { JOB_SOURCES_STRICT: '1' })).toBe(true)
    expect(parseReadinessMode(['node', 'validate-job-sources.js', '--readiness'], {})).toBe(true)
    expect(parseReadinessMode(['node', 'validate-job-sources.js'], { JOB_SOURCES_READINESS: '1' })).toBe(true)
  })

  it('builds offline readiness reports for production source catalogs', () => {
    const sources = validateSourceCatalog(productionSourceCatalog.sources, { strict: true })
    const report = buildSourceReadinessReport(sources, { strict: true })

    expect(report.status).toBe('ready_with_warnings')
    expect(report.sourceCount).toBe(6)
    expect(report.endpointHosts).toEqual([
      'jobapp.ocsc.go.th',
      'admission.edupol.org',
      'www.doe.go.th',
      'www.moac.go.th',
      'dwr.go.th',
    ])
    expect(report.checks).toMatchObject({
      strictValidation: true,
      officialEndpointDomains: true,
      parserFamilies: ['html_job_list', 'ocsc_api', 'rss_jobs'],
      requiresManualReview: true,
    })
    expect(report.warnings).toEqual([])
    expect(report.manualReview).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: 'Royal Thai Police Education Bureau Admission',
          code: 'html_selector_verification',
        }),
        expect.objectContaining({
          source: 'DOE Samut Sakhon Recruitment News',
          code: 'html_selector_verification',
        }),
        expect.objectContaining({
          source: 'DOE Main Recruitment News',
          code: 'html_selector_verification',
        }),
        expect.objectContaining({
          source: 'MOAC Recruitment News RSS',
          code: 'feed_item_verification',
        }),
        expect.objectContaining({
          source: 'DWR Recruitment News RSS',
          code: 'feed_item_verification',
        }),
      ]),
    )
  })

  it('flags source types that require live manual verification', () => {
    const sources = validateSourceCatalog([
      {
        name: 'Province Jobs',
        baseUrl: 'https://province.go.th',
        officialApi: 'https://province.go.th/jobs',
        parser: 'html_job_list',
      },
      {
        name: 'Department RSS',
        baseUrl: 'https://department.go.th',
        officialApi: 'https://department.go.th/rss/jobs.xml',
        parser: 'rss_jobs',
      },
      {
        name: 'Agency JSON',
        baseUrl: 'https://agency.or.th',
        officialApi: 'https://agency.or.th/api/jobs',
        parser: 'standard_json_jobs',
      },
    ], { strict: true })
    const report = buildSourceReadinessReport(sources, { strict: true })

    expect(report.status).toBe('ready_with_warnings')
    expect(report.warnings).toEqual([])
    expect(report.checks.requiresManualReview).toBe(true)
    expect(report.manualReview.map((item) => item.code)).toEqual([
      'html_selector_verification',
      'feed_item_verification',
      'json_schema_verification',
    ])
  })

  it('parses intelligence agent preflight options safely', () => {
    expect(parseAgentOptions(['node', 'run-gov-job-agent.js', '--preflight'], {})).toMatchObject({
      dryRun: true,
      preflight: true,
      strict: true,
      sourcesFile: 'job-sources.production.json',
    })
    expect(parseAgentOptions(['node', 'run-gov-job-agent.js', '--dry-run', '--sources', 'custom.json'], {})).toMatchObject({
      dryRun: true,
      preflight: false,
      strict: false,
      sourcesFile: 'custom.json',
    })
    expect(parseAgentOptions(['node', 'run-gov-job-agent.js', '--dry-run'], { JOB_SOURCES_STRICT: '1' })).toMatchObject({
      dryRun: true,
      strict: true,
    })
    expect(parseAgentOptions(['node', 'run-gov-job-agent.js', '--sources'], {})).toMatchObject({
      missingSourcesFlagValue: true,
    })
    expect(parseAgentOptions(['node', 'run-gov-job-agent.js', '--sources', '--strict'], {})).toMatchObject({
      missingSourcesFlagValue: true,
    })
  })

  it('parses RSS and Atom feed items for official job sources', () => {
    const rssItems = parseRssItems(`<?xml version="1.0" encoding="UTF-8"?>
      <rss><channel>
        <item>
          <title><![CDATA[กรมทางหลวง รับสมัครวิศวกรโยธา]]></title>
          <link>https://department.go.th/jobs/road-engineer.pdf</link>
          <guid>road-001</guid>
          <description><![CDATA[รับสมัครงานราชการ &amp; แนบประกาศ PDF]]></description>
          <pubDate>2026-05-28T10:00:00+07:00</pubDate>
          <category>engineering</category>
        </item>
      </channel></rss>`)
    const atomItems = parseRssItems(`
      <feed>
        <entry>
          <title>สำนักงานจังหวัดสุโขทัย รับสมัครเจ้าพนักงานธุรการ</title>
          <link href="https://sukhothai.go.th/jobs/admin"/>
          <id>tag:sukhothai.go.th,2026:admin</id>
          <summary>เปิดรับสมัคร 2 อัตรา</summary>
          <updated>2026-05-27</updated>
          <category term="administration"/>
        </entry>
      </feed>`)

    expect(rssItems[0]).toMatchObject({
      title: 'กรมทางหลวง รับสมัครวิศวกรโยธา',
      link: 'https://department.go.th/jobs/road-engineer.pdf',
      description: 'รับสมัครงานราชการ & แนบประกาศ PDF',
      category: 'engineering',
    })
    expect(atomItems[0]).toMatchObject({
      title: 'สำนักงานจังหวัดสุโขทัย รับสมัครเจ้าพนักงานธุรการ',
      link: 'https://sukhothai.go.th/jobs/admin',
      category: 'administration',
    })
  })

  it('maps RSS feed entries to normalized job records', () => {
    const feedSource = {
      name: 'Department Jobs RSS',
      baseUrl: 'https://department.go.th',
      officialApi: 'https://department.go.th/rss/jobs.xml',
      parser: 'rss_jobs',
      organization: 'กรมทางหลวง',
      ministry: 'กระทรวงคมนาคม',
    }
    const job = mapRssJob({
      title: 'กรมทางหลวง รับสมัครวิศวกรโยธา',
      link: 'https://department.go.th/jobs/road-engineer.pdf',
      guid: 'road-001',
      description: 'รับสมัครงานราชการ แนบประกาศ PDF',
      publishedAt: '2026-05-28T10:00:00+07:00',
      category: 'engineering',
    }, feedSource)

    expect(job.department).toBe('กรมทางหลวง')
    expect(job.ministry).toBe('กระทรวงคมนาคม')
    expect(job.posted).toBe('2026-05-28')
    expect(job.pdfAttachments).toEqual(['https://department.go.th/jobs/road-engineer.pdf'])
    expect(job.sourceRank).toBe(SOURCE_PRIORITY.rss_feed)
    expect(job.sourceRecordId).toHaveLength(16)
  })

  it('ingests RSS sources through the parser registry in dry-run mode', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (String(url).endsWith('/robots.txt')) {
        return new Response('', { status: 404 })
      }
      if (String(url).endsWith('/sitemap.xml')) {
        return new Response('', { status: 404 })
      }
      if (String(url).endsWith('/rss/jobs.xml')) {
        return new Response(`
          <rss><channel>
            <item>
              <title>กรมทางหลวง รับสมัครวิศวกรโยธา</title>
              <link>https://department.go.th/jobs/road-engineer.pdf</link>
              <guid>road-001</guid>
              <description>รับสมัครงานราชการ</description>
              <pubDate>2026-05-28</pubDate>
            </item>
          </channel></rss>
        `, { status: 200, headers: { 'content-type': 'application/rss+xml' } })
      }
      return new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } })
    }))

    const summary = await ingestSource({
      dryRun: true,
      source: {
        name: 'Department Jobs RSS',
        baseUrl: 'https://department.go.th',
        officialApi: 'https://department.go.th/rss/jobs.xml',
        parser: 'rss_jobs',
        organization: 'กรมทางหลวง',
      },
    })

    expect(summary.priorityType).toBe('rss_feed')
    expect(summary.discovered).toBe(1)
    expect(summary.sampleJobs[0]).toMatchObject({
      title: 'กรมทางหลวง รับสมัครวิศวกรโยธา',
      organization: 'กรมทางหลวง',
      pdfAttachments: ['https://department.go.th/jobs/road-engineer.pdf'],
    })
  })

  it('parses conservative HTML job announcement links', () => {
    const items = parseHtmlJobItems(`
      <main>
        <a href="/news/general">ข่าวทั่วไป</a>
        <a href="/uploads/recruit-admin.pdf">ประกาศรับสมัครเจ้าพนักงานธุรการ</a>
        <a href="https://department.go.th/jobs/engineer">สมัครงาน วิศวกรโยธา</a>
        <a href="/uploads/recruit-admin.pdf">ประกาศรับสมัครเจ้าพนักงานธุรการ</a>
      </main>
    `)

    expect(items).toHaveLength(2)
    expect(items[0]).toMatchObject({
      title: 'ประกาศรับสมัครเจ้าพนักงานธุรการ',
      link: '/uploads/recruit-admin.pdf',
    })
    expect(items[1].title).toBe('สมัครงาน วิศวกรโยธา')
  })

  it('scopes DOE-style HTML parsing to announcement list cards', () => {
    const items = parseHtmlJobItems(`
      <header>
        <a href="http://doe.go.th/prd/DOE-Help_v.1.0.pdf" title="คำแนะนำเว็บไซต์">
          <span>HELP</span>
        </a>
        <a href="/prd/main/strategy/param/site/1/cat/1/sub/0/pull/category/view/list-label">
          แผนปฏิบัติราชการ
        </a>
      </header>
      <div class="container">
        <div class="col-xs-12 rst-newsandhot-post">
          <div class="rst-newsandhot-post-content">
            <a title="ประกาศกรมการจัดหางาน เรื่อง รับสมัครคนหางานเพื่อไปทำงานในไต้หวัน"
               href="https://www.doe.go.th/prd/download/download_by_pool_file/145862">
              <div>ประกาศกรมการจัดหางาน เรื่อง รับสมัครคนหางานเพื่อไปทำงานในไต้หวัน</div>
            </a>
          </div>
        </div>
        <div class="col-xs-12 rst-newsandhot-post">
          <div class="rst-newsandhot-post-content">
            <a title="ตำแหน่งงานประจำวันที่ 15 สิงหาคม 2567"
               href="https://www.doe.go.th/prd/download/download_by_pool_file/121770">
              <div>ตำแหน่งงานประจำวันที่ 15 สิงหาคม 2567</div>
            </a>
          </div>
        </div>
        <div class="doe-pagination">
          <a href="/prd/main/news/param/site/1/cat/8/sub/0/pull/category/view/list-label?page=2">2</a>
        </div>
      </div>
    `)

    expect(items).toEqual([
      {
        title: 'ประกาศกรมการจัดหางาน เรื่อง รับสมัครคนหางานเพื่อไปทำงานในไต้หวัน',
        link: 'https://www.doe.go.th/prd/download/download_by_pool_file/145862',
        description: 'ประกาศกรมการจัดหางาน เรื่อง รับสมัครคนหางานเพื่อไปทำงานในไต้หวัน',
        category: '',
      },
      {
        title: 'ตำแหน่งงานประจำวันที่ 15 สิงหาคม 2567',
        link: 'https://www.doe.go.th/prd/download/download_by_pool_file/121770',
        description: 'ตำแหน่งงานประจำวันที่ 15 สิงหาคม 2567',
        category: '',
      },
    ])
  })

  it('maps HTML announcement rows to normalized job records', () => {
    const htmlSource = {
      name: 'Provincial Jobs',
      baseUrl: 'https://province.go.th',
      officialApi: 'https://province.go.th/jobs',
      parser: 'html_job_list',
      organization: 'สำนักงานจังหวัดสุโขทัย',
      ministry: 'กระทรวงมหาดไทย',
    }
    const job = mapHtmlJob({
      title: 'ประกาศรับสมัครเจ้าพนักงานธุรการ',
      link: '/uploads/recruit-admin.pdf',
      description: 'ประกาศรับสมัครงานราชการ พร้อมเอกสารแนบ',
    }, htmlSource)

    expect(job.title).toBe('ประกาศรับสมัครเจ้าพนักงานธุรการ')
    expect(job.department).toBe('สำนักงานจังหวัดสุโขทัย')
    expect(job.officialUrl).toBe('https://province.go.th/uploads/recruit-admin.pdf')
    expect(job.pdfAttachments).toEqual(['https://province.go.th/uploads/recruit-admin.pdf'])
    expect(job.sourceRank).toBe(SOURCE_PRIORITY.html_page)
    expect(job.sourceRecordId).toHaveLength(16)
  })

  it('keeps repeated HTML announcement titles distinct by source URL', () => {
    const htmlSource = {
      name: 'DOE Samut Sakhon Recruitment News',
      baseUrl: 'https://www.doe.go.th/prd/samutsakhon',
      officialApi: 'https://www.doe.go.th/prd/samutsakhon/news/param/site/156/cat/8/sub/0/pull/category/view/list-label',
      parser: 'html_job_list',
      organization: 'สำนักงานจัดหางานจังหวัดสมุทรสาคร',
    }
    const first = mapHtmlJob({
      title: 'ประกาศรายชื่อผู้ผ่านการคัดเลือกเป็นลูกจ้างชั่วคราว',
      link: 'https://www.doe.go.th/prd/download/download_by_pool_file/142509',
    }, htmlSource)
    const second = mapHtmlJob({
      title: 'ประกาศรายชื่อผู้ผ่านการคัดเลือกเป็นลูกจ้างชั่วคราว',
      link: 'https://www.doe.go.th/prd/download/download_by_pool_file/141663',
    }, htmlSource)

    expect(first.sourceRecordId).not.toBe(second.sourceRecordId)
    expect(first.contentHash).not.toBe(second.contentHash)
  })

  it('ingests HTML job lists through the parser registry in dry-run mode', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (String(url).endsWith('/robots.txt')) {
        return new Response('', { status: 404 })
      }
      if (String(url).endsWith('/sitemap.xml')) {
        return new Response('', { status: 404 })
      }
      if (String(url).endsWith('/jobs')) {
        return new Response(`
          <html><body>
            <a href="/files/admin-job.pdf">ประกาศรับสมัครเจ้าพนักงานธุรการ</a>
          </body></html>
        `, { status: 200, headers: { 'content-type': 'text/html' } })
      }
      return new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } })
    }))

    const summary = await ingestSource({
      dryRun: true,
      source: {
        name: 'Provincial Jobs',
        baseUrl: 'https://province.go.th',
        officialApi: 'https://province.go.th/jobs',
        parser: 'html_job_list',
        organization: 'สำนักงานจังหวัดสุโขทัย',
      },
    })

    expect(summary.priorityType).toBe('html_page')
    expect(summary.discovered).toBe(1)
    expect(summary.sampleJobs[0]).toMatchObject({
      title: 'ประกาศรับสมัครเจ้าพนักงานธุรการ',
      organization: 'สำนักงานจังหวัดสุโขทัย',
      officialUrl: 'https://province.go.th/files/admin-job.pdf',
      pdfAttachments: ['https://province.go.th/files/admin-job.pdf'],
    })
  })

  it('resolves relative source URLs against an official endpoint', () => {
    expect(resolveUrl('/files/job.pdf', 'https://province.go.th/news/jobs')).toBe('https://province.go.th/files/job.pdf')
    expect(resolveUrl('jobs/detail', 'https://province.go.th/news/jobs')).toBe('https://province.go.th/news/jobs/detail')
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

  it('rejects competitor job aggregator domains even outside strict mode', () => {
    expect(() => validateSource({
      name: 'Competitor Feed',
      baseUrl: 'https://www.ratchakarnjobs.com',
      officialApi: 'https://www.ratchakarnjobs.com/feed',
      parser: 'rss_jobs',
    })).toThrow('competitor website')

    expect(() => validateSource({
      name: 'Competitor Thai IDN',
      baseUrl: 'https://www.xn--12cr1cvbc1bv6bc.com',
      parser: 'html_job_list',
    })).toThrow('competitor website')
  })

  it('parses Royal Thai Police Edupol news-table announcements and assigns police logo', async () => {
    const items = parseHtmlJobItems(`
      <table class="news-table" id="newsTable">
        <tbody id="newsTableBody">
          <tr>
            <td>ประกาศรับสมัครและสอบแข่งขันบุคคลภายนอกเข้าเป็นข้าราชการตำรวจชั้นประทวน พ.ศ. 2569</td>
            <td class="news-date">13/11/69</td>
            <td><a href="https://policeadmission.thaijobjob.com/202510/" class="btn-news-detail">รายละเอียด</a></td>
          </tr>
        </tbody>
      </table>
    `)

    expect(items).toEqual([
      {
        title: 'ประกาศรับสมัครและสอบแข่งขันบุคคลภายนอกเข้าเป็นข้าราชการตำรวจชั้นประทวน พ.ศ. 2569',
        link: 'https://policeadmission.thaijobjob.com/202510/',
        description: 'ประกาศรับสมัครและสอบแข่งขันบุคคลภายนอกเข้าเป็นข้าราชการตำรวจชั้นประทวน พ.ศ. 2569',
        publishedAt: '13/11/69',
        category: 'police',
      },
    ])

    const policeSource = productionSourceCatalog.sources[1]
    const job = mapHtmlJob(items[0], policeSource)
    expect(job.category).toBe('police')
    expect(job.posted).toBe('2026-11-13')
    expect(job.logoUrl).toBe('/logos/police.svg')
    expect(inferJobCategory({ department: 'สำนักงานตำรวจแห่งชาติ', title: 'นายสิบตำรวจ' })).toBe('police')
    expect(resolveCuratedAgencyLogo({ department: 'สำนักงานตำรวจแห่งชาติ', title: 'เปิดสอบตำรวจ' })).toBe('/logos/police.svg')

    const downloadedLogo = await resolveAndDownloadAgencyLogo(
      { department: 'กองการสอบ สำนักงานตำรวจแห่งชาติ', title: 'สอบตำรวจ' },
      policeSource,
      {
        downloadLogos: true,
        logosDir: '/tmp/logos',
        fsApi: {
          mkdir: vi.fn(async () => {}),
          readdir: vi.fn(async () => []),
          writeFile: vi.fn(async () => {}),
        },
        fetchImpl: vi.fn(async () => new Response(new Uint8Array(128), {
          status: 200,
          headers: { 'content-type': 'image/png' },
        })),
      },
    )
    expect(downloadedLogo).toBe('/logos/agencies/police-edupol-official.png')
  })

  it('computes daily morning 07:00 Asia/Bangkok schedule accurately', () => {
    expect(parseScheduleTime('07:00')).toEqual({ hour: 7, minute: 0, formatted: '07:00' })

    // 2026-12-24 06:00 Bangkok time = 2026-12-23T23:00:00Z -> next run in 1 hour (07:00 same morning)
    const beforeSeven = new Date('2026-12-23T23:00:00.000Z')
    const nextSameDay = computeNextMorningRun(beforeSeven, { hour: 7, minute: 0, timeZone: 'Asia/Bangkok' })
    expect(Math.round(nextSameDay.delayMs / 60000)).toBe(60)
    expect(getZonedDateParts(nextSameDay.nextRunAt, 'Asia/Bangkok')).toMatchObject({
      dateKey: '2026-12-24',
      hour: 7,
      minute: 0,
    })

    // 2026-12-24 08:30 Bangkok time = 2026-12-24T01:30:00Z -> next run tomorrow morning 07:00 (22h 30m)
    const afterSeven = new Date('2026-12-24T01:30:00.000Z')
    const nextTomorrow = computeNextMorningRun(afterSeven, { hour: 7, minute: 0, timeZone: 'Asia/Bangkok' })
    expect(Math.round(nextTomorrow.delayMs / 60000)).toBe(22 * 60 + 30)
    expect(getZonedDateParts(nextTomorrow.nextRunAt, 'Asia/Bangkok')).toMatchObject({
      dateKey: '2026-12-25',
      hour: 7,
      minute: 0,
    })
  })
})
