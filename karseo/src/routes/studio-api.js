'use strict';
const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const sharp = require('sharp');
const { ZipArchive } = require('archiver');
const db = require('../db');
const config = require('../config');
const u = require('../util');
const auth = require('../auth');
const ai = require('../studio/ai');
const studio = require('../studio/service');
const composite = require('../studio/composite');
const decor = require('../studio/decor');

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
    decor: (() => { const d = db.json(p.decor, {}); return { landscape: !!d.landscape, portrait: !!d.portrait, error: d.error || null }; })(),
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
    ai: { ...ai.status(), decor: decor.status() },
    views: db.prepare('SELECT id, slug, name, is_reference, is_default FROM showroom_views ORDER BY position').all(),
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
  const rows = db.prepare(`SELECT p.*,
      (SELECT COUNT(*) FROM studio_photos s WHERE s.project_id = p.id) nphotos,
      (SELECT COUNT(*) FROM studio_photos s WHERE s.project_id = p.id AND s.status = 'ready') nready,
      (SELECT id FROM studio_photos s WHERE s.project_id = p.id AND processed_file IS NOT NULL ORDER BY position LIMIT 1) cover
    FROM studio_projects p ORDER BY p.updated_at DESC`).all();
  res.json(rows.map((r) => ({ id: r.id, title: r.title, photos: r.nphotos, ready: r.nready,
    cover: r.cover ? `/api/studio/photos/${r.cover}/apercu` : null, updatedAt: r.updated_at, createdAt: r.created_at })));
});

router.post('/projets', (req, res) => {
  const title = u.clean(req.body.title, 120) || `Véhicule du ${new Date().toLocaleDateString('fr-FR')}`;
  const r = db.prepare('INSERT INTO studio_projects (title, created_by) VALUES (?,?)').run(title, req.user.id);
  res.status(201).json({ id: r.lastInsertRowid, title });
});

router.get('/projets/:id', (req, res) => {
  const p = getProject(req.params.id);
  const photos = db.prepare('SELECT * FROM studio_photos WHERE project_id = ? ORDER BY position, id').all(p.id);
  res.json({ id: p.id, title: p.title, photos: photos.map(photoJson) });
});

router.patch('/projets/:id', (req, res) => {
  const p = getProject(req.params.id);
  const title = u.clean(req.body.title, 120) || p.title;
  db.prepare("UPDATE studio_projects SET title = ?, updated_at = datetime('now') WHERE id = ?").run(title, p.id);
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
  if (type) res.type(type);
  res.sendFile(studio.abs(p[field]));
};
router.get('/photos/:id/original', sendStored('original_file', null));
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
  res.send(await sharp(studio.workFile(p)).rotate().resize(w, w, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer());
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
// ---------- Décor showroom IA ----------
const ORIENT = (o) => (o === 'portrait' ? 'portrait' : o === 'auto' ? 'auto' : 'landscape');
const attach = (res, name, type) => { res.type(type); res.set('Content-Disposition', `attachment; filename="${name}"`); };
router.get('/decor/texte', (req, res) => res.json({ text: req.query.orientation === 'portrait' ? decor.PROMPT_PORTRAIT : decor.PROMPT }));
router.get('/decor/reference', wrap(async (req, res) => {
  attach(res, 'showroom-KARSEO-reference.jpg', 'image/jpeg');
  res.send(await studio.officialReference());
}));
router.get('/photos/:id/pour-chatgpt', wrap(async (req, res) => {
  const p = getPhoto(req.params.id);
  const base = u.slugify(path.parse(p.original_name || 'photo').name) || 'photo';
  attach(res, `${base}-pour-chatgpt.jpg`, 'image/jpeg');
  res.send(await studio.chatgptPhoto(p.id));
}));
router.post('/photos/:id/decor', express.raw({ type: 'image/*', limit: '40mb' }), wrap(async (req, res) => {
  const p = getPhoto(req.params.id);
  if (!Buffer.isBuffer(req.body) || !req.body.length) throw httpError(400, 'Image manquante');
  try { await studio.importDecor(p.id, req.body, ORIENT(req.query.orientation || 'auto')); } catch (e) { throw httpError(422, e.message); }
  res.json(photoJson(getPhoto(p.id)));
}));
router.post('/photos/:id/decor/generer', wrap(async (req, res) => {
  const p = getPhoto(req.params.id);
  if (!decor.status().configured) throw httpError(409, decor.status().message);
  try { await studio.generateDecor(p.id, req.query.orientation === 'portrait' ? 'portrait' : 'landscape'); } catch (e) { throw httpError(502, e.message); }
  res.json(photoJson(getPhoto(p.id)));
}));
router.delete('/photos/:id/decor', wrap(async (req, res) => {
  const p = getPhoto(req.params.id);
  studio.removeDecor(p.id, req.query.orientation ? ORIENT(req.query.orientation) : null);
  await studio.render(p.id);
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
  res.attachment(`${base}-${fmtName(format)}-KARSEO.jpg`).type('image/jpeg').send(buf);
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
  const zip = new ZipArchive({ zlib: { level: 1 } });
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

module.exports = router;
