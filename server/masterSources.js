const fs = require('fs/promises')
const path = require('path')
const { inferJobCategory, resolveCuratedAgencyLogo } = require('./agencyLogos')
const { isCompetitorUrl } = require('./jobLinks')

const MASTER_SOURCES_DIR = path.resolve(__dirname, 'data', 'master-sources')

const CSV_SHEETS = [
  { file: 'government_websites.csv', sheetOrigin: 'government_websites', defaultType: 'government_website' },
  { file: 'facebook_pages.csv', sheetOrigin: 'facebook_pages', defaultType: 'facebook_page' },
  { file: 'instagram.csv', sheetOrigin: 'instagram', defaultType: 'instagram_account' },
  { file: 'tiktok.csv', sheetOrigin: 'tiktok', defaultType: 'tiktok_account' },
  { file: 'agency_directory.csv', sheetOrigin: 'agency_directory', defaultType: 'agency_directory' },
  { file: 'recruitment_portals.csv', sheetOrigin: 'recruitment_portals', defaultType: 'recruitment_portal' },
]

// Verified official endpoints linked to master source IDs + verified sub-agency feeds
const VERIFIED_SCHEDULER_ENRICHMENTS = {
  WEB002: {
    feed_or_api_url: 'https://jobapp.ocsc.go.th/jobapi/portal/jobs',
    parser_type: 'ocsc_api',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 100,
    logo_url: '/logos/ocsc.svg',
  },
  WEB003: {
    feed_or_api_url: 'https://dla.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 91,
    app_category: 'local',
    logo_url: '/logos/agencies/dla.go.th.png?v=3',
  },
  WEB006: {
    feed_or_api_url: 'https://admission.edupol.org/',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 95,
    app_category: 'police',
    logo_url: '/logos/agencies/police-edupol-official.png',
    remote_logo_url: 'https://admission.edupol.org/bootstrap/assets/logoV1.png',
  },
  WEB007: {
    feed_or_api_url: 'https://otepc.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 88,
    app_category: 'edu',
    logo_url: '/logos/agencies/moe.go.th.png?v=2',
  },
  WEB009: {
    feed_or_api_url: 'https://hr.moph.go.th/site/hr_moph/?feed=rss2',
    parser_type: 'rss_jobs',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 92,
    app_category: 'hospital',
    logo_url: '/logos/agencies/ocsc-seal-161.png',
  },
  WEB019: {
    feed_or_api_url: 'https://www.moac.go.th/all_rss/news-type-382791791793-382791791792.xml',
    parser_type: 'rss_jobs',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 90,
    logo_url: '/logos/moac.svg',
  },
  WEB026: {
    feed_or_api_url: 'https://moj.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 90,
    app_category: 'judge',
    logo_url: '/logos/coj.svg',
  },
  WEB031: {
    feed_or_api_url: 'https://rta.mi.th/wp-json/wp/v2/posts?search=%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B8%AA%E0%B8%A1%E0%B8%B1%E0%B8%84%E0%B8%A3&per_page=15',
    parser_type: 'wp_json_jobs',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 89,
    app_category: 'police',
    logo_url: '/logos/agencies/rta.mi.th.png?v=2',
  },
  WEB035: {
    feed_or_api_url: 'https://ago.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 93,
    app_category: 'judge',
    logo_url: '/logos/coj.svg',
  },
  WEB036: {
    feed_or_api_url: 'https://op.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 94,
    app_category: 'judge',
    logo_url: '/logos/agencies/ocsc-seal-10086.png',
  },
  WEB037: {
    feed_or_api_url: 'https://admincourt.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 92,
    app_category: 'judge',
    logo_url: '/logos/coj.svg',
  },
  WEB043: {
    feed_or_api_url: 'https://bangkok.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 92,
    app_category: 'local',
    logo_url: '/logos/bma.svg',
  },
  WEB045: {
    feed_or_api_url: 'https://pea.thaijobjob.com/landingPea',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 93,
    app_category: 'soe',
    logo_url: '/logos/agencies/pea.co.th.png',
  },
  WEB046: {
    feed_or_api_url: 'https://mea.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 94,
    app_category: 'soe',
    logo_url: '/logos/agencies/mea.or.th.png',
  },
  WEB048: {
    feed_or_api_url: 'https://mwa.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 90,
    app_category: 'soe',
    logo_url: '/logos/gov-default.svg',
  },
  WEB049: {
    feed_or_api_url: 'https://railway.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 91,
    app_category: 'soe',
    logo_url: '/logos/agencies/railway.co.th.png',
  },
  WEB053: {
    feed_or_api_url: 'https://baac.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 93,
    app_category: 'soe',
    logo_url: '/logos/baac.svg',
  },
  WEB065: {
    feed_or_api_url: 'https://www.egat.co.th/home/recruitment/',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 92,
    app_category: 'soe',
    logo_url: '/logos/agencies/egat.co.th.png',
  },
  WEB066: {
    feed_or_api_url: 'https://recruitment.aerothai.co.th/web/announcement/job',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 91,
    app_category: 'soe',
    logo_url: '/logos/agencies/recruitment.aerothai.co.th.png',
  },
  WEB067: {
    feed_or_api_url: 'https://www.thaipbs.or.th/org/careers/result/',
    parser_type: 'html_job_list',
    verification_status: 'verified',
    scheduler_enabled: true,
    priority_weight: 89,
    app_category: 'soe',
    logo_url: '/logos/agencies/thaipbs.or.th.png?v=2',
  },
  PORT001: {
    feed_or_api_url: 'https://jobapp.ocsc.go.th/jobapi/portal/jobs',
    parser_type: 'ocsc_api',
    verification_status: 'verified',
    scheduler_enabled: false, // WEB002 already runs OCSC API to avoid duplicate polling
    priority_weight: 100,
    logo_url: '/logos/ocsc.svg',
  },
  PORT003: {
    verification_status: 'inactive',
    scheduler_enabled: false,
  },
}

