require('dotenv').config()
const { Pool } = require('pg')
const crypto = require('crypto')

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

// New jobs discovered on 2026-05-24 from ratchakarnjobs.com
const newJobs = [
  {
    title: 'สำนักงาน ปปง. รับสมัครลูกจ้างชั่วคราว 17 อัตรา',
    department: 'สำนักงานป้องกันและปราบปรามการฟอกเงิน',
    ministry: 'สำนักงานป้องกันและปราบปรามการฟอกเงิน',
    category: 'central',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: '16,500 บาท',
    positions: 17,
    deadline: '2026-06-09',
    posted: '2026-05-24',
    requirements: 'ป.ตรี ทุกสาขา (นิติกร: นิติศาสตร์) ไม่ต้องผ่าน ภาค ก ของ กพ.',
    education: 'ป.ตรี',
    type: 'ลูกจ้างชั่วคราว',
    source: 'ratchakarnjobs.com',
    url: 'https://job.amlo.go.th',
    tags: ['ปปง.', 'ฟอกเงิน', 'ลูกจ้างชั่วคราว', 'ป.ตรี'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'ลูกจ้างชั่วคราว',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'กรมสรรพากร รับสมัครพนักงานราชการ 157 อัตรา',
    department: 'กรมสรรพากร',
    ministry: 'กระทรวงการคลัง',
    category: 'central',
    region: 'national',
    location: 'ทั่วประเทศ',
    salary: '14,600 – 21,780 บาท',
    positions: 157,
    deadline: '2026-06-15',
    posted: '2026-05-24',
    requirements: 'ปวช. / ป.ตรี ตามสาขาที่กำหนด',
    education: 'ปวช. / ป.ตรี',
    type: 'พนักงานราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://tax.thaijobjob.com',
    tags: ['สรรพากร', 'การคลัง', 'พนักงานราชการ', 'IT', 'ทั่วประเทศ'],
    hot: true,
    province: 'ทั่วประเทศ',
    employment_type: 'พนักงานราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'กรมส่งเสริมการเกษตร รับสมัครผู้เชี่ยวชาญเฉพาะ 2 อัตรา',
    department: 'กรมส่งเสริมการเกษตร',
    ministry: 'กระทรวงเกษตรและสหกรณ์',
    category: 'central',
    region: 'central',
    location: 'กรุงเทพมหานคร (จตุจักร)',
    salary: '37,680 บาท',
    positions: 2,
    deadline: '2026-06-09',
    posted: '2026-05-24',
    requirements: 'ป.ตรี ขึ้นไป ประสบการณ์ที่เกี่ยวข้อง 5–10 ปี',
    education: 'ป.ตรี / ป.โท / ป.เอก',
    type: 'ข้าราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://newperson.doae.go.th',
    tags: ['เกษตร', 'ผู้เชี่ยวชาญ', 'Expo 2027', 'ญี่ปุ่น'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'ข้าราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'สำนักงานประกันสังคม รับสมัครเจ้าหน้าที่ประกันสังคม 30 อัตรา',
    department: 'สำนักงานประกันสังคม',
    ministry: 'กระทรวงแรงงาน',
    category: 'central',
    region: 'national',
    location: 'นนทบุรี / ทั่วประเทศ',
    salary: '9,400 + 2,000 บาท',
    positions: 30,
    deadline: '2026-06-04',
    posted: '2026-05-24',
    requirements: 'ปวช. ขึ้นไป ไม่รับ ม.6',
    education: 'ปวช. ขึ้นไป',
    type: 'พนักงาน',
    source: 'ratchakarnjobs.com',
    url: 'https://www.sso.go.th',
    tags: ['ประกันสังคม', 'แรงงาน', 'ปวช.', 'ทั่วประเทศ'],
    hot: false,
    province: 'ทั่วประเทศ',
    employment_type: 'พนักงาน',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'กรมการแพทย์ รับสมัครพนักงานราชการ 3 อัตรา',
    department: 'กรมการแพทย์',
    ministry: 'กระทรวงสาธารณสุข',
    category: 'hospital',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: '21,780 – 23,600 บาท',
    positions: 3,
    deadline: '2026-05-29',
    posted: '2026-05-24',
    requirements: 'ป.ตรี คอมพิวเตอร์ / ทุกสาขา ไม่ต้องผ่าน ภาค ก.',
    education: 'ป.ตรี',
    type: 'พนักงานราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://hr-dms.thaijobjob.com',
    tags: ['แพทย์', 'สาธารณสุข', 'คอมพิวเตอร์', 'นักวิเคราะห์นโยบาย'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'พนักงานราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'สำนักงานศาลยุติธรรม รับสมัครนักวิชาการคอมพิวเตอร์ปฏิบัติการ',
    department: 'สำนักงานศาลยุติธรรม',
    ministry: 'สำนักงานศาลยุติธรรม',
    category: 'judge',
    region: 'national',
    location: 'ทั่วประเทศ',
    salary: '18,150 – 19,970 บาท',
    positions: null,
    deadline: '2026-06-10',
    posted: '2026-05-24',
    requirements: 'ป.ตรี คอมพิวเตอร์ ผ่านภาค ก ของ กพ. หรือ ศาลยุติธรรม',
    education: 'ป.ตรี (คอมพิวเตอร์)',
    type: 'ข้าราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://op.thaijobjob.com',
    tags: ['ศาลยุติธรรม', 'คอมพิวเตอร์', 'ยุติธรรม', 'ผ่าน กพ.'],
    hot: false,
    province: 'ทั่วประเทศ',
    employment_type: 'ข้าราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'กรมตรวจบัญชีสหกรณ์ รับสมัครนักวิชาการตรวจสอบบัญชี 1 อัตรา',
    department: 'กรมตรวจบัญชีสหกรณ์',
    ministry: 'กระทรวงเกษตรและสหกรณ์',
    category: 'central',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: '21,780 บาท',
    positions: 1,
    deadline: '2026-05-31',
    posted: '2026-05-24',
    requirements: 'ป.ตรี บัญชี / บริหารธุรกิจ (บัญชี) ไม่ต้องผ่าน ภาค ก.',
    education: 'ป.ตรี (บัญชี)',
    type: 'ข้าราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://cadbkk.thaijobjob.com',
    tags: ['บัญชี', 'สหกรณ์', 'เกษตร', 'กรุงเทพมหานคร'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'ข้าราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'ธนาคารแห่งประเทศไทย รับสมัครพนักงานหลายตำแหน่ง',
    department: 'ธนาคารแห่งประเทศไทย',
    ministry: 'ธนาคารแห่งประเทศไทย',
    category: 'soe',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: 'ตามข้อตกลง',
    positions: 6,
    deadline: '2026-05-31',
    posted: '2026-05-24',
    requirements: 'ป.ตรี / ป.โท เศรษฐศาสตร์ / การเงิน / IT TOEIC 550+ ขึ้นไป',
    education: 'ป.ตรี / ป.โท',
    type: 'พนักงาน',
    source: 'ratchakarnjobs.com',
    url: 'https://www.bot.or.th/th/about-us/recruitment.html',
    tags: ['ธนาคารแห่งประเทศไทย', 'ธปท.', 'เศรษฐศาสตร์', 'การเงิน', 'IT'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'พนักงาน',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'กรมพัฒนาที่ดิน รับสมัครพนักงานราชการ 1 อัตรา',
    department: 'กรมพัฒนาที่ดิน',
    ministry: 'กระทรวงเกษตรและสหกรณ์',
    category: 'central',
    region: 'east',
    location: 'ชลบุรี',
    salary: '21,780 บาท',
    positions: 1,
    deadline: '2026-05-20',
    posted: '2026-05-20',
    requirements: 'ป.ตรี วิศวกรรมโยธา / สำรวจ / ภูมิศาสตร์ / GIS',
    education: 'ป.ตรี',
    type: 'พนักงานราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://ldd02.thaijobjob.com',
    tags: ['พัฒนาที่ดิน', 'เกษตร', 'GIS', 'ชลบุรี'],
    hot: false,
    province: 'ชลบุรี',
    employment_type: 'พนักงานราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'กรมชลประทาน รับสมัครลูกจ้างชั่วคราว 3 อัตรา',
    department: 'กรมชลประทาน',
    ministry: 'กระทรวงเกษตรและสหกรณ์',
    category: 'central',
    region: 'central',
    location: 'ปากเกร็ด นนทบุรี',
    salary: '500 บาท/วัน',
    positions: 3,
    deadline: '2026-05-22',
    posted: '2026-05-20',
    requirements: 'ปวส. ทุกสาขา / ป.ตรี นิติศาสตร์ ไม่ต้องผ่าน ภาค ก.',
    education: 'ปวส. / ป.ตรี',
    type: 'ลูกจ้างชั่วคราว',
    source: 'ratchakarnjobs.com',
    url: 'https://law.rid.go.th',
    tags: ['ชลประทาน', 'เกษตร', 'ลูกจ้างชั่วคราว', 'นนทบุรี'],
    hot: false,
    province: 'นนทบุรี',
    employment_type: 'ลูกจ้างชั่วคราว',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'กรมสรรพสามิต รับสมัครพนักงานราชการ 3 อัตรา',
    department: 'กรมสรรพสามิต',
    ministry: 'กระทรวงการคลัง',
    category: 'central',
    region: 'national',
    location: 'สมุทรปราการ / สงขลา / น่าน',
    salary: '13,660 – 21,780 บาท',
    positions: 3,
    deadline: '2026-05-22',
    posted: '2026-05-20',
    requirements: 'ปวช. / ป.ตรี ตามสาขาที่กำหนด ไม่ต้องผ่าน ภาค ก.',
    education: 'ปวช. / ป.ตรี',
    type: 'พนักงานราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://www.excise.go.th',
    tags: ['สรรพสามิต', 'การคลัง', 'ภูมิภาค', 'ไม่ต้องผ่าน กพ.'],
    hot: false,
    province: 'สมุทรปราการ / สงขลา / น่าน',
    employment_type: 'พนักงานราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'กรมการกงสุล รับสมัครพนักงานจ้างเหมา 3 อัตรา',
    department: 'กรมการกงสุล',
    ministry: 'กระทรวงการต่างประเทศ',
    category: 'central',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: '15,000 – 18,000 บาท',
    positions: 3,
    deadline: '2026-05-25',
    posted: '2026-05-20',
    requirements: 'ป.ตรี นิติศาสตร์ / รัฐศาสตร์ / คอมพิวเตอร์ ไม่ต้องผ่าน ภาค ก.',
    education: 'ป.ตรี',
    type: 'พนักงานจ้างเหมา',
    source: 'ratchakarnjobs.com',
    url: 'https://www.consular.go.th',
    tags: ['กงสุล', 'ต่างประเทศ', 'นิติกร', 'คอมพิวเตอร์'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'พนักงานจ้างเหมา',
    raw_source: 'ratchakarnjobs.com',
  },
]

async function run() {
  const startTime = Date.now()
  let inserted = 0
  let skipped = 0
  const insertedJobs = []

  // Ensure apply_url column exists
  await pool.query('ALTER TABLE jobs ADD COLUMN IF NOT EXISTS apply_url TEXT')

  // Get source ID for ratchakarnjobs.com
  const srcResult = await pool.query('SELECT id, domain FROM crawl_sources')
  const sourceMap = {}
  for (const row of srcResult.rows) sourceMap[row.domain] = row.id

  for (const job of newJobs) {
    const h = makeHash(job.title, job.department, job.deadline)

    // Dedup check 1: hash
    const existingHash = await pool.query('SELECT job_id FROM dedup_hashes WHERE hash = $1', [h])
    if (existingHash.rows.length > 0) {
      console.log('SKIP (hash dup):', job.department)
      skipped++
      continue
    }

    // Dedup check 2: department + deadline
    const titleCheck = await pool.query(
      'SELECT id FROM jobs WHERE department = $1 AND deadline = $2 LIMIT 1',
      [job.department, job.deadline]
    )
    if (titleCheck.rows.length > 0) {
      console.log('SKIP (dept+deadline exists):', job.department, job.deadline)
      skipped++
      continue
    }

    const r = await pool.query(
      `INSERT INTO jobs
        (title, department, ministry, category, region, location, salary, positions,
         deadline, posted, requirements, education, type, source, url, tags, hot,
         province, employment_type, raw_source, source_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       RETURNING id`,
      [
        job.title, job.department, job.ministry, job.category, job.region,
        job.location, job.salary, job.positions, job.deadline, job.posted,
        job.requirements, job.education, job.type, job.source, job.url,
        job.tags, job.hot, job.province, job.employment_type, job.raw_source, h,
      ]
    )

    const newId = r.rows[0].id
    await pool.query('INSERT INTO dedup_hashes (hash, job_id) VALUES ($1, $2)', [h, newId])
    console.log('INSERT id=' + newId + ':', job.department.substring(0, 50))
    inserted++
    insertedJobs.push({ id: newId, title: job.title, department: job.department, deadline: job.deadline })
  }

  const duration = Date.now() - startTime

  // Log crawl run
  const srcId = sourceMap['ratchakarnjobs.com'] || null
  await pool.query(
    `INSERT INTO crawl_logs (source_id, status, jobs_found, jobs_new, jobs_updated, duration_ms)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [srcId, 'success', newJobs.length, inserted, 0, duration]
  )

  // Update last_crawled for sources used
  await pool.query(
    `UPDATE crawl_sources SET last_crawled = NOW() WHERE domain = 'ratchakarnjobs.com'`
  )

  console.log('\n=== RUN COMPLETE 2026-05-24 ===')
  console.log('Duration:', duration + 'ms')
  console.log('Jobs scanned:', newJobs.length)
  console.log('Inserted:', inserted)
  console.log('Skipped:', skipped)
  if (insertedJobs.length > 0) {
    console.log('\nNew jobs:')
    insertedJobs.forEach(j => console.log(`  [${j.id}] ${j.department} (deadline: ${j.deadline})`))
  }

  await pool.end()
  return { inserted, skipped, insertedJobs, duration }
}

run().catch(e => { console.error('FATAL:', e.message); process.exit(1) })
