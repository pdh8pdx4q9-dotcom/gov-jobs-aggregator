-- gov-jobs-aggregator: PostgreSQL schema
CREATE DATABASE IF NOT EXISTS gov_jobs;

\c gov_jobs;

CREATE TABLE IF NOT EXISTS jobs (
  id           SERIAL PRIMARY KEY,
  title        TEXT        NOT NULL,
  department   TEXT        NOT NULL,
  ministry     TEXT        NOT NULL,
  category     TEXT        NOT NULL,
  region       TEXT        NOT NULL,
  location     TEXT        NOT NULL,
  salary       TEXT,
  positions    INTEGER     DEFAULT 1,
  deadline     DATE,
  posted       DATE,
  requirements TEXT,
  education    TEXT,
  type         TEXT,
  source       TEXT,
  url          TEXT,
  apply_url    TEXT,
  tags         TEXT[],
  hot          BOOLEAN     DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS apply_url TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS organization TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS province TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS employment_type TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS qualification TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS contact_information TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS official_url TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS pdf_attachments TEXT[];
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS source_rank INTEGER;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS source_reliability TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS source_endpoint TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS source_record_id TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS content_hash TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS raw_payload JSONB;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS downloaded_files TEXT[];
ALTER TABLE IF EXISTS jobs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category);
CREATE INDEX IF NOT EXISTS idx_jobs_region   ON jobs(region);
CREATE INDEX IF NOT EXISTS idx_jobs_deadline ON jobs(deadline);
CREATE INDEX IF NOT EXISTS idx_jobs_content_hash ON jobs(content_hash);
CREATE INDEX IF NOT EXISTS idx_jobs_source_record ON jobs(source, source_record_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_unique_content_hash ON jobs(content_hash) WHERE content_hash IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_unique_source_record ON jobs(source, source_record_id) WHERE source_record_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS job_source_endpoints (
  id                    SERIAL PRIMARY KEY,
  source_name            TEXT        NOT NULL,
  base_url               TEXT        NOT NULL,
  endpoint_url           TEXT        NOT NULL UNIQUE,
  priority_type          TEXT        NOT NULL,
  priority_rank          INTEGER     NOT NULL,
  authentication_method  TEXT        NOT NULL DEFAULT 'none',
  response_schema        JSONB,
  reliability_score      INTEGER     NOT NULL DEFAULT 50,
  reliability_label      TEXT        NOT NULL DEFAULT 'unknown',
  active                 BOOLEAN     NOT NULL DEFAULT TRUE,
  last_checked_at        TIMESTAMPTZ,
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_ingest_runs (
  id                  SERIAL PRIMARY KEY,
  started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at         TIMESTAMPTZ,
  status              TEXT        NOT NULL DEFAULT 'running',
  source_name         TEXT,
  endpoint_url        TEXT,
  discovered_count    INTEGER     NOT NULL DEFAULT 0,
  inserted_count      INTEGER     NOT NULL DEFAULT 0,
  updated_count       INTEGER     NOT NULL DEFAULT 0,
  duplicate_count     INTEGER     NOT NULL DEFAULT 0,
  failed_count        INTEGER     NOT NULL DEFAULT 0,
  summary             JSONB
);

CREATE TABLE IF NOT EXISTS job_ingest_failures (
  id             SERIAL PRIMARY KEY,
  run_id         INTEGER REFERENCES job_ingest_runs(id) ON DELETE SET NULL,
  source_name    TEXT,
  url            TEXT,
  parser_stage   TEXT,
  error_message  TEXT,
  raw_html       TEXT,
  screenshot_path TEXT,
  payload        JSONB,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_ads (
  id          SERIAL PRIMARY KEY,
  title       TEXT        NOT NULL,
  advertiser  TEXT        NOT NULL,
  placement   TEXT        NOT NULL CHECK (placement IN ('home_top', 'home_middle', 'detail_sidebar', 'footer')),
  target_url  TEXT        NOT NULL,
  image_url   TEXT,
  starts_at   DATE,
  ends_at     DATE,
  status      TEXT        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused')),
  impressions INTEGER     NOT NULL DEFAULT 0,
  clicks      INTEGER     NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT admin_ads_date_order CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at)
);

CREATE INDEX IF NOT EXISTS idx_admin_ads_placement ON admin_ads(placement);
CREATE INDEX IF NOT EXISTS idx_admin_ads_status ON admin_ads(status);

-- Master official government source registry (หางานราชการ.com) & tuned indexes
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS government_sources (
  source_id TEXT PRIMARY KEY,
  url TEXT,
  agency_name_th TEXT,
  agency_name_en TEXT,
  category TEXT,
  ministry_or_parent TEXT,
  province TEXT,
  source_type TEXT,
  sheet_origin TEXT,
  official_evidence TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending_verification',
  last_checked_at DATE,
  last_checked_ts TIMESTAMPTZ,
  notes TEXT,
  domain_host TEXT,
  feed_or_api_url TEXT,
  parser_type TEXT DEFAULT 'html_job_list',
  app_category TEXT DEFAULT 'central',
  logo_url TEXT,
  remote_logo_url TEXT,
  scheduler_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  priority_weight INTEGER NOT NULL DEFAULT 50,
  http_status INTEGER,
  response_time_ms INTEGER,
  last_discovered_count INTEGER NOT NULL DEFAULT 0,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  last_success_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT government_sources_status_chk CHECK
    (verification_status IN ('pending_verification','verified','rejected','inactive','needs_review'))
);

CREATE INDEX IF NOT EXISTS idx_gov_sources_scheduler_queue
  ON government_sources (priority_weight DESC, last_checked_ts ASC NULLS FIRST)
  WHERE scheduler_enabled = TRUE;
CREATE INDEX IF NOT EXISTS idx_gov_sources_status_type
  ON government_sources (verification_status, source_type);
CREATE INDEX IF NOT EXISTS idx_gov_sources_domain_host
  ON government_sources (domain_host) WHERE domain_host IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_gov_sources_agency_trgm
  ON government_sources USING GIN ((COALESCE(agency_name_th, '') || ' ' || COALESCE(ministry_or_parent, '')) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_jobs_search_trgm
  ON jobs USING GIN ((COALESCE(title, '') || ' ' || COALESCE(department, '') || ' ' || COALESCE(ministry, '')) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_jobs_cat_reg_deadline
  ON jobs (category, region, deadline ASC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at_desc
  ON jobs (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_posted_desc
  ON jobs (posted DESC NULLS LAST, id DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_positions_desc
  ON jobs (positions DESC, id DESC);
