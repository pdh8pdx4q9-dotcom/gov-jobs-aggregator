const crypto = require('crypto')

let schemaReadyPromise = null

function ensureAnalyticsSchema(pool) {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS visitor_profiles (
          visitor_id VARCHAR(64) PRIMARY KEY,
          age_group VARCHAR(24) DEFAULT '',
          gender VARCHAR(24) DEFAULT 'unspecified',
          education_level VARCHAR(40) DEFAULT '',
          interest_category VARCHAR(40) DEFAULT '',
          profile_source VARCHAR(32) DEFAULT 'unknown',
          device_type VARCHAR(24) DEFAULT 'Desktop',
          os VARCHAR(32) DEFAULT 'Other',
          browser VARCHAR(40) DEFAULT 'Other',
          screen_resolution VARCHAR(24) DEFAULT '',
          language VARCHAR(24) DEFAULT 'th-TH',
          timezone VARCHAR(48) DEFAULT 'Asia/Bangkok',
          referrer_source VARCHAR(64) DEFAULT 'เข้าเว็บโดยตรง (Direct)',
          raw_referrer TEXT DEFAULT '',
          ip_hash VARCHAR(64) DEFAULT '',
          landing_path TEXT DEFAULT '/',
          last_path TEXT DEFAULT '/',
          pageview_count INT NOT NULL DEFAULT 0,
          job_view_count INT NOT NULL DEFAULT 0,
          viewed_categories TEXT[] NOT NULL DEFAULT '{}',
          consent_status VARCHAR(24) NOT NULL DEFAULT 'all',
          first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_visitor_profiles_last_seen ON visitor_profiles (last_seen_at DESC);
        CREATE INDEX IF NOT EXISTS idx_visitor_profiles_first_seen ON visitor_profiles (first_seen_at DESC);
        CREATE INDEX IF NOT EXISTS idx_visitor_profiles_age ON visitor_profiles (age_group);
        CREATE INDEX IF NOT EXISTS idx_visitor_profiles_gender ON visitor_profiles (gender);
        CREATE INDEX IF NOT EXISTS idx_visitor_profiles_device ON visitor_profiles (device_type);

        CREATE TABLE IF NOT EXISTS visitor_events (
          id BIGSERIAL PRIMARY KEY,
          visitor_id VARCHAR(64) NOT NULL,
          event_type VARCHAR(32) NOT NULL DEFAULT 'pageview',
          path TEXT NOT NULL DEFAULT '/',
          job_id VARCHAR(64) DEFAULT '',
          job_title VARCHAR(160) DEFAULT '',
          job_category VARCHAR(40) DEFAULT '',
          referrer_source VARCHAR(64) DEFAULT '',
          device_type VARCHAR(24) DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_visitor_events_created_at ON visitor_events (created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_visitor_events_visitor_id ON visitor_events (visitor_id);
        CREATE INDEX IF NOT EXISTS idx_visitor_events_path ON visitor_events (path);
      `)
    })().catch((err) => {
      schemaReadyPromise = null
      throw err
    })
  }
  return schemaReadyPromise
}

function anonymizeIp(ip = '') {
  if (!ip) return ''
  return crypto.createHash('sha256').update(`hgr-pdpa-salt:${ip}`).digest('hex').slice(0, 16)
}

async function recordVisitorEvent(pool, body = {}, req = {}) {
  await ensureAnalyticsSchema(pool)

  const visitorId = String(body.visitorId || '').trim().slice(0, 64)
  if (!visitorId) return { ok: false, reason: 'missing_visitor_id' }

  const eventType = String(body.eventType || 'pageview').slice(0, 32)
  const path = String(body.path || '/').slice(0, 300)
  if (path.startsWith('/admin')) return { ok: true, skipped: true }

  const ageGroup = String(body.ageGroup || '').slice(0, 24)
  const gender = String(body.gender || 'unspecified').slice(0, 24)
  const educationLevel = String(body.educationLevel || '').slice(0, 40)
  const interestCategory = String(body.interestCategory || body.jobCategory || '').slice(0, 40)
  const profileSource = String(body.profileSource || 'unknown').slice(0, 32)
  const deviceType = String(body.deviceType || 'Desktop').slice(0, 24)
  const os = String(body.os || 'Other').slice(0, 32)
  const browser = String(body.browser || 'Other').slice(0, 40)
  const screenResolution = String(body.screenResolution || '').slice(0, 24)
  const language = String(body.language || 'th-TH').slice(0, 24)
  const timezone = String(body.timezone || 'Asia/Bangkok').slice(0, 48)
  const referrerSource = String(body.referrerSource || 'เข้าเว็บโดยตรง (Direct)').slice(0, 64)
  const rawReferrer = String(body.rawReferrer || '').slice(0, 300)
  const consentStatus = String(body.consentStatus || 'all').slice(0, 24)
  const jobId = String(body.jobId || '').slice(0, 64)
  const jobTitle = String(body.jobTitle || '').slice(0, 160)
  const jobCategory = String(body.jobCategory || '').slice(0, 40)

  const forwarded = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim()
  const ipHash = anonymizeIp(forwarded || req.ip || '')

  const isPageHit = eventType === 'pageview' || eventType === 'job_view' ? 1 : 0
  const isJobHit = eventType === 'job_view' ? 1 : 0

  await pool.query(
    `
    INSERT INTO visitor_profiles (
      visitor_id, age_group, gender, education_level, interest_category, profile_source,
      device_type, os, browser, screen_resolution, language, timezone,
      referrer_source, raw_referrer, ip_hash, landing_path, last_path,
      pageview_count, job_view_count, viewed_categories, consent_status,
      first_seen_at, last_seen_at
    )
    VALUES (
      $1, $2, $3, $4, $5, $6,
      $7, $8, $9, $10, $11, $12,
      $13, $14, $15, $16, $16,
      $17, $18, CASE WHEN $19 <> '' THEN ARRAY[$19] ELSE '{}'::text[] END, $20,
      NOW(), NOW()
    )
    ON CONFLICT (visitor_id) DO UPDATE SET
      age_group = CASE
        WHEN EXCLUDED.profile_source = 'self_reported' AND EXCLUDED.age_group <> '' THEN EXCLUDED.age_group
        WHEN visitor_profiles.age_group = '' AND EXCLUDED.age_group <> '' THEN EXCLUDED.age_group
        ELSE visitor_profiles.age_group
      END,
      gender = CASE
        WHEN EXCLUDED.gender <> '' AND EXCLUDED.gender <> 'unspecified' THEN EXCLUDED.gender
        ELSE visitor_profiles.gender
      END,
      education_level = CASE
        WHEN EXCLUDED.profile_source = 'self_reported' AND EXCLUDED.education_level <> '' THEN EXCLUDED.education_level
        WHEN visitor_profiles.education_level = '' AND EXCLUDED.education_level <> '' THEN EXCLUDED.education_level
        ELSE visitor_profiles.education_level
      END,
      interest_category = CASE
        WHEN EXCLUDED.interest_category <> '' THEN EXCLUDED.interest_category
        ELSE visitor_profiles.interest_category
      END,
      profile_source = CASE
        WHEN visitor_profiles.profile_source = 'self_reported' OR EXCLUDED.profile_source = 'self_reported' THEN 'self_reported'
        WHEN EXCLUDED.profile_source <> 'unknown' THEN EXCLUDED.profile_source
        ELSE visitor_profiles.profile_source
      END,
      device_type = EXCLUDED.device_type,
      os = EXCLUDED.os,
      browser = EXCLUDED.browser,
      screen_resolution = COALESCE(NULLIF(EXCLUDED.screen_resolution, ''), visitor_profiles.screen_resolution),
      last_path = EXCLUDED.last_path,
      pageview_count = visitor_profiles.pageview_count + $17,
      job_view_count = visitor_profiles.job_view_count + $18,
      viewed_categories = CASE
        WHEN $19 <> '' AND NOT ($19 = ANY(visitor_profiles.viewed_categories))
          THEN array_append(visitor_profiles.viewed_categories, $19)
        ELSE visitor_profiles.viewed_categories
      END,
      last_seen_at = NOW()
    `,
    [
      visitorId,
      ageGroup,
      gender,
      educationLevel,
      interestCategory,
      profileSource,
      deviceType,
      os,
      browser,
      screenResolution,
      language,
      timezone,
      referrerSource,
      rawReferrer,
      ipHash,
      path,
      isPageHit,
      isJobHit,
      jobCategory,
      consentStatus,
    ],
  )

  if (isPageHit) {
    await pool.query(
      `INSERT INTO visitor_events (visitor_id, event_type, path, job_id, job_title, job_category, referrer_source, device_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [visitorId, eventType, path, jobId, jobTitle, jobCategory, referrerSource, deviceType],
    )
  }

  return { ok: true }
}

const GENDER_LABELS = {
  male: 'ชาย',
  female: 'หญิง',
  lgbtq_other: 'LGBTQ+ / อื่นๆ',
  unspecified: 'ไม่ระบุ',
  unknown: 'ไม่ระบุ',
}

const EDUCATION_LABELS = {
  highschool_vocational: 'ม.6 / ปวช. / ปวส.',
  bachelor: 'ปริญญาตรี',
  master_phd: 'ปริญญาโท / เอก',
  unknown: 'ไม่ระบุ',
}

async function getVisitorAnalyticsReport(pool, days = 30) {
  await ensureAnalyticsSchema(pool)
  const safeDays = Math.min(90, Math.max(1, Number(days) || 30))

  const [
    overviewRes,
    genderRes,
    ageRes,
    eduRes,
    deviceRes,
    browserRes,
    osRes,
    referrerRes,
    dailyRes,
    topPagesRes,
    recentVisitorsRes,
  ] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*)::int AS total_unique_visitors,
        COALESCE(SUM(pageview_count), 0)::int AS total_pageviews,
        COUNT(*) FILTER (WHERE last_seen_at >= CURRENT_DATE)::int AS visitors_today,
        COUNT(*) FILTER (WHERE last_seen_at >= NOW() - INTERVAL '7 days')::int AS visitors_7d,
        COUNT(*) FILTER (WHERE pageview_count > 1)::int AS returning_visitors,
        COUNT(*) FILTER (WHERE profile_source = 'self_reported')::int AS profiled_visitors,
        COALESCE(ROUND(AVG(NULLIF(pageview_count, 0))::numeric, 1), 0)::float AS avg_pages_per_visitor,
        (SELECT COUNT(*)::int FROM visitor_events WHERE created_at >= CURRENT_DATE) AS pageviews_today
      FROM visitor_profiles
    `),
    pool.query(`
      SELECT COALESCE(NULLIF(gender, ''), 'unspecified') AS key, COUNT(*)::int AS count
      FROM visitor_profiles
      WHERE last_seen_at >= NOW() - ($1::int * INTERVAL '1 day')
      GROUP BY 1 ORDER BY count DESC
    `, [safeDays]),
    pool.query(`
      SELECT COALESCE(NULLIF(age_group, ''), 'unknown') AS key, COUNT(*)::int AS count
      FROM visitor_profiles
      WHERE last_seen_at >= NOW() - ($1::int * INTERVAL '1 day')
      GROUP BY 1 ORDER BY count DESC
    `, [safeDays]),
    pool.query(`
      SELECT COALESCE(NULLIF(education_level, ''), 'unknown') AS key, COUNT(*)::int AS count
      FROM visitor_profiles
      WHERE last_seen_at >= NOW() - ($1::int * INTERVAL '1 day')
      GROUP BY 1 ORDER BY count DESC
    `, [safeDays]),
    pool.query(`
      SELECT COALESCE(NULLIF(device_type, ''), 'Desktop') AS key, COUNT(*)::int AS count
      FROM visitor_profiles
      WHERE last_seen_at >= NOW() - ($1::int * INTERVAL '1 day')
      GROUP BY 1 ORDER BY count DESC
    `, [safeDays]),
    pool.query(`
      SELECT COALESCE(NULLIF(browser, ''), 'Other') AS key, COUNT(*)::int AS count
      FROM visitor_profiles
      WHERE last_seen_at >= NOW() - ($1::int * INTERVAL '1 day')
      GROUP BY 1 ORDER BY count DESC
    `, [safeDays]),
    pool.query(`
      SELECT COALESCE(NULLIF(os, ''), 'Other') AS key, COUNT(*)::int AS count
      FROM visitor_profiles
      WHERE last_seen_at >= NOW() - ($1::int * INTERVAL '1 day')
      GROUP BY 1 ORDER BY count DESC
    `, [safeDays]),
    pool.query(`
      SELECT COALESCE(NULLIF(referrer_source, ''), 'เข้าเว็บโดยตรง (Direct)') AS key, COUNT(*)::int AS count
      FROM visitor_profiles
      WHERE last_seen_at >= NOW() - ($1::int * INTERVAL '1 day')
      GROUP BY 1 ORDER BY count DESC
    `, [safeDays]),
    pool.query(`
      SELECT
        TO_CHAR(created_at AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD') AS day,
        COUNT(DISTINCT visitor_id)::int AS visitors,
        COUNT(*)::int AS pageviews
      FROM visitor_events
      WHERE created_at >= CURRENT_DATE - INTERVAL '14 days'
      GROUP BY 1
      ORDER BY 1 ASC
    `),
    pool.query(`
      SELECT path, COUNT(*)::int AS views
      FROM visitor_events
      WHERE created_at >= NOW() - ($1::int * INTERVAL '1 day')
      GROUP BY path
      ORDER BY views DESC
      LIMIT 10
    `, [safeDays]),
    pool.query(`
      SELECT
        visitor_id, age_group, gender, education_level, interest_category, profile_source,
        device_type, os, browser, screen_resolution, language, timezone,
        referrer_source, landing_path, last_path, pageview_count, job_view_count,
        viewed_categories, consent_status, first_seen_at, last_seen_at
      FROM visitor_profiles
      ORDER BY last_seen_at DESC
      LIMIT 100
    `),
  ])

  const formatRows = (rows, labelFn) => {
    const total = Math.max(1, rows.reduce((s, r) => s + Number(r.count || 0), 0))
    return rows.map(r => ({
      key: r.key,
      label: labelFn ? labelFn(r.key) : r.key,
      count: Number(r.count) || 0,
      pct: Math.round(((Number(r.count) || 0) / total) * 100),
    }))
  }

  return {
    overview: overviewRes.rows[0] || {
      total_unique_visitors: 0,
      total_pageviews: 0,
      visitors_today: 0,
      pageviews_today: 0,
      visitors_7d: 0,
      returning_visitors: 0,
      profiled_visitors: 0,
      avg_pages_per_visitor: 0,
    },
    byGender: formatRows(genderRes.rows, k => GENDER_LABELS[k] || k),
    byAgeGroup: formatRows(ageRes.rows, k => (!k || k === 'unknown' ? 'ยังไม่ระบุ' : `${k} ปี`)),
    byEducation: formatRows(eduRes.rows, k => EDUCATION_LABELS[k] || k),
    byDevice: formatRows(deviceRes.rows),
    byBrowser: formatRows(browserRes.rows),
    byOS: formatRows(osRes.rows),
    byReferrer: formatRows(referrerRes.rows),
    dailyVisits: dailyRes.rows,
    topPages: topPagesRes.rows,
    recentVisitors: recentVisitorsRes.rows,
  }
}

module.exports = {
  ensureAnalyticsSchema,
  recordVisitorEvent,
  getVisitorAnalyticsReport,
}
