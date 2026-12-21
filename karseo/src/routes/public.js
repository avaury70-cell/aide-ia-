'use strict';
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');
const db = require('../db');
const config = require('../config');
const u = require('../util');
const { rateLimit } = require('../auth');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 12 } });
const formLimit = rateLimit({ key: (req) => 'form:' + req.ip, max: 12, windowMs: 15 * 60e3 });
const BOT = /bot|crawl|spider|slurp|preview|monitor|curl|wget|python|headless/i;
const today = () => new Date().toISOString().slice(0, 10);

// Statistiques de consultation anonymes (agrégées par jour, sans cookie ni adresse IP)
function countView(req, vehicleId) {
  if (req.user || BOT.test(req.get('user-agent') || '')) return;
  if (vehicleId) {
    db.prepare(`INSERT INTO vehicle_views (vehicle_id, day, count) VALUES (?,?,1)
      ON CONFLICT(vehicle_id, day) DO UPDATE SET count = count + 1`).run(vehicleId, today());
  }
  db.prepare(`INSERT INTO page_views (path, day, count) VALUES (?,?,1)
    ON CONFLICT(path, day) DO UPDATE SET count = count + 1`).run(vehicleId ? '/vehicules/*' : req.path, today());
}

// Protection des formulaires publics : origine vérifiée + champ piège anti-robots
function checkForm(req, res, next) {
  const origin = req.get('origin') || req.get('referer') || '';
  try {
    if (origin && new URL(origin).host !== req.get('host')) return res.status(403).send('Origine refusée.');
  } catch { return res.status(403).send('Origine refusée.'); }
  if (req.body && req.body.site_web) return res.redirect(303, '/merci'); // robot
  next();
}

function photosFor(ids) {
  if (!ids.length) return {};
  const rows = db.prepare(`SELECT * FROM vehicle_photos WHERE vehicle_id IN (${ids.map(() => '?').join(',')}) ORDER BY position, id`).all(...ids);
  const map = {};
  for (const r of rows) (map[r.vehicle_id] ||= []).push(r);
  return map;
}
function withPhotos(vehicles) {
  const map = photosFor(vehicles.map((v) => v.id));
  return vehicles.map((v) => ({ ...v, photos: map[v.id] || [], equipment: db.json(v.equipment, []) }));
}

// ---------- Accueil ----------
router.get('/', (req, res) => {
  countView(req);
  const featured = withPhotos(db.prepare(`SELECT * FROM vehicles WHERE published = 1 AND status != 'sold'
    ORDER BY featured DESC, published_at DESC LIMIT 6`).all());
  const stats = db.prepare(`SELECT COUNT(*) total, SUM(status='available') available FROM vehicles WHERE published = 1`).get();
  res.render('home', {
    featured, stats,
    meta: {
      title: 'KARSÉO — Intermédiation automobile : achat et vente de véhicules entre particuliers',
      description: 'KARSÉO accompagne les particuliers dans l’achat et la vente de leur véhicule : estimation, annonces présentées en showroom, vérifications et accompagnement jusqu’à la vente.',
      canonical: '/',
    },
  });
});

