'use strict';
const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('../db');
const config = require('../config');
const u = require('../util');
const auth = require('../auth');
const ai = require('../studio/ai');
const studio = require('../studio/service');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 1 } });
router.use((req, res, next) => { res.locals.meta = { title: 'Administration — KARSÉO', noindex: true }; res.set('Cache-Control', 'no-store'); next(); });

// ---------- Connexion ----------
const loginLimit = auth.rateLimit({ key: (req) => 'login:' + req.ip, max: 8, windowMs: 15 * 60e3 });
router.get('/connexion', (req, res) => {
  if (req.user) return res.redirect('/admin');
  res.render('admin/login', { error: null, email: '', suite: req.query.suite || '' });
});
router.post('/connexion', loginLimit, (req, res) => {
  const email = u.clean(req.body.email, 200);
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const ok = user && auth.verifyPassword(String(req.body.password || ''), user.password_hash);
  if (!ok) return res.status(401).render('admin/login', { error: 'Identifiants incorrects.', email, suite: req.body.suite || '' });
  auth.createSession(res, user.id);
  const suite = String(req.body.suite || '');
  res.redirect(303, suite.startsWith('/admin') ? suite : '/admin');
});

router.use(auth.requireAdmin, auth.requireCsrf);
router.post('/deconnexion', (req, res) => { auth.destroySession(req, res); res.redirect(303, '/admin/connexion'); });

// ---------- Tableau de bord ----------
router.get('/', (req, res) => {
  const counts = db.prepare(`SELECT COUNT(*) total, SUM(status='available') available, SUM(status='reserved') reserved,
    SUM(status='sold') sold, SUM(published=1) published FROM vehicles`).get();
  const leads = db.prepare(`SELECT COUNT(*) total, SUM(status='new') nouveaux, SUM(status='in_progress') encours,
    SUM(status='won') gagnes FROM leads`).get();
  const days = [];
  for (let i = 29; i >= 0; i--) days.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
  const pv = Object.fromEntries(db.prepare('SELECT day, SUM(count) c FROM page_views WHERE day >= ? GROUP BY day').all(days[0]).map((r) => [r.day, r.c]));
  const vv = Object.fromEntries(db.prepare('SELECT day, SUM(count) c FROM vehicle_views WHERE day >= ? GROUP BY day').all(days[0]).map((r) => [r.day, r.c]));
  const series = days.map((d) => ({ day: d, pages: pv[d] || 0, vehicles: vv[d] || 0 }));
  const top = db.prepare(`SELECT v.id, v.brand, v.model, v.version, v.status, v.price, COALESCE(SUM(w.count),0) views,
      (SELECT COUNT(*) FROM leads l WHERE l.vehicle_id = v.id) leads
    FROM vehicles v LEFT JOIN vehicle_views w ON w.vehicle_id = v.id AND w.day >= ?
    GROUP BY v.id ORDER BY views DESC LIMIT 8`).all(days[0]);
  const recent = db.prepare(`SELECT l.*, v.brand, v.model FROM leads l LEFT JOIN vehicles v ON v.id = l.vehicle_id
    ORDER BY l.created_at DESC LIMIT 6`).all();
  const upcoming = db.prepare(`SELECT * FROM leads WHERE appointment_at >= datetime('now','localtime','-1 day') AND status != 'lost'
    ORDER BY appointment_at LIMIT 5`).all();
  res.render('admin/dashboard', { counts, leads, series, top, recent, upcoming, aiStatus: ai.status(), nav: 'dashboard' });
});

// ---------- Véhicules ----------
router.get('/vehicules', (req, res) => {
  const statut = u.STATUSES[req.query.statut] ? req.query.statut : '';
  const qtxt = u.clean(req.query.q, 60);
  const rows = db.prepare(`SELECT v.*, (SELECT thumb FROM vehicle_photos p WHERE p.vehicle_id = v.id ORDER BY position, id LIMIT 1) thumb,
      (SELECT COUNT(*) FROM vehicle_photos p WHERE p.vehicle_id = v.id) nphotos,
      (SELECT COALESCE(SUM(count),0) FROM vehicle_views w WHERE w.vehicle_id = v.id) views
    FROM vehicles v WHERE (@statut = '' OR status = @statut)
      AND (@q = '' OR brand LIKE @like OR model LIKE @like OR version LIKE @like)
    ORDER BY updated_at DESC`).all({ statut, q: qtxt, like: `%${qtxt}%` });
  res.render('admin/vehicles', { rows, statut, q: qtxt, nav: 'vehicules' });
});

