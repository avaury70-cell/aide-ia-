'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const db = require('../db');
const config = require('../config');
const ai = require('./ai');
const composite = require('./composite');
const decor = require('./decor');
const { renderPlaceholder, PLACEHOLDER_VIEWS } = require('./showroom-placeholder');

const S = config.storage;
const rel = (abs) => path.relative(S.root, abs);
const abs = (r) => path.join(S.root, r);
const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

// ---------- Showroom ----------
// Photographies officielles du showroom (fournies par KARSÉO) : assets/showroom/<vue>.(webp|jpg|png)
// Elles sont importées une seule fois et prennent le pas sur les vues de pré-visualisation.
const OFFICIAL = {
  // horizon_y mesuré sur la photo officielle (point de fuite des poutres du plafond : y ≈ 426/1024)
  face: { floor_y: 0.88, car_width: 0.6, horizon_y: 0.416, seam_y: 0.594 },
};
function officialAsset(slug) {
  for (const ext of ['webp', 'jpg', 'jpeg', 'png']) {
    const f = path.join(config.root, 'assets', 'showroom', `${slug}.${ext}`);
    if (fs.existsSync(f)) return f;
  }
  return null;
}

async function ensureShowroom() {
  // Une seule source de décor : la photographie officielle du showroom (assets/showroom/face.*).
  // La vue de pré-visualisation dessinée n'est créée qu'en l'absence de photographie officielle.
  if (!db.prepare('SELECT COUNT(*) c FROM showroom_views').get().c) {
    const v = PLACEHOLDER_VIEWS[0];
    const file = path.join(S.showroom, `${v.slug}-apercu.jpg`);
    if (!officialAsset(v.slug) && !fs.existsSync(file)) fs.writeFileSync(file, await renderPlaceholder({ shift: v.shift }));
    db.prepare(`INSERT INTO showroom_views (slug, name, file, floor_y, car_width, is_reference, is_default, position)
      VALUES (?,?,?,?,?,0,1,0)`).run(v.slug, v.name, rel(file), v.floor_y, v.car_width);
  }
  for (const [slug, dims] of Object.entries(OFFICIAL)) {
    const asset = officialAsset(slug);
    const row = db.prepare('SELECT * FROM showroom_views WHERE slug = ?').get(slug);
    if (!asset || !row || row.is_reference) continue;
    await replaceShowroomImage(row.id, await fs.promises.readFile(asset));
    db.prepare('UPDATE showroom_views SET floor_y = ?, car_width = ?, horizon_y = ?, seam_y = ? WHERE id = ?')
      .run(dims.floor_y, dims.car_width, dims.horizon_y || 0.42, dims.seam_y || 0, row.id);
    if (slug === 'face') db.prepare("UPDATE showroom_views SET name = 'Showroom officiel (vue de face)' WHERE id = ?").run(row.id);
  }
}

const viewCache = new Map();
async function loadView(viewId) {
  const row = (viewId && db.prepare('SELECT * FROM showroom_views WHERE id = ?').get(viewId))
    || db.prepare('SELECT * FROM showroom_views ORDER BY is_default DESC, position LIMIT 1').get();
  if (!row) throw new Error('Aucune vue de showroom n’est configurée.');
  const key = `${row.id}:${row.file}`;
  if (!viewCache.has(key)) {
    const buffer = await fs.promises.readFile(abs(row.file));
    const st = await sharp(buffer).stats();
    viewCache.set(key, { buffer, means: st.channels.slice(0, 3).map((c) => c.mean) });
  }
  return { ...row, ...viewCache.get(key) };
}

async function replaceShowroomImage(viewId, buffer) {
  const row = db.prepare('SELECT * FROM showroom_views WHERE id = ?').get(viewId);
  if (!row) throw new Error('Vue introuvable');
  // Image de référence normalisée en 3:2, 3000 px de large (sans recadrage aléatoire)
  // Normalisation en 3:2 sans déformation ; les images trop petites sont agrandies à 2400 px
  // (interpolation Lanczos) pour que les exports restent nets sur les sites d'annonces.
  const meta = await sharp(buffer).rotate().metadata();
  const w = Math.max(2400, Math.min(4000, meta.width));
  const out = await sharp(buffer).rotate().resize(w, Math.round(w * 2 / 3), { fit: 'cover', position: 'centre', kernel: 'lanczos3' })
    .sharpen({ sigma: 0.6 }).jpeg({ quality: 94, chromaSubsampling: '4:4:4' }).toBuffer();
  const file = path.join(S.showroom, `${row.slug}-reference-${Date.now()}.jpg`);
  await fs.promises.writeFile(file, out);
  db.prepare('UPDATE showroom_views SET file = ?, is_reference = 1 WHERE id = ?').run(rel(file), viewId);
}

