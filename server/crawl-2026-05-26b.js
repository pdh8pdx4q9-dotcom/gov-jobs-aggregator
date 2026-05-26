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

// Second batch — jobs discovered on 2026-05-26 (afternoon run)
// Sources: ratchakarnjobs.com, jobthai108.com, job-108.com, kruwandee.com
const newJobs = [
  {
    title: 'กรมป้องกันและบรรเทาสาธารณภัย รับสมัครสอบแข่งขันเข้ารับราชการ 217 อัตรา',
    department: 'กรมป้องกันและบรรเทาสาธารณภัย',
    ministry: 'กระทรวงมหาดไทย',
    category: 'central',
    region: 'national',
    location: 'ทั่วประเทศ',
    salary: '13,920 – 19,970 บาท',
    positions: 217,
    deadline: '2026-05-27',
    posted: '2026-05-26',
    requirements: 'ปวส. (นายช่างเครื่องกล/โยธา/อื่นๆ) หรือ ป.ตรี ทุกสาขา/เฉพาะสาขา ต้องผ่าน ภาค ก. ของ กพ.',
    education: 'ปวส. / ป.ตรี',
    type: 'ข้าราชการ',
    source: 'ratchakarnjobs.com',
    url: 'https://ddpm.thaijobjob.com',
    apply_url: 'https://ddpm.thaijobjob.com',
    tags: ['ป้องกันภัย', 'สาธารณภัย', 'มหาดไทย', 'ข้าราชการ', 'ทั่วประเทศ', 'ผ่าน กพ.', 'วิศวกรรม', 'นักวิเคราะห์นโยบาย'],
    hot: true,
    province: 'ทั่วประเทศ',
    employment_type: 'ข้าราชการ',
    raw_source: 'ratchakarnjobs.com',
  },
  {
    title: 'สำนักงานตำรวจแห่งชาติ รับสมัครนายสิบตำรวจสายอำนวยการ/พิสูจน์หลักฐาน 900 อัตรา',
    department: 'สำนักงานตำรวจแห่งชาติ',
    ministry: 'สำนักนายกรัฐมนตรี',
    category: 'central',
    region: 'national',
    location: 'ทั่วประเทศ',
    salary: '8,610 บาท + เบี้ยต่างๆ',
    positions: 900,
    deadline: '2026-06-16',
    posted: '2026-05-26',
    requirements: 'ม.6 / ปวช. หรือเทียบเท่า อายุไม่เกิน 35 ปี ชาย-หญิง ไม่ต้องผ่าน ภาค ก. (มีการสอบเฉพาะของ ตร.)',
    education: 'ม.6 / ปวช.',
    type: 'ข้าราชการตำรวจ',
    source: 'jobthai108.com',
    url: 'https://policeadmission.thaijobjob.com',
    apply_url: 'https://policeadmission.thaijobjob.com',
    tags: ['ตำรวจ', 'นายสิบตำรวจ', 'อำนวยการ', 'พิสูจน์หลักฐาน', 'ชาย-หญิง', 'ม.6', 'ปวช.', 'ทั่วประเทศ'],
    hot: true,
    province: 'ทั่วประเทศ',
    employment_type: 'ข้าราชการตำรวจ',
    raw_source: 'jobthai108.com',
  },
]

async function run() {
  const startTime = Date.now()
  let inserted = 0
  let skipped = 0
  const insertedJobs = []

  await pool.query('ALTER TABLE jobs ADD COLUMN IF NOT EXISTS apply_url TEXT')

  for (const job of newJobs) {
    const h = makeHash(job.title, job.department, job.deadline)

    const existingHash = await pool.query('SELECT job_id FROM dedup_hashes WHERE hash = $1', [h])
    if (existingHash.rows.length > 0) {
      console.log('SKIP (hash dup):', job.department)
      skipped++
      continue
    }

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

  const srcResult = await pool.query("SELECT id FROM crawl_sources WHERE domain = 'ratchakarnjobs.com' LIMIT 1")
  const srcId = srcResult.rows[0]?.id || null
  await pool.query(
    `INSERT INTO crawl_logs (source_id, status, jobs_found, jobs_new, jobs_updated, duration_ms)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [srcId, 'success', newJobs.length, inserted, 0, duration]
  )

  await pool.query(`UPDATE crawl_sources SET last_crawled = NOW() WHERE domain = 'ratchakarnjobs.com'`)

  console.log('\n=== RUN COMPLETE 2026-05-26b ===')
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
