const { Pool } = require('pg')

const DEFAULT_ARCHIVE_DB_NAME = 'gov_jobs_temp_archive'

function buildDbConfig(env = process.env, databaseOverride = null) {
  return {
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT) || 5432,
    database: databaseOverride || env.ARCHIVE_DB_NAME || DEFAULT_ARCHIVE_DB_NAME,
    user: env.DB_USER || 'postgres',
    password: env.DB_PASS,
  }
}

async function ensureTempArchiveDatabaseExists(env = process.env) {
  const archiveDbName = (env.ARCHIVE_DB_NAME || DEFAULT_ARCHIVE_DB_NAME).replace(/[^a-zA-Z0-9_]/g, '')
  const adminPool = new Pool(buildDbConfig(env, env.DB_NAME || 'gov_jobs'))
  try {
    const check = await adminPool.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [archiveDbName],
    )
    if (!check.rows.length) {
      await adminPool.query(`CREATE DATABASE "${archiveDbName}"`)
    }
    return archiveDbName
  } finally {
    await adminPool.end()
  }
}

function createArchivePool(env = process.env) {
  return new Pool(buildDbConfig(env))
}

async function ensureArchiveSchemaAndIndexes(archivePool) {
  await archivePool.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`)
  await archivePool.query(`
    CREATE TABLE IF NOT EXISTS archived_jobs (
      archive_id          SERIAL PRIMARY KEY,
      original_job_id     INTEGER UNIQUE,
      title               TEXT NOT NULL,
      department          TEXT NOT NULL,
      ministry            TEXT NOT NULL,
      category            TEXT NOT NULL,
      region              TEXT NOT NULL,
      location            TEXT NOT NULL,
      salary              TEXT,
      positions           INTEGER DEFAULT 1,
      deadline            DATE,
      posted              DATE,
      requirements        TEXT,
      education           TEXT,
      type                TEXT,
      source              TEXT,
      url                 TEXT,
      apply_url           TEXT,
      tags                TEXT[],
      hot                 BOOLEAN DEFAULT FALSE,
      organization        TEXT,
      province            TEXT,
      employment_type     TEXT,
      qualification       TEXT,
      contact_information TEXT,
      official_url        TEXT,
      pdf_attachments     TEXT[],
      logo_url            TEXT,
      downloaded_files    TEXT[],
      source_rank         INTEGER,
      source_reliability  TEXT,
      source_endpoint     TEXT,
      source_record_id    TEXT,
      content_hash        TEXT,
      raw_payload         JSONB,
      created_at          TIMESTAMPTZ,
      updated_at          TIMESTAMPTZ,
      archived_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      archive_reason      TEXT NOT NULL DEFAULT 'expired_over_1_year'
    )
  `)

  await archivePool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_archived_jobs_content_hash
    ON archived_jobs (content_hash)
    WHERE content_hash IS NOT NULL
  `)
  await archivePool.query(`
    CREATE INDEX IF NOT EXISTS idx_archived_jobs_search_trgm
    ON archived_jobs
    USING GIN ((COALESCE(title, '') || ' ' || COALESCE(department, '') || ' ' || COALESCE(ministry, '')) gin_trgm_ops)
  `)
  await archivePool.query(`
    CREATE INDEX IF NOT EXISTS idx_archived_jobs_cat_reg_deadline
    ON archived_jobs (category, region, deadline DESC NULLS LAST)
  `)
  await archivePool.query(`
    CREATE INDEX IF NOT EXISTS idx_archived_jobs_deadline_desc
    ON archived_jobs (deadline DESC NULLS LAST)
  `)
}

