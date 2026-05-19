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
