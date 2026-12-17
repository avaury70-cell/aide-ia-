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

// Images (mascottes, médailles) : Snack les télécharge depuis GitHub, à la version (commit) déjà envoyée.
// Elles doivent donc être enregistrées dans git et poussées avant de lancer ce script.
const IMAGE = /\.(png|jpe?g)$/i;
const commit = execSync('git rev-parse HEAD', { cwd: racine }).toString().trim();
const dossierDepot = execSync('git rev-parse --show-prefix', { cwd: racine }).toString().trim();
const pousse = execSync(`git branch -r --contains ${commit}`, { cwd: racine }).toString().trim();
if (!pousse) throw new Error(`Le commit ${commit} n'est pas encore poussé sur GitHub : les images ne seraient pas trouvées.`);

const code = { 'App.js': { type: 'CODE', contents: "import 'expo-router/entry';\n" } };
for (const f of fichiers) {
  if (IMAGE.test(f)) {
    const modifie = execSync(`git status --porcelain -- "${f}"`, { cwd: racine }).toString().trim();
    if (modifie) throw new Error(`Image pas encore enregistrée dans git : ${f}`);
    code[f.replace(/^src\//, '')] = {
      type: 'ASSET',
      contents: `https://raw.githubusercontent.com/avaury70-cell/aide-ia-/${commit}/${dossierDepot}${f}`,
    };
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
  // Snack range les routes Expo Router dans `app/` à la racine : on retire le préfixe `src/`.
  code[f.replace(/^src\//, '')] = { type: 'CODE', contents: contenu };
}

const dependencies = {};
for (const d of dependancesSnack()) dependencies[d] = { version: pkg.dependencies[d] };

const sdkVersion = versionSdk();
const reponse = await fetch('https://api.expo.dev/v2/snack/save', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    manifest: {
      sdkVersion,
      name: 'Temps Gagné',
      description: 'Application de contrôle parental : gagner du temps d’écran en réussissant des défis.',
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
