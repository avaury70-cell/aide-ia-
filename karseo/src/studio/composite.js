'use strict';
/**
 * Compositing photographique KARSÉO Studio.
 * Le véhicule n'est JAMAIS régénéré : ses pixels d'origine sont découpés à l'aide du masque,
 * puis posés sur la photographie fixe du showroom. Seuls sont ajoutés : ombres de contact,
 * reflet sur le béton ciré, ajustement global de luminosité / température, cache-plaque.
 */
const sharp = require('sharp');
const brand = require('../brand');
const { warpToQuad } = require('./homography');
const exifReader = require('exif-reader');

const FORMATS = { '3:2': [3, 2], '4:3': [4, 3], '1:1': [1, 1], '9:16': [9, 16] };
const DEFAULT_SETTINGS = {
  scale: 1,          // multiplicateur de la largeur par défaut du véhicule
  offsetX: 0,        // décalage horizontal (fraction de la largeur du showroom)
  offsetY: 0,        // décalage vertical (fraction de la hauteur)
  camera: null,      // hauteur de l'appareil (fraction de la hauteur du véhicule) ; null = estimation automatique
  shadow: 0.85,       // intensité des ombres 0..1
  reflection: 0.35,  // intensité du reflet au sol 0..1
  brightness: 0,     // -0.3..+0.3
  plateEnabled: true // cache-plaque KARSÉO activé par défaut
};

function normalizeSettings(s = {}) {
  const n = (v, d, min, max) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : d);
  return {
    scale: n(s.scale, 1, 0.3, 2),
    offsetX: n(s.offsetX, 0, -0.5, 0.5),
    offsetY: n(s.offsetY, 0, -0.3, 0.3),
    camera: s.camera == null || s.camera === '' ? null : n(s.camera, null, 0.2, 2),
    shadow: n(s.shadow, DEFAULT_SETTINGS.shadow, 0, 1),
    reflection: n(s.reflection, DEFAULT_SETTINGS.reflection, 0, 1),
    brightness: n(s.brightness, 0, -0.3, 0.3),
    plateEnabled: s.plateEnabled === undefined ? true : !!s.plateEnabled && s.plateEnabled !== 'false',
    decor: s.decor === 'fixe' ? 'fixe' : 'ia',          // 'ia' : décor généré autour de la photo ; 'fixe' : photo officielle
    relight: n(s.relight, 0.6, 0, 1),                    // lumière du showroom reportée sur la voiture (décor IA)
  };
}

let plateCache;
async function plateRaster() {
  if (!plateCache) {
    const { data, info } = await sharp(Buffer.from(brand.plateSvg({ width: 1040, height: 220 })))
      .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    plateCache = { data, width: info.width, height: info.height };
  }
  return plateCache;
}

/** Pose les cache-plaques sur l'image RGB (pixels bruts) en respectant la perspective et l'éclairage local. */
async function applyPlates(rgb, width, height, quads) {
  const plate = await plateRaster();
  const layers = [];
  for (const quad of quads) {
    const xs = quad.map((p) => p[0]), ys = quad.map((p) => p[1]);
    const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    if (bw < 6 || bh < 3) continue;
    // Éclairage local : luminance de la carrosserie autour de la plaque
    const pad = Math.max(bw, bh) * 0.35;
    const x0 = Math.max(0, Math.round(Math.min(...xs) - pad)), x1 = Math.min(width, Math.round(Math.max(...xs) + pad));
    const y0 = Math.max(0, Math.round(Math.min(...ys) - pad)), y1 = Math.min(height, Math.round(Math.max(...ys) + pad));
    let sum = 0, cnt = 0;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
      const inside = x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys);
      if (inside) continue;
      const i = (y * width + x) * 3;
      sum += 0.2126 * rgb[i] + 0.7152 * rgb[i + 1] + 0.0722 * rgb[i + 2]; cnt++;
    }
    const lum = cnt ? sum / cnt / 255 : 0.5;
    const gain = Math.min(1.25, Math.max(0.55, 0.65 + lum * 0.6));
    const w = warpToQuad(plate.data, plate.width, plate.height, quad, width, height);
    // Ombre portée de la plaque (léger relief) + gain lumineux + ombrage du haut (encastrement)
    for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) {
      const i = (y * w.width + x) * 4;
      if (!w.data[i + 3]) continue;
      const shade = 1 - 0.18 * Math.max(0, 1 - y / (w.height * 0.25));
      for (let c = 0; c < 3; c++) w.data[i + c] = Math.min(255, w.data[i + c] * gain * shade);
    }
    const layer = await sharp(w.data, { raw: { width: w.width, height: w.height, channels: 4 } }).blur(0.4).png().toBuffer();
    const shadow = await sharp(Buffer.from(w.data.map((v, i) => (i % 4 === 3 ? v * 0.45 : 0))), { raw: { width: w.width, height: w.height, channels: 4 } })
      .blur(Math.max(0.6, bh * 0.04)).png().toBuffer();
    layers.push({ input: shadow, left: w.left + 1, top: w.top + Math.max(1, Math.round(bh * 0.04)) });
    layers.push({ input: layer, left: w.left, top: w.top });
  }
  if (!layers.length) return rgb;
  return sharp(rgb, { raw: { width, height, channels: 3 } }).composite(layers).removeAlpha().raw().toBuffer();
}