const SUPPLEMENTAL_VERIFIED_SOURCES = [
  {
    source_id: 'WEB062',
    url: 'https://www.doe.go.th/prd/main',
    agency_name_th: 'กรมการจัดหางาน',
    agency_name_en: 'Department of Employment',
    category: 'กรม',
    ministry_or_parent: 'กระทรวงแรงงาน',
    province: 'กรุงเทพมหานคร',
    source_type: 'government_website',
    sheet_origin: 'government_websites',
    official_evidence: 'หน้าข่าวประกาศรับสมัครงานอย่างเป็นทางการบนโดเมน www.doe.go.th',
    verification_status: 'verified',
    notes: 'เชื่อมตรงเข้าหน้ารวมประกาศรับสมัครงาน กรมการจัดหางาน',
    feed_or_api_url: 'https://www.doe.go.th/prd/main/news/param/site/1/cat/8/sub/0/pull/category/view/list-label',
    parser_type: 'html_job_list',
    app_category: 'central',
    logo_url: '/logos/agencies/doe.go.th.png?v=3',
    scheduler_enabled: true,
    priority_weight: 88,
  },
  {
    source_id: 'WEB063',
    url: 'https://www.doe.go.th/prd/samutsakhon',
    agency_name_th: 'สำนักงานจัดหางานจังหวัดสมุทรสาคร',
    agency_name_en: 'Samut Sakhon Provincial Employment Office',
    category: 'หน่วยงานราชการส่วนภูมิภาค',
    ministry_or_parent: 'กรมการจัดหางาน',
    province: 'สมุทรสาคร',
    source_type: 'government_website',
    sheet_origin: 'government_websites',
    official_evidence: 'หน้าข่าวประกาศรับสมัครงานภูมิภาคบนโดเมน www.doe.go.th',
    verification_status: 'verified',
    notes: 'เชื่อมตรงเข้าหน้ารวมประกาศรับสมัครงาน จ.สมุทรสาคร',
    feed_or_api_url: 'https://www.doe.go.th/prd/samutsakhon/news/param/site/156/cat/8/sub/0/pull/category/view/list-label',
    parser_type: 'html_job_list',
    app_category: 'central',
    logo_url: '/logos/agencies/doe.go.th.png?v=3',
    scheduler_enabled: true,
    priority_weight: 84,
  },
  {
    source_id: 'WEB064',
    url: 'https://dwr.go.th/',
    agency_name_th: 'กรมทรัพยากรน้ำ',
    agency_name_en: 'Department of Water Resources',
    category: 'กรม',
    ministry_or_parent: 'กระทรวงทรัพยากรธรรมชาติและสิ่งแวดล้อม',
    province: 'กรุงเทพมหานคร',
    source_type: 'government_website',
    sheet_origin: 'government_websites',
    official_evidence: 'RSS ข่าวรับสมัครงานอย่างเป็นทางการบนโดเมน dwr.go.th',
    verification_status: 'verified',
    notes: 'RSS feed ข่าวรับสมัครงานและไฟล์ประกาศ PDF',
    feed_or_api_url: 'https://dwr.go.th/uploads/xml/rss_news_TH_4.xml',
    parser_type: 'rss_jobs',
    app_category: 'central',
    logo_url: '/logos/dwr.svg',
    scheduler_enabled: true,
    priority_weight: 88,
  },
  {
    source_id: 'WEB071',
    url: 'https://www.coj.go.th/',
    agency_name_th: 'คณะกรรมการตุลาการศาลยุติธรรม (ผู้ช่วยผู้พิพากษา)',
    agency_name_en: 'Judicial Commission (Judge Recruitment)',
    category: 'หน่วยงานศาล',
    ministry_or_parent: 'สำนักงานศาลยุติธรรม',
    province: 'กรุงเทพมหานคร',
    source_type: 'recruitment_portal',
    sheet_origin: 'government_websites',
    official_evidence: 'ระบบรับสมัครสอบผู้ช่วยผู้พิพากษาอย่างเป็นทางการ coj.thaijobjob.com',
    verification_status: 'verified',
    notes: 'ประกาศรับสมัครและผลสอบผู้ช่วยผู้พิพากษา',
    feed_or_api_url: 'https://coj.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    app_category: 'judge',
    logo_url: '/logos/agencies/ocsc-seal-10086.png',
    scheduler_enabled: true,
    priority_weight: 93,
  },
  {
    source_id: 'WEB072',
    url: 'https://www.dsi.go.th/',
    agency_name_th: 'กรมสอบสวนคดีพิเศษ (DSI)',
    agency_name_en: 'Department of Special Investigation',
    category: 'กรม',
    ministry_or_parent: 'กระทรวงยุติธรรม',
    province: 'กรุงเทพมหานคร',
    source_type: 'recruitment_portal',
    sheet_origin: 'government_websites',
    official_evidence: 'ระบบรับสมัครสอบกรมสอบสวนคดีพิเศษ dsi.thaijobjob.com',
    verification_status: 'verified',
    notes: 'ประกาศรับสมัครและผลสอบเจ้าหน้าที่คดีพิเศษ',
    feed_or_api_url: 'https://dsi.thaijobjob.com/landing/landingmange.php',
    parser_type: 'html_job_list',
    app_category: 'judge',
    logo_url: '/logos/coj.svg',
    scheduler_enabled: true,
    priority_weight: 91,
  },
  {
    source_id: 'WEB073',
    url: 'https://www.cmcity.go.th/',
    agency_name_th: 'เทศบาลนครเชียงใหม่',
    agency_name_en: 'Chiang Mai City Municipality',
    category: 'เทศบาลนคร',
    ministry_or_parent: 'กระทรวงมหาดไทย',
    province: 'เชียงใหม่',
    source_type: 'government_website',
    sheet_origin: 'government_websites',
    official_evidence: 'หน้ารวมประกาศรับสมัครงานและรับโอนพนักงานเทศบาล กองการเจ้าหน้าที่ เทศบาลนครเชียงใหม่',
    verification_status: 'verified',
    notes: 'ประกาศรับสมัครพนักงานจ้าง รับโอน และผลสอบเทศบาลนครเชียงใหม่',
    feed_or_api_url: 'https://www.cmcity.go.th/list/pdf/364/%E0%B8%81%E0%B8%AD%E0%B8%87%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B9%80%E0%B8%88%E0%B9%89%E0%B8%B2%E0%B8%AB%E0%B8%99%E0%B9%89%E0%B8%B2%E0%B8%97%E0%B8%B5%E0%B9%88%20%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B8%AA%E0%B8%A1%E0%B8%B1%E0%B8%84%E0%B8%A3%E0%B8%87%E0%B8%B2%E0%B8%99/%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B9%82%E0%B8%AD%E0%B8%99%20%E0%B8%9A%E0%B8%B8%E0%B8%84%E0%B8%A5%E0%B8%B2%E0%B8%81%E0%B8%A3%20/',
    parser_type: 'html_job_list',
    app_category: 'local',
    logo_url: '/logos/agencies/dla.go.th.png?v=3',
    scheduler_enabled: true,
    priority_weight: 91,
  },
  {
    source_id: 'WEB074',
    url: 'https://www.bangkok.go.th/',
    agency_name_th: 'กรุงเทพมหานคร (ข่าวรับสมัครงาน)',
    agency_name_en: 'Bangkok Metropolitan Administration (Recruitment News)',
    category: 'องค์กรปกครองส่วนท้องถิ่น',
    ministry_or_parent: 'กรุงเทพมหานคร',
    province: 'กรุงเทพมหานคร',
    source_type: 'government_website',
    sheet_origin: 'government_websites',
    official_evidence: 'หน้าข่าวรับสมัครงานอย่างเป็นทางการของกรุงเทพมหานคร www.bangkok.go.th',
    verification_status: 'verified',
    notes: 'ข่าวเปิดรับสมัครพนักงานสธก. และบุคลากร กทม. หลายอัตรา',
    feed_or_api_url: 'https://www.bangkok.go.th/',
    parser_type: 'html_job_list',
    app_category: 'local',
    logo_url: '/logos/bma.svg',
    scheduler_enabled: true,
    priority_weight: 90,
  },
  {
    source_id: 'WEB075',
    url: 'https://www.chiangda.go.th/',
    agency_name_th: 'องค์การบริหารส่วนตำบลเชียงดา',
    agency_name_en: 'Chiang Da Subdistrict Administrative Organization',
    category: 'องค์การบริหารส่วนตำบล',
    ministry_or_parent: 'กระทรวงมหาดไทย',
    province: 'อุดรธานี',
    source_type: 'government_website',
    sheet_origin: 'government_websites',
    official_evidence: 'WordPress REST API ประกาศรับสมัครพนักงานจ้างและผลสอบ อบต.เชียงดา จ.อุดรธานี',
    verification_status: 'verified',
    notes: 'ประกาศรับสมัครบุคคลเพื่อสรรหาและเลือกสรรเป็นพนักงานจ้าง ปีงบประมาณ 2570',
    feed_or_api_url: 'https://www.chiangda.go.th/?rest_route=/wp/v2/posts&search=%E0%B8%9E%E0%B8%99%E0%B8%B1%E0%B8%81%E0%B8%87%E0%B8%B2%E0%B8%99%E0%B8%88%E0%B9%89%E0%B8%B2%E0%B8%87&per_page=15',
    parser_type: 'wp_json_jobs',
    app_category: 'local',
    logo_url: '/logos/agencies/dla.go.th.png?v=3',
    scheduler_enabled: true,
    priority_weight: 86,
  },
]