// ---------- Catalogue ----------
router.get('/vehicules', (req, res) => {
  countView(req);
  const q = req.query;
  const where = ['published = 1'], params = {};
  const f = {
    marque: u.clean(q.marque, 60), modele: u.clean(q.modele, 60), carburant: u.clean(q.carburant, 30), boite: u.clean(q.boite, 30),
    prix_min: u.int(q.prix_min), prix_max: u.int(q.prix_max), annee_min: u.int(q.annee_min), annee_max: u.int(q.annee_max),
    km_max: u.int(q.km_max), statut: q.statut === 'tous' ? 'tous' : '', tri: u.clean(q.tri, 20), page: Math.max(1, u.int(q.page) || 1),
  };
  if (f.marque) { where.push('brand = @marque COLLATE NOCASE'); params.marque = f.marque; }
  if (f.modele) { where.push('model = @modele COLLATE NOCASE'); params.modele = f.modele; }
  if (f.carburant && u.FUELS[f.carburant]) { where.push('fuel = @carburant'); params.carburant = f.carburant; }
  if (f.boite && u.TRANSMISSIONS[f.boite]) { where.push('transmission = @boite'); params.boite = f.boite; }
  if (f.prix_min != null) { where.push('price >= @prix_min'); params.prix_min = f.prix_min; }
  if (f.prix_max != null) { where.push('price <= @prix_max'); params.prix_max = f.prix_max; }
  if (f.annee_min != null) { where.push('year >= @annee_min'); params.annee_min = f.annee_min; }
  if (f.annee_max != null) { where.push('year <= @annee_max'); params.annee_max = f.annee_max; }
  if (f.km_max != null) { where.push('mileage <= @km_max'); params.km_max = f.km_max; }
  if (f.statut !== 'tous') where.push("status != 'sold'");
  const order = { 'prix-asc': 'price ASC', 'prix-desc': 'price DESC', 'km-asc': 'mileage ASC', 'annee-desc': 'year DESC' }[f.tri]
    || "CASE status WHEN 'available' THEN 0 WHEN 'reserved' THEN 1 ELSE 2 END, published_at DESC";
  const perPage = 12;
  const sqlWhere = where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) c FROM vehicles WHERE ${sqlWhere}`).get(params).c;
  const vehicles = withPhotos(db.prepare(`SELECT * FROM vehicles WHERE ${sqlWhere} ORDER BY ${order} LIMIT ${perPage} OFFSET ${(f.page - 1) * perPage}`).all(params));
  const brands = db.prepare("SELECT brand, COUNT(*) c FROM vehicles WHERE published = 1 GROUP BY brand COLLATE NOCASE ORDER BY brand").all();
  const models = f.marque ? db.prepare('SELECT DISTINCT model FROM vehicles WHERE published = 1 AND brand = ? COLLATE NOCASE ORDER BY model').all(f.marque).map((r) => r.model) : [];
  const bounds = db.prepare('SELECT MIN(year) ymin, MAX(year) ymax FROM vehicles WHERE published = 1').get();
  const filtered = Object.entries(q).some(([k, v]) => v && !['page', 'tri'].includes(k));
  res.render('catalog', {
    vehicles, total, f, brands, models, bounds, pages: Math.max(1, Math.ceil(total / perPage)), query: q,
    meta: {
      title: f.marque ? `${f.marque}${f.modele ? ' ' + f.modele : ''} d’occasion — Catalogue KARSÉO` : 'Véhicules d’occasion disponibles — Catalogue KARSÉO',
      description: `${total} véhicule(s) d’occasion sélectionné(s) et accompagné(s) par KARSÉO. Filtrez par marque, prix, année, kilométrage, carburant et boîte de vitesses.`,
      canonical: '/vehicules' + (f.marque && !filtered ? '' : ''), noindex: filtered && !(f.marque && Object.keys(q).length === 1),
    },
  });
});

router.get('/acheter', (req, res) => res.redirect(301, '/vehicules'));

router.get('/vehicules/:slug', (req, res, next) => {
  const v = db.prepare('SELECT * FROM vehicles WHERE slug = ?').get(req.params.slug);
  if (!v || (!v.published && !req.user)) return next();
  countView(req, v.id);
  const [vehicle] = withPhotos([v]);
  const similar = withPhotos(db.prepare(`SELECT * FROM vehicles WHERE published = 1 AND status != 'sold' AND id != ?
    ORDER BY (brand = ?) DESC, ABS(price - ?) LIMIT 3`).all(v.id, v.brand, v.price));
  const title = u.vehicleTitle(v);
  res.render('vehicle', {
    v: vehicle, similar, sent: req.query.envoye === '1', errors: null, form: {},
    meta: {
      title: `${title} ${v.year || ''} — ${u.price(v.price)} | KARSÉO`,
      description: `${title}, ${v.year || ''}, ${u.km(v.mileage)}, ${u.FUELS[v.fuel] || ''}, boîte ${(u.TRANSMISSIONS[v.transmission] || '').toLowerCase()}. ${v.description.slice(0, 110)}`,
      canonical: `/vehicules/${v.slug}`,
      image: vehicle.photos[0] ? `/media/vehicules/${vehicle.photos[0].file}` : null,
      noindex: !v.published,
    },
  });
});

router.post('/vehicules/:slug/contact', formLimit, checkForm, (req, res, next) => {
  const v = db.prepare('SELECT * FROM vehicles WHERE slug = ? AND published = 1').get(req.params.slug);
  if (!v) return next();
  const { errors, data } = validateContact(req.body);
  if (errors.length) {
    const [vehicle] = withPhotos([v]);
    return res.status(422).render('vehicle', { v: vehicle, similar: [], sent: false, errors, form: req.body, meta: { title: u.vehicleTitle(v), noindex: true } });
  }
  const id = insertLead({ ...data, type: data.appointment_at ? 'appointment' : 'buy', vehicle_id: v.id });
  void id;
  res.redirect(303, `/vehicules/${v.slug}?envoye=1#contact`);
});