// ---------- File de traitement ----------
const queue = [];
let running = 0;
function enqueue(photoId) {
  if (!queue.includes(photoId)) queue.push(photoId);
  pump();
}
function pump() {
  while (running < config.ai.concurrency && queue.length) {
    const id = queue.shift();
    running++;
    processPhoto(id).catch((e) => console.error('[studio]', e)).finally(() => { running--; pump(); });
  }
}

function setPhoto(id, fields) {
  const keys = Object.keys(fields);
  db.prepare(`UPDATE studio_photos SET ${keys.map((k) => `${k} = @${k}`).join(', ')}, updated_at = @updated_at WHERE id = @id`)
    .run({ ...fields, updated_at: now(), id });
}

// Fichier de travail : l'original, ou sa conversion JPEG s'il s'agit d'un HEIC d'iPhone
function workFile(photo) {
  const conv = abs(photo.original_file) + '.jpg';
  return fs.existsSync(conv) ? conv : abs(photo.original_file);
}
async function orientedJpeg(photo) {
  return sharp(workFile(photo)).rotate().removeAlpha().jpeg({ quality: 95 }).toBuffer();
}

const isHeic = (buf) => buf.length > 12 && buf.toString('latin1', 4, 8) === 'ftyp'
  && /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(buf.toString('latin1', 8, 12));
async function heicToJpeg(buf) {
  const convert = require('heic-convert');
  return Buffer.from(await convert({ buffer: buf, format: 'JPEG', quality: 0.95 }));
}

async function processPhoto(id) {
  const photo = db.prepare('SELECT * FROM studio_photos WHERE id = ?').get(id);
  if (!photo) return;
  try {
    setPhoto(id, { status: 'processing', step: 'Détourage IA du véhicule', error: null });
    const jpeg = await orientedJpeg(photo);
    const { width, height } = await sharp(jpeg).metadata();
    const mask = await ai.segmentVehicle(jpeg, width, height);
    const aiMask = path.join(S.cutouts, `${id}-ia.png`);
    await fs.promises.writeFile(aiMask, mask);
    await fs.promises.writeFile(path.join(S.cutouts, `${id}-masque.png`), mask);
    setPhoto(id, { mask_file: rel(path.join(S.cutouts, `${id}-masque.png`)), mask_source: 'ia', width, height,
      step: 'Détection des plaques d’immatriculation' });

    let plates = [], plateSource = 'aucune', note = null;
    try {
      const r = await ai.detectPlates(jpeg, width, height);
      plates = r.plates; note = r.note; plateSource = r.configured ? 'ia' : 'non-configure';
    } catch (e) {
      note = `Détection des plaques indisponible : ${e.message}`; plateSource = 'erreur';
    }
    setPhoto(id, { plates: JSON.stringify(plates), plate_source: plateSource, plate_note: note, step: 'Intégration dans le showroom' });
    if (decor.status().configured && composite.normalizeSettings(db.json(photo.settings, {})).decor === 'ia'
      && !db.json(db.prepare('SELECT decor FROM studio_photos WHERE id = ?').get(id).decor, {}).landscape) {
      setPhoto(id, { step: 'Création du showroom autour de la photo (IA)' });
      try { await generateDecor(id, 'landscape'); } catch (e) {
        const d = db.json(db.prepare('SELECT decor FROM studio_photos WHERE id = ?').get(id).decor, {});
        d.error = `Décor IA indisponible : ${e.message}`;
        setPhoto(id, { decor: JSON.stringify(d) });
      }
    }
    await render(id);
    setPhoto(id, { status: 'ready', step: null });
  } catch (e) {
    const msg = e instanceof ai.NotConfiguredError ? e.message : `Traitement impossible : ${e.message}`;
    setPhoto(id, { status: e instanceof ai.NotConfiguredError ? 'unavailable' : 'error', step: null, error: msg });
  }
}