function parseCsvLine(line) {
  const fields = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  fields.push(current)
  return fields
}

function parseCsvText(rawText = '') {
  const clean = String(rawText).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const lines = clean.split('\n').filter((line) => line.trim() !== '')
  if (!lines.length) return []

  const headers = parseCsvLine(lines[0]).map((h) => h.trim())
  const rows = []
  for (let i = 1; i < lines.length; i += 1) {
    const values = parseCsvLine(lines[i])
    const record = {}
    headers.forEach((header, idx) => {
      const val = (values[idx] ?? '').trim()
      record[header] = val === '' ? null : val
    })
    if (record.source_id) rows.push(record)
  }
  return rows
}

function extractDomainHost(rawUrl) {
  if (!rawUrl) return null
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return null
  }
}

async function ensureMasterSourcesSchemaAndIndexes(pool) {
  await pool.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS government_sources (
      source_id TEXT PRIMARY KEY,
      url TEXT,
      agency_name_th TEXT,
      agency_name_en TEXT,
      category TEXT,
      ministry_or_parent TEXT,
      province TEXT,
      source_type TEXT,
      official_evidence TEXT,
      verification_status TEXT NOT NULL DEFAULT 'pending_verification',
      last_checked_at DATE,
      notes TEXT,
      CONSTRAINT government_sources_status_chk CHECK
        (verification_status IN ('pending_verification','verified','rejected','inactive','needs_review'))
    )
  `)

  // Extend government_sources with scheduler, performance, and classification columns
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS sheet_origin TEXT`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS domain_host TEXT`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS feed_or_api_url TEXT`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS parser_type TEXT DEFAULT 'html_job_list'`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS app_category TEXT DEFAULT 'central'`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS logo_url TEXT`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS remote_logo_url TEXT`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS scheduler_enabled BOOLEAN NOT NULL DEFAULT FALSE`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS priority_weight INTEGER NOT NULL DEFAULT 50`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS http_status INTEGER`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS response_time_ms INTEGER`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS last_discovered_count INTEGER NOT NULL DEFAULT 0`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS consecutive_failures INTEGER NOT NULL DEFAULT 0`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS last_checked_ts TIMESTAMPTZ`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS last_success_at TIMESTAMPTZ`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS last_error TEXT`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`)
  await pool.query(`ALTER TABLE government_sources ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`)

  // High-performance index tuning on government_sources
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_gov_sources_scheduler_queue
    ON government_sources (priority_weight DESC, last_checked_ts ASC NULLS FIRST)
    WHERE scheduler_enabled = TRUE
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_gov_sources_status_type
    ON government_sources (verification_status, source_type)
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_gov_sources_domain_host
    ON government_sources (domain_host)
    WHERE domain_host IS NOT NULL
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_gov_sources_agency_trgm
    ON government_sources
    USING GIN ((COALESCE(agency_name_th, '') || ' ' || COALESCE(ministry_or_parent, '') || ' ' || COALESCE(agency_name_en, '')) gin_trgm_ops)
  `)

  // High-performance index tuning on jobs & job_ingest_runs
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_jobs_search_trgm
    ON jobs
    USING GIN ((COALESCE(title, '') || ' ' || COALESCE(department, '') || ' ' || COALESCE(ministry, '')) gin_trgm_ops)
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_jobs_cat_reg_deadline
    ON jobs (category, region, deadline ASC NULLS LAST)
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_jobs_created_at_desc
    ON jobs (created_at DESC, id DESC)
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_jobs_posted_desc
    ON jobs (posted DESC NULLS LAST, id DESC)
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_jobs_positions_desc
    ON jobs (positions DESC, id DESC)
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_ingest_runs_finished_desc
    ON job_ingest_runs (finished_at DESC NULLS LAST)
    WHERE status = 'success'
  `)
}

