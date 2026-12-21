'use strict';
/**
 * Éléments graphiques KARSÉO générés en vectoriel (logo, symbole K, mot-symbole).
 * Le texte est converti en tracés avec la police Archivo (embarquée), afin d'obtenir
 * un rendu identique sur le site, dans le showroom et sur les cache-plaques.
 *
 * Si KARSÉO fournit son logo officiel, déposez-le dans public/brand/logo-officiel.svg
 * (et/ou storage/showroom/logo-mural.png) : il sera utilisé en priorité.
 */
const path = require('path');
const fs = require('fs');
const opentype = require('opentype.js');

const COLORS = { orange: '#F26818', carbon: '#171717', ivory: '#F5F2ED' };

let fontBlack, fontSemi;
function fonts() {
  if (!fontBlack) {
    const load = (f) => { const b = fs.readFileSync(path.join(__dirname, 'studio', f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
    fontBlack = load('brand-font.woff');
    fontSemi = load('brand-font-600.woff');
  }
  return { fontBlack, fontSemi };
}

/** Tracé du texte : renvoie { d, width, height } pour une taille de police donnée */
function textPath(text, size, { weight = 900, letterSpacing = 0 } = {}) {
  const f = weight >= 800 ? fonts().fontBlack : fonts().fontSemi;
  let x = 0; const parts = [];
  const glyphs = f.stringToGlyphs(text);
  glyphs.forEach((g, i) => {
    parts.push(g.getPath(x, size * 0.72, size).toPathData(2));
    x += (g.advanceWidth / f.unitsPerEm) * size;
    if (i < glyphs.length - 1) {
      x += letterSpacing * size;
      const kern = f.getKerningValue(g, glyphs[i + 1]);
      x += (kern / f.unitsPerEm) * size;
    }
  });
  return { d: parts.join(''), width: x, height: size * 0.72 };
}

/**
 * Symbole K : jambage vertical + bras supérieur + bras inférieur traité comme une
 * route en perspective avec son marquage central pointillé.
 * Boîte : 0 0 120 120
 */
// Symbole K officiel (redessiné en vectoriel d'après la planche logo KARSÉO) :
// jambage incliné, bras supérieur, jambe inférieure, et une route blanche en courbe.
// Boîte : MARK_W × 120
const MARK_W = 177;
function kMarkInner(color = COLORS.orange, line = COLORS.ivory) {
  return `
  <g transform="scale(${(120 / 296).toFixed(5)}) translate(-20 -24)">
    <path d="M102 28 Q90 28 87 40 L24 290 L38 316 H100 C 140 250, 200 196, 300 152 L186 172 L215 28 Z" fill="${color}"/>
    <path d="M340 28 H454 L342 136 L186 172 Z" fill="${color}"/>
    <path d="M322 160 L448 316 H156 C 192 248, 246 194, 322 160 Z" fill="${color}"/>
    <path d="M22 292 C 108 202, 228 150, 348 130 L 344 137 C 228 158, 118 214, 34 304 Z" fill="${line}"/>
  </g>`;
}

function kMarkSvg({ size = 120, color = COLORS.orange, line = COLORS.ivory } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK_W} 120" width="${Math.round(size * MARK_W / 120)}" height="${size}" role="img" aria-label="KARSÉO">${kMarkInner(color, line)}</svg>`;
}

/** Logo complet horizontal : K orange + KARSÉO */
function logoSvg({ textColor = COLORS.carbon, markColor = COLORS.orange, line = COLORS.ivory, height = 120 } = {}) {
  const t = textPath('KARSÉO', 100, { weight: 900, letterSpacing: 0.02 });
  const gap = 34;
  const sx = 1.2; // mot-symbole élargi (style « expanded » de la marque)
  const vbW = MARK_W + gap + t.width * sx + 4;
  // Le mot-symbole est aligné sur la hauteur du K (capitale ~72px, centrée verticalement)
  const ty = (120 - t.height) / 2 - 2;
  const width = Math.round((vbW / 120) * height);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW.toFixed(1)} 120" width="${width}" height="${height}" role="img" aria-label="KARSÉO">
  <title>KARSÉO</title>${kMarkInner(markColor, line)}
  <path transform="translate(${MARK_W + gap} ${ty.toFixed(1)}) scale(${sx} 1.02)" d="${t.d}" fill="${textColor}"/>
</svg>`;
}

/** Cache-plaque commercial : fond noir mat, symbole K orange, inscription KARSÉO en blanc. Format UE 520×110 mm */
function plateSvg({ width = 1040, height = 220 } = {}) {
  const t = textPath('KARSÉO', 130, { weight: 900, letterSpacing: 0.08 });
  const markSize = 140, markW = markSize * MARK_W / 120;
  const total = markW + 34 + t.width;
  const x0 = (width - total) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2a2a2a"/><stop offset="0.5" stop-color="#121212"/><stop offset="1" stop-color="#0b0b0b"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${width}" height="${height}" rx="18" fill="#050505"/>
  <rect x="6" y="6" width="${width - 12}" height="${height - 12}" rx="14" fill="url(#sheen)"/>
  <rect x="6" y="6" width="${width - 12}" height="${height - 12}" rx="14" fill="none" stroke="#3a3a3a" stroke-width="3"/>
  <g transform="translate(${x0.toFixed(1)} ${(height - markSize) / 2}) scale(${markSize / 120})">${kMarkInner(COLORS.orange, '#121212')}</g>
  <path transform="translate(${(x0 + markW + 34).toFixed(1)} ${((height - t.height) / 2).toFixed(1)})" d="${t.d}" fill="#FFFFFF"/>
</svg>`;
}

module.exports = { MARK_W, COLORS, textPath, kMarkSvg, kMarkInner, logoSvg, plateSvg };
