'use strict';
const crypto = require('crypto');
const db = require('./db');
const config = require('./config');

const COOKIE = config.isProd ? '__Host-karseo_session' : 'karseo_session';
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

function verifyPassword(password, stored) {
  const [algo, n, salt, hash] = String(stored).split('$');
  if (algo !== 'scrypt') return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = crypto.scryptSync(password, Buffer.from(salt, 'base64'), expected.length, { N: Number(n), r: 8, p: 1 });
  return crypto.timingSafeEqual(actual, expected);
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const csrf = crypto.randomBytes(24).toString('base64url');
  const expires = Date.now() + config.sessionDays * 864e5;
  db.prepare('INSERT INTO sessions (token_hash, user_id, csrf, expires_at) VALUES (?,?,?,?)')
    .run(sha256(token), userId, csrf, expires);
  db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(userId);
  res.cookie(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: config.isProd, path: '/', maxAge: config.sessionDays * 864e5,
  });
}

function destroySession(req, res) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
  res.clearCookie(COOKIE, { path: '/' });
}

/** Charge l'utilisateur connecté (s'il y en a un) dans req.user / res.locals.user */
function loadSession(req, res, next) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (token) {
    const row = db.prepare(`SELECT s.csrf, s.expires_at, u.id, u.email, u.name, u.role
      FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`).get(sha256(token));
    if (row && row.expires_at > Date.now()) {
      req.user = { id: row.id, email: row.email, name: row.name, role: row.role };
      req.csrfToken = row.csrf;
      res.locals.user = req.user;
      res.locals.csrf = row.csrf;
    }
  }
  next();
}

function requireAdmin(req, res, next) {
  if (req.user) return next();
  if (req.path.startsWith('/api/') || req.originalUrl.startsWith('/api/')) {
    return res.status(401).json({ error: 'Authentification requise.' });
  }
  res.redirect('/admin/connexion?suite=' + encodeURIComponent(req.originalUrl));
}

/** Protection CSRF pour toutes les requêtes authentifiées qui modifient des données */
function requireCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const sent = req.get('x-csrf-token') || (req.body && req.body._csrf) || req.query._csrf;
  if (req.csrfToken && sent && sent.length === req.csrfToken.length &&
      crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(req.csrfToken))) return next();
  res.status(403).json({ error: 'Jeton de sécurité invalide. Rechargez la page.' });
}

// Limitation des tentatives (en mémoire, par clé)
const buckets = new Map();
function rateLimit({ key, max, windowMs }) {
  return (req, res, next) => {
    const k = key(req);
    const now = Date.now();
    const b = buckets.get(k) || { count: 0, reset: now + windowMs };
    if (now > b.reset) { b.count = 0; b.reset = now + windowMs; }
    b.count++;
    buckets.set(k, b);
    if (b.count > max) {
      res.set('Retry-After', String(Math.ceil((b.reset - now) / 1000)));
      return res.status(429).send('Trop de tentatives. Réessayez dans quelques minutes.');
    }
    next();
  };
}
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k);
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
}, 10 * 60e3).unref();

module.exports = { hashPassword, verifyPassword, createSession, destroySession, loadSession, requireAdmin, requireCsrf, rateLimit };
