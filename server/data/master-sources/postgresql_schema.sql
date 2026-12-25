-- ha-ngan-ratchakan.com source registry starter schema
CREATE TABLE IF NOT EXISTS government_sources (
  source_id TEXT PRIMARY KEY,
  url TEXT,
  agency_name_th TEXT,
  agency_name_en TEXT,
  category TEXT,
  ministry_or_parent TEXT,
  province TEXT,
  source_type TEXT,
  official_evidence TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending_verification',
  last_checked_at DATE,
  notes TEXT,
  CONSTRAINT government_sources_status_chk CHECK
    (verification_status IN ('pending_verification','verified','rejected','inactive','needs_review'))
);
-- Import each CSV sheet into its own table or stage it first.
-- Recommended staging tables: government_websites, facebook_pages, instagram_accounts,
-- tiktok_accounts, agency_directory, recruitment_portals.
-- Do not mark a source verified until official ownership/linkage evidence has been checked.