async function loadMasterCsvRecords(dir = MASTER_SOURCES_DIR, fsApi = fs) {
  const allRecords = []

  for (const sheet of CSV_SHEETS) {
    const filePath = path.join(dir, sheet.file)
    try {
      const raw = await fsApi.readFile(filePath, 'utf8')
      const parsed = parseCsvText(raw)
      for (const row of parsed) {
        if (row.url && isCompetitorUrl(row.url)) continue
        const enrichment = VERIFIED_SCHEDULER_ENRICHMENTS[row.source_id] || {}
        const inferredCat = enrichment.app_category || inferJobCategory({
          department: row.agency_name_th,
          ministry: row.ministry_or_parent,
          url: row.url,
        })
        const inferredLogo = enrichment.logo_url || resolveCuratedAgencyLogo({
          department: row.agency_name_th,
          ministry: row.ministry_or_parent,
          url: row.url,
        })

        allRecords.push({
          source_id: row.source_id,
          url: row.url,
          agency_name_th: row.agency_name_th,
          agency_name_en: row.agency_name_en,
          category: row.category,
          ministry_or_parent: row.ministry_or_parent,
          province: row.province,
          source_type: row.source_type || sheet.defaultType,
          sheet_origin: sheet.sheetOrigin,
          official_evidence: row.official_evidence,
          verification_status: enrichment.verification_status || row.verification_status || 'pending_verification',
          last_checked_at: row.last_checked_at || null,
          notes: row.notes,
          domain_host: extractDomainHost(enrichment.feed_or_api_url || row.url),
          feed_or_api_url: enrichment.feed_or_api_url || null,
          parser_type: enrichment.parser_type || 'html_job_list',
          app_category: inferredCat,
          logo_url: inferredLogo,
          remote_logo_url: enrichment.remote_logo_url || null,
          scheduler_enabled: Boolean(enrichment.scheduler_enabled),
          priority_weight: enrichment.priority_weight || 50,
        })
      }
    } catch {
      // ignore missing optional CSV sheet
    }
  }

  for (const extra of SUPPLEMENTAL_VERIFIED_SOURCES) {
    allRecords.push({
      ...extra,
      domain_host: extractDomainHost(extra.feed_or_api_url || extra.url),
      last_checked_at: null,
      remote_logo_url: extra.remote_logo_url || null,
    })
  }

  return allRecords
}