const EMPTY = { brand: '', model: '', version: '', year: '', first_registration: '', mileage: '', fuel: 'essence', transmission: 'manuelle',
  power_hp: '', fiscal_hp: '', color: '', doors: '', seats: '', owners: '', crit_air: '', price: '', description: '', equipment: '[]', status: 'available', published: 0, featured: 0 };

router.get('/vehicules/nouveau', (req, res) => res.render('admin/vehicle-edit', { v: EMPTY, photos: [], errors: null, nav: 'vehicules', history: [], projects: [] }));

function readVehicle(body) {
  const errors = [];
  const v = {
    brand: u.clean(body.brand, 60), model: u.clean(body.model, 60), version: u.clean(body.version, 120),
    year: u.int(body.year, { min: 1900, max: 2100 }), first_registration: u.clean(body.first_registration, 10) || null,
    mileage: u.int(body.mileage, { max: 3e6 }), fuel: u.FUELS[body.fuel] ? body.fuel : null,
    transmission: u.TRANSMISSIONS[body.transmission] ? body.transmission : null,
    power_hp: u.int(body.power_hp, { max: 2000 }), fiscal_hp: u.int(body.fiscal_hp, { max: 200 }), color: u.clean(body.color, 60),
    doors: u.int(body.doors, { max: 9 }), seats: u.int(body.seats, { max: 9 }), owners: u.int(body.owners, { max: 30 }),
    crit_air: u.clean(body.crit_air, 10), price: u.int(body.price, { max: 1e8 }), description: u.clean(body.description, 8000),
    equipment: JSON.stringify(String(body.equipment || '').split(/\r?\n/).map((s) => u.clean(s, 120)).filter(Boolean).slice(0, 120)),
    status: u.STATUSES[body.status] ? body.status : 'available', featured: body.featured ? 1 : 0,
  };
  if (!v.brand) errors.push('La marque est obligatoire.');
  if (!v.model) errors.push('Le modèle est obligatoire.');
  if (v.price == null) errors.push('Le prix est obligatoire.');
  return { v, errors };
}

function uniqueSlug(base, id = 0) {
  let slug = base, i = 2;
  while (db.prepare('SELECT 1 FROM vehicles WHERE slug = ? AND id != ?').get(slug, id)) slug = `${base}-${i++}`;
  return slug;
}

router.post('/vehicules', (req, res) => {
  const { v, errors } = readVehicle(req.body);
  if (errors.length) return res.status(422).render('admin/vehicle-edit', { v: { ...EMPTY, ...v }, photos: [], errors, nav: 'vehicules', history: [], projects: [] });
  v.slug = uniqueSlug(u.slugify(`${v.brand} ${v.model} ${v.version} ${v.year || ''}`));
  const keys = Object.keys(v);
  const r = db.prepare(`INSERT INTO vehicles (${keys.join(',')}) VALUES (${keys.map((k) => '@' + k).join(',')})`).run(v);
  res.redirect(303, `/admin/vehicules/${r.lastInsertRowid}?ok=cree`);
});

function getVehicle(id) { return db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id); }

router.get('/vehicules/:id', (req, res, next) => {
  const v = getVehicle(req.params.id);
  if (!v) return next();
  const photos = db.prepare('SELECT * FROM vehicle_photos WHERE vehicle_id = ? ORDER BY position, id').all(v.id);
  const history = db.prepare('SELECT h.*, u.name FROM price_history h LEFT JOIN users u ON u.id = h.user_id WHERE vehicle_id = ? ORDER BY h.id DESC LIMIT 10').all(v.id);
  const projects = db.prepare('SELECT id, title FROM studio_projects WHERE vehicle_id = ? ORDER BY id DESC').all(v.id);
  const views = db.prepare('SELECT COALESCE(SUM(count),0) c FROM vehicle_views WHERE vehicle_id = ?').get(v.id).c;
  res.render('admin/vehicle-edit', { v, photos, errors: null, nav: 'vehicules', history, projects, views, ok: req.query.ok });
});

