'use strict';
/**
 * Décor showroom généré par IA autour de CHAQUE photo (adapté à son angle, sa focale et sa lumière).
 *
 * Principe : un modèle d'images (ChatGPT manuellement, ou l'API OpenAI / Gemini si une clé existe)
 * crée un showroom KARSÉO autour de la voiture. Le modèle redessine aussi la voiture : on ne garde
 * donc QUE son décor. Les pixels d'origine du véhicule (avec cache-plaques) sont recalés exactement
 * sur la voiture de l'image générée, puis collés par-dessus. La voiture affichée est toujours la vraie.
 */
const sharp = require('sharp');
const config = require('../config');
const ai = require('./ai');
const { FORMATS } = require('./composite');

const PROMPT = `Remplace tout le décor autour de la voiture par l'intérieur d'un showroom automobile haut de gamme KARSÉO, photographié pour de vrai.

Règles impératives :
- Ne modifie pas la voiture : même modèle, même couleur, mêmes jantes, mêmes défauts, même position, même taille, même angle de vue.
- Le showroom doit être vu exactement du même point de vue que la photo : même hauteur d'appareil, même inclinaison, même perspective et même focale, pour que la voiture repose naturellement sur le sol.
- Style du showroom (voir l'image de référence) : grand mur clair beige-ivoire avec le logo KARSÉO (K orange avec une route blanche, lettres noires « KARSÉO »), sol en béton ciré gris clair légèrement brillant, panneau de lames de bois à droite, plafond avec dalles lumineuses.
- Lumière douce et diffuse de showroom, ombres de contact réalistes sous les pneus et sous la caisse, léger reflet de la voiture dans le béton.
- Aucune personne, aucune autre voiture, aucun texte en dehors du logo.
- Résultat photoréaliste (pas un rendu 3D, pas d'illustration), même netteté et même grain que la photo d'origine.
- Image au format paysage 3:2.`;

const PROMPT_PORTRAIT = PROMPT.replace('Image au format paysage 3:2.', 'Image au format portrait 9:16 (story), voiture entière visible.');

function status() {
  const p = config.ai.decorProvider;
  const configured = (p === 'openai' && !!config.ai.openaiKey) || (p === 'gemini' && !!config.ai.geminiKey);
  return {
    provider: p, configured,
    label: { openai: 'OpenAI (gpt-image)', gemini: 'Google Gemini', manuel: 'ChatGPT (manuel)' }[p] || p,
    message: configured ? null
      : 'Génération automatique non configurée : utilisez ChatGPT (photo préparée + texte à copier), puis importez l’image obtenue.',
  };
}

/** Photo à donner au modèle : orientée, cache-plaques appliqués (aucune immatriculation envoyée), ≤ 2048 px. */
async function preparedPhoto(jpeg, plates) {
  const v = await sharp(jpeg).rotate().removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let rgb = v.data;
  if (plates && plates.length) {
    const { applyPlatesRaw } = require('./composite');
    rgb = await applyPlatesRaw(rgb, v.info.width, v.info.height, plates);
  }
  return sharp(rgb, { raw: { width: v.info.width, height: v.info.height, channels: 3 } })
    .resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 93 }).toBuffer();
}

