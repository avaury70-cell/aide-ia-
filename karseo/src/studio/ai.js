'use strict';
/**
 * Services d'intelligence artificielle de KARSÉO Studio.
 *
 *  - Détourage du véhicule :
 *      "local"     → modèle de segmentation IA embarqué (IS-Net, via @imgly/background-removal-node),
 *                    exécuté sur le serveur, sans clé ni envoi de données à un tiers ;
 *      "removebg"  → API remove.bg (type=car), qualité de bord supérieure ;
 *      "photoroom" → API Photoroom (segmentation).
 *  - Détection des plaques : API Plate Recognizer (seules les coordonnées des plaques sont
 *    conservées, jamais les numéros lus).
 *
 * Aucun résultat n'est simulé : si un service n'est pas configuré, la fonction lève une
 * erreur explicite ou renvoie un statut « non configuré » affiché dans l'interface.
 */
const sharp = require('sharp');
const config = require('../config');

class NotConfiguredError extends Error {}

function status() {
  const seg = config.ai.segmentProvider;
  const segment = {
    provider: seg,
    configured: seg === 'local' || (seg === 'removebg' && !!config.ai.removeBgKey) || (seg === 'photoroom' && !!config.ai.photoroomKey),
    label: { local: 'Modèle IA embarqué (IS-Net)', removebg: 'remove.bg', photoroom: 'Photoroom', none: 'Aucun' }[seg] || seg,
  };
  if (!segment.configured) {
    segment.message = seg === 'none'
      ? 'Aucun service de détourage n’est activé (SEGMENT_PROVIDER=none). Le détourage automatique est indisponible.'
      : `Le service de détourage « ${segment.label} » est sélectionné mais sa clé API est absente.`;
  }
  const plates = { provider: 'platerecognizer', label: 'Plate Recognizer', configured: !!config.ai.plateRecognizerKey };
  if (!plates.configured) {
    plates.message = 'Détection automatique des plaques non configurée (PLATE_RECOGNIZER_API_KEY absente). ' +
      'Placez les cache-plaques manuellement dans l’éditeur.';
  }
  return { segment, plates };
}

let imgly;
async function segmentLocal(jpegBuffer) {
  if (!imgly) imgly = require('@imgly/background-removal-node');
  const blob = new Blob([jpegBuffer], { type: 'image/jpeg' });
  const result = await imgly.removeBackground(blob, { model: 'medium', output: { format: 'image/png', type: 'foreground' } });
  return Buffer.from(await result.arrayBuffer());
}

async function postMultipart(url, headers, fields, fileField, fileBuffer, filename = 'photo.jpg') {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  form.append(fileField, new Blob([fileBuffer], { type: 'image/jpeg' }), filename);
  const res = await fetch(url, { method: 'POST', headers, body: form, signal: AbortSignal.timeout(90e3) });
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.text()).slice(0, 300); } catch { /* ignore */ }
    throw new Error(`Le service ${new URL(url).host} a répondu ${res.status}. ${detail}`);
  }
  return res;
}

async function segmentRemoveBg(jpegBuffer) {
  const res = await postMultipart('https://api.remove.bg/v1.0/removebg', { 'X-Api-Key': config.ai.removeBgKey },
    { size: 'full', type: 'car', format: 'png', crop: 'false' }, 'image_file', jpegBuffer);
  return Buffer.from(await res.arrayBuffer());
}

async function segmentPhotoroom(jpegBuffer) {
  const res = await postMultipart('https://sdk.photoroom.com/v1/segment', { 'x-api-key': config.ai.photoroomKey },
    { format: 'png', crop: 'false' }, 'image_file', jpegBuffer);
  return Buffer.from(await res.arrayBuffer());
}

/**
 * Détourage : renvoie un masque en niveaux de gris (PNG) aux dimensions exactes de l'image.
 * @param {Buffer} jpegBuffer image déjà orientée
 */
async function segmentVehicle(jpegBuffer, width, height) {
  const s = status().segment;
  if (!s.configured) throw new NotConfiguredError(s.message);
  const fn = { local: segmentLocal, removebg: segmentRemoveBg, photoroom: segmentPhotoroom }[s.provider];
  if (!fn) throw new NotConfiguredError(`Fournisseur de détourage inconnu : ${s.provider}`);
  const rgba = await fn(jpegBuffer);
  const mask = await sharp(rgba).ensureAlpha().extractChannel(3).resize(width, height, { fit: 'fill' }).png().toBuffer();
  const stats = await sharp(mask).stats();
  if (stats.channels[0].max < 128) throw new Error('Aucun véhicule n’a été détecté sur cette photographie.');
  return mask;
}

/**
 * Détection des plaques. Renvoie { configured, plates: [quad], note }.
 * quad = [[x,y] ×4] dans l'ordre haut-gauche, haut-droit, bas-droit, bas-gauche.
 */
async function detectPlates(jpegBuffer, width, height) {
  const s = status().plates;
  if (!s.configured) return { configured: false, plates: [], note: s.message };
  const maxSide = 2048;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const small = scale < 1 ? await sharp(jpegBuffer).resize(Math.round(width * scale)).jpeg({ quality: 90 }).toBuffer() : jpegBuffer;
  const res = await postMultipart(config.ai.plateRecognizerUrl, { Authorization: `Token ${config.ai.plateRecognizerKey}` },
    { regions: 'fr' }, 'upload', small);
  const json = await res.json();
  const plates = (json.results || [])
    .filter((r) => r.box && (r.dscore ?? r.score ?? 1) > 0.3)
    .map((r) => {
      const { xmin, ymin, xmax, ymax } = r.box;
      const padX = (xmax - xmin) * 0.05, padY = (ymax - ymin) * 0.12;
      const x0 = (xmin - padX) / scale, x1 = (xmax + padX) / scale, y0 = (ymin - padY) / scale, y1 = (ymax + padY) / scale;
      return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [Math.round(x), Math.round(y)]);
    });
  return { configured: true, plates, note: plates.length ? null : 'Aucune plaque visible détectée.' };
}

module.exports = { status, segmentVehicle, detectPlates, NotConfiguredError };
