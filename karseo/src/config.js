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
  },
  ai: {
    // Détourage : "local" (modèle IA embarqué, aucune clé), "removebg", "photoroom" ou "none"
    segmentProvider: (env.SEGMENT_PROVIDER || 'local').toLowerCase(),
    removeBgKey: env.REMOVEBG_API_KEY || '',
    photoroomKey: env.PHOTOROOM_API_KEY || '',
    // Détection des plaques : Plate Recognizer (https://platerecognizer.com)
    plateRecognizerKey: env.PLATE_RECOGNIZER_API_KEY || '',
    plateRecognizerUrl: env.PLATE_RECOGNIZER_URL || 'https://api.platerecognizer.com/v1/plate-reader/',
    // Décor showroom IA autour de chaque photo : "manuel" (ChatGPT, sans clé), "openai" ou "gemini"
    decorProvider: (env.DECOR_PROVIDER || (env.OPENAI_API_KEY ? 'openai' : env.GEMINI_API_KEY ? 'gemini' : 'manuel')).toLowerCase(),
    openaiKey: env.OPENAI_API_KEY || '',
    openaiImageModel: env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
    geminiKey: env.GEMINI_API_KEY || '',
    geminiImageModel: env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image',
    concurrency: Math.max(1, Number(env.STUDIO_CONCURRENCY || 2)),
  },
  sessionDays: 7,
  maxUploadMb: Number(env.MAX_UPLOAD_MB || 30),
};