async function archiveExpiredJobsOverOneYear(mainPool, archivePool) {
  await ensureArchiveSchemaAndIndexes(archivePool)

  // Restore any previously archived jobs that expired less than 1 year ago so users can track exam results for 1 full year
  try {
    const { rows: restorable } = await archivePool.query(
      `SELECT * FROM archived_jobs
       WHERE deadline IS NULL OR deadline >= (CURRENT_DATE - INTERVAL '1 year')`,
    )
    for (const r of restorable) {
      await mainPool.query(
        `INSERT INTO jobs (
          title, department, ministry, category, region, location,
          salary, positions, deadline, posted, requirements, education, type,
          source, url, apply_url, tags, hot, organization, province, employment_type,
          qualification, contact_information, official_url, pdf_attachments, logo_url,
          downloaded_files, source_rank, source_reliability, source_endpoint,
          source_record_id, content_hash, raw_payload
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11, $12, $13,
          $14, $15, $16, $17, $18, $19, $20, $21,
          $22, $23, $24, $25, $26,
          $27, $28, $29, $30,
          $31, $32, $33
        )
        ON CONFLICT DO NOTHING`,
        [
          r.title, r.department, r.ministry, r.category, r.region, r.location,
          r.salary, r.positions, r.deadline, r.posted, r.requirements, r.education, r.type,
          r.source, r.url, r.apply_url, r.tags, r.hot, r.organization, r.province, r.employment_type,
          r.qualification, r.contact_information, r.official_url, r.pdf_attachments, r.logo_url,
          r.downloaded_files, r.source_rank, r.source_reliability, r.source_endpoint,
          r.source_record_id, r.content_hash, r.raw_payload,
        ],
      )
      await archivePool.query(`DELETE FROM archived_jobs WHERE archive_id = $1`, [r.archive_id])
    }
  } catch {
    // non-fatal if optional columns differ
  }

  const { rows: expiredRows } = await mainPool.query(
    `SELECT *
     FROM jobs
     WHERE deadline IS NOT NULL
       AND deadline < (CURRENT_DATE - INTERVAL '1 year')
     ORDER BY id ASC`,
  )

  if (!expiredRows.length) {
    const countRes = await archivePool.query(`SELECT COUNT(*)::int AS total FROM archived_jobs`)
    return {
      archivedNow: 0,
      totalInTempArchive: countRes.rows[0].total,
    }
  }

  let archivedCount = 0
  const idsToDelete = []

  for (const row of expiredRows) {
    if (row.content_hash) {
      const existingByHash = await archivePool.query(
        `SELECT archive_id FROM archived_jobs WHERE content_hash = $1 LIMIT 1`,
        [row.content_hash],
      )
      if (existingByHash.rows.length > 0) {
        await archivePool.query(
          `UPDATE archived_jobs
           SET category = $1,
               logo_url = COALESCE($2, logo_url),
               apply_url = COALESCE($3, apply_url),
               archived_at = NOW()
           WHERE archive_id = $4`,
          [row.category, row.logo_url, row.apply_url, existingByHash.rows[0].archive_id],
        )
        archivedCount += 1
        idsToDelete.push(row.id)
        continue
      }
    }

    await archivePool.query(
      `INSERT INTO archived_jobs (
        original_job_id, title, department, ministry, category, region, location,
        salary, positions, deadline, posted, requirements, education, type,
        source, url, apply_url, tags, hot, organization, province, employment_type,
        qualification, contact_information, official_url, pdf_attachments, logo_url,
        downloaded_files, source_rank, source_reliability, source_endpoint,
        source_record_id, content_hash, raw_payload, created_at, updated_at,
        archived_at, archive_reason
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12, $13, $14,
        $15, $16, $17, $18, $19, $20, $21, $22,
        $23, $24, $25, $26, $27,
        $28, $29, $30, $31,
        $32, $33, $34, $35, $36,
        NOW(), 'expired_over_1_year'
      )
      ON CONFLICT (original_job_id) DO UPDATE SET
        title = EXCLUDED.title,
        logo_url = COALESCE(EXCLUDED.logo_url, archived_jobs.logo_url),
        apply_url = COALESCE(EXCLUDED.apply_url, archived_jobs.apply_url),
        archived_at = NOW()`,
      [
        row.id,
        row.title,
        row.department,
        row.ministry,
        row.category,
        row.region,
        row.location,
        row.salary,
        row.positions,
        row.deadline,
        row.posted,
        row.requirements,
        row.education,
        row.type,
        row.source,
        row.url,
        row.apply_url,
        row.tags,
        row.hot,
        row.organization,
        row.province,
        row.employment_type,
        row.qualification,
        row.contact_information,
        row.official_url,
        row.pdf_attachments,
        row.logo_url,
        row.downloaded_files,
        row.source_rank,
        row.source_reliability,
        row.source_endpoint,
        row.source_record_id,
        row.content_hash,
        row.raw_payload,
        row.created_at,
        row.updated_at,
      ],
    )
    idsToDelete.push(row.id)
    archivedCount += 1
  }

  // Safely delete from legacy dedup_hashes (if present) then main jobs table
  try {
    await mainPool.query(`DELETE FROM dedup_hashes WHERE job_id = ANY($1::int[])`, [idsToDelete])
  } catch {
    // optional legacy table
  }
  await mainPool.query(`DELETE FROM jobs WHERE id = ANY($1::int[])`, [idsToDelete])
  await mainPool.query(`ANALYZE jobs`)
  await archivePool.query(`ANALYZE archived_jobs`)

  const countRes = await archivePool.query(`SELECT COUNT(*)::int AS total FROM archived_jobs`)
  return {
    archivedNow: archivedCount,
    totalInTempArchive: countRes.rows[0].total,
  }
}

