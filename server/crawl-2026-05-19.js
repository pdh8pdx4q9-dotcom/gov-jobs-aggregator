require('dotenv').config()
const { Pool } = require('pg')
const crypto = require('crypto')
const { getCanonicalApplyUrl } = require('./jobLinks')

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'gov_jobs',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || '1234',
})

function makeHash(title, dept, deadline) {
  return crypto.createHash('sha256').update(title + '|' + dept + '|' + deadline).digest('hex')
}

const newJobs = [
  {
    title: 'นักวิชาการสาธารณสุขปฏิบัติการ และตำแหน่งอื่น (243 อัตรา)',
    department: 'กระทรวงสาธารณสุข',
    ministry: 'กระทรวงสาธารณสุข',
    category: 'hospital',
    region: 'national',
    location: 'ทั่วประเทศ (68 จังหวัด)',
    salary: '13,920 – 19,970 บาท',
    positions: 243,
    deadline: '2026-06-17',
    posted: '2026-05-19',
    requirements: 'สำเร็จการศึกษา ปวช./ปวส./ป.ตรี ตามสาขาที่กำหนด ผ่านภาค ก ของ กพ.',
    education: 'ปวช. / ปวส. / ป.ตรี',
    type: 'ข้าราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://moph.jobthaigov.com',
    tags: ['สาธารณสุข', 'ป.ตรี', 'ปวส.', 'ทั่วประเทศ'],
    hot: true,
    province: 'ทั่วประเทศ',
    employment_type: 'ข้าราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'พนักงานเงินทุนหมุนเวียน 38 ตำแหน่ง (69 อัตรา)',
    department: 'กรมธนารักษ์',
    ministry: 'กระทรวงการคลัง',
    category: 'central',
    region: 'national',
    location: 'ส่วนกลาง และ ส่วนภูมิภาค',
    salary: '21,780 บาท',
    positions: 69,
    deadline: '2026-05-28',
    posted: '2026-05-19',
    requirements: 'ม.3 / ม.6 / ปวช. / ปวส. / ป.ตรี ไม่ต้องผ่าน ภาค ก ของ กพ.',
    education: 'ม.3 ขึ้นไป',
    type: 'พนักงานรัฐ',
    source: 'ratchakarnjobs.com',
    url: 'https://treasury.thaijobjob.com',
    tags: ['การคลัง', 'ธนารักษ์', 'ไม่ต้องผ่าน กพ.'],
    hot: false,
    province: 'ทั่วประเทศ',
    employment_type: 'พนักงานเงินทุนหมุนเวียน',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'สอบแข่งขันบรรจุเป็นข้าราชการ (18 อัตรา)',
    department: 'กรมการจัดหางาน',
    ministry: 'กระทรวงแรงงาน',
    category: 'central',
    region: 'national',
    location: 'ทั่วประเทศ',
    salary: '18,150 บาท',
    positions: 18,
    deadline: '2026-06-11',
    posted: '2026-05-19',
    requirements: 'ป.ตรี ตามสาขาที่กำหนด ผ่านภาค ก ของ กพ.',
    education: 'ป.ตรี',
    type: 'ข้าราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://www.ratchakarnjobs.com/jobs-doe-2569/',
    tags: ['แรงงาน', 'จัดหางาน', 'ป.ตรี'],
    hot: false,
    province: 'ทั่วประเทศ',
    employment_type: 'ข้าราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'พนักงานราชการพิเศษ หลายตำแหน่ง',
    department: 'สำนักงานปลัดกระทรวงคมนาคม',
    ministry: 'กระทรวงคมนาคม',
    category: 'central',
    region: 'national',
    location: 'กรุงเทพมหานคร',
    salary: '36,000 – 160,000 บาท',
    positions: 10,
    deadline: '2026-06-23',
    posted: '2026-05-19',
    requirements: 'ป.ตรี / ป.โท ตามสาขาที่กำหนด ประสบการณ์ที่เกี่ยวข้อง',
    education: 'ป.ตรี / ป.โท',
    type: 'พนักงานราชการพิเศษ',
    source: 'ratchakarnjobs.com',
    url: 'https://www.ratchakarnjobs.com/mot-jobs-2569/',
    tags: ['คมนาคม', 'ป.โท', 'เงินเดือนสูง'],
    hot: true,
    province: 'กรุงเทพมหานคร',
    employment_type: 'พนักงานราชการพิเศษ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'สอบแข่งขันบรรจุเป็นข้าราชการ (สนข.)',
    department: 'สำนักงานนโยบายและแผนการขนส่งและจราจร',
    ministry: 'กระทรวงคมนาคม',
    category: 'central',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: '21,180 – 23,300 บาท',
    positions: 15,
    deadline: '2026-06-23',
    posted: '2026-05-19',
    requirements: 'ป.ตรี / ป.โท ตามสาขาที่กำหนด ผ่านภาค ก ของ กพ.',
    education: 'ป.ตรี / ป.โท',
    type: 'ข้าราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://www.ratchakarnjobs.com/otp-2569-jobs/',
    tags: ['คมนาคม', 'นโยบาย', 'ขนส่ง'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'ข้าราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'พนักงานราชการ หลายอัตรา',
    department: 'กรมกิจการผู้สูงอายุ',
    ministry: 'กระทรวงการพัฒนาสังคมและความมั่นคงของมนุษย์',
    category: 'central',
    region: 'national',
    location: 'ทั่วประเทศ',
    salary: '23,600 บาท',
    positions: 20,
    deadline: '2026-05-25',
    posted: '2026-05-19',
    requirements: 'ป.ตรี ตามสาขาที่กำหนด',
    education: 'ป.ตรี',
    type: 'พนักงานราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://www.ratchakarnjobs.com/dop-2569/',
    tags: ['ผู้สูงอายุ', 'พัฒนาสังคม', 'ป.ตรี'],
    hot: false,
    province: 'ทั่วประเทศ',
    employment_type: 'พนักงานราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'พนักงาน กกต. 36 อัตรา (สอบแข่งขัน)',
    department: 'สำนักงานคณะกรรมการการเลือกตั้ง',
    ministry: 'สำนักงานคณะกรรมการการเลือกตั้ง',
    category: 'judge',
    region: 'national',
    location: 'ทั่วประเทศ',
    salary: '19,500 บาท',
    positions: 36,
    deadline: '2026-06-15',
    posted: '2026-05-19',
    requirements: 'ป.ตรี ตามสาขาที่กำหนด',
    education: 'ป.ตรี',
    type: 'พนักงาน',
    source: 'ratchakarnjobs.com',
    url: 'https://www.ratchakarnjobs.com/ect-2569-jobs/',
    tags: ['กกต.', 'เลือกตั้ง', 'ป.ตรี'],
    hot: false,
    province: 'ทั่วประเทศ',
    employment_type: 'พนักงาน',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'บุคคลภายนอกช่วยปฏิบัติราชการ ป.ตรี',
    department: 'กระทรวงยุติธรรม',
    ministry: 'กระทรวงยุติธรรม',
    category: 'judge',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: '18,150 บาท',
    positions: 10,
    deadline: '2026-05-21',
    posted: '2026-05-19',
    requirements: 'ป.ตรี ทุกสาขา ไม่ต้องผ่าน ภาค ก ของ กพ.',
    education: 'ป.ตรี',
    type: 'สัญญาจ้าง',
    source: 'ratchakarnjobs.com',
    url: 'https://www.ratchakarnjobs.com/mol69-jobs/',
    tags: ['ยุติธรรม', 'ไม่ต้องผ่าน กพ.', 'ป.ตรี'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'สัญญาจ้าง',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'พนักงาน 23 อัตรา',
    department: 'สถาบันการบินพลเรือน',
    ministry: 'กระทรวงคมนาคม',
    category: 'soe',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: 'ตามข้อตกลง',
    positions: 23,
    deadline: '2026-05-19',
    posted: '2026-05-05',
    requirements: 'ป.ตรี / ป.โท ตามสาขาที่กำหนด',
    education: 'ป.ตรี / ป.โท',
    type: 'พนักงาน',
    source: 'xn--12c4cbf7aots1ayx.com',
    url: 'https://www.jobthai108.com/topic-3991',
    tags: ['การบิน', 'คมนาคม', 'รัฐวิสาหกิจ'],
    hot: true,
    province: 'กรุงเทพมหานคร',
    employment_type: 'พนักงาน',
    raw_source: 'xn--12c4cbf7aots1ayx.com',
  },
  {
    title: 'บรรจุเข้ารับราชการ หลายตำแหน่ง (393 อัตรา)',
    department: 'สำนักการแพทย์ กรุงเทพมหานคร',
    ministry: 'กรุงเทพมหานคร',
    category: 'hospital',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: 'ตามประกาศ',
    positions: 393,
    deadline: '2026-05-19',
    posted: '2026-05-12',
    requirements: 'ตามสาขาวิชาชีพที่กำหนด แพทย์ / พยาบาล / เภสัชกร และอื่นๆ',
    education: 'ป.ตรี / วิชาชีพ',
    type: 'ข้าราชการ',
    source: 'xn--12c4cbf7aots1ayx.com',
    url: 'https://www.xn--12c4cbf7aots1ayx.com/prd-detail.php?prd_id=446',
    tags: ['แพทย์', 'พยาบาล', 'กรุงเทพมหานคร', 'สาธารณสุข'],
    hot: true,
    province: 'กรุงเทพมหานคร',
    employment_type: 'ข้าราชการ',
    raw_source: 'xn--12c4cbf7aots1ayx.com',
  },
  {
    title: 'บุคคลพลเรือนสอบบรรจุเข้ารับราชการ ไซเบอร์ทหาร (13 อัตรา)',
    department: 'หน่วยบัญชาการไซเบอร์ทหาร',
    ministry: 'กระทรวงกลาโหม',
    category: 'police',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: 'ตามประกาศ',
    positions: 13,
    deadline: '2026-05-20',
    posted: '2026-05-12',
    requirements: 'ป.ตรี ด้านวิทยาการคอมพิวเตอร์ / เทคโนโลยีสารสนเทศ / ความมั่นคงไซเบอร์',
    education: 'ป.ตรี',
    type: 'ข้าราชการทหาร',
    source: 'xn--12c4cbf7aots1ayx.com',
    url: 'https://www.xn--12c4cbf7aots1ayx.com/prd-detail.php?prd_id=130',
    tags: ['ทหาร', 'ไซเบอร์', 'IT', 'ความมั่นคง'],
    hot: true,
    province: 'กรุงเทพมหานคร',
    employment_type: 'ข้าราชการทหาร',
    raw_source: 'xn--12c4cbf7aots1ayx.com',
  },
  {
    title: 'สอบบรรจุเป็นข้าราชการ 14 อัตรา',
    department: 'กรมการพัฒนาชุมชน',
    ministry: 'กระทรวงมหาดไทย',
    category: 'central',
    region: 'national',
    location: 'ทั่วประเทศ',
    salary: 'ตามประกาศ',
    positions: 14,
    deadline: '2026-05-19',
    posted: '2026-05-10',
    requirements: 'ป.ตรี ตามสาขาที่กำหนด ผ่านภาค ก ของ กพ.',
    education: 'ป.ตรี',
    type: 'ข้าราชการ',
    source: 'xn--12c4cbf7aots1ayx.com',
    url: 'https://www.xn--12c4cbf7aots1ayx.com/prd-detail.php?prd_id=201',
    tags: ['มหาดไทย', 'พัฒนาชุมชน', 'ป.ตรี'],
    hot: false,
    province: 'ทั่วประเทศ',
    employment_type: 'ข้าราชการ',
    raw_source: 'xn--12c4cbf7aots1ayx.com',
  },
  {
    title: 'พนักงาน MEA บรรจุประจำปี 2569 (206 อัตรา)',
    department: 'การไฟฟ้านครหลวง',
    ministry: 'กระทรวงมหาดไทย',
    category: 'soe',
    region: 'central',
    location: 'กรุงเทพมหานคร และปริมณฑล',
    salary: 'ตามข้อตกลง',
    positions: 206,
    deadline: '2026-05-06',
    posted: '2026-04-30',
    requirements: 'ป.ตรี / ปวส. ตามสาขาที่กำหนด',
    education: 'ปวส. / ป.ตรี',
    type: 'พนักงาน',
    source: 'mea.or.th',
    url: 'https://www.mea.or.th/public-relations/corporate-news-activities/announcement/mea-recruitment-2026',
    tags: ['MEA', 'การไฟฟ้า', 'รัฐวิสาหกิจ', 'นครหลวง'],
    hot: true,
    province: 'กรุงเทพมหานคร',
    employment_type: 'พนักงาน',
    raw_source: 'mea.or.th',
  },
  {
    title: 'บุคคลภายนอกเข้าปฏิบัติงาน ปวช. (การรถไฟ 5 อัตรา)',
    department: 'การรถไฟแห่งประเทศไทย',
    ministry: 'กระทรวงคมนาคม',
    category: 'soe',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: 'ตามประกาศ',
    positions: 5,
    deadline: '2026-05-20',
    posted: '2026-05-05',
    requirements: 'ปวช. สาขาช่างอุตสาหกรรม',
    education: 'ปวช.',
    type: 'พนักงาน',
    source: 'ratchakarnjobs.com',
    url: 'https://www.ratchakarnjobs.com/',
    tags: ['การรถไฟ', 'คมนาคม', 'ปวช.', 'รัฐวิสาหกิจ'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'พนักงาน',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'ช่วยปฏิบัติราชการ สำนักงานป้องกันยาเสพติด (8 อัตรา)',
    department: 'สำนักงานป้องกันและบำบัดการติดยาเสพติด',
    ministry: 'กรุงเทพมหานคร',
    category: 'hospital',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: 'ตามประกาศ',
    positions: 8,
    deadline: '2026-05-20',
    posted: '2026-05-12',
    requirements: 'ป.ตรี / ปวส. ตามสาขาที่กำหนด',
    education: 'ปวส. / ป.ตรี',
    type: 'สัญญาจ้าง',
    source: 'xn--12c4cbf7aots1ayx.com',
    url: 'https://www.xn--12c4cbf7aots1ayx.com/prd-detail.php?prd_id=214',
    tags: ['สาธารณสุข', 'บำบัด', 'ยาเสพติด', 'กรุงเทพมหานคร'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'สัญญาจ้าง',
    raw_source: 'xn--12c4cbf7aots1ayx.com',
  },
  {
    title: 'สอบบรรจุเข้ารับราชการ (กรมเจ้าท่า 9 อัตรา)',
    department: 'กรมเจ้าท่า',
    ministry: 'กระทรวงคมนาคม',
    category: 'central',
    region: 'national',
    location: 'ทั่วประเทศ',
    salary: '18,150 บาท',
    positions: 9,
    deadline: '2026-05-20',
    posted: '2026-05-10',
    requirements: 'ป.ตรี / ปวส. ตามสาขาที่กำหนด ผ่านภาค ก ของ กพ.',
    education: 'ปวส. / ป.ตรี',
    type: 'ข้าราชการ',
    source: 'xn--12c4cbf7aots1ayx.com',
    url: 'https://www.xn--12c4cbf7aots1ayx.com/prd-detail.php?prd_id=378',
    tags: ['คมนาคม', 'เจ้าท่า', 'ป.ตรี'],
    hot: false,
    province: 'ทั่วประเทศ',
    employment_type: 'ข้าราชการ',
    raw_source: 'xn--12c4cbf7aots1ayx.com',
  },
]

async function run() {
  const startTime = Date.now()
  let inserted = 0
  let skipped = 0

  await pool.query('ALTER TABLE jobs ADD COLUMN IF NOT EXISTS apply_url TEXT')

  // Get source IDs from crawl_sources
  const srcResult = await pool.query('SELECT id, domain FROM crawl_sources')
  const sourceMap = {}
  for (const row of srcResult.rows) sourceMap[row.domain] = row.id

  for (const job of newJobs) {
    const applyUrl = getCanonicalApplyUrl(job)
    const h = makeHash(job.title, job.department, job.deadline)

    const existingHash = await pool.query('SELECT job_id FROM dedup_hashes WHERE hash = $1', [h])
    if (existingHash.rows.length > 0) {
      console.log('SKIP (dup):', job.department.substring(0, 40))
      skipped++
      continue
    }

    const titleCheck = await pool.query(
      'SELECT id FROM jobs WHERE department = $1 AND deadline = $2 LIMIT 1',
      [job.department, job.deadline]
    )
    if (titleCheck.rows.length > 0) {
      console.log('SKIP (exists):', job.department, job.deadline)
      skipped++
      continue
    }

    const r = await pool.query(
      `INSERT INTO jobs
        (title, department, ministry, category, region, location, salary, positions,
         deadline, posted, requirements, education, type, source, url, tags, hot,
         province, employment_type, raw_source, source_hash, apply_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
       RETURNING id`,
      [
        job.title, job.department, job.ministry, job.category, job.region,
        job.location, job.salary, job.positions, job.deadline, job.posted,
        job.requirements, job.education, job.type, job.source, job.url,
        job.tags, job.hot, job.province, job.employment_type, job.raw_source, h, applyUrl,
      ]
    )

    const newId = r.rows[0].id
    await pool.query('INSERT INTO dedup_hashes (hash, job_id) VALUES ($1, $2)', [h, newId])
    console.log('INSERT id=' + newId + ':', job.department.substring(0, 50))
    inserted++
  }

  const duration = Date.now() - startTime

  // Log crawl run
  const srcId = sourceMap['ratchakarnjobs.com'] || null
  await pool.query(
    `INSERT INTO crawl_logs (source_id, status, jobs_found, jobs_new, jobs_updated, duration_ms)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [srcId, 'success', newJobs.length, inserted, 0, duration]
  )

  // Update last_crawled for all sources used
  await pool.query(`UPDATE crawl_sources SET last_crawled = NOW() WHERE domain IN ('ratchakarnjobs.com','xn--12c4cbf7aots1ayx.com','mea.or.th')`)

  console.log('\n=== RUN COMPLETE ===')
  console.log('Duration:', duration + 'ms')
  console.log('Jobs found:', newJobs.length)
  console.log('Inserted:', inserted)
  console.log('Skipped:', skipped)
  await pool.end()
}

run().catch(e => { console.error('FATAL:', e.message); process.exit(1) })
