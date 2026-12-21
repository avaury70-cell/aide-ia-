'use strict';
const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');
const archiver = require('archiver');
const db = require('../db');
const config = require('../config');
const u = require('../util');
const auth = require('../auth');
const ai = require('../studio/ai');
const studio = require('../studio/service');
const composite = require('../studio/composite');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 40 } });
router.use(auth.requireAdmin, auth.requireCsrf);
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const httpError = (status, message) => Object.assign(new Error(message), { status });

function photoJson(p) {
  const v = new Date(p.updated_at.replace(' ', 'T') + 'Z').getTime();
  return {
    id: p.id, projectId: p.project_id, name: p.original_name, width: p.width, height: p.height,
    status: p.status, step: p.step, error: p.error, maskSource: p.mask_source,
    plates: db.json(p.plates, []), plateSource: p.plate_source, plateNote: p.plate_note,
    settings: composite.normalizeSettings(db.json(p.settings, {})), viewId: p.view_id, position: p.position,
    urls: {
      original: `/api/studio/photos/${p.id}/original`,
      preview: p.processed_file ? `/api/studio/photos/${p.id}/apercu?v=${v}` : null,
      render: p.processed_file ? `/api/studio/photos/${p.id}/rendu?v=${v}` : null,
      mask: p.mask_file ? `/api/studio/photos/${p.id}/masque?v=${v}` : null,
    },
  };
}
function getPhoto(id) {
  const p = db.prepare('SELECT * FROM studio_photos WHERE id = ?').get(id);
  if (!p) throw httpError(404, 'Photo introuvable');
  return p;
}
function getProject(id) {
  const p = db.prepare('SELECT * FROM studio_projects WHERE id = ?').get(id);
  if (!p) throw httpError(404, 'Projet introuvable');
  return p;
}

router.get('/etat', (req, res) => {
  res.json({
    ai: ai.status(),
    views: db.prepare('SELECT id, slug, name, is_reference, is_default, floor_y, car_width FROM showroom_views ORDER BY position').all(),
    formats: Object.keys(composite.FORMATS),
  });
});

router.get('/showroom/:id', (req, res, next) => {
  const v = db.prepare('SELECT file FROM showroom_views WHERE id = ?').get(req.params.id);
  if (!v) return next();
  res.set('Cache-Control', 'private, max-age=3600');
  sharp(studio.abs(v.file)).resize(900).webp({ quality: 75 }).pipe(res.type('image/webp'));
});

// ---------- Projets (classement des photos par véhicule) ----------
router.get('/projets', (req, res) => {
  const rows = db.prepare(`SELECT p.*, v.brand, v.model, v.version, v.year,
      (SELECT COUNT(*) FROM studio_photos s WHERE s.project_id = p.id) nphotos,
      (SELECT id FROM studio_photos s WHERE s.project_id = p.id AND processed_file IS NOT NULL ORDER BY position LIMIT 1) cover
    FROM studio_projects p LEFT JOIN vehicles v ON v.id = p.vehicle_id ORDER BY p.updated_at DESC`).all();
  res.json(rows.map((r) => ({ id: r.id, title: r.title, vehicleId: r.vehicle_id,
    vehicle: r.vehicle_id ? u.vehicleTitle(r) + (r.year ? ` (${r.year})` : '') : null,
    photos: r.nphotos, cover: r.cover ? `/api/studio/photos/${r.cover}/apercu` : null, updatedAt: r.updated_at, createdAt: r.created_at })));
});

router.post('/projets', (req, res) => {
  const vehicleId = u.int(req.body.vehicleId) || null;
  let title = u.clean(req.body.title, 120);
  if (vehicleId) {
    const v = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicleId);
    if (!v) throw httpError(400, 'Véhicule inconnu');
    if (!title) title = u.vehicleTitle(v) + (v.year ? ` ${v.year}` : '');
  }
  if (!title) title = `Séance du ${new Date().toLocaleDateString('fr-FR')}`;
  const r = db.prepare('INSERT INTO studio_projects (title, vehicle_id, created_by) VALUES (?,?,?)').run(title, vehicleId, req.user.id);
  res.status(201).json({ id: r.lastInsertRowid });
});

router.get('/projets/:id', (req, res) => {
  const p = getProject(req.params.id);
  const photos = db.prepare('SELECT * FROM studio_photos WHERE project_id = ? ORDER BY position, id').all(p.id);
  res.json({ id: p.id, title: p.title, vehicleId: p.vehicle_id, photos: photos.map(photoJson) });
});

