'use strict';
const config = require('./config');

const FUELS = { essence: 'Essence', diesel: 'Diesel', hybride: 'Hybride', 'hybride-rechargeable': 'Hybride rechargeable', electrique: 'Électrique', gpl: 'GPL', ethanol: 'Éthanol (E85)' };
const TRANSMISSIONS = { manuelle: 'Manuelle', automatique: 'Automatique' };
const STATUSES = { available: 'Disponible', reserved: 'Réservé', sold: 'Vendu' };
const LEAD_TYPES = { contact: 'Contact', sell: 'Vente de véhicule', buy: 'Achat / intérêt véhicule', appointment: 'Rendez-vous' };
const LEAD_STATUSES = { new: 'Nouveau', in_progress: 'En cours', won: 'Conclu', lost: 'Perdu' };

const nf = new Intl.NumberFormat('fr-FR');
const price = (v) => (v || v === 0 ? `${nf.format(v)} €` : '—');
const km = (v) => (v || v === 0 ? `${nf.format(v)} km` : '—');
const num = (v) => nf.format(v || 0);
const dateFr = (s, withTime) => {
  if (!s) return '';
  const d = new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z');
  return d.toLocaleString('fr-FR', withTime ? { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Paris' } : { dateStyle: 'medium', timeZone: 'Europe/Paris' });
};

function slugify(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'vehicule';
}

const vehicleTitle = (v) => `${v.brand} ${v.model}${v.version ? ' ' + v.version : ''}`;

function clean(v, max = 500) { return String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max); }
function int(v, { min = 0, max = 1e9 } = {}) {
  const n = parseInt(String(v ?? '').replace(/\s/g, ''), 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}
const isEmail = (s) => /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/.test(s);
const isPhone = (s) => !s || /^[+0-9 ().-]{6,25}$/.test(s);

const absUrl = (p) => config.siteUrl + p;

module.exports = { FUELS, TRANSMISSIONS, STATUSES, LEAD_TYPES, LEAD_STATUSES, price, km, num, dateFr, slugify, vehicleTitle, clean, int, isEmail, isPhone, absUrl };
