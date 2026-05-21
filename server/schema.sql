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

CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category);
CREATE INDEX IF NOT EXISTS idx_jobs_region   ON jobs(region);
CREATE INDEX IF NOT EXISTS idx_jobs_deadline ON jobs(deadline);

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
