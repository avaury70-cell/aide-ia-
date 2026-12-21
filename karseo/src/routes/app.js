'use strict';
const express = require('express');
const multer = require('multer');
const db = require('../db');
const config = require('../config');
const u = require('../util');
const auth = require('../auth');
const ai = require('../studio/ai');
const studio = require('../studio/service');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 1 } });
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

const hasUsers = () => db.prepare('SELECT COUNT(*) c FROM users').get().c > 0;

// ---------- Connexion / premier compte ----------
const loginLimit = auth.rateLimit({ key: (req) => 'login:' + req.ip, max: 8, windowMs: 15 * 60e3 });
router.get('/connexion', (req, res) => {
  if (req.user) return res.redirect('/');
  res.render('login', { error: null, email: '', setup: !hasUsers() });
});
router.post('/connexion', loginLimit, (req, res) => {
  const email = u.clean(req.body.email, 200).toLowerCase();
  const password = String(req.body.password || '');
  if (!hasUsers()) {
    // Premier lancement : création du compte propriétaire (possible une seule fois)
    const name = u.clean(req.body.name, 80) || 'KARSÉO';
    if (!u.isEmail(email)) return res.status(422).render('login', { error: 'Adresse e-mail invalide.', email, setup: true });
    if (password.length < 10) return res.status(422).render('login', { error: 'Mot de passe : 10 caractères minimum.', email, setup: true });
    const r = db.prepare('INSERT INTO users (email, name, password_hash) VALUES (?,?,?)').run(email, name, auth.hashPassword(password));
    auth.createSession(res, r.lastInsertRowid);
    return res.redirect(303, '/');
  }
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !auth.verifyPassword(password, user.password_hash)) {
    return res.status(401).render('login', { error: 'Identifiants incorrects.', email, setup: false });
  }
  auth.createSession(res, user.id);
  res.redirect(303, '/');
});

router.use(auth.requireAdmin, auth.requireCsrf);
router.post('/deconnexion', (req, res) => { auth.destroySession(req, res); res.redirect(303, '/connexion'); });

// ---------- Studio (Atelier + Photothèque) ----------
router.get('/', (req, res) => res.render('studio', { aiStatus: ai.status(), maxUploadMb: config.maxUploadMb }));

// ---------- Réglages du showroom de référence ----------
router.get('/reglages', (req, res) => {
  const views = db.prepare('SELECT * FROM showroom_views ORDER BY position').all();
  res.render('settings', { views, aiStatus: ai.status(), ok: req.query.ok });
});
router.post('/reglages/showroom/:id', upload.single('image'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT 1 FROM showroom_views WHERE id = ?').get(id)) return next();
    if (req.file) await studio.replaceShowroomImage(id, req.file.buffer);
    const num = (k, lo, hi) => { const v = Number(req.body[k]); return v >= lo && v <= hi ? v : null; };
    const hz = num('horizon_y', 0.05, 0.95), cw = num('car_width', 0.2, 0.95), sy = num('seam_y', 0, 0.98);
    if (hz != null) db.prepare('UPDATE showroom_views SET horizon_y = ? WHERE id = ?').run(hz, id);
    if (cw != null) db.prepare('UPDATE showroom_views SET car_width = ? WHERE id = ?').run(cw, id);
    if (sy != null) db.prepare('UPDATE showroom_views SET seam_y = ? WHERE id = ?').run(sy, id);
    if (req.body.is_default) db.prepare('UPDATE showroom_views SET is_default = (id = ?)').run(id);
    studio.viewCache.clear();
    res.redirect(303, '/reglages?ok=1');
  } catch (e) { next(e); }
});
router.get('/reglages/showroom/:id/image', (req, res, next) => {
  const v = db.prepare('SELECT file FROM showroom_views WHERE id = ?').get(req.params.id);
  if (!v) return next();
  res.sendFile(studio.abs(v.file));
});

module.exports = router;