router.patch('/projets/:id', (req, res) => {
  const p = getProject(req.params.id);
  const title = u.clean(req.body.title, 120) || p.title;
  const vehicleId = req.body.vehicleId === undefined ? p.vehicle_id : (u.int(req.body.vehicleId) || null);
  db.prepare("UPDATE studio_projects SET title = ?, vehicle_id = ?, updated_at = datetime('now') WHERE id = ?").run(title, vehicleId, p.id);
  res.json({ ok: true });
});

router.delete('/projets/:id', (req, res) => {
  const p = getProject(req.params.id);
  for (const ph of db.prepare('SELECT * FROM studio_photos WHERE project_id = ?').all(p.id)) studio.deletePhotoFiles(ph);
  db.prepare('DELETE FROM studio_projects WHERE id = ?').run(p.id);
  res.json({ ok: true });
});

router.post('/projets/:id/photos', upload.array('photos', 40), wrap(async (req, res) => {
  const p = getProject(req.params.id);
  if (!req.files?.length) throw httpError(400, 'Aucune photo reçue.');
  const ids = await studio.addPhotos(p.id, req.files);
  res.status(201).json({ ids });
}));

// ---------- Photos ----------
router.get('/photos/:id', (req, res) => res.json(photoJson(getPhoto(req.params.id))));

