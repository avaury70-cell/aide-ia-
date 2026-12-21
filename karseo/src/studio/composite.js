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

const FORMATS = { '3:2': [3, 2], '4:3': [4, 3], '1:1': [1, 1], '9:16': [9, 16] };
const DEFAULT_SETTINGS = {
  scale: 1,          // multiplicateur de la largeur par défaut du véhicule
  offsetX: 0,        // décalage horizontal (fraction de la largeur du showroom)
  offsetY: 0,        // décalage vertical (fraction de la hauteur)
  camera: 0.73,      // hauteur de prise de vue rapportée à la hauteur du véhicule (≈ 1,1 m / 1,5 m)
  shadow: 0.7,       // intensité des ombres 0..1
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
    camera: n(s.camera, DEFAULT_SETTINGS.camera, 0.35, 1.1),
    shadow: n(s.shadow, DEFAULT_SETTINGS.shadow, 0, 1),
    reflection: n(s.reflection, DEFAULT_SETTINGS.reflection, 0, 1),
    brightness: n(s.brightness, 0, -0.3, 0.3),
    plateEnabled: s.plateEnabled === undefined ? true : !!s.plateEnabled && s.plateEnabled !== 'false',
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
    .linear(1.3, -64).blur(Math.max(0.5, width / 4000)).raw().toBuffer();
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
  const data = rgba, ci = { width: box.width, height: box.height };
  return { data, width: ci.width, height: ci.height, settings: s, means: sums.map((v) => v / Math.max(1, n)) };
}

async function vehicleLayers(vehicle, view, sceneW, sceneH, s, maxCarWidth) {
  let carW = Math.round(view.car_width * sceneW * s.scale);
  if (maxCarWidth && carW > maxCarWidth) carW = Math.round(maxCarWidth);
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
  // Netteté harmonisée avec celle du décor (évite l'effet « autocollant » d'un véhicule trop net)
  const car = await sharp(tinted, { raw: { width: vehicle.width, height: vehicle.height, channels: 4 } })
    .resize(carW, carH, { kernel: 'lanczos3' }).blur(0.45).png().toBuffer();
  const cx = sceneW / 2 + s.offsetX * sceneW;
  // Cohérence de perspective : un appareil à hauteur h voit l'horizon traverser le véhicule à la
  // hauteur h. La photo du véhicule est prise à hauteur d'homme (≈ 1,1 m pour ≈ 1,5 m de haut),
  // donc l'horizon du showroom doit couper la silhouette à ~73 % de sa hauteur. La position au sol
  // en découle : un véhicule trop bas dans le cadre pour sa taille paraît « miniature » et collé.
  let ground;
  if (view.horizon_y) {
    ground = view.horizon_y * sceneH + s.camera * carH + s.offsetY * sceneH;
    const seam = (view.seam_y || 0) * sceneH;
    if (seam && ground < seam + 0.03 * sceneH) ground = seam + 0.03 * sceneH; // jamais devant le mur
  } else {
    ground = view.floor_y * sceneH + s.offsetY * sceneH;
  }
  const left = Math.round(cx - carW / 2), top = Math.round(ground - carH);
  const layers = [];

  // Reflet sur le béton ciré : symétrie verticale + fondu dégradé
  if (s.reflection > 0) {
    const rh = Math.round(carH * 0.45);
    const fade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${carW}" height="${rh}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${(0.32 * s.reflection).toFixed(3)}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="${carW}" height="${rh}" fill="url(#g)"/></svg>`);
    const refl = await sharp(car).flip().extract({ left: 0, top: 0, width: carW, height: Math.min(rh, carH) })
      .composite([{ input: fade, blend: 'dest-in' }]).blur(2.5).png().toBuffer();
    layers.push({ input: refl, left, top: Math.round(ground) - 2 });
  }

  if (s.shadow > 0) {
    // Ombre douce globale sous le véhicule
    const sw = Math.round(carW * 1.08), sh = Math.max(20, Math.round(carW * 0.12));
    const soft = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${sw + 200}" height="${sh + 200}"><filter id="f"><feGaussianBlur stdDeviation="${Math.round(sh * 0.35)}"/></filter><ellipse cx="${(sw + 200) / 2}" cy="${(sh + 200) / 2}" rx="${sw / 2}" ry="${sh / 2}" fill="#14110d" opacity="${(0.55 * s.shadow).toFixed(3)}" filter="url(#f)"/></svg>`);
    layers.push({ input: await sharp(soft).png().toBuffer(), left: Math.round(cx - (sw + 200) / 2), top: Math.round(ground - (sh + 200) / 2 - sh * 0.15) });
    // Ombre de contact (occlusion ambiante) : silhouette écrasée du bas du véhicule
    const bandH = Math.max(6, Math.round(carH * 0.06));
    const alpha = await sharp(car).extractChannel(3).resize(carW, bandH, { fit: 'fill' }).raw().toBuffer();
    const ao = Buffer.alloc(carW * bandH * 4);
    for (let i = 0; i < carW * bandH; i++) ao[i * 4 + 3] = Math.round(alpha[i] * 0.85 * s.shadow);
    const aoPng = await sharp(ao, { raw: { width: carW, height: bandH, channels: 4 } })
      .extend({ top: 20, bottom: 20, left: 20, right: 20, background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .blur(Math.max(2, bandH * 0.35)).png().toBuffer();
    layers.push({ input: aoPng, left: left - 20, top: Math.round(ground - bandH * 0.55) - 20 });
  }
  layers.push({ input: car, left, top });
  return { layers, cx, carW };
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

/**
 * Rendu final dans un format donné ('3:2', '4:3', '1:1', '9:16').
 * @param vehicle résultat de prepareVehicle   @param view { buffer, floor_y, car_width }
 */
async function renderScene(vehicle, view, format = '3:2', { quality = 92, maxWidth } = {}) {
  const bg = sharp(view.buffer);
  const { width: W, height: H } = await bg.metadata();
  const [rw, rh] = FORMATS[format] || FORMATS['3:2'];
  let cw = W, ch = Math.round((W * rh) / rw);
  if (ch > H) { ch = H; cw = Math.round((H * rw) / rh); }
  const { layers, cx } = await vehicleLayers(vehicle, view, W, H, vehicle.settings, cw * 0.9);
  const left = Math.round(Math.min(W - cw, Math.max(0, cx - cw / 2)));
  const top = H - ch; // on conserve le sol, on recadre par le haut
  const composed = await bg.composite([...await clipLayers(layers, W, H), { input: await grainFor(W, H), blend: 'soft-light' }]).jpeg({ quality: 95 }).toBuffer();
  let img = sharp(composed)
    .extract({ left, top, width: cw, height: ch });
  if (maxWidth && cw > maxWidth) img = img.resize(maxWidth);
  return img.jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
}

module.exports = { prepareVehicle, renderScene, normalizeSettings, DEFAULT_SETTINGS, FORMATS, maskBBox };