function maskBBox(mask, width, height, threshold = 40) {
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (mask[row + x] > threshold) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/**
 * Prépare le calque « véhicule » (RGBA découpé au plus près), une fois pour toutes les sorties.
 * @param {Buffer} originalBuf photo d'origine   @param {Buffer} maskPng masque niveaux de gris
 */
async function prepareVehicle(originalBuf, maskPng, plates, settings) {
  const s = normalizeSettings(settings);
  const img = sharp(originalBuf).rotate();
  const { data: rgb0, info } = await img.removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  // Bords : léger resserrage du masque puis adoucissement, pour supprimer le liseré de l'ancien décor
  const mask = await sharp(maskPng).resize(width, height, { fit: 'fill' }).toColourspace('b-w').extractChannel(0)
    .erode(Math.max(1, Math.round(width / 1200))).linear(1.3, -64).blur(Math.max(0.5, width / 4000)).raw().toBuffer();
  const rgb = s.plateEnabled && plates.length ? await applyPlates(rgb0, width, height, plates) : rgb0;
  const box = maskBBox(mask, width, height);
  if (!box) throw new Error('Le masque de détourage est vide.');
  // Assemblage RGBA (pixels d'origine + masque comme canal alpha), recadré au plus près
  const rgba = Buffer.alloc(box.width * box.height * 4);
  const b = 1 + s.brightness;
  const gains = [b, b, b];
  const sums = [0, 0, 0]; let n = 0;
  for (let y = 0; y < box.height; y++) {
    for (let x = 0; x < box.width; x++) {
      const si = (box.top + y) * width + box.left + x, di = (y * box.width + x) * 4;
      rgba[di] = Math.min(255, rgb[si * 3] * gains[0]);
      rgba[di + 1] = Math.min(255, rgb[si * 3 + 1] * gains[1]);
      rgba[di + 2] = Math.min(255, rgb[si * 3 + 2] * gains[2]);
      rgba[di + 3] = mask[si];
      if (mask[si] > 220 && (x & 3) === 0 && (y & 3) === 0) { sums[0] += rgba[di]; sums[1] += rgba[di + 1]; sums[2] += rgba[di + 2]; n++; }
    }
  }
  decontaminateEdges(rgba, box.width, box.height);
  // Haut de carrosserie (on ignore l'antenne et les fils : première ligne réellement « pleine »)
  let bodyTop = 0;
  for (let y = 0; y < box.height; y++) {
    let c = 0;
    for (let x = 0; x < box.width; x++) if (rgba[(y * box.width + x) * 4 + 3] > 128) c++;
    if (c > box.width * 0.2) { bodyTop = y; break; }
  }
  return { data: rgba, width: box.width, height: box.height, settings: s, means: sums.map((v) => v / Math.max(1, n)),
    origW: width, origH: height, boxLeft: box.left, boxTop: box.top, bodyTop, focal35: await focal35(originalBuf) };
}

/** Focale équivalente 24×36 lue dans l'EXIF (26 mm = objectif principal d'un smartphone, par défaut). */
async function focal35(buf) {
  try {
    const { exif } = await sharp(buf).metadata();
    if (exif) {
      const e = exifReader(exif);
      const f = (e.Photo || e.exif || {}).FocalLengthIn35mmFilm;
      if (f > 8 && f < 400) return f;
    }
  } catch { /* EXIF absent ou illisible */ }
  return 26;
}

/**
 * Analyse du bas de la silhouette : profil inférieur par colonne, points de contact des pneus
 * (minima locaux du profil) et ligne de sol réelle passant par ces contacts. En vue de ¾, la roue
 * arrière est plus haute dans l'image que la roue avant : la ligne de sol suit donc la perspective.
 */
function groundAnalysis(rgba, w, h) {
  const yb = new Float32Array(w).fill(-1);
  for (let x = 0; x < w; x++) {
    for (let y = h - 1; y >= 0; y--) if (rgba[(y * w + x) * 4 + 3] > 128) { yb[x] = y; break; }
  }
  // médiane glissante pour ignorer les pixels isolés
  const prof = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const win = [];
    for (let k = -3; k <= 3; k++) { const v = yb[Math.min(w - 1, Math.max(0, x + k))]; if (v >= 0) win.push(v); }
    win.sort((p, q) => p - q);
    prof[x] = win.length ? win[win.length >> 1] : -1;
  }
  const valid = [...prof].filter((v) => v >= 0);
  const bottom = Math.max(...valid);
  const half = Math.max(3, Math.round(w * 0.06));
  const contacts = [];
  for (let x = 0; x < w; x++) {
    if (prof[x] < 0 || prof[x] < bottom - h * 0.14) continue; // pneus : bas de la silhouette
    let m = -1;
    for (let k = Math.max(0, x - half); k <= Math.min(w - 1, x + half); k++) m = Math.max(m, prof[k]);
    if (prof[x] >= m - 0.5) {
      const last = contacts[contacts.length - 1];
      if (last && x - last.x1 <= 2) { last.x1 = x; last.y = Math.max(last.y, prof[x]); } else contacts.push({ x0: x, x1: x, y: prof[x] });
    }
  }
  contacts.forEach((c) => { c.x = (c.x0 + c.x1) / 2; });
  // Ligne de sol : enveloppe convexe inférieure du profil. Elle passe par les points les plus bas
  // de chaque roue visible (y compris les roues lointaines, plus hautes dans l'image en vue de ¾),
  // sans jamais être extrapolée au-delà des roues : pas de « plaque » d'ombre sous un côté du véhicule.
  const pts = [];
  for (let x = 0; x < w; x++) if (prof[x] >= 0) pts.push([x, prof[x]]);
  const hull = [];
  const cross = (o, p1, p2) => (p1[0] - o[0]) * (p2[1] - o[1]) - (p1[1] - o[1]) * (p2[0] - o[0]);
  for (const p of pts) {
    while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], p) >= 0) hull.pop();
    hull.push(p);
  }
  const ground = new Float32Array(w).fill(-1);
  for (let i = 0; i + 1 < hull.length; i++) {
    const [x0, y0] = hull[i], [x1, y1] = hull[i + 1];
    for (let x = x0; x <= x1; x++) ground[x] = y0 + ((y1 - y0) * (x - x0)) / Math.max(1, x1 - x0);
  }
  if (hull.length === 1) ground[hull[0][0]] = hull[0][1];
  for (let x = 0; x < w; x++) if (ground[x] >= 0 && prof[x] >= 0) ground[x] = Math.max(ground[x], prof[x]);
  return { prof, ground, contacts, bottom };
}