async function importMasterSourcesToDb(pool, { dir = MASTER_SOURCES_DIR } = {}) {
  await ensureMasterSourcesSchemaAndIndexes(pool)
  const records = await loadMasterCsvRecords(dir)

  let imported = 0
  for (const rec of records) {
    await pool.query(
      `INSERT INTO government_sources (
        source_id, url, agency_name_th, agency_name_en, category, ministry_or_parent,
        province, source_type, sheet_origin, official_evidence, verification_status,
        last_checked_at, notes, domain_host, feed_or_api_url, parser_type,
        app_category, logo_url, remote_logo_url, scheduler_enabled, priority_weight, updated_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11,
        $12, $13, $14, $15, $16,
        $17, $18, $19, $20, $21, NOW()
      )
      ON CONFLICT (source_id) DO UPDATE SET
        url = EXCLUDED.url,
        agency_name_th = EXCLUDED.agency_name_th,
        agency_name_en = COALESCE(EXCLUDED.agency_name_en, government_sources.agency_name_en),
        category = EXCLUDED.category,
        ministry_or_parent = EXCLUDED.ministry_or_parent,
        province = EXCLUDED.province,
        source_type = EXCLUDED.source_type,
        sheet_origin = EXCLUDED.sheet_origin,
        official_evidence = EXCLUDED.official_evidence,
        verification_status = CASE
          WHEN EXCLUDED.verification_status = 'verified' THEN 'verified'
          WHEN government_sources.verification_status = 'verified' THEN 'verified'
          ELSE EXCLUDED.verification_status
        END,
        notes = COALESCE(EXCLUDED.notes, government_sources.notes),
        domain_host = COALESCE(EXCLUDED.domain_host, government_sources.domain_host),
        feed_or_api_url = COALESCE(EXCLUDED.feed_or_api_url, government_sources.feed_or_api_url),
        parser_type = CASE
          WHEN EXCLUDED.feed_or_api_url IS NOT NULL THEN EXCLUDED.parser_type
          ELSE COALESCE(government_sources.parser_type, EXCLUDED.parser_type)
        END,
        app_category = COALESCE(EXCLUDED.app_category, government_sources.app_category),
        logo_url = COALESCE(EXCLUDED.logo_url, government_sources.logo_url),
        remote_logo_url = COALESCE(EXCLUDED.remote_logo_url, government_sources.remote_logo_url),
        scheduler_enabled = (government_sources.scheduler_enabled OR EXCLUDED.scheduler_enabled),
        priority_weight = GREATEST(government_sources.priority_weight, EXCLUDED.priority_weight),
        updated_at = NOW()`,
      [
        rec.source_id,
        rec.url,
        rec.agency_name_th,
        rec.agency_name_en,
        rec.category,
        rec.ministry_or_parent,
        rec.province,
        rec.source_type,
        rec.sheet_origin,
        rec.official_evidence,
        rec.verification_status,
        rec.last_checked_at,
        rec.notes,
        rec.domain_host,
        rec.feed_or_api_url,
        rec.parser_type,
        rec.app_category,
        rec.logo_url,
        rec.remote_logo_url,
        rec.scheduler_enabled,
        rec.priority_weight,
      ],
    )
    imported += 1
  }

  await pool.query(`ANALYZE government_sources`)
  await pool.query(`ANALYZE jobs`)
  await pool.query(`ANALYZE job_ingest_runs`)

  return {
    imported,
    schedulerEnabledCount: records.filter((r) => r.scheduler_enabled).length,
  }
}

