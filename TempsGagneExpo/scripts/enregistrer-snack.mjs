#!/usr/bin/env node
// Enregistre le projet dans Snack (snack.expo.dev) et affiche un lien COURT.
// Le lien de scripts/lien-snack.mjs contient une adresse par fichier : devenu trop long, le navigateur
// le refuse (« HTTP ERROR 431 »). Ici, le code est envoyé à Snack, qui renvoie un identifiant.
// Usage : node scripts/enregistrer-snack.mjs
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dependancesSnack, versionSdk } from './snack-commun.mjs';

const racine = new URL('..', import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const fichiers = execSync('git ls-files --cached --others --exclude-standard src', { cwd: racine })
  .toString().trim().split('\n')
  .filter((f) => !f.includes('__tests__'));

// Images (mascottes, médailles) : envoyées d'abord au stockage d'images de Snack (comme le fait l'outil
// officiel snack-sdk), puis référencées par leur adresse. Une adresse GitHub ne marche pas : Snack lit
// alors l'image comme du code.
const IMAGE = /\.(png|jpe?g)$/i;
async function envoyerImage(f) {
  const formulaire = new FormData();
  const octets = readFileSync(new URL(`../${f}`, import.meta.url));
  formulaire.append('asset', new Blob([octets], { type: 'image/png' }), f.split('/').pop());
  const r = await fetch('https://exp.host/--/api/v2/snack/uploadAsset', { method: 'POST', body: formulaire });
  const d = await r.json().catch(() => ({}));
  if (!d.url) throw new Error(`Snack a refusé l'image ${f} (${r.status})`);
  return d.url;
}

const code = { 'App.js': { type: 'CODE', contents: "import 'expo-router/entry';\n" } };
for (const f of fichiers) {
  if (IMAGE.test(f)) {
    code[f.replace(/^src\//, '')] = { type: 'ASSET', contents: await envoyerImage(f) };
    continue;
  }
  if (!/\.(tsx?|jsx?|json)$/.test(f)) continue;
  let contenu = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  if (f === 'src/screentime/index.ts') {
    // Screen Time n'existe pas dans Expo Go : version de démonstration, sans la bibliothèque native.
    contenu = contenu
      .replace(/import type \* as RNDA from 'react-native-device-activity';/, 'declare const RNDA: any;')
      .replace(/\(require\('react-native-device-activity'\) as typeof RNDA\)/, 'null');
    if (contenu.includes("react-native-device-activity')")) throw new Error('remplacement Snack impossible');
  }
  if (f === 'src/app/_layout.tsx') {
    // Polices : dans Snack, lues sur jsDelivr (fichier .ttf seul, accès ouvert) plutôt que dans le stockage de Snack,
    // que l'aperçu web ne peut pas lire (CORS). L'app compilée garde les fichiers de src/polices.
    contenu = contenu.replace(/require\('\.\.\/polices\/(Nunito|Baloo2)_(\w+)\.ttf'\)/g, (_, famille, graisse) =>
      `'https://cdn.jsdelivr.net/npm/@expo-google-fonts/${famille === 'Nunito' ? 'nunito' : 'baloo-2'}@0.4.2/${graisse}/${famille}_${graisse}.ttf'`);
    if (contenu.includes('.ttf\')')) throw new Error('remplacement des polices impossible');
  }
  // Snack range les routes Expo Router dans `app/` à la racine : on retire le préfixe `src/`.
  code[f.replace(/^src\//, '')] = { type: 'CODE', contents: contenu };
}

const dependencies = {};
// Version EXACTE installée (18/12/2026) : avec « ~58.1.11 », Snack prenait la version sortie le jour même
// (58.1.12), pas encore préparée de son côté (« pending ») : « Unable to fetch module » sur iPhone.
function versionInstallee(d) {
  try {
    return JSON.parse(readFileSync(new URL(`../node_modules/${d}/package.json`, import.meta.url), 'utf8')).version;
  } catch {
    return pkg.dependencies[d];
  }
}
for (const d of dependancesSnack()) dependencies[d] = { version: versionInstallee(d) };

const sdkVersion = versionSdk();
const reponse = await fetch('https://api.expo.dev/v2/snack/save', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    manifest: {
      sdkVersion,
      name: 'Temps Gagné',
      description: 'Application de contrôle parental : temps d’écran, blocage, nuit, position et résultats.',
      dependencies: Object.fromEntries(Object.entries(dependencies).map(([n, d]) => [n, d.version])),
    },
    code,
    dependencies,
    isDraft: false,
  }),
});
const texte = await reponse.text();
let donnees;
try {
  donnees = JSON.parse(texte);
} catch {
  throw new Error(`Réponse inattendue de Snack (${reponse.status}) : ${texte.slice(0, 300)}`);
}
if (!donnees.id) throw new Error(`Snack a refusé l'enregistrement : ${texte.slice(0, 300)}`);
console.log(`https://snack.expo.dev/${donnees.id}?platform=mydevice`);
