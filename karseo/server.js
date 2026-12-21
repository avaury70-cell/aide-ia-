'use strict';
const express = require('express');
const path = require('path');
const config = require('./src/config');
const db = require('./src/db');
const auth = require('./src/auth');
const util = require('./src/util');
const studio = require('./src/studio/service');
const buildBrand = require('./scripts/build-brand');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// En-têtes de sécurité (CSP stricte : aucune ressource tierce, aucun traceur)
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    'X-Frame-Options': 'DENY',
    'Cross-Origin-Opener-Policy': 'same-origin',
  });
  if (config.isProd) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

app.use('/static', express.static(path.join(__dirname, 'public'), { maxAge: config.isProd ? '30d' : 0, immutable: config.isProd }));
app.use(express.urlencoded({ extended: false, limit: '200kb' }));
app.use(express.json({ limit: '1mb' }));
app.use(auth.loadSession);

app.locals.u = util;
app.locals.icon = require('./src/icons');
app.locals.company = config.company;
app.locals.siteUrl = config.siteUrl;
app.use((req, res, next) => {
  res.locals.path = req.path;
  res.locals.meta = {};
  next();
});

app.use(require('./src/routes/public'));
app.use('/admin', require('./src/routes/admin'));
app.use('/api/studio', require('./src/routes/studio-api'));

app.use((req, res) => res.status(404).render('404', { meta: { title: 'Page introuvable', noindex: true } }));
app.use((err, req, res, _next) => {
  console.error(err);
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
  const message = err.code === 'LIMIT_FILE_SIZE' ? `Fichier trop volumineux (maximum ${config.maxUploadMb} Mo).` : (status < 500 ? err.message : 'Une erreur est survenue.');
  if (req.originalUrl.startsWith('/api/')) return res.status(status).json({ error: message });
  res.status(status).render('404', { meta: { title: 'Erreur', noindex: true }, errorMessage: message });
});

async function start() {
  await buildBrand();
  await studio.ensureShowroom();
  studio.resumePending();
  const users = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  app.listen(config.port, () => {
    console.log(`KARSÉO en ligne sur ${config.siteUrl} (port ${config.port})`);
    if (!users) console.log('⚠  Aucun administrateur : lancez « npm run admin:create » pour en créer un.');
  });
}

if (require.main === module) start();
module.exports = { app, start };