router.post('/vehicules/:id', (req, res, next) => {
  const old = getVehicle(req.params.id);
  if (!old) return next();
  const { v, errors } = readVehicle(req.body);
  if (errors.length) {
    return res.status(422).render('admin/vehicle-edit', { v: { ...old, ...v }, photos: db.prepare('SELECT * FROM vehicle_photos WHERE vehicle_id = ? ORDER BY position').all(old.id), errors, nav: 'vehicules', history: [], projects: [] });
  }
  if (old.price !== v.price) db.prepare('INSERT INTO price_history (vehicle_id, old_price, new_price, user_id) VALUES (?,?,?,?)').run(old.id, old.price, v.price, req.user.id);
  const keys = Object.keys(v);
  db.prepare(`UPDATE vehicles SET ${keys.map((k) => `${k} = @${k}`).join(', ')}, updated_at = datetime('now') WHERE id = @id`).run({ ...v, id: old.id });
  res.redirect(303, `/admin/vehicules/${old.id}?ok=enregistre`);
});

// Actions rapides (statut, publication, prix) — utilisables depuis la liste
router.post('/vehicules/:id/rapide', (req, res, next) => {
  const v = getVehicle(req.params.id);
  if (!v) return next();
  const b = req.body;
  if (b.status && u.STATUSES[b.status]) db.prepare("UPDATE vehicles SET status = ?, updated_at = datetime('now') WHERE id = ?").run(b.status, v.id);
  if (b.published === '1' || b.published === '0') {
    db.prepare(`UPDATE vehicles SET published = ?, published_at = CASE WHEN ? = 1 THEN COALESCE(published_at, datetime('now')) ELSE published_at END,
      updated_at = datetime('now') WHERE id = ?`).run(Number(b.published), Number(b.published), v.id);
  }
  const p = u.int(b.price, { max: 1e8 });
  if (b.price !== undefined && p != null && p !== v.price) {
    db.prepare("UPDATE vehicles SET price = ?, updated_at = datetime('now') WHERE id = ?").run(p, v.id);
    db.prepare('INSERT INTO price_history (vehicle_id, old_price, new_price, user_id) VALUES (?,?,?,?)').run(v.id, v.price, p, req.user.id);
  }
  if (req.get('accept')?.includes('application/json')) return res.json({ ok: true, vehicle: getVehicle(v.id) });
  res.redirect(303, b.retour === 'liste' ? '/admin/vehicules' : `/admin/vehicules/${v.id}?ok=enregistre`);
});

router.post('/vehicules/:id/supprimer', (req, res, next) => {
  const v = getVehicle(req.params.id);
  if (!v) return next();
  for (const p of db.prepare('SELECT * FROM vehicle_photos WHERE vehicle_id = ?').all(v.id)) removeGalleryFiles(p);
  db.prepare('DELETE FROM vehicles WHERE id = ?').run(v.id);
  res.redirect(303, '/admin/vehicules');
});

function removeGalleryFiles(p) {
  for (const f of [p.file, p.thumb]) fs.promises.unlink(path.join(config.storage.processed, 'galerie', f)).catch(() => {});
}

// Galerie : ordre, texte alternatif, suppression
router.post('/vehicules/:id/photos', (req, res) => {
  const order = String(req.body.order || '').split(',').map(Number).filter(Boolean);
  const upd = db.prepare('UPDATE vehicle_photos SET position = ? WHERE id = ? AND vehicle_id = ?');
  db.transaction(() => order.forEach((pid, i) => upd.run(i, pid, req.params.id)))();
  res.json({ ok: true });
});
router.post('/vehicules/:id/photos/:pid/supprimer', (req, res) => {
  const p = db.prepare('SELECT * FROM vehicle_photos WHERE id = ? AND vehicle_id = ?').get(req.params.pid, req.params.id);
  if (p) { removeGalleryFiles(p); db.prepare('DELETE FROM vehicle_photos WHERE id = ?').run(p.id); }
  res.redirect(303, `/admin/vehicules/${req.params.id}#galerie`);
});

// ---------- Demandes clients / prospects ----------
router.get('/demandes', (req, res) => {
  const statut = u.LEAD_STATUSES[req.query.statut] ? req.query.statut : '';
  const type = u.LEAD_TYPES[req.query.type] ? req.query.type : '';
  const rows = db.prepare(`SELECT l.*, v.brand, v.model, v.slug, (SELECT COUNT(*) FROM lead_files f WHERE f.lead_id = l.id) nfiles
    FROM leads l LEFT JOIN vehicles v ON v.id = l.vehicle_id
    WHERE (@statut = '' OR l.status = @statut) AND (@type = '' OR l.type = @type) ORDER BY l.created_at DESC LIMIT 500`).all({ statut, type });
  const counts = Object.fromEntries(db.prepare('SELECT status, COUNT(*) c FROM leads GROUP BY status').all().map((r) => [r.status, r.c]));
  res.render('admin/leads', { rows, statut, type, counts, nav: 'demandes' });
});

