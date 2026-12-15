#!/usr/bin/env node
// Fabrique un lien snack.expo.dev qui ouvre le projet (version poussée sur GitHub) dans Snack,
// pour le tester dans Expo Go sans rien installer sur l'ordinateur.
// Usage : node scripts/lien-snack.mjs [commit]   (par défaut : HEAD, qui doit être poussé)
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const DEPOT = 'avaury70-cell/aide-ia-';
const DOSSIER = 'TempsGagneExpo';
const commit = process.argv[2] ?? execSync('git rev-parse HEAD').toString().trim();

// Snack range les routes Expo Router dans `app/` à la racine : on retire le préfixe `src/`
// (les imports relatifs restent justes, puisque tout se décale d'un cran).
const fichiers = execSync('git ls-files src', { cwd: new URL('..', import.meta.url).pathname })
  .toString().trim().split('\n')
  .filter((f) => !f.includes('__tests__'));

// Snack exige un point d'entrée App.js ; il détecte expo-router/entry dedans.
const files = { 'App.js': { type: 'CODE', contents: "import 'expo-router/entry';\n" } };
for (const f of fichiers) {
  const chemin = f.replace(/^src\//, '');
  if (f === 'src/screentime/index.ts') {
    // Screen Time n'existe pas dans Expo Go : Snack reçoit une copie sans la bibliothèque native
    // (mode démo), rangée dans snack/ et à pousser sur GitHub avec le reste.
    const source = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
      .replace(/import type \* as RNDA from 'react-native-device-activity';/, 'declare const RNDA: any;')
      .replace(/\(require\('react-native-device-activity'\) as typeof RNDA\)/, 'null');
    if (source.includes('react-native-device-activity\')')) throw new Error('remplacement Snack impossible');
    const copie = new URL('../snack/screentime.ts', import.meta.url);
    mkdirSync(new URL('../snack/', import.meta.url), { recursive: true });
    writeFileSync(copie, `// Fichier généré par scripts/lien-snack.mjs — ne pas modifier.\n${source}`);
    if (execSync(`git status --porcelain ${copie.pathname}`).toString().trim()) {
      console.error('⚠️  snack/screentime.ts a changé : enregistre-le et pousse-le avant d\'utiliser le lien.');
    }
    files[chemin] = { type: 'CODE', url: `https://raw.githubusercontent.com/${DEPOT}/${commit}/${DOSSIER}/snack/screentime.ts` };
  } else {
    files[chemin] = { type: 'CODE', url: `https://raw.githubusercontent.com/${DEPOT}/${commit}/${DOSSIER}/${f}` };
  }
}

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
// Exclus : fournis par Snack lui-même (screens, worklets) ou inutiles / impossibles dans Expo Go.
const exclus = new Set([
  'expo', 'react', 'react-native', 'react-dom', 'expo-build-properties', 'react-native-device-activity',
  'react-native-screens', 'react-native-worklets',
]);
// Versions que le préparateur de Snack sait construire (la 15.16 de react-native-svg échoue).
const versionsSnack = { 'react-native-svg': '15.12.1' };
const dependencies = Object.keys(pkg.dependencies)
  .filter((d) => !exclus.has(d))
  .map((d) => (versionsSnack[d] ? `${d}@${versionsSnack[d]}` : d));

const params = new URLSearchParams({
  name: 'Temps Gagné',
  sdkVersion: `${pkg.dependencies.expo.replace(/[~^]/, '').split('.')[0]}.0.0`,
  platform: 'mydevice',
  dependencies: dependencies.join(','),
  files: JSON.stringify(files),
});
console.log(`https://snack.expo.dev/?${params}`);