/** (Re)compose le rendu de référence 3:2 et la miniature d'aperçu. */
async function vehicleOf(photo) {
  return composite.prepareVehicle(await fs.promises.readFile(workFile(photo)),
    await fs.promises.readFile(abs(photo.mask_file)), db.json(photo.plates, []), db.json(photo.settings, {}));
}
/** Décor IA disponible pour l'orientation voulue (paysage : 3:2, 4:3, 1:1 ; portrait : 9:16). */
async function decorFor(photo, orientation) {
  const d = db.json(photo.decor, {})[orientation];
  if (!d || !fs.existsSync(abs(d.file))) return null;
  return { buffer: await fs.promises.readFile(abs(d.file)),
    info: { width: d.width, height: d.height, place: d.place, genMaskPng: await fs.promises.readFile(abs(d.mask)) } };
}
async function renderPhoto(photo, format, opts) {
  const vehicle = await vehicleOf(photo);
  if (vehicle.settings.decor === 'ia') {
    const d = await decorFor(photo, format === '9:16' ? 'portrait' : 'landscape');
    if (d) return { buf: await decor.renderOnDecor(vehicle, d.buffer, d.info, format, opts), mode: 'ia' };
  }
  return { buf: await composite.renderScene(vehicle, await loadView(photo.view_id), format, opts), mode: 'fixe' };
}
async function render(id) {
  const photo = db.prepare('SELECT * FROM studio_photos WHERE id = ?').get(id);
  if (!photo.mask_file) throw new Error('Détourage absent');
  const { buf: out } = await renderPhoto(photo, '3:2');
  const view = await loadView(photo.view_id);
  const file = path.join(S.processed, `${id}.jpg`);
  await fs.promises.writeFile(file, out);
  await sharp(out).resize(1600).webp({ quality: 82 }).toFile(path.join(S.processed, `${id}-apercu.webp`));
  setPhoto(id, { processed_file: rel(file), view_id: view.id });
}

