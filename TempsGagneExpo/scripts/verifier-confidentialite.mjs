#!/usr/bin/env node
// Vérifie les règles absolues de Temps Gagné :
//  - aucune caméra, photo, vidéo, micro, reconnaissance vocale ;
//  - aucune publicité, aucun traceur, aucun SDK d'analyse tiers.
// Échoue (code 1) si une règle est enfreinte.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const racine = new URL('..', import.meta.url).pathname;
const erreurs = [];

// 1. Clés Info.plist interdites (app.json + extensions).
const CLES_INTERDITES = [
  'NSCameraUsageDescription',
  'NSPhotoLibraryUsageDescription',
  'NSPhotoLibraryAddUsageDescription',
  'NSMicrophoneUsageDescription',
  'NSSpeechRecognitionUsageDescription',
  'NSUserTrackingUsageDescription',
];

// 2. Modules interdits (dépendances).
const MODULES_INTERDITS = [
  /^expo-camera$/, /^expo-image-picker$/, /^expo-media-library$/, /^expo-av$/,
  /^expo-audio$/, /^expo-video$/, /^expo-speech-recognition$/,
  /^react-native-vision-camera$/, /^react-native-image-picker$/, /^@react-native-voice\//,
  /^expo-tracking-transparency$/, /^expo-ads/, /^react-native-google-mobile-ads$/,
  /firebase/, /^@sentry\//, /^sentry-expo$/, /amplitude/, /mixpanel/, /segment/,
  /appsflyer/, /adjust/, /branch/, /facebook/, /^expo-insights$/, /posthog/, /bugsnag/,
  /datadog/, /^expo-analytics/,
];

// 3. Mots interdits dans le code source (imports / API natives).
const MOTS_INTERDITS = [
  /from ['"]expo-camera['"]/, /from ['"]expo-image-picker['"]/, /from ['"]expo-av['"]/,
  /AVCaptureDevice/, /PHPhotoLibrary/, /SFSpeechRecognizer/, /AVAudioRecorder/,
  /UIImagePickerController/, /ATTrackingManager/, /getUserMedia/,
];

function fichiers(dossier, extensions) {
  if (!existsSync(dossier)) return [];
  const resultat = [];
  for (const nom of readdirSync(dossier)) {
    if (nom === 'node_modules' || nom.startsWith('.')) continue;
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) resultat.push(...fichiers(chemin, extensions));
    else if (extensions.some((e) => nom.endsWith(e))) resultat.push(chemin);
  }
  return resultat;
}

// --- app.json et Info.plist des extensions
const aVerifierPourCles = [
  join(racine, 'app.json'),
  ...fichiers(join(racine, 'targets'), ['.plist']),
  ...fichiers(join(racine, 'ios'), ['.plist']),
];
for (const fichier of aVerifierPourCles) {
  const contenu = readFileSync(fichier, 'utf8');
  for (const cle of CLES_INTERDITES) {
    if (contenu.includes(cle)) erreurs.push(`${relative(racine, fichier)} contient la clé interdite ${cle}`);
  }
}

// --- dépendances
const pkg = JSON.parse(readFileSync(join(racine, 'package.json'), 'utf8'));
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
for (const nom of Object.keys(deps)) {
  if (MODULES_INTERDITS.some((motif) => motif.test(nom))) erreurs.push(`dépendance interdite : ${nom}`);
}

// --- code source
const sources = [
  ...fichiers(join(racine, 'src'), ['.ts', '.tsx', '.js', '.jsx']),
  ...fichiers(join(racine, 'targets'), ['.swift']),
];
for (const fichier of sources) {
  const contenu = readFileSync(fichier, 'utf8');
  for (const motif of MOTS_INTERDITS) {
    if (motif.test(contenu)) erreurs.push(`${relative(racine, fichier)} utilise une API interdite (${motif})`);
  }
  // Le seul son autorisé est la dictée (synthèse vocale) : expo-speech ne doit
  // servir qu'au module de dictée.
  if (/from ['"]expo-speech['"]/.test(contenu) && !/dictee/i.test(fichier)) {
    erreurs.push(`${relative(racine, fichier)} utilise la synthèse vocale hors du module de dictée`);
  }
}

if (erreurs.length > 0) {
  console.error('❌ Règles de confidentialité enfreintes :');
  for (const e of erreurs) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`✅ Confidentialité vérifiée : ${sources.length} fichiers source, ${Object.keys(deps).length} dépendances, aucune caméra, micro, pub ni traceur.`);
