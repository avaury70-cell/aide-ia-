'use strict';
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('./config');

for (const dir of Object.values(config.storage)) fs.mkdirSync(dir, { recursive: true });
fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });

const db = new Database(config.dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Photographies fixes du showroom officiel (une par vue)
CREATE TABLE IF NOT EXISTS showroom_views (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  file TEXT NOT NULL,
  floor_y REAL NOT NULL DEFAULT 0.80,
  car_width REAL NOT NULL DEFAULT 0.62,
  horizon_y REAL NOT NULL DEFAULT 0.42,
  seam_y REAL NOT NULL DEFAULT 0,
  is_reference INTEGER NOT NULL DEFAULT 0,
  is_default INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Un projet = un véhicule (classement des photos)
CREATE TABLE IF NOT EXISTS studio_projects (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS studio_photos (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES studio_projects(id) ON DELETE CASCADE,
  original_file TEXT NOT NULL,
  original_name TEXT NOT NULL DEFAULT '',
  width INTEGER, height INTEGER,
  status TEXT NOT NULL DEFAULT 'queued',
  step TEXT,
  error TEXT,
  mask_file TEXT,
  mask_source TEXT,
  plates TEXT NOT NULL DEFAULT '[]',
  plate_source TEXT,
  plate_note TEXT,
  settings TEXT NOT NULL DEFAULT '{}',
  view_id INTEGER REFERENCES showroom_views(id) ON DELETE SET NULL,
  processed_file TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_photos_project ON studio_photos(project_id);
`);

db.json = (v, fallback) => { if (v == null || v === "") return fallback; try { const r = JSON.parse(v); return r == null ? fallback : r; } catch { return fallback; } };

// Migrations légères
try { db.exec('ALTER TABLE studio_photos ADD COLUMN decor TEXT'); } catch { /* colonne déjà présente */ }

module.exports = db;
