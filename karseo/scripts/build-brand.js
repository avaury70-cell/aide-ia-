'use strict';
// Génère les fichiers du logo dans public/brand (exécuté automatiquement au démarrage)
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const brand = require('../src/brand');

async function buildBrand() {
  const dir = path.join(__dirname, '..', 'public', 'brand');
  fs.mkdirSync(dir, { recursive: true });
  const write = (f, s) => fs.writeFileSync(path.join(dir, f), s);
  write('logo.svg', brand.logoSvg());
  write('logo-blanc.svg', brand.logoSvg({ textColor: brand.COLORS.ivory, line: brand.COLORS.carbon }));
  write('k.svg', brand.kMarkSvg());
  write('cache-plaque.svg', brand.plateSvg());
  const fav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#171717"/><g transform="translate(12 12) scale(.8)">${brand.kMarkInner('#F26818', '#171717')}</g></svg>`;
  write('favicon.svg', fav);
  await sharp(Buffer.from(fav)).resize(180, 180).png().toFile(path.join(dir, 'apple-touch-icon.png'));
  await sharp(Buffer.from(fav)).resize(32, 32).png().toFile(path.join(dir, 'favicon-32.png'));
  // Image de partage (Open Graph) 1200×630
  // le logo est intégré via un <svg> imbriqué pour conserver sa viewBox
  const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#171717"/><rect y="604" width="1200" height="26" fill="#F26818"/>
    <svg x="170" y="215" width="860" height="160">${brand.logoSvg({ textColor: '#F5F2ED', line: '#171717', height: 160 }).replace(/^<svg/, '<svg')}</svg></svg>`;
  await sharp(Buffer.from(ogSvg)).png().toFile(path.join(dir, 'og-image.png'));
}

module.exports = buildBrand;
if (require.main === module) buildBrand().then(() => console.log('Logo généré dans public/brand'));