// ---------- Vendre ----------
const SELL_FIELDS = ['brand', 'model', 'version', 'year', 'mileage', 'fuel', 'transmission', 'power_hp', 'color', 'condition', 'service_history', 'desired_price', 'postcode', 'service'];
router.get('/vendre', (req, res) => {
  countView(req);
  res.render('sell', { errors: null, form: {}, meta: {
    title: 'Vendre ma voiture avec KARSÉO — Estimation et accompagnement à la vente',
    description: 'Confiez la vente de votre véhicule à KARSÉO : estimation, photos professionnelles en showroom virtuel, diffusion, sélection des acheteurs et sécurisation de la transaction.',
    canonical: '/vendre' } });
});

router.post('/vendre', formLimit, upload.array('photos', 12), checkForm, async (req, res, next) => {
  try {
    const { errors, data } = validateContact(req.body, { messageRequired: false });
    const car = {};
    for (const k of SELL_FIELDS) car[k] = u.clean(req.body[k], k === 'condition' ? 1500 : 120);
    if (!car.brand) errors.push('Indiquez la marque du véhicule.');
    if (!car.model) errors.push('Indiquez le modèle du véhicule.');
    if (!u.int(car.year, { min: 1950, max: new Date().getFullYear() + 1 })) errors.push('Indiquez une année valide.');
    if (u.int(car.mileage, { max: 2e6 }) == null) errors.push('Indiquez le kilométrage.');
    for (const f of req.files || []) {
      const meta = await sharp(f.buffer).metadata().catch(() => null);
      if (!meta || !['jpeg', 'png', 'webp', 'heif', 'avif'].includes(meta.format)) errors.push(`Le fichier « ${f.originalname} » n’est pas une photo valide.`);
    }
    if (errors.length) return res.status(422).render('sell', { errors, form: req.body, meta: { title: 'Vendre mon véhicule — KARSÉO', noindex: true } });
    const leadId = insertLead({ ...data, type: 'sell', data: car });
    for (const f of req.files || []) {
      const name = `${leadId}-${crypto.randomBytes(6).toString('hex')}.jpg`;
      await sharp(f.buffer).rotate().resize(3000, 3000, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 90 })
        .toFile(path.join(config.storage.leads, name));
      db.prepare('INSERT INTO lead_files (lead_id, file, original_name) VALUES (?,?,?)').run(leadId, name, f.originalname.slice(0, 200));
    }
    res.redirect(303, '/merci?demande=vente');
  } catch (e) { next(e); }
});

// ---------- Contact & rendez-vous ----------
router.get('/contact', (req, res) => {
  countView(req);
  res.render('contact', { errors: null, form: { objet: u.clean(req.query.objet, 40) }, meta: {
    title: 'Contact et prise de rendez-vous — KARSÉO', canonical: '/contact',
    description: 'Contactez KARSÉO ou réservez un rendez-vous avec un conseiller pour acheter ou vendre votre véhicule.' } });
});

router.post('/contact', formLimit, checkForm, (req, res) => {
  const { errors, data } = validateContact(req.body);
  if (errors.length) return res.status(422).render('contact', { errors, form: req.body, meta: { title: 'Contact — KARSÉO', noindex: true } });
  insertLead({ ...data, type: data.appointment_at ? 'appointment' : 'contact', data: { objet: u.clean(req.body.objet, 40) } });
  res.redirect(303, '/merci?demande=' + (data.appointment_at ? 'rdv' : 'contact'));
});

