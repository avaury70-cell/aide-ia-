'use strict';
const path = require('path');
const fs = require('fs');

// Chargement minimal d'un fichier .env (sans dépendance externe)
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    if (process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const env = process.env;
const root = path.join(__dirname, '..');
const storageDir = path.resolve(root, env.STORAGE_DIR || 'storage');

module.exports = {
  root,
  port: Number(env.PORT || 3000),
  isProd: env.NODE_ENV === 'production',
  siteUrl: (env.SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  dbFile: path.resolve(root, env.DATABASE_FILE || path.join(storageDir, 'karseo.db')),
  storage: {
    root: storageDir,
    originals: path.join(storageDir, 'originals'),   // photos d'origine, jamais modifiées
    cutouts: path.join(storageDir, 'cutouts'),       // masques de détourage (IA + corrections)
    processed: path.join(storageDir, 'processed'),   // rendus showroom
    showroom: path.join(storageDir, 'showroom'),     // images de référence du showroom
    leads: path.join(storageDir, 'leads'),           // photos envoyées par les vendeurs
  },
  company: {
    name: 'KARSÉO',
    tagline: "L'automobile en toute confiance.",
    email: env.COMPANY_EMAIL || 'contact@karseo.fr',
    phone: env.COMPANY_PHONE || '',
    address: env.COMPANY_ADDRESS || '',
    city: env.COMPANY_CITY || '',
    siret: env.COMPANY_SIRET || '',
  },
  ai: {
    // Détourage : "local" (modèle IA embarqué, aucune clé), "removebg", "photoroom" ou "none"
    segmentProvider: (env.SEGMENT_PROVIDER || 'local').toLowerCase(),
    removeBgKey: env.REMOVEBG_API_KEY || '',
    photoroomKey: env.PHOTOROOM_API_KEY || '',
    // Détection des plaques : Plate Recognizer (https://platerecognizer.com)
    plateRecognizerKey: env.PLATE_RECOGNIZER_API_KEY || '',
    plateRecognizerUrl: env.PLATE_RECOGNIZER_URL || 'https://api.platerecognizer.com/v1/plate-reader/',
    concurrency: Math.max(1, Number(env.STUDIO_CONCURRENCY || 2)),
  },
  sessionDays: 7,
  maxUploadMb: Number(env.MAX_UPLOAD_MB || 30),
};