async function getSchedulerSourcesFromDb(pool) {
  await ensureMasterSourcesSchemaAndIndexes(pool)
  const { rows } = await pool.query(
    `SELECT source_id, url, agency_name_th, ministry_or_parent, feed_or_api_url,
            parser_type, app_category, logo_url, remote_logo_url
     FROM government_sources
     WHERE scheduler_enabled = TRUE
       AND verification_status = 'verified'
       AND COALESCE(feed_or_api_url, url) IS NOT NULL
     ORDER BY priority_weight DESC, last_checked_ts ASC NULLS FIRST, source_id ASC`,
  )

  return rows.map((row) => ({
    sourceId: row.source_id,
    name: `${row.agency_name_th} (${row.source_id})`,
    baseUrl: row.url || row.feed_or_api_url,
    officialApi: row.feed_or_api_url || row.url,
    organization: row.agency_name_th,
    ministry: row.ministry_or_parent || row.agency_name_th,
    category: row.app_category || 'central',
    logoUrl: row.logo_url || '/logos/gov-default.svg',
    remoteLogoUrl: row.remote_logo_url || undefined,
    parser: row.parser_type || 'html_job_list',
  }))
}

async function recordMasterSourceRunResult(pool, sourceId, { ok, discovered = 0, responseTimeMs = null, httpStatus = null, error = null } = {}) {
  if (!sourceId) return
  await pool.query(
    `UPDATE government_sources
     SET last_checked_at = CURRENT_DATE,
         last_checked_ts = NOW(),
         http_status = COALESCE($2, http_status),
         response_time_ms = COALESCE($3, response_time_ms),
         last_discovered_count = CASE WHEN $4 THEN $5 ELSE last_discovered_count END,
         last_success_at = CASE WHEN $4 THEN NOW() ELSE last_success_at END,
         consecutive_failures = CASE WHEN $4 THEN 0 ELSE consecutive_failures + 1 END,
         last_error = $6,
         updated_at = NOW()
     WHERE source_id = $1`,
    [sourceId, httpStatus, responseTimeMs, Boolean(ok), discovered, error],
  )
}