router.get('/merci', (req, res) => res.render('thanks', { kind: req.query.demande, meta: { title: 'Merci — KARSÉO', noindex: true } }));

function validateContact(body, { messageRequired = true } = {}) {
  const errors = [];
  const data = {
    name: u.clean(body.name, 120), email: u.clean(body.email, 200).toLowerCase(), phone: u.clean(body.phone, 30),
    message: u.clean(body.message, 4000), appointment_at: null,
  };
  if (data.name.length < 2) errors.push('Indiquez votre nom.');
  if (!u.isEmail(data.email)) errors.push('Indiquez une adresse e-mail valide.');
  if (!u.isPhone(data.phone)) errors.push('Le numéro de téléphone n’est pas valide.');
  if (messageRequired && !data.message && !body.rdv_date) errors.push('Écrivez votre message ou choisissez un créneau de rendez-vous.');
  if (body.rdv_date) {
    const when = new Date(`${body.rdv_date}T${body.rdv_time || '10:00'}:00`);
    const day = when.getDay();
    if (Number.isNaN(when.getTime()) || when < new Date()) errors.push('Choisissez une date de rendez-vous à venir.');
    else if (day === 0) errors.push('Nous ne recevons pas le dimanche : choisissez un autre jour.');
    else data.appointment_at = `${body.rdv_date} ${/^\d{2}:\d{2}$/.test(body.rdv_time) ? body.rdv_time : '10:00'}`;
  }
  if (!body.consent) errors.push('Merci d’accepter le traitement de vos données pour que nous puissions vous répondre.');
  return { errors, data };
}

function insertLead({ type, name, email, phone, message, vehicle_id = null, data = {}, appointment_at = null }) {
  const r = db.prepare(`INSERT INTO leads (type, name, email, phone, message, vehicle_id, data, appointment_at, consent_at)
    VALUES (?,?,?,?,?,?,?,?, datetime('now'))`).run(type, name, email, phone, message, vehicle_id, JSON.stringify(data), appointment_at);
  db.prepare("INSERT INTO lead_events (lead_id, kind, text) VALUES (?, 'created', ?)").run(r.lastInsertRowid, 'Demande reçue depuis le site');
  return r.lastInsertRowid;
}

// ---------- Pages légales ----------
router.get('/mentions-legales', (req, res) => res.render('legal', { meta: { title: 'Mentions légales — KARSÉO', canonical: '/mentions-legales' } }));
router.get('/confidentialite', (req, res) => res.render('privacy', { meta: { title: 'Politique de confidentialité — KARSÉO', canonical: '/confidentialite' } }));

// ---------- Médias publics (photos d'annonces) ----------
router.get('/media/vehicules/:file', (req, res, next) => {
  const file = path.basename(req.params.file);
  const row = db.prepare(`SELECT v.published FROM vehicle_photos p JOIN vehicles v ON v.id = p.vehicle_id WHERE p.file = ? OR p.thumb = ?`).get(file, file);
  if (!row || (!row.published && !req.user)) return next();
  res.sendFile(path.join(config.storage.processed, 'galerie', file), { maxAge: '30d', immutable: true });
});

// ---------- Référencement ----------
router.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /merci\nAllow: /\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
});
router.get('/sitemap.xml', (req, res) => {
  const vs = db.prepare("SELECT slug, updated_at FROM vehicles WHERE published = 1 AND status != 'sold'").all();
  const urls = [['/', '1.0'], ['/vehicules', '0.9'], ['/vendre', '0.8'], ['/contact', '0.6'], ['/mentions-legales', '0.2'], ['/confidentialite', '0.2']]
    .map(([p, pr]) => `<url><loc>${config.siteUrl}${p}</loc><priority>${pr}</priority></url>`)
    .concat(vs.map((v) => `<url><loc>${config.siteUrl}/vehicules/${v.slug}</loc><lastmod>${v.updated_at.slice(0, 10)}</lastmod><priority>0.8</priority></url>`));
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
});
router.get('/favicon.ico', (req, res) => res.redirect(301, '/static/brand/favicon-32.png'));

module.exports = router;
module.exports.withPhotos = withPhotos;
