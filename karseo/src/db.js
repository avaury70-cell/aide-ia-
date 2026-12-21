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
  role TEXT NOT NULL DEFAULT 'admin',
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

CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '',
  year INTEGER,
  first_registration TEXT,
  mileage INTEGER,
  fuel TEXT,
  transmission TEXT,
  power_hp INTEGER,
  fiscal_hp INTEGER,
  color TEXT,
  doors INTEGER,
  seats INTEGER,
  owners INTEGER,
  crit_air TEXT,
  price INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  equipment TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','reserved','sold')),
  published INTEGER NOT NULL DEFAULT 0,
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_vehicles_pub ON vehicles(published, status);

CREATE TABLE IF NOT EXISTS price_history (
  id INTEGER PRIMARY KEY,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  old_price INTEGER, new_price INTEGER,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS showroom_views (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  file TEXT NOT NULL,
  floor_y REAL NOT NULL DEFAULT 0.80,     -- ligne de contact des pneus (fraction de la hauteur)
  car_width REAL NOT NULL DEFAULT 0.62,   -- largeur par défaut du véhicule (fraction de la largeur)
  light_warmth REAL NOT NULL DEFAULT 0.04,-- teinte chaude appliquée au véhicule pour l'intégration
  is_reference INTEGER NOT NULL DEFAULT 0,-- 1 = photographie officielle fournie par KARSÉO
  is_default INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS studio_projects (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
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

CREATE TABLE IF NOT EXISTS vehicle_photos (
  id INTEGER PRIMARY KEY,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  studio_photo_id INTEGER REFERENCES studio_photos(id) ON DELETE SET NULL,
  file TEXT NOT NULL,
  thumb TEXT NOT NULL,
  width INTEGER, height INTEGER,
  alt TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_vphotos ON vehicle_photos(vehicle_id, position);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('contact','sell','buy','appointment')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
  data TEXT NOT NULL DEFAULT '{}',
  appointment_at TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','won','lost')),
  consent_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status, created_at);

CREATE TABLE IF NOT EXISTS lead_files (
  id INTEGER PRIMARY KEY,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  file TEXT NOT NULL,
  original_name TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS lead_events (
  id INTEGER PRIMARY KEY,
  lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  text TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Statistiques anonymes agrégées par jour (aucune donnée personnelle, aucune adresse IP)
CREATE TABLE IF NOT EXISTS vehicle_views (
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (vehicle_id, day)
);
CREATE TABLE IF NOT EXISTS page_views (
  path TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (path, day)
);
`);

// Migrations légères
const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
if (!cols('showroom_views').includes('horizon_y')) {
  // Ligne d'horizon du showroom (fraction de la hauteur) : hauteur de l'appareil photo dans la pièce
  db.exec('ALTER TABLE showroom_views ADD COLUMN horizon_y REAL NOT NULL DEFAULT 0.42');
}

db.json = (v, fallback) => { try { return JSON.parse(v); } catch { return fallback; } };

module.exports = db;
