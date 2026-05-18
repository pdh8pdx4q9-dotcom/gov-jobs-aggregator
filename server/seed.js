require('dotenv').config()
const { Pool } = require('pg')
const jobs = require('./jobs-seed.json')

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
})

async function seed() {
  const client = await pool.connect()
  try {
    await client.query('TRUNCATE TABLE jobs RESTART IDENTITY CASCADE')
    let inserted = 0
    for (const job of jobs) {
      await client.query(
        `INSERT INTO jobs
          (title,department,ministry,category,region,location,salary,positions,
           deadline,posted,requirements,education,type,source,url,tags,hot)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
        [
          job.title, job.department, job.ministry, job.category,
          job.region, job.location, job.salary, job.positions,
          job.deadline, job.posted, job.requirements, job.education,
          job.type, job.source, job.url, job.tags, job.hot || false,
        ]
      )
      inserted++
    }
    console.log(`✅ Seeded ${inserted} jobs into gov_jobs database`)
  } finally {
    client.release()
    await pool.end()
  }
}

seed().catch(err => { console.error(err); process.exit(1) })