/** Calque d'ombres (RGBA) : occlusion sous la caisse, contact des pneus, pénombre large. */
function shadowLayer(an, w, h, strength) {
  const minBody = Math.min(...[...an.prof].filter((v) => v >= 0));
  const padX = Math.round(w * 0.06), padTop = Math.round(an.bottom - minBody + h * 0.04), outH = Math.round(h * 0.32);
  const W = w + padX * 2, H = outH + padTop;
  const a = new Float32Array(W * H);
  const put = (x, y, v) => { if (x >= 0 && x < W && y >= 0 && y < H) { const i = y * W + x; a[i] = 1 - (1 - a[i]) * (1 - v); } };
  const top = an.bottom - padTop; // origine verticale du calque dans le repère du véhicule
  const sAmb = h * 0.07, sOcc = h * 0.022;
  for (let x = 0; x < w; x++) {
    if (an.prof[x] < 0 || an.ground[x] < 0) continue;
    const g = an.ground[x], body = an.prof[x];
    const edge = Math.min(1, Math.min(x, w - 1 - x) / (w * 0.05));
    for (let yy = 0; yy < H; yy++) {
      const y = top + yy;
      let v = 0;
      // zone de sol visible sous la caisse, entre le bas de carrosserie et la ligne de sol : très sombre
      // sol visible sous la caisse : plus sombre près des roues et du centre, jamais un aplat uniforme
      if (y > body && y <= g + 1) v = Math.max(v, (0.72 + 0.2 * Math.min(1, (y - body) / Math.max(1, g - body + 1))) * edge);
      const d = y - g;
      if (d > -sOcc) v = Math.max(v, 0.62 * edge * Math.exp(-0.5 * (Math.max(0, d) / sOcc) ** 2) * (d < 0 ? Math.max(0, 1 + d / sOcc) : 1));
      if (d > 0) v = Math.max(v, 0.30 * (0.5 + 0.5 * edge) * Math.exp(-0.5 * (d / sAmb) ** 2));
      if (v > 0.002) put(x + padX, yy, v * strength);
    }
  }
  // contact franc sous chaque pneu
  for (const c of an.contacts) {
    const rx = Math.max(3, (c.x1 - c.x0) / 2 + w * 0.025), ry = Math.max(2, h * 0.012);
    for (let yy = -Math.ceil(ry * 3); yy <= Math.ceil(ry * 3); yy++) {
      for (let xx = -Math.ceil(rx * 2); xx <= Math.ceil(rx * 2); xx++) {
        const v = 0.9 * Math.exp(-0.5 * ((xx / rx) ** 2 + (yy / ry) ** 2));
        put(Math.round(c.x + xx + padX), Math.round(c.y - top + yy + ry * 0.6), v * strength);
      }
    }
  }
  const px = Buffer.alloc(W * H * 4);
  for (let i = 0; i < a.length; i++) { px[i * 4] = 27; px[i * 4 + 1] = 24; px[i * 4 + 2] = 21; px[i * 4 + 3] = Math.round(255 * Math.min(0.93, a[i])); }
  return { data: px, width: W, height: H, left: -padX, top };
}