// ---------- Décor IA ----------
async function officialReference() {
  const view = await loadView(null);
  return sharp(view.buffer).resize({ width: 1536, withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
}
/** Photo à donner à ChatGPT (cache-plaques KARSÉO déjà posés : aucune immatriculation n'est transmise). */
async function chatgptPhoto(id) {
  const photo = db.prepare('SELECT * FROM studio_photos WHERE id = ?').get(id);
  const s = composite.normalizeSettings(db.json(photo.settings, {}));
  return decor.preparedPhoto(await orientedJpeg(photo), s.plateEnabled ? db.json(photo.plates, []) : []);
}
/** Importe une image de showroom générée (ChatGPT ou API) : recalage du vrai véhicule puis rendu. */
async function importDecor(id, buffer, orientation = 'landscape') {
  const photo = db.prepare('SELECT * FROM studio_photos WHERE id = ?').get(id);
  if (!photo.mask_file) throw new Error('La photo doit d’abord être détourée.');
  const meta = await sharp(buffer).metadata().catch(() => null);
  if (!meta || !meta.width) throw new Error('Fichier image illisible.');
  const auto = meta.width >= meta.height ? 'landscape' : 'portrait';
  orientation = orientation === 'auto' ? auto : orientation;
  const png = await sharp(buffer).rotate().removeAlpha().png().toBuffer();
  const vehicle = await vehicleOf(photo);
  const info = await decor.analyse(png, vehicle);
  const file = path.join(S.processed, `${id}-decor-${orientation}.png`);
  const mask = path.join(S.processed, `${id}-decor-${orientation}-masque.png`);
  await fs.promises.writeFile(file, png);
  await fs.promises.writeFile(mask, info.genMaskPng);
  const d = db.json(photo.decor, {});
  d[orientation] = { file: rel(file), mask: rel(mask), width: info.width, height: info.height, place: info.place, at: now() };
  delete d.error;
  const settings = { ...db.json(photo.settings, {}), decor: 'ia' };
  setPhoto(id, { decor: JSON.stringify(d), settings: JSON.stringify(settings) });
  await render(id);
  return orientation;
}
/** Génération automatique (API OpenAI / Gemini) si une clé est configurée. */
async function generateDecor(id, orientation = 'landscape') {
  const img = await decor.generate(await chatgptPhoto(id), await officialReference(), orientation);
  return importDecor(id, img, orientation);
}
function removeDecor(id, orientation) {
  const photo = db.prepare('SELECT * FROM studio_photos WHERE id = ?').get(id);
  const d = db.json(photo.decor, {});
  for (const o of orientation ? [orientation] : ['landscape', 'portrait']) {
    if (d[o]) { fs.promises.unlink(abs(d[o].file)).catch(() => {}); fs.promises.unlink(abs(d[o].mask)).catch(() => {}); delete d[o]; }
  }
  setPhoto(id, { decor: JSON.stringify(d) });
}

async function exportPhoto(id, format, opts) {
  const photo = db.prepare('SELECT * FROM studio_photos WHERE id = ?').get(id);
  if (!photo || !photo.mask_file) throw new Error('Photo non traitée');
  return (await renderPhoto(photo, format, opts)).buf;
}

async function addPhotos(projectId, files) {
  const ids = [];
  const pos = db.prepare('SELECT COALESCE(MAX(position), -1) p FROM studio_photos WHERE project_id = ?').get(projectId).p;
  let i = pos + 1;
  for (const f of files) {
    let work = null, ext;
    if (isHeic(f.buffer)) {
      try { work = await heicToJpeg(f.buffer); } catch {
        throw new Error(`« ${f.originalname} » : photo HEIC illisible. Sur iPhone, choisissez Réglages → Appareil photo → Formats → « Le plus compatible ».`);
      }
      ext = 'heic';
    } else {
      const meta = await sharp(f.buffer).metadata().catch(() => null);
      if (!meta || !['jpeg', 'png', 'webp', 'heif', 'avif', 'tiff'].includes(meta.format)) {
        throw new Error(`« ${f.originalname} » n’est pas une image prise en charge (JPEG, PNG, WebP, HEIC).`);
      }
      ext = meta.format === 'jpeg' ? 'jpg' : meta.format;
    }
    const name = `${projectId}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
    const file = path.join(S.originals, name);
    await fs.promises.writeFile(file, f.buffer); // original conservé tel quel, jamais modifié
    if (work) await fs.promises.writeFile(file + '.jpg', work);
    const settings = JSON.stringify(composite.DEFAULT_SETTINGS);
    const r = db.prepare(`INSERT INTO studio_photos (project_id, original_file, original_name, status, settings, position, step)
      VALUES (?,?,?,?,?,?,?)`).run(projectId, rel(file), f.originalname.slice(0, 200), 'queued', settings, i++, 'En file d’attente');
    ids.push(r.lastInsertRowid);
  }
  db.prepare("UPDATE studio_projects SET updated_at = datetime('now') WHERE id = ?").run(projectId);
  ids.forEach(enqueue);
  return ids;
}

async function saveManualMask(id, pngBuffer) {
  const photo = db.prepare('SELECT * FROM studio_photos WHERE id = ?').get(id);
  const { width, height } = photo;
  const mask = await sharp(pngBuffer).ensureAlpha().extractChannel(3).resize(width, height, { fit: 'fill' }).png().toBuffer();
  const file = path.join(S.cutouts, `${id}-masque.png`);
  await fs.promises.writeFile(file, mask);
  setPhoto(id, { mask_file: rel(file), mask_source: 'manuel' });
  await render(id);
}

async function resetMask(id) {
  const ia = path.join(S.cutouts, `${id}-ia.png`);
  if (!fs.existsSync(ia)) throw new Error('Aucun détourage IA enregistré');
  await fs.promises.copyFile(ia, path.join(S.cutouts, `${id}-masque.png`));
  setPhoto(id, { mask_source: 'ia' });
  await render(id);
}

function deletePhotoFiles(photo) {
  const files = [photo.original_file, photo.mask_file, photo.processed_file].filter(Boolean).map(abs);
  files.push(abs(photo.original_file) + '.jpg');
  files.push(path.join(S.cutouts, `${photo.id}-ia.png`), path.join(S.processed, `${photo.id}-apercu.webp`));
  for (const d of Object.values(db.json(photo.decor, {}))) if (d && d.file) files.push(abs(d.file), abs(d.mask));
  for (const f of files) fs.promises.unlink(f).catch(() => {});
}

function resumePending() {
  for (const r of db.prepare("SELECT id FROM studio_photos WHERE status IN ('queued','processing')").all()) enqueue(r.id);
}

module.exports = { ensureShowroom, loadView, replaceShowroomImage, addPhotos, enqueue, render, exportPhoto,
  saveManualMask, resetMask, chatgptPhoto, officialReference, importDecor, generateDecor, removeDecor, setPhoto, deletePhotoFiles, resumePending, abs, rel, viewCache, workFile };