async function probePendingMasterSourcesBatch(pool, { batchSize = 8, fetchImpl = globalThis.fetch, timeoutMs = 4500 } = {}) {
  if (typeof fetchImpl !== 'function') return { probed: 0, verifiedReachable: 0 }

  const { rows } = await pool.query(
    `SELECT source_id, url, agency_name_th
     FROM government_sources
     WHERE source_type = 'government_website'
       AND verification_status = 'pending_verification'
       AND url IS NOT NULL
     ORDER BY last_checked_ts ASC NULLS FIRST, source_id ASC
     LIMIT $1`,
    [batchSize],
  )

  let probed = 0
  let verifiedReachable = 0

  for (const row of rows) {
    probed += 1
    const started = Date.now()
    try {
      const res = await fetchImpl(row.url, {
        headers: { accept: 'text/html,application/xhtml+xml,*/*' },
        signal: AbortSignal.timeout(timeoutMs),
      })
      const elapsed = Date.now() - started
      const html = res.ok ? await res.text() : ''
      // Look for an RSS link on the agency homepage for future feed ingestion
      const rssMatch = html.match(/<link\b[^>]*type=["']application\/(?:rss|atom)\+xml["'][^>]*href=["']([^"']+)["']/i)
      let discoveredFeed = null
      if (rssMatch) {
        try {
          discoveredFeed = new URL(rssMatch[1], row.url).toString()
        } catch {
          discoveredFeed = null
        }
      }

      if (res.ok) verifiedReachable += 1

      await pool.query(
        `UPDATE government_sources
         SET last_checked_at = CURRENT_DATE,
             last_checked_ts = NOW(),
             http_status = $2,
             response_time_ms = $3,
             feed_or_api_url = COALESCE(feed_or_api_url, $4),
             parser_type = CASE WHEN $4 IS NOT NULL AND feed_or_api_url IS NULL THEN 'rss_jobs' ELSE parser_type END,
             verification_status = CASE WHEN $2 = 200 THEN 'needs_review' ELSE verification_status END,
             last_error = CASE WHEN $2 >= 400 THEN 'HTTP ' || $2::text ELSE NULL END,
             updated_at = NOW()
         WHERE source_id = $1`,
        [row.source_id, res.status, elapsed, discoveredFeed],
      )
    } catch (err) {
      const elapsed = Date.now() - started
      await pool.query(
        `UPDATE government_sources
         SET last_checked_at = CURRENT_DATE,
             last_checked_ts = NOW(),
             response_time_ms = $2,
             consecutive_failures = consecutive_failures + 1,
             last_error = $3,
             updated_at = NOW()
         WHERE source_id = $1`,
        [row.source_id, elapsed, err.message],
      )
    }
  }

  return { probed, verifiedReachable }
}

module.exports = {
  CSV_SHEETS,
  MASTER_SOURCES_DIR,
  ensureMasterSourcesSchemaAndIndexes,
  extractDomainHost,
  getSchedulerSourcesFromDb,
  importMasterSourcesToDb,
  loadMasterCsvRecords,
  parseCsvLine,
  parseCsvText,
  probePendingMasterSourcesBatch,
  recordMasterSourceRunResult,
}