/** Reflet sur le béton ciré : symétrie par rapport à la ligne de sol de chaque colonne, fondu et flou. */
function reflectionLayer(car, an, w, h, strength) {
  const R = Math.round(h * 0.42);
  const gv = [...an.ground].filter((v) => v >= 0);
  const top = Math.floor(Math.min(...gv));
  const H = Math.round(Math.max(...gv) - top) + R;
  const out = Buffer.alloc(w * H * 4);
  for (let x = 0; x < w; x++) {
    const g = an.ground[x];
    if (g < 0) continue;
    for (let d = 1; d < R; d++) {
      const sy = Math.round(g - d), ty = Math.round(g + d - top);
      if (sy < 0 || ty >= H) continue;
      const si = (sy * w + x) * 4, a = car[si + 3];
      if (!a) continue;
      const fade = Math.exp(-d / (h * 0.11)) * Math.min(1, d / (h * 0.015) + 0.3) * strength;
      const ti = (ty * w + x) * 4;
      out[ti] = car[si]; out[ti + 1] = car[si + 1]; out[ti + 2] = car[si + 2];
      out[ti + 3] = Math.round(a * fade);
    }
  }
  return { data: out, width: w, height: H, top };
}

async function vehicleLayers(vehicle, view, carW, place) {
  const s = vehicle.settings;
  carW = Math.max(8, Math.round(carW));
  const carH = Math.round((vehicle.height / vehicle.width) * carW);
  // Intégration colorimétrique : la dominante de l'éclairage du showroom est appliquée au véhicule
  // avec une force limitée (±4 % par canal maximum) — sa couleur réelle est préservée.
  const gains = whiteBalanceGains(vehicle.means, view.means);
  const tinted = Buffer.from(vehicle.data);
  if (gains.some((g) => Math.abs(g - 1) > 0.002)) {
    for (let i = 0; i < tinted.length; i += 4) {
      tinted[i] = Math.min(255, tinted[i] * gains[0]);
      tinted[i + 1] = Math.min(255, tinted[i + 1] * gains[1]);
      tinted[i + 2] = Math.min(255, tinted[i + 2] * gains[2]);
    }
  }
  // Redimensionnement en alpha prémultiplié : la couleur de l'ancien décor (cachée sous l'alpha 0)
  // ne peut pas « baver » sur les contours. Netteté harmonisée avec celle du décor (léger flou).
  for (let i = 0; i < tinted.length; i += 4) {
    const a = tinted[i + 3] / 255;
    tinted[i] = Math.round(tinted[i] * a); tinted[i + 1] = Math.round(tinted[i + 1] * a); tinted[i + 2] = Math.round(tinted[i + 2] * a);
  }
  const carRaw = await sharp(tinted, { raw: { width: vehicle.width, height: vehicle.height, channels: 4, premultiplied: true } })
    .resize(carW, carH, { kernel: 'lanczos3' }).blur(0.45).raw().toBuffer();
  // (sharp restitue des pixels non prémultipliés en sortie)
  // Lumière rasante du sol : le bas de caisse reçoit un peu moins de lumière (occlusion ambiante)
  for (let y = Math.round(carH * 0.82); y < carH; y++) {
    const k = 1 - 0.09 * ((y - carH * 0.82) / (carH * 0.18));
    for (let x = 0; x < carW; x++) { const i = (y * carW + x) * 4; carRaw[i] *= k; carRaw[i + 1] *= k; carRaw[i + 2] *= k; }
  }
  const an = groundAnalysis(carRaw, carW, carH);
  const { left, top } = place(an, carW, carH);
  const layers = [];
  const png = (l) => sharp(l.data, { raw: { width: l.width, height: l.height, channels: 4 } });

  if (s.reflection > 0) {
    const r = reflectionLayer(carRaw, an, carW, carH, 0.3 * s.reflection);
    layers.push({ input: await png(r).blur(2.2).png().toBuffer(), left, top: top + r.top });
  }
  if (s.shadow > 0) {
    const sh = shadowLayer(an, carW, carH, s.shadow);
    layers.push({ input: await png(sh).blur(Math.max(1, carW * 0.004)).png().toBuffer(), left: left + sh.left, top: top + sh.top });
  }
  // Contact des pneus : le bas de chaque roue (là où la silhouette touche la ligne de sol) est assombri
  // sur quelques pixels, comme l'occlusion réelle pneu/sol. Masque aussi les résidus de l'ancien sol.
  const cH = Math.max(2, carH * 0.035);
  for (let x = 0; x < carW; x++) {
    const g = an.ground[x], p = an.prof[x];
    if (g < 0 || p < 0) continue;
    const touch = Math.exp(-(((g - p) / (carH * 0.012)) ** 2));
    if (touch < 0.02) continue;
    for (let y = Math.max(0, Math.round(p - cH)); y <= p && y < carH; y++) {
      const k = 1 - 0.55 * touch * ((y - (p - cH)) / cH) ** 1.5;
      const i = (y * carW + x) * 4;
      carRaw[i] *= k; carRaw[i + 1] *= k; carRaw[i + 2] *= k;
    }
  }
  layers.push({ input: await sharp(carRaw, { raw: { width: carW, height: carH, channels: 4 } }).png().toBuffer(), left, top });
  return { layers, carW, carH, left, top };
}

