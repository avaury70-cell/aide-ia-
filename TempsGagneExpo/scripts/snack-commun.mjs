// Réglages communs aux scripts Snack.
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

/** Version du SDK Expo, au format attendu par Snack (« 58.0.0 »). */
export function versionSdk() {
  return `${pkg.dependencies.expo.replace(/[~^]/, '').split('.')[0]}.0.0`;
}

// Exclus : fournis par Snack lui-même (screens, worklets) ou inutiles / impossibles dans Expo Go.
// expo-splash-screen : seulement pour l'app installée (réglage dans app.json), plus importé dans le code
// (le 17/12/2026, Snack n'arrivait parfois pas à le télécharger sur iPhone).
const EXCLUS = new Set([
  'expo', 'react', 'react-native', 'react-dom', 'expo-build-properties', 'react-native-device-activity',
  'react-native-screens', 'react-native-worklets', 'expo-splash-screen',
]);

/** Dépendances envoyées à Snack (noms seuls : Snack choisit la version adaptée au SDK). */
export function dependancesSnack() {
  return Object.keys(pkg.dependencies).filter((d) => !EXCLUS.has(d));
}

/**
 * Modules déjà intégrés à l'application Snack pour le SDK 58 : Snack ne les télécharge pas.
 * Source : github.com/expo/snack, packages/snack-content/src/sdks/index.ts (bundledModules du SDK 58).
 */
export const PRECHARGES_SNACK = new Set([
  'expo-asset', 'expo-font', 'react-native-gesture-handler', 'react-native-safe-area-context',
  '@expo/vector-icons', 'expo-constants', 'expo-file-system', 'expo-updates',
  '@react-native-async-storage/async-storage', 'react-native-reanimated', 'expo-router', 'react-native-pager-view',
]);