const sendStored = (field, type) => (req, res) => {
  const p = getPhoto(req.params.id);
  if (!p[field]) throw httpError(404, 'Fichier indisponible');
  res.type(type).sendFile(studio.abs(p[field]));
};
router.get('/photos/:id/original', sendStored('original_file', 'image/jpeg'));
router.get('/photos/:id/rendu', sendStored('processed_file', 'image/jpeg'));
router.get('/photos/:id/masque', sendStored('mask_file', 'image/png'));
router.get('/photos/:id/apercu', (req, res) => {
  const p = getPhoto(req.params.id);
  const f = path.join(config.storage.processed, `${p.id}-apercu.webp`);
  if (!fs.existsSync(f)) throw httpError(404, 'Aperçu indisponible');
  res.type('image/webp').sendFile(f);
});
// Aperçu de l'original orienté (pour l'éditeur de détourage et le comparateur avant/après)
router.get('/photos/:id/source', wrap(async (req, res) => {
  const p = getPhoto(req.params.id);
  const w = Math.min(2400, u.int(req.query.w) || 1600);
  res.type('image/jpeg');
  res.send(await sharp(studio.abs(p.original_file)).rotate().resize(w, w, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer());
}));

router.patch('/photos/:id', wrap(async (req, res) => {
  const p = getPhoto(req.params.id);
  if (p.status !== 'ready') throw httpError(409, 'La photo n’est pas encore prête.');
  const fields = {};
  if (req.body.settings) fields.settings = JSON.stringify(composite.normalizeSettings({ ...db.json(p.settings, {}), ...req.body.settings }));
  if (Array.isArray(req.body.plates)) {
    const plates = req.body.plates.slice(0, 4).filter((q) => Array.isArray(q) && q.length === 4)
      .map((q) => q.map(([x, y]) => [Math.round(Math.min(p.width, Math.max(0, Number(x) || 0))), Math.round(Math.min(p.height, Math.max(0, Number(y) || 0)))]));
    fields.plates = JSON.stringify(plates);
    fields.plate_source = 'manuel';
  }
  if (req.body.viewId !== undefined) {
    const v = db.prepare('SELECT id FROM showroom_views WHERE id = ?').get(req.body.viewId);
    if (!v) throw httpError(400, 'Vue de showroom inconnue');
    fields.view_id = v.id;
  }
  if (Object.keys(fields).length) studio.setPhoto(p.id, fields);
  await studio.render(p.id);
  res.json(photoJson(getPhoto(p.id)));
}));

router.post('/photos/:id/masque', express.raw({ type: 'image/png', limit: '40mb' }), wrap(async (req, res) => {
  const p = getPhoto(req.params.id);
  if (!Buffer.isBuffer(req.body) || !req.body.length) throw httpError(400, 'Masque manquant');
  await studio.saveManualMask(p.id, req.body);
  res.json(photoJson(getPhoto(p.id)));
}));
router.post('/photos/:id/masque/reinitialiser', wrap(async (req, res) => {
  await studio.resetMask(getPhoto(req.params.id).id);
  res.json(photoJson(getPhoto(req.params.id)));
}));
router.post('/photos/:id/relancer', (req, res) => {
  const p = getPhoto(req.params.id);
  studio.setPhoto(p.id, { status: 'queued', step: 'En file d’attente', error: null });
  studio.enqueue(p.id);
  res.json(photoJson(getPhoto(p.id)));
});
router.delete('/photos/:id', (req, res) => {
  const p = getPhoto(req.params.id);
  studio.deletePhotoFiles(p);
  db.prepare('DELETE FROM studio_photos WHERE id = ?').run(p.id);
  res.json({ ok: true });
});

// ---------- Exports HD ----------
const fmtName = (f) => f.replace(':', 'x');
function checkFormat(f) {
  if (!composite.FORMATS[f]) throw httpError(400, 'Format inconnu (3:2, 4:3, 1:1 ou 9:16).');
  return f;
}
router.get('/photos/:id/export', wrap(async (req, res) => {
  const p = getPhoto(req.params.id);
  const format = checkFormat(req.query.format || '3:2');
  const buf = await studio.exportPhoto(p.id, format);
  const base = path.parse(p.original_name || `photo-${p.id}`).name.replace(/[^\w-]+/g, '_');
  res.attachment(`karseo-${base}-${fmtName(format)}.jpg`).type('image/jpeg').send(buf);
}));

router.get('/projets/:id/export', wrap(async (req, res) => {
  const p = getProject(req.params.id);
  const formats = String(req.query.formats || '3:2').split(',').filter((f) => composite.FORMATS[f]);
  if (!formats.length) throw httpError(400, 'Aucun format valide');
  const ids = req.query.ids ? String(req.query.ids).split(',').map(Number) : null;
  const photos = db.prepare("SELECT * FROM studio_photos WHERE project_id = ? AND status = 'ready' ORDER BY position, id").all(p.id)
    .filter((ph) => !ids || ids.includes(ph.id));
  if (!photos.length) throw httpError(400, 'Aucune photo prête à exporter.');
  res.attachment(`karseo-${u.slugify(p.title)}.zip`).type('application/zip');
  const zip = archiver('zip', { zlib: { level: 1 } });
  zip.on('error', (e) => res.destroy(e));
  zip.pipe(res);
  let n = 1;
  for (const ph of photos) {
    for (const f of formats) {
      zip.append(await studio.exportPhoto(ph.id, f), { name: `${fmtName(f)}/karseo-${String(n).padStart(2, '0')}-${fmtName(f)}.jpg` });
    }
    n++;
  }
  await zip.finalize();
}));

// ---------- Publication vers la galerie d'une annonce ----------
router.post('/projets/:id/publier', wrap(async (req, res) => {
  const p = getProject(req.params.id);
  const vehicleId = u.int(req.body.vehicleId) || p.vehicle_id;
  const v = vehicleId && db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicleId);
  if (!v) throw httpError(400, 'Choisissez la fiche véhicule à alimenter.');
  const ids = (req.body.ids || []).map(Number);
  const photos = db.prepare("SELECT * FROM studio_photos WHERE project_id = ? AND status = 'ready' ORDER BY position, id").all(p.id)
    .filter((ph) => !ids.length || ids.includes(ph.id));
  if (!photos.length) throw httpError(400, 'Aucune photo prête.');
  const dir = path.join(config.storage.processed, 'galerie');
  fs.mkdirSync(dir, { recursive: true });
  let pos = db.prepare('SELECT COALESCE(MAX(position), -1) p FROM vehicle_photos WHERE vehicle_id = ?').get(v.id).p + 1;
  const alt = `${u.vehicleTitle(v)}${v.year ? ' ' + v.year : ''} présenté dans le showroom virtuel KARSÉO`;
  for (const ph of photos) {
    const hd = await studio.exportPhoto(ph.id, '3:2', { maxWidth: 2400, quality: 88 });
    const key = `${v.id}-${crypto.randomBytes(8).toString('hex')}`;
    const file = `${key}.webp`, thumb = `${key}-m.webp`;
    const info = await sharp(hd).webp({ quality: 86 }).toFile(path.join(dir, file));
    await sharp(hd).resize(720).webp({ quality: 78 }).toFile(path.join(dir, thumb));
    db.prepare('INSERT INTO vehicle_photos (vehicle_id, studio_photo_id, file, thumb, width, height, alt, position) VALUES (?,?,?,?,?,?,?,?)')
      .run(v.id, ph.id, file, thumb, info.width, info.height, alt, pos++);
  }
  if (!p.vehicle_id) db.prepare('UPDATE studio_projects SET vehicle_id = ? WHERE id = ?').run(v.id, p.id);
  db.prepare("UPDATE vehicles SET updated_at = datetime('now') WHERE id = ?").run(v.id);
  res.json({ ok: true, count: photos.length, vehicleId: v.id });
}));

module.exports = router;