/**
 * Décontamination des bords : dans la frange semi-transparente du détourage, la couleur provient
 * en partie de l'ancien décor (ciel, bitume…). On la remplace par celle du pixel opaque le plus proche
 * de la carrosserie. Seuls les pixels de bord sont touchés, jamais l'intérieur du véhicule.
 */
function decontaminateEdges(px, w, h) {
  const R = 4;
  const src = Buffer.from(px);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, a = src[i + 3];
      if (a <= 8 || a >= 245) continue;
      let best = -1, bd = 1e9;
      for (let dy = -R; dy <= R; dy++) {
        const yy = y + dy; if (yy < 0 || yy >= h) continue;
        for (let dx = -R; dx <= R; dx++) {
          const xx = x + dx; if (xx < 0 || xx >= w) continue;
          const j = (yy * w + xx) * 4, d = dx * dx + dy * dy;
          if (src[j + 3] >= 245 && d < bd) { bd = d; best = j; }
        }
      }
      if (best < 0) continue;
      const t = 0.85 * (1 - a / 255) + 0.15;
      for (let c = 0; c < 3; c++) px[i + c] = Math.round(src[i + c] * (1 - t) + src[best + c] * t);
    }
  }
}

function whiteBalanceGains(car, bg) {
  if (!car || !bg) return [1, 1, 1];
  const cg = (car[0] + car[1] + car[2]) / 3 || 1, bgg = (bg[0] + bg[1] + bg[2]) / 3 || 1;
  return [0, 1, 2].map((c) => {
    const target = bg[c] / bgg, current = (car[c] || 1) / cg;
    return Math.min(1.04, Math.max(0.96, Math.pow(target / current, 0.22)));
  });
}

