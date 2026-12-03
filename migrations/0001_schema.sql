-- NetaAtlas SQLite / Cloudflare D1 Schema
-- Compatible with both local Node SQLite and Cloudflare D1 migrations.

-- 1. All-India Places (Villages, Gram Panchayats, Urban Local Bodies)
CREATE TABLE IF NOT EXISTS places (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_type TEXT NOT NULL, -- 'village' | 'gp' | 'ulb'
  lgd_code TEXT NOT NULL,
  name TEXT NOT NULL,
  local_name TEXT,
  state_code TEXT,
  state_name TEXT NOT NULL,
  state_slug TEXT NOT NULL,
  district_name TEXT,
  block_name TEXT,
  gp_name TEXT,
  gp_lgd_code TEXT,
  pincode TEXT,
  ac_name TEXT,
  ac_no INTEGER,
  ac_slug TEXT,
  pc_name TEXT,
  pc_no INTEGER,
  pc_slug TEXT
);

CREATE INDEX IF NOT EXISTS idx_places_state ON places(state_slug);
CREATE INDEX IF NOT EXISTS idx_places_browse ON places(state_slug, district_name, block_name);
CREATE INDEX IF NOT EXISTS idx_places_pincode ON places(pincode);
CREATE INDEX IF NOT EXISTS idx_places_lgd ON places(lgd_code, place_type);

-- FTS5 virtual table for instant prefix & Unicode search across LGD places
CREATE VIRTUAL TABLE IF NOT EXISTS places_fts USING fts5(
  name,
  gp_name,
  block_name,
  district_name,
  state_name,
  pincode,
  ac_name,
  pc_name,
  content='places',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);

-- 2. Local Bodies / Sarpanch Election Results
CREATE TABLE IF NOT EXISTS local_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  state_name TEXT NOT NULL,
  state_slug TEXT NOT NULL,
  year TEXT NOT NULL,
  body_type TEXT NOT NULL,
  district TEXT NOT NULL,
  block TEXT NOT NULL,
  panchayat TEXT NOT NULL,
  category TEXT,
  winner_name TEXT NOT NULL,
  party TEXT,
  runner_up_name TEXT,
  winner_votes INTEGER,
  runner_up_votes INTEGER,
  margin INTEGER,
  total_valid_votes INTEGER,
  electors INTEGER,
  turnout_pct REAL,
  total_candidates INTEGER,
  unopposed INTEGER DEFAULT 0,
  source_url TEXT CHECK (source_url = '' OR source_url LIKE 'https://%' OR source_url LIKE 'http://%'),
  source_name TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_local_state ON local_results(state_slug, district, block);

CREATE VIRTUAL TABLE IF NOT EXISTS local_results_fts USING fts5(
  panchayat,
  block,
  district,
  winner_name,
  state_name,
  content='local_results',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);

-- 3. Unified MP & MLA Leaders Directory
CREATE TABLE IF NOT EXISTS leaders (
  id TEXT PRIMARY KEY,
  house TEXT NOT NULL,
  name TEXT NOT NULL,
  seat_title TEXT NOT NULL,
  constituency_no INTEGER,
  state_name TEXT NOT NULL,
  state_slug TEXT NOT NULL,
  party TEXT NOT NULL,
  party_color TEXT NOT NULL,
  votes TEXT,
  margin TEXT,
  turnout TEXT,
  gender TEXT,
  education TEXT,
  age INTEGER,
  declared_cases INTEGER,
  has_serious_cases INTEGER DEFAULT 0,
  convictions INTEGER DEFAULT 0,
  affidavit_url TEXT CHECK (affidavit_url IS NULL OR affidavit_url = '' OR affidavit_url LIKE 'https://%' OR affidavit_url LIKE 'http://%'),
  seat_slug TEXT,
  year TEXT
);

CREATE INDEX IF NOT EXISTS idx_leaders_state ON leaders(state_slug, house);

CREATE VIRTUAL TABLE IF NOT EXISTS leaders_fts USING fts5(
  name,
  seat_title,
  state_name,
  party,
  content='leaders',
  content_rowid='rowid',
  tokenize='unicode61 remove_diacritics 2'
);

-- 4. User-Write Tables: Follow Seat/Leader Alerts & Report a Correction
CREATE TABLE IF NOT EXISTS seat_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_slug TEXT NOT NULL,
  target_label TEXT NOT NULL,
  channel TEXT DEFAULT 'web',
  contact_hint TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(target_slug, channel)
);

CREATE TABLE IF NOT EXISTS correction_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page_slug TEXT NOT NULL,
  note TEXT NOT NULL,
  source_url TEXT DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%' OR source_url LIKE 'http://%'),
  status TEXT NOT NULL DEFAULT 'queued_for_review',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
