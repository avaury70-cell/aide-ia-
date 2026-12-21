'use strict';
/**
 * Vue de PRÉ-VISUALISATION du showroom officiel KARSÉO, reconstruite à l'identique de la
 * photographie de référence (docs/showroom-reference.jpg) :
 *   – mur du fond blanc ivoire légèrement texturé, presque pleine largeur ;
 *   – grand logo KARSÉO orange et noir en relief, en hauteur au centre ;
 *   – bandeau de plafond avec 3 grandes dalles lumineuses rectangulaires ;
 *   – pilier / encadrement noir sur la gauche ;
 *   – tasseaux verticaux en bois naturel sur la droite ;
 *   – sol en béton ciré gris avec reflets doux ; espace central dégagé.
 *
 * La photographie fournie contient un véhicule : elle ne peut pas servir directement de fond.
 * Dès que la photographie du showroom VIDE est importée (Administration → Showroom), elle
 * remplace cette vue pour toutes les annonces. Chaque vue est calculée une seule fois puis
 * stockée : le décor n'est jamais régénéré aléatoirement.
 */
const sharp = require('sharp');
const brand = require('../brand');

const W = 3000, H = 2000;

function buildSvg({ shift = 0 }) {
  const L = 150 + shift, R = 2800 + shift; // arêtes du mur du fond
  const T = 150, B = 1200;                  // bas du plafond / ligne de sol
  const vx = W / 2 + shift * 1.6, vy = 900; // point de fuite
  const P = (x, y) => `${Math.round(x)},${Math.round(y)}`;
  const toV = (x, y, k) => [x + (vx - x) * k, y + (vy - y) * k];

  // Plafond : 3 dalles séparées par des poutres sombres fuyant vers le point de fuite
  const edges = [-200, 1010 + shift * 0.3, 1990 + shift * 0.3, W + 200];
  let ceiling = '';
  for (let i = 0; i < 3; i++) {
    const x0 = edges[i] + (i ? 30 : 0), x1 = edges[i + 1] - (i < 2 ? 30 : 0);
    const kx0 = x0 + (vx - x0) * 0.21, kx1 = x1 + (vx - x1) * 0.21;
    ceiling += `<polygon points="${P(x0, 0)} ${P(x1, 0)} ${P(kx1, T - 12)} ${P(kx0, T - 12)}" fill="url(#panel)"/>`;
  }
  let beams = '';
  for (const x of edges.slice(1, 3)) {
    beams += `<polygon points="${P(x - 30, 0)} ${P(x + 30, 0)} ${P(x + 30 + (vx - x - 30) * 0.21, T)} ${P(x - 30 + (vx - x + 30) * 0.21, T)}" fill="#3b3a38"/>`;
  }

  // Tasseaux bois (mur droit, vus presque de face)
  let slats = '';
  const slatW = 34, gap = 14;
  for (let x = R + 10; x < W + 60; x += slatW + gap) {
    const tone = ['#c08f5c', '#b9875a', '#c7996a', '#b48151'][Math.round(x / (slatW + gap)) % 4];
    slats += `<rect x="${x}" y="${T - 20}" width="${slatW}" height="${B - T + 40}" fill="${tone}"/>`;
    slats += `<rect x="${x + slatW - 6}" y="${T - 20}" width="6" height="${B - T + 40}" fill="#000" opacity="0.18"/>`;
  }

  const logoH = 290;
  const logo = brand.logoSvg({ height: logoH });
  const logoW = Number(logo.match(/width="(\d+)"/)[1]);
  const cx = (L + R) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F3EFE9"/><stop offset="0.6" stop-color="#ECE7E0"/><stop offset="1" stop-color="#E0DAD1"/>
    </linearGradient>
    <radialGradient id="wallGlow" cx="0.5" cy="0" r="0.8"><stop offset="0" stop-color="#fffaf1" stop-opacity="0.85"/><stop offset="1" stop-color="#fffaf1" stop-opacity="0"/></radialGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#a9a6a1"/><stop offset="0.35" stop-color="#9a9792"/><stop offset="1" stop-color="#85837f"/>
    </linearGradient>
    <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf8"/><stop offset="1" stop-color="#fff4e2"/></linearGradient>
    <linearGradient id="refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9e4dc" stop-opacity="0.35"/><stop offset="1" stop-color="#f1ede7" stop-opacity="0"/></linearGradient>
    <filter id="b60"><feGaussianBlur stdDeviation="60"/></filter>
    <filter id="b20"><feGaussianBlur stdDeviation="20"/></filter>
    <filter id="relief" x="-10%" y="-20%" width="120%" height="150%">
      <feDropShadow dx="6" dy="16" stdDeviation="10" flood-color="#4a3c30" flood-opacity="0.38"/>
    </filter>
  </defs>

  <rect width="${W}" height="${H}" fill="#2c2b29"/>
  <!-- Mur du fond -->
  <rect x="0" y="${T}" width="${W}" height="${B - T}" fill="url(#wall)"/>
  <rect x="0" y="${T}" width="${W}" height="${B - T}" fill="url(#wallGlow)"/>
  <!-- Plafond -->
  <rect x="0" y="0" width="${W}" height="${T}" fill="#4a4845"/>
  <g filter="url(#b20)" opacity="0.9">${ceiling}</g>${ceiling}${beams}
  <rect x="0" y="${T - 6}" width="${W}" height="10" fill="#d8d2c8"/>

  <!-- Encadrement noir à gauche -->
  <rect x="0" y="0" width="${L - 70}" height="${B + 20}" fill="#e9e4dc"/>
  <rect x="${L - 120}" y="0" width="95" height="${B + 10}" fill="#171717"/>
  <rect x="${L - 25}" y="0" width="22" height="${B + 4}" fill="#2a2a2a"/>

  <!-- Tasseaux bois à droite -->
  <rect x="${R}" y="${T - 20}" width="${W - R + 60}" height="${B - T + 40}" fill="#3a2819"/>
  ${slats}
  <rect x="${R}" y="${T - 20}" width="18" height="${B - T + 40}" fill="#000" opacity="0.25"/>

  <!-- Sol béton ciré -->
  <rect x="0" y="${B}" width="${W}" height="${H - B}" fill="url(#floor)"/>
  <rect x="0" y="${B}" width="${W}" height="420" fill="url(#refl)" filter="url(#b20)"/>
  <rect x="${L - 120}" y="${B}" width="95" height="380" fill="#171717" opacity="0.35" filter="url(#b20)"/>
  <rect x="${R}" y="${B}" width="${W - R}" height="340" fill="#9a7048" opacity="0.28" filter="url(#b20)"/>
  <g filter="url(#b60)" opacity="0.22">
    <ellipse cx="${W * 0.2}" cy="${H * 0.9}" rx="420" ry="60" fill="#fff"/>
    <ellipse cx="${W * 0.5}" cy="${H * 0.93}" rx="460" ry="60" fill="#fff"/>
    <ellipse cx="${W * 0.8}" cy="${H * 0.9}" rx="420" ry="60" fill="#fff"/>
  </g>
  <rect x="0" y="${B - 4}" width="${W}" height="8" fill="#cdc7be"/>

  <!-- Logo KARSÉO en relief -->
  <g filter="url(#relief)"><svg x="${cx - logoW / 2}" y="${T + 150}" width="${logoW}" height="${logoH}">${logo}</svg></g>
</svg>`;
}

async function renderPlaceholder({ shift = 0 } = {}) {
  const base = await sharp(Buffer.from(buildSvg({ shift }))).removeAlpha().toBuffer();
  const noise = Buffer.alloc(W * H);
  let seed = 1234567;
  for (let i = 0; i < noise.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; noise[i] = 118 + (seed % 21); }
  const grain = await sharp(noise, { raw: { width: W, height: H, channels: 1 } }).blur(0.8).png().toBuffer();
  return sharp(base).composite([{ input: grain, blend: 'soft-light' }]).jpeg({ quality: 92, mozjpeg: true }).toBuffer();
}

// floor_y : ligne de contact des pneus ; car_width : largeur par défaut (mesurées sur la référence)
const PLACEHOLDER_VIEWS = [
  { slug: 'face', name: 'Vue de face (référence)', shift: 0, floor_y: 0.86, car_width: 0.66 },
  { slug: 'trois-quarts-avant', name: '¾ avant', shift: -120, floor_y: 0.86, car_width: 0.64 },
  { slug: 'trois-quarts-arriere', name: '¾ arrière', shift: 120, floor_y: 0.86, car_width: 0.64 },
];

module.exports = { renderPlaceholder, PLACEHOLDER_VIEWS, W, H };