async function purgeArchivedJobsOverFiveYears(archivePool) {
  await ensureArchiveSchemaAndIndexes(archivePool)

  const deleteRes = await archivePool.query(
    `DELETE FROM archived_jobs
     WHERE COALESCE(deadline, archived_at::date) < (CURRENT_DATE - INTERVAL '5 years')`,
  )
  const purgedCount = deleteRes.rowCount || 0
  if (purgedCount > 0) {
    await archivePool.query(`ANALYZE archived_jobs`)
  }
  const countRes = await archivePool.query(`SELECT COUNT(*)::int AS total FROM archived_jobs`)
  return {
    purgedOverFiveYears: purgedCount,
    remainingInTempArchive: countRes.rows[0]?.total || 0,
  }
}

async function searchTempArchivedJobs(
  archivePool,
  { q = '', category = 'all', region = 'all', limit = 100 } = {},
) {
  const conditions = []
  const params = []

  if (q && q.trim()) {
    params.push(`%${q.trim()}%`)
    conditions.push(`(title ILIKE $${params.length} OR department ILIKE $${params.length} OR ministry ILIKE $${params.length})`)
  }
  if (category && category !== 'all') {
    params.push(category)
    conditions.push(`category = $${params.length}`)
  }
  if (region && region !== 'all') {
    params.push(region)
    conditions.push(`(region = $${params.length} OR region = 'national')`)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  params.push(Number(limit) || 100)

  const { rows } = await archivePool.query(
    `SELECT *,
            COALESCE(original_job_id, archive_id) AS id,
            TRUE AS is_archived
     FROM archived_jobs
     ${where}
     ORDER BY deadline DESC NULLS LAST, archive_id DESC
     LIMIT $${params.length}`,
    params,
  )
  return rows
}

async function getTempArchivedJobById(archivePool, rawId) {
  const numericId = Number(String(rawId).replace(/^arch-/, ''))
  if (!Number.isInteger(numericId) || numericId <= 0) return null

  const { rows } = await archivePool.query(
    `SELECT *,
            COALESCE(original_job_id, archive_id) AS id,
            TRUE AS is_archived
     FROM archived_jobs
     WHERE original_job_id = $1 OR archive_id = $1
     ORDER BY archive_id DESC
     LIMIT 1`,
    [numericId],
  )
  return rows[0] || null
}

async function getTempArchiveCount(archivePool) {
  try {
    const { rows } = await archivePool.query(`SELECT COUNT(*)::int AS total FROM archived_jobs`)
    return rows[0]?.total || 0
  } catch {
    return 0
  }
}

module.exports = {
  DEFAULT_ARCHIVE_DB_NAME,
  archiveExpiredJobsOverOneYear,
  archiveExpiredJobsOverThreeMonths: archiveExpiredJobsOverOneYear,
  purgeArchivedJobsOverFiveYears,
  buildDbConfig,
  createArchivePool,
  ensureArchiveSchemaAndIndexes,
  ensureTempArchiveDatabaseExists,
  getTempArchiveCount,
  getTempArchivedJobById,
  searchTempArchivedJobs,
}