// Grain photographique commun appliqué à toute l'image finale : décor et véhicule partagent la même texture
const grainCache = new Map();
async function grainFor(w, h) {
  const k = `${w}x${h}`;
  if (!grainCache.has(k)) {
    const buf = Buffer.alloc(w * h);
    let seed = 987654321;
    for (let i = 0; i < buf.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; buf[i] = 120 + (seed % 17); }
    grainCache.clear();
    grainCache.set(k, await sharp(buf, { raw: { width: w, height: h, channels: 1 } }).blur(0.6).png().toBuffer());
  }
  return grainCache.get(k);
}

/** Clip les calques qui dépassent du cadre (exigence de sharp) */
async function clipLayers(layers, W, H) {
  const out = [];
  for (const l of layers) {
    const meta = await sharp(l.input).metadata();
    const x0 = Math.max(0, l.left), y0 = Math.max(0, l.top);
    const x1 = Math.min(W, l.left + meta.width), y1 = Math.min(H, l.top + meta.height);
    if (x1 <= x0 || y1 <= y0) continue;
    if (x0 === l.left && y0 === l.top && x1 - x0 === meta.width && y1 - y0 === meta.height) { out.push(l); continue; }
    const input = await sharp(l.input).extract({ left: x0 - l.left, top: y0 - l.top, width: x1 - x0, height: y1 - y0 }).png().toBuffer();
    out.push({ input, left: x0, top: y0 });
  }
  return out;
}

// ───────────────────────── Géométrie des deux appareils photo ─────────────────────────
// Repère caméra : x à droite, y vers le bas, z vers l'avant. Un appareil incliné vers le bas de θ
// voit l'horizon à cy − f·tan θ. Le décor et le véhicule partagent la même verticale (gravité) :
// on reprojette la photo du showroom dans l'appareil qui a photographié le véhicule (rotation pure,
// donc homographie exacte), au lieu de déformer la voiture.
const rotX = (t) => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, c, s, 0, -s, c]; }; // caméra → monde
const rotY = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const mul = (A, B) => { const r = new Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) r[i * 3 + j] += A[i * 3 + k] * B[k * 3 + j]; return r; };
const tr = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];

/** Paramètres de l'appareil du véhicule (en pixels de la photo d'origine). */
function carCamera(vehicle) {
  const s = vehicle.settings;
  const diag = Math.hypot(vehicle.origW, vehicle.origH);
  const f = (diag * vehicle.focal35) / 43.27;
  const cy = vehicle.origH / 2, cx = vehicle.origW / 2;
  // Horizon : par défaut au niveau du toit (photo prise debout, appareil ≈ hauteur du véhicule).
  // Le réglage « hauteur de prise de vue » le déplace (fraction de la hauteur du véhicule depuis le sol).
  const bodyH = vehicle.height - vehicle.bodyTop;
  const frac = s.camera == null ? 1.02 : s.camera;
  const yh = vehicle.boxTop + vehicle.height - frac * bodyH;
  return { f, cx, cy, pitch: Math.atan((cy - yh) / f), yh };
}

