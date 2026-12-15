#!/usr/bin/env node
// Télécharge, pour chaque dépendance envoyée à Snack, le paquet iPhone préparé par Snack
// (celui que reçoit Expo Go) et refuse ceux qui embarquent une copie de React Native :
// ils plantent au démarrage sur iPhone (« PlatformConstants could not be found »),
// alors que l'aperçu web, lui, fonctionne. Demande un accès à Internet.
import { PRECHARGES_SNACK, dependancesSnack, versionSdk } from './snack-commun.mjs';

const SNACKAGER = 'https://snackager.eascdn.net/bundle';
const CDN = 'https://d37p21p3n8r8ug.cloudfront.net';
const sdk = versionSdk();
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

async function infos(dep) {
  // Snack prépare le paquet à la première demande : on réessaie quelques fois.
  for (let essai = 1; essai <= 6; essai++) {
    const reponse = await fetch(`${SNACKAGER}/${dep}?version_snackager=true&sdkVersion=${sdk}&platforms=ios,android,web`);
    if (reponse.ok) {
      const json = await reponse.json();
      if (json.handle) return json;
    }
    await attendre(10000);
  }
  throw new Error('Snack n’a pas pu préparer ce paquet');
}

const problemes = [];
for (const dep of dependancesSnack()) {
  if (PRECHARGES_SNACK.has(dep)) {
    console.log(`➖ ${dep} (fourni par Snack, pas téléchargé)`);
    continue;
  }
  try {
    const { handle, version } = await infos(dep);
    const reponse = await fetch(`${CDN}/${handle}-ios/bundle.js`);
    if (!reponse.ok) throw new Error(`paquet iPhone introuvable (${reponse.status})`);
    const code = await reponse.text();
    const copieReactNative = /TurboModuleRegistry|PlatformConstants/.test(code);
    console.log(`${copieReactNative ? '❌' : '✅'} ${dep}@${version} (${Math.round(code.length / 1024)} Ko)`);
    if (copieReactNative) problemes.push(`${dep} : le paquet iPhone embarque une copie de React Native (plantera dans Expo Go)`);
  } catch (e) {
    console.log(`❌ ${dep}`);
    problemes.push(`${dep} : ${e.message}`);
  }
}

if (problemes.length) {
  console.error('\nPaquets Snack incompatibles avec iPhone :');
  for (const p of problemes) console.error(`  - ${p}`);
  process.exit(1);
}
console.log('\nTous les paquets Snack sont compatibles avec Expo Go sur iPhone.');
