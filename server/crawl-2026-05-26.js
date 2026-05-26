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

// New jobs discovered on 2026-05-26 from ratchakarnjobs.com
const newJobs = [
  {
    title: 'สำนักงานปลัดกระทรวงยุติธรรม รับสมัครสอบแข่งขันเข้ารับราชการ 10 อัตรา',
    department: 'สำนักงานปลัดกระทรวงยุติธรรม',
    ministry: 'กระทรวงยุติธรรม',
    category: 'central',
    region: 'national',
    location: 'ทั่วประเทศ',
    salary: '13,920 – 19,970 บาท',
    positions: 10,
    deadline: '2026-06-16',
    posted: '2026-05-26',
    requirements: 'ปวส. สาขาโยธา/เขียนแบบ/คอมพิวเตอร์ หรือ ป.ตรี ทุกสาขา/คอมพิวเตอร์ ต้องผ่าน ภาค ก. ของ กพ.',
    education: 'ปวส. / ป.ตรี',
    type: 'ข้าราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://moj.thaijobjob.com',
    apply_url: 'https://moj.thaijobjob.com',
    tags: ['ยุติธรรม', 'ข้าราชการ', 'คอมพิวเตอร์', 'โยธา', 'ทั่วประเทศ', 'ผ่าน กพ.'],
    hot: false,
    province: 'ทั่วประเทศ',
    employment_type: 'ข้าราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'สำนักงบประมาณ รับสมัครสอบแข่งขันเข้ารับราชการ 21 อัตรา',
    department: 'สำนักงบประมาณ',
    ministry: 'สำนักนายกรัฐมนตรี',
    category: 'central',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: '13,920 – 18,150 บาท',
    positions: 21,
    deadline: '2026-06-16',
    posted: '2026-05-26',
    requirements: 'ปวส./อนุปริญญา (ธุรการ/การเงิน) หรือ ป.ตรี (ตรวจสอบภายใน/นิติกร/คอมพิวเตอร์) ต้องผ่าน ภาค ก. ของ กพ.',
    education: 'ปวส. / ป.ตรี',
    type: 'ข้าราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://bb.thaijobjob.com',
    apply_url: 'https://bb.thaijobjob.com',
    tags: ['งบประมาณ', 'ข้าราชการ', 'ตรวจสอบภายใน', 'นิติกร', 'ธุรการ', 'การเงิน'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'ข้าราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'กรมโยธาธิการและผังเมือง รับสมัครพนักงานราชการ 2 อัตรา',
    department: 'กรมโยธาธิการและผังเมือง',
    ministry: 'กระทรวงมหาดไทย',
    category: 'central',
    region: 'central',
    location: 'กรุงเทพมหานคร',
    salary: '21,780 บาท',
    positions: 2,
    deadline: '2026-05-29',
    posted: '2026-05-26',
    requirements: 'ป.ตรี ทุกสาขา (พนักงานวิชาการพัสดุ) หรือ ปวส. ทุกสาขา (พนักงานธุรการ) ไม่ต้องผ่าน ภาค ก.',
    education: 'ปวส. / ป.ตรี',
    type: 'พนักงานราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://dpt.thaijobjob.com',
    apply_url: 'https://dpt.thaijobjob.com',
    tags: ['โยธา', 'ผังเมือง', 'มหาดไทย', 'พนักงานราชการ', 'ไม่ต้องผ่าน กพ.', 'พัสดุ', 'ธุรการ'],
    hot: false,
    province: 'กรุงเทพมหานคร',
    employment_type: 'พนักงานราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'ธนาคารเพื่อการเกษตรและสหกรณ์ (ธ.ก.ส.) รับสมัครผู้ช่วยพนักงานบริการยานพาหนะ 1 อัตรา',
    department: 'ธนาคารเพื่อการเกษตรและสหกรณ์ (ธ.ก.ส.) ภาคตะวันออก',
    ministry: 'ธนาคารเพื่อการเกษตรและสหกรณ์',
    category: 'soe',
    region: 'east',
    location: 'ชลบุรี',
    salary: '12,285 บาท',
    positions: 1,
    deadline: '2026-05-31',
    posted: '2026-05-26',
    requirements: 'ม.3 ขึ้นไป อายุ 25-35 ปี เพศชาย มีใบขับขี่รถยนต์ส่วนบุคคล ทะเบียนบ้านในภาคตะวันออก',
    education: 'ม.3 ขึ้นไป',
    type: 'พนักงาน',
    source: 'ratchakarnjobs.com',
    url: 'https://www.baac.or.th',
    apply_url: 'https://www.baac.or.th',
    tags: ['ธ.ก.ส.', 'รัฐวิสาหกิจ', 'ชลบุรี', 'ภาคตะวันออก', 'ยานพาหนะ', 'ไม่ต้องผ่าน กพ.'],
    hot: false,
    province: 'ชลบุรี',
    employment_type: 'พนักงาน',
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
    const deptCheck = await pool.query(
      'SELECT id FROM jobs WHERE department = $1 AND deadline::date = $2::date LIMIT 1',
      [job.department, job.deadline]
    )
    if (deptCheck.rows.length > 0) {
      console.log('SKIP (dept+deadline exists):', job.department, job.deadline)
      skipped++
      continue
    }

    const r = await pool.query(
      `INSERT INTO jobs
        (title, department, ministry, category, region, location, salary, positions,
         deadline, posted, requirements, education, type, source, url, apply_url, tags, hot,
         province, employment_type, raw_source, source_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
       RETURNING id`,
      [
        job.title, job.department, job.ministry, job.category, job.region,
        job.location, job.salary, job.positions, job.deadline, job.posted,
        job.requirements, job.education, job.type, job.source, job.url,
        job.apply_url, job.tags, job.hot, job.province, job.employment_type,
        job.raw_source, h,
      ]
    )

    const newId = r.rows[0].id
    await pool.query('INSERT INTO dedup_hashes (hash, job_id) VALUES ($1, $2)', [h, newId])
    console.log('INSERT id=' + newId + ':', job.department.substring(0, 60))
    inserted++
    insertedJobs.push({ id: newId, title: job.title, department: job.department, deadline: job.deadline })
  }

  const duration = Date.now() - startTime

  // Log crawl run
  const srcResult = await pool.query("SELECT id FROM crawl_sources WHERE domain = 'ratchakarnjobs.com' LIMIT 1")
  const srcId = srcResult.rows[0]?.id || null
  await pool.query(
    `INSERT INTO crawl_logs (source_id, status, jobs_found, jobs_new, jobs_updated, duration_ms)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [srcId, 'success', newJobs.length, inserted, 0, duration]
  )

  await pool.query(`UPDATE crawl_sources SET last_crawled = NOW() WHERE domain = 'ratchakarnjobs.com'`)

  console.log('\n=== RUN COMPLETE 2026-05-26 ===')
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