router.get('/demandes/:id', (req, res, next) => {
  const lead = db.prepare('SELECT l.*, v.brand, v.model, v.version, v.slug, v.id vid FROM leads l LEFT JOIN vehicles v ON v.id = l.vehicle_id WHERE l.id = ?').get(req.params.id);
  if (!lead) return next();
  const files = db.prepare('SELECT * FROM lead_files WHERE lead_id = ?').all(lead.id);
  const events = db.prepare('SELECT e.*, u.name uname FROM lead_events e LEFT JOIN users u ON u.id = e.user_id WHERE lead_id = ? ORDER BY e.id DESC').all(lead.id);
  const others = db.prepare('SELECT id, type, status, created_at FROM leads WHERE email = ? AND id != ? ORDER BY id DESC').all(lead.email, lead.id);
  res.render('admin/lead', { lead, data: db.json(lead.data, {}), files, events, others, nav: 'demandes' });
});

router.post('/demandes/:id', (req, res, next) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
  if (!lead) return next();
  if (req.body.status && u.LEAD_STATUSES[req.body.status] && req.body.status !== lead.status) {
    db.prepare("UPDATE leads SET status = ?, updated_at = datetime('now') WHERE id = ?").run(req.body.status, lead.id);
    db.prepare("INSERT INTO lead_events (lead_id, user_id, kind, text) VALUES (?,?, 'status', ?)")
      .run(lead.id, req.user.id, `Statut : ${u.LEAD_STATUSES[lead.status]} → ${u.LEAD_STATUSES[req.body.status]}`);
  }
  const note = u.clean(req.body.note, 2000);
  if (note) db.prepare("INSERT INTO lead_events (lead_id, user_id, kind, text) VALUES (?,?, 'note', ?)").run(lead.id, req.user.id, note);
  res.redirect(303, `/admin/demandes/${lead.id}`);
});

router.post('/demandes/:id/supprimer', (req, res) => {
  for (const f of db.prepare('SELECT file FROM lead_files WHERE lead_id = ?').all(req.params.id)) {
    fs.promises.unlink(path.join(config.storage.leads, f.file)).catch(() => {});
  }
  db.prepare('DELETE FROM leads WHERE id = ?').run(req.params.id);
  res.redirect(303, '/admin/demandes');
});

router.get('/fichiers/demandes/:file', (req, res, next) => {
  const f = db.prepare('SELECT * FROM lead_files WHERE file = ?').get(path.basename(req.params.file));
  if (!f) return next();
  res.sendFile(path.join(config.storage.leads, f.file));
});

// ---------- KARSÉO Studio ----------
router.get('/studio', (req, res) => {
  const vehicles = db.prepare('SELECT id, brand, model, version, year FROM vehicles ORDER BY updated_at DESC').all();
  res.render('admin/studio', { nav: 'studio', vehicles, aiStatus: ai.status(), maxUploadMb: config.maxUploadMb });
});

// ---------- Showroom de référence ----------
router.get('/showroom', (req, res) => {
  const views = db.prepare('SELECT * FROM showroom_views ORDER BY position').all();
  res.render('admin/showroom', { views, aiStatus: ai.status(), nav: 'showroom', ok: req.query.ok });
});
router.post('/showroom/:id', upload.single('image'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.file) await studio.replaceShowroomImage(id, req.file.buffer);
    const fy = Number(req.body.floor_y), cw = Number(req.body.car_width);
    if (fy >= 0.4 && fy <= 0.99) db.prepare('UPDATE showroom_views SET floor_y = ? WHERE id = ?').run(fy, id);
    if (cw >= 0.2 && cw <= 0.95) db.prepare('UPDATE showroom_views SET car_width = ? WHERE id = ?').run(cw, id);
    if (req.body.is_default) {
      db.prepare('UPDATE showroom_views SET is_default = (id = ?)').run(id);
    }
    studio.viewCache.clear();
    res.redirect(303, '/admin/showroom?ok=1');
  } catch (e) { next(e); }
});
router.get('/showroom/:id/image', (req, res, next) => {
  const v = db.prepare('SELECT file FROM showroom_views WHERE id = ?').get(req.params.id);
  if (!v) return next();
  res.sendFile(studio.abs(v.file));
});

module.exports = router;