/** Paramètres de l'appareil du showroom (horizon mesuré sur la photo, focale ≈ 24 mm). */
function showroomCamera(view, W, H) {
  const f = (W * (view.focal35 || 24)) / 36;
  const yh = (view.horizon_y || 0.416) * H;
  return { f, cx: W / 2, cy: H / 2, pitch: Math.atan((H / 2 - yh) / f) };
}

async function showroomRaw(view) {
  if (!view._raw) {
    const { data, info } = await sharp(view.buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const blur = await sharp(view.buffer).removeAlpha().blur(8).raw().toBuffer();
    view._raw = { data, blur, W: info.width, H: info.height };
  }
  return view._raw;
}

/**
 * Rendu final dans un format donné ('3:2', '4:3', '1:1', '9:16').
 * Le cadre de sortie est un recadrage du plan image de l'appareil du véhicule (agrandi d'un facteur k) :
 * le véhicule n'est donc que redimensionné, jamais déformé. Le showroom est reprojeté dans ce cadre.
 */
async function renderScene(vehicle, view, format = '3:2', { quality = 92, maxWidth } = {}) {
  const s = vehicle.settings;
  const { data: bgSharp, blur: bgBlur, W: Ws, H: Hs } = await showroomRaw(view);
  const [rw, rh] = FORMATS[format] || FORMATS['3:2'];
  const Wo = rw >= rh ? 2400 : Math.round((2400 * rw) / rh), Ho = rw >= rh ? Math.round((2400 * rh) / rw) : 2400;

  const cc = carCamera(vehicle), sc = showroomCamera(view, Ws, Hs);
  // Position du véhicule dans la pièce (lacet) : par défaut devant l'enseigne, au centre du mur.
  const carMidX = vehicle.boxLeft + vehicle.width / 2;
  const carYaw = Math.atan((carMidX - cc.cx) / cc.f);
  const targetYaw = Math.atan((sc.cx * (1 + 2 * s.offsetX) - sc.cx) / sc.f);
  // monde (repère horizontal de l'appareil du véhicule) → caméra du showroom
  const Rc = rotX(cc.pitch);
  const M = mul(tr(rotX(sc.pitch)), mul(rotY(-(carYaw - targetYaw)), Rc)); // caméra véhicule → caméra showroom

  // Taille du véhicule dans le cadre : même règle qu'avant (largeur ≤ 60 %, hauteur ≤ 46 %), puis on
  // agrandit si nécessaire pour que le cadre reste dans le champ réellement photographié du showroom.
  const bottomFrac = { '3:2': 0.86, '4:3': 0.84, '1:1': 0.8, '9:16': 0.7 }[format] || 0.86;
  const maxW = (rw >= rh ? Math.min(view.car_width || 0.6, 0.46 * Ho / Wo * (vehicle.width / vehicle.height)) : 0.8) * Wo;
  let k = (Math.min(maxW, 0.9 * Wo) * s.scale) / vehicle.width;
  const layout = (kk, bf = bottomFrac) => {
    const ox = Wo / 2 - carMidX * kk;
    const oy = Ho * (bf + s.offsetY) - (vehicle.boxTop + vehicle.height) * kk;
    return { ox, oy, f: cc.f * kk, px: cc.cx * kk + ox, py: cc.cy * kk + oy };
  };
  const project = (L, u, v) => {
    const dx = (u - L.px) / L.f, dy = (v - L.py) / L.f;
    const x = M[0] * dx + M[1] * dy + M[2], y = M[3] * dx + M[4] * dy + M[5], z = M[6] * dx + M[7] * dy + M[8];
    return z > 1e-6 ? [sc.f * x / z + sc.cx, sc.f * y / z + sc.cy] : [NaN, NaN];
  };
  const fits = (L) => {
    for (let t = 0; t <= 1.0001; t += 0.05) {
      for (const [u, v] of [[t * Wo, 0], [0, t * Ho], [Wo, t * Ho]]) {
        const [xs, ys] = project(L, u, v);
        if (!(ys >= -2)) return false;
        // sur le sol (béton uniforme) on tolère un léger débordement latéral, prolongé par symétrie
        const tol = ys > (view.seam_y || 0.6) * Hs + 20 ? Ws * 0.08 : 2;
        if (!(xs >= -tol && xs <= Ws + tol)) return false;
      }
    }
    return true;
  };
  // On cherche la plus petite taille qui tient dans le champ du showroom, en autorisant à remonter
  // le véhicule dans le cadre (plus de sol devant lui) plutôt que de couper l'enseigne.
  let L = null;
  for (let i = 0; i < 40 && !L; i++, k *= 1.03) {
    for (let bf = bottomFrac; bf >= bottomFrac - 0.16 && !L; bf -= 0.02) { const c = layout(k, bf); if (fits(c)) L = c; }
  }
  if (!L) { k /= 1.03; L = layout(k); }

  // Reprojection du décor. Sous le bas de la photo d'origine, le sol est prolongé par symétrie
  // (béton ciré uniforme) pour couvrir un appareil plus incliné vers le bas que celui du showroom.
  const out = Buffer.alloc(Wo * Ho * 3);
  const floorTop = (view.seam_y || 0.6) * Hs + 4;
  for (let v = 0; v < Ho; v++) {
    for (let u = 0; u < Wo; u++) {
      let [xs, ys] = project(L, u + 0.5, v + 0.5);
      if (!Number.isFinite(xs)) { xs = Ws / 2; ys = Hs - 1; }
      xs -= 0.5;
      if (xs < 0) xs = -xs; else if (xs > Ws - 1.001) xs = 2 * (Ws - 1.001) - xs;
      xs = Math.min(Ws - 1.001, Math.max(0, xs));
      ys -= 0.5;
      let bg = bgSharp;
      if (ys > Hs - 1) {
        bg = bgBlur; // sol prolongé : version adoucie pour ne pas répéter de motif visible
        // symétrie « aller-retour » dans la bande basse du sol (sans reflets de murs ni de boiseries)
        const lo = Math.max(floorTop, Hs * 0.78), span = Hs - 1 - lo;
        let d = (ys - (Hs - 1)) % (2 * span);
        ys = d <= span ? Hs - 1 - d : lo + (d - span);
      }
      if (ys < 0) ys = 0;
      const x0 = Math.floor(xs), y0 = Math.floor(ys), fx = xs - x0, fy = ys - y0;
      const x1 = Math.min(Ws - 1, x0 + 1), y1 = Math.min(Hs - 1, y0 + 1);
      const i00 = (y0 * Ws + x0) * 3, i10 = (y0 * Ws + x1) * 3, i01 = (y1 * Ws + x0) * 3, i11 = (y1 * Ws + x1) * 3;
      const o = (v * Wo + u) * 3;
      for (let c = 0; c < 3; c++) {
        out[o + c] = (bg[i00 + c] * (1 - fx) + bg[i10 + c] * fx) * (1 - fy) + (bg[i01 + c] * (1 - fx) + bg[i11 + c] * fx) * fy + 0.5;
      }
    }
  }

  const { layers } = await vehicleLayers(vehicle, view, vehicle.width * k, () => ({
    left: Math.round(L.ox + vehicle.boxLeft * k), top: Math.round(L.oy + vehicle.boxTop * k),
  }));
  let img = sharp(out, { raw: { width: Wo, height: Ho, channels: 3 } })
    .composite([...await clipLayers(layers, Wo, Ho), { input: await grainFor(Wo, Ho), blend: 'soft-light' }]);
  if (maxWidth && Wo > maxWidth) img = sharp(await img.png().toBuffer()).resize(maxWidth);
  return img.jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
}

module.exports = { applyPlatesRaw: applyPlates, grainFor, groundAnalysis, shadowLayer, reflectionLayer, prepareVehicle, renderScene, normalizeSettings, DEFAULT_SETTINGS, FORMATS, maskBBox };