// ───────────────────────────── génération automatique (API) ─────────────────────────────
async function generate(photoPng, referenceJpg, orientation) {
  const st = status();
  if (!st.configured) throw new ai.NotConfiguredError(st.message);
  const prompt = orientation === 'portrait' ? PROMPT_PORTRAIT : PROMPT;
  if (config.ai.decorProvider === 'openai') {
    const form = new FormData();
    form.append('model', config.ai.openaiImageModel);
    form.append('image[]', new Blob([photoPng], { type: 'image/jpeg' }), 'voiture.jpg');
    form.append('image[]', new Blob([referenceJpg], { type: 'image/jpeg' }), 'showroom-reference.jpg');
    form.append('prompt', prompt);
    form.append('size', orientation === 'portrait' ? '1024x1536' : '1536x1024');
    form.append('quality', 'high');
    form.append('input_fidelity', 'high');
    const res = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST', headers: { Authorization: `Bearer ${config.ai.openaiKey}` }, body: form, signal: AbortSignal.timeout(240e3),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`OpenAI a répondu ${res.status} : ${j.error?.message || ''}`);
    return Buffer.from(j.data[0].b64_json, 'base64');
  }
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${config.ai.geminiImageModel}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': config.ai.geminiKey, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(240e3),
    body: JSON.stringify({
      contents: [{ parts: [
        { text: prompt },
        { inline_data: { mime_type: 'image/jpeg', data: photoPng.toString('base64') } },
        { inline_data: { mime_type: 'image/jpeg', data: referenceJpg.toString('base64') } },
      ] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: orientation === 'portrait' ? '9:16' : '3:2' } },
    }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gemini a répondu ${res.status} : ${j.error?.message || ''}`);
  const part = (j.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData || p.inline_data);
  if (!part) throw new Error('Gemini n’a renvoyé aucune image.');
  return Buffer.from((part.inlineData || part.inline_data).data, 'base64');
}

// ───────────────────────────── recalage du vrai véhicule ─────────────────────────────
/**
 * Trouve la position et l'échelle de la voiture dans l'image générée : on compare la silhouette
 * du véhicule d'origine à celle détectée dans l'image générée (recherche du meilleur recouvrement).
 * @returns {{ s:number, x:number, y:number, iou:number }} placement en pixels de l'image générée
 */
function downMask(mask, w, h, R) {
  const W = Math.max(2, Math.round(w * R)), H = Math.max(2, Math.round(h * R));
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    out[y * W + x] = mask[Math.min(h - 1, Math.floor((y + 0.5) / R)) * w + Math.min(w - 1, Math.floor((x + 0.5) / R))] > 128 ? 1 : 0;
  }
  return { m: out, W, H };
}
/** Meilleur recouvrement (IoU) du masque véhicule mis à l'échelle s, translaté de (ox, oy), sur le masque généré. */
function searchIoU(vehMask, vw, vh, G, scales, oxs, oys, R) {
  let best = null;
  const area = G.m.reduce((a, b) => a + b, 0);
  for (const sc of scales) {
    const V = downMask(vehMask, vw, vh, sc * R);
    let va = 0; for (let i = 0; i < V.m.length; i++) va += V.m[i];
    for (const oy of oys(V)) for (const ox of oxs(V)) {
      let inter = 0;
      for (let y = 0; y < V.H; y++) {
        const gy = y + oy; if (gy < 0 || gy >= G.H) continue;
        const vr = y * V.W, gr = gy * G.W;
        for (let x = 0; x < V.W; x++) { const gx = x + ox; if (gx >= 0 && gx < G.W && V.m[vr + x] && G.m[gr + gx]) inter++; }
      }
      const iou = inter / (va + area - inter);
      if (!best || iou > best.iou) best = { iou, sc, ox, oy };
    }
  }
  return best;
}
function register(vehMask, vw, vh, genMask, gw, gh) {
  // 1) recherche grossière en basse résolution
  const R1 = 240 / gw, G1 = downMask(genMask, gw, gh, R1);
  let minX = G1.W, minY = G1.H, maxX = -1, maxY = -1, area = 0;
  for (let y = 0; y < G1.H; y++) for (let x = 0; x < G1.W; x++) if (G1.m[y * G1.W + x]) { area++; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  if (area < 40) return null;
  const s0 = (maxX - minX + 1) / R1 / vw;
  const range = (c, r, st) => { const a = []; for (let d = -r; d <= r; d += st) a.push(Math.round(c + d)); return a; };
  const sc1 = []; for (let d = 0.84; d <= 1.161; d += 0.02) sc1.push(s0 * d);
  const b1 = searchIoU(vehMask, vw, vh, G1, sc1,
    (V) => range((minX + maxX) / 2 - V.W / 2, 12, 1), (V) => range(maxY - V.H + 1, 12, 1), R1);
  // 2) affinage en résolution moyenne
  const R2 = 720 / gw, G2 = downMask(genMask, gw, gh, R2), f = R2 / R1;
  const sc2 = []; for (let d = -0.015; d <= 0.0151; d += 0.005) sc2.push(b1.sc * (1 + d));
  const b2 = searchIoU(vehMask, vw, vh, G2, sc2, () => range(b1.ox * f, 4, 1), () => range(b1.oy * f, 4, 1), R2);
  return { s: b2.sc, x: b2.ox / R2, y: b2.oy / R2, iou: b2.iou };
}

/** Remplit (« push-pull ») les pixels marqués à 1 dans `hole` à partir de leurs voisins : efface la voiture générée qui dépasse. */
function fillHoles(rgb, W, H, hole) {
  const levels = [{ w: W, h: H, c: new Float32Array(W * H * 3), a: new Float32Array(W * H) }];
  for (let i = 0; i < W * H; i++) if (!hole[i]) { levels[0].a[i] = 1; levels[0].c[i * 3] = rgb[i * 3]; levels[0].c[i * 3 + 1] = rgb[i * 3 + 1]; levels[0].c[i * 3 + 2] = rgb[i * 3 + 2]; }
  while (levels[levels.length - 1].w > 2 && levels[levels.length - 1].h > 2) {
    const p = levels[levels.length - 1], w = Math.ceil(p.w / 2), h = Math.ceil(p.h / 2);
    const n = { w, h, c: new Float32Array(w * h * 3), a: new Float32Array(w * h) };
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const i = y * p.w + x, j = (y >> 1) * w + (x >> 1), a = p.a[i];
      n.a[j] += a; n.c[j * 3] += p.c[i * 3] * a; n.c[j * 3 + 1] += p.c[i * 3 + 1] * a; n.c[j * 3 + 2] += p.c[i * 3 + 2] * a;
    }
    for (let j = 0; j < w * h; j++) if (n.a[j] > 0) { n.c[j * 3] /= n.a[j]; n.c[j * 3 + 1] /= n.a[j]; n.c[j * 3 + 2] /= n.a[j]; n.a[j] = Math.min(1, n.a[j]); }
    levels.push(n);
  }
  for (let l = levels.length - 2; l >= 0; l--) {
    const p = levels[l], q = levels[l + 1];
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const i = y * p.w + x; if (p.a[i] >= 1) continue;
      const j = (y >> 1) * q.w + (x >> 1), a = p.a[i];
      for (let c = 0; c < 3; c++) p.c[i * 3 + c] = p.c[i * 3 + c] * a + q.c[j * 3 + c] * (1 - a);
      p.a[i] = 1;
    }
  }
  const out = Buffer.from(rgb);
  for (let i = 0; i < W * H; i++) if (hole[i]) { out[i * 3] = levels[0].c[i * 3]; out[i * 3 + 1] = levels[0].c[i * 3 + 1]; out[i * 3 + 2] = levels[0].c[i * 3 + 2]; }
  return out;
}

/**
 * Analyse une image générée : détection de la voiture, recalage du véhicule d'origine.
 * @returns {Promise<{ width, height, place:{s,x,y,iou} }>} (coordonnées dans l'image générée)
 */
async function analyse(decorBuf, vehicle) {
  const jpeg = await sharp(decorBuf).rotate().removeAlpha().jpeg({ quality: 95 }).toBuffer();
  const { width, height } = await sharp(jpeg).metadata();
  const m = await ai.segmentVehicle(jpeg, width, height);
  const genMask = await sharp(m).resize(width, height, { fit: 'fill' }).toColourspace('b-w').extractChannel(0).raw().toBuffer();
  const vehMask = Buffer.alloc(vehicle.width * vehicle.height);
  for (let i = 0; i < vehMask.length; i++) vehMask[i] = vehicle.data[i * 4 + 3];
  const place = register(vehMask, vehicle.width, vehicle.height, genMask, width, height);
  if (!place || place.iou < 0.55) {
    throw new Error('La voiture n’a pas été retrouvée dans l’image importée (silhouette trop différente). ' +
      'Vérifiez que l’image vient bien de cette photo, avec la voiture entière et au même angle.');
  }
  return { width, height, place, genMaskPng: await sharp(genMask, { raw: { width, height, channels: 1 } }).png().toBuffer() };
}

/**
 * Rendu final sur décor IA. Le véhicule d'origine est collé à l'emplacement recalé ; la voiture
 * générée qui dépasserait de sa silhouette est effacée ; la lumière du showroom (luminance
 * basse fréquence de la voiture générée) peut être reportée sur la vraie voiture, sans toucher
 * à ses détails ni à sa teinte.
 */
async function renderOnDecor(vehicle, decorBuf, info, format = '3:2', { quality = 92, maxWidth } = {}) {
  const s = vehicle.settings;
  const [rw, rh] = FORMATS[format] || FORMATS['3:2'];
  const gw = info.width, gh = info.height;
  // Recadrage au format demandé autour de la voiture, dans l'image générée
  let cw = gw, ch = Math.round((gw * rh) / rw);
  if (ch > gh) { ch = gh; cw = Math.round((gh * rw) / rh); }
  const carCx = info.place.x + (vehicle.width * info.place.s) / 2;
  const cl = Math.round(Math.min(gw - cw, Math.max(0, carCx - cw / 2)));
  const ct = Math.round(Math.min(gh - ch, Math.max(0, (gh - ch) / 2)));
  const OUT = Math.min(2400, Math.round(Math.max(cw, ch) * 2));
  const k = OUT / Math.max(cw, ch);
  const Wo = Math.round(cw * k), Ho = Math.round(ch * k);

  const bgRaw = await sharp(decorBuf).rotate().removeAlpha().extract({ left: cl, top: ct, width: cw, height: ch })
    .resize(Wo, Ho, { kernel: 'lanczos3' }).raw().toBuffer();
  const genMask = await sharp(info.genMaskPng).extract({ left: cl, top: ct, width: cw, height: ch }).resize(Wo, Ho).raw().toBuffer();

  // Véhicule d'origine à l'échelle de sortie
  const carW = Math.round(vehicle.width * info.place.s * k), carH = Math.round(vehicle.height * info.place.s * k);
  const left = Math.round((info.place.x - cl) * k), top = Math.round((info.place.y - ct) * k);
  const pre = Buffer.from(vehicle.data);
  for (let i = 0; i < pre.length; i += 4) { const a = pre[i + 3] / 255; pre[i] = Math.round(pre[i] * a); pre[i + 1] = Math.round(pre[i + 1] * a); pre[i + 2] = Math.round(pre[i + 2] * a); }
  const car = await sharp(pre, { raw: { width: vehicle.width, height: vehicle.height, channels: 4, premultiplied: true } })
    .resize(carW, carH, { kernel: 'lanczos3' }).raw().toBuffer();

  // 1) effacer la voiture générée là où la vraie ne la recouvre pas
  const hole = new Uint8Array(Wo * Ho);
  for (let y = 0; y < Ho; y++) for (let x = 0; x < Wo; x++) {
    const i = y * Wo + x;
    if (genMask[i] < 100) continue;
    const cx = x - left, cy = y - top;
    const a = cx >= 0 && cy >= 0 && cx < carW && cy < carH ? car[(cy * carW + cx) * 4 + 3] : 0;
    if (a < 250) hole[i] = 1;
  }
  // on garde les pixels du sol juste sous la voiture (ombres générées) : dilatation limitée au contour haut et latéral
  const bg = fillHoles(bgRaw, Wo, Ho, hole);

  // 2) report de la lumière du showroom sur la vraie voiture (luminance très adoucie, ±25 % max)
  const relight = s.relight ?? 0.6;
  if (relight > 0) {
    const sigma = Math.max(2, carW * 0.025);
    const lumOf = async (buf, ch, w, h, x0, y0) => sharp(buf, { raw: { width: w, height: h, channels: ch } })
      .extract({ left: x0, top: y0, width: carW, height: carH }).removeAlpha().greyscale().blur(sigma).raw().toBuffer();
    const ex = { left: Math.max(0, left), top: Math.max(0, top) };
    if (ex.left === left && ex.top === top && left + carW <= Wo && top + carH <= Ho) {
      const genL = await lumOf(bgRaw, 3, Wo, Ho, left, top);
      const carL = await sharp(car, { raw: { width: carW, height: carH, channels: 4 } }).removeAlpha().greyscale().blur(sigma).raw().toBuffer();
      for (let i = 0; i < carW * carH; i++) {
        if (car[i * 4 + 3] < 8) continue;
        const g = Math.min(1.25, Math.max(0.8, (genL[i] + 6) / (carL[i] + 6)));
        const gain = 1 + (g - 1) * relight;
        car[i * 4] = Math.min(255, car[i * 4] * gain); car[i * 4 + 1] = Math.min(255, car[i * 4 + 1] * gain); car[i * 4 + 2] = Math.min(255, car[i * 4 + 2] * gain);
      }
    }
  }

  const layers = [];
  const cut = { left: Math.max(0, -left), top: Math.max(0, -top) };
  const vis = { w: Math.min(carW - cut.left, Wo - Math.max(0, left)), h: Math.min(carH - cut.top, Ho - Math.max(0, top)) };
  if (vis.w > 0 && vis.h > 0) {
    let carImg = sharp(car, { raw: { width: carW, height: carH, channels: 4 } });
    if (cut.left || cut.top || vis.w < carW || vis.h < carH) carImg = carImg.extract({ left: cut.left, top: cut.top, width: vis.w, height: vis.h });
    layers.push({ input: await carImg.png().toBuffer(), left: Math.max(0, left), top: Math.max(0, top) });
  }
  const { grainFor } = require('./composite');
  layers.push({ input: await grainFor(Wo, Ho), blend: 'soft-light' });
  let img = sharp(bg, { raw: { width: Wo, height: Ho, channels: 3 } }).composite(layers);
  if (maxWidth && Wo > maxWidth) img = sharp(await img.png().toBuffer()).resize(maxWidth);
  return img.jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
}

module.exports = { PROMPT, PROMPT_PORTRAIT, status, preparedPhoto, generate, analyse, renderOnDecor, register };
