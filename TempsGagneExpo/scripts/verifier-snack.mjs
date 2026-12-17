#!/usr/bin/env node
// Vérifie que le code reste compatible avec Expo Snack (règle du projet) :
//  1. pas de syntaxes TypeScript à risque (types de nombres précis, as const, satisfies, enum,
//     readonly, override, accessor, décorateurs) ;
//  2. chaque fichier passe dans le même transformateur que Snack (@react-native/babel-preset 0.75).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const babel = require('@babel/core');
const racine = new URL('..', import.meta.url).pathname;

const INTERDITS = [
  [/:\s*-?\d+(\.\d+)?\s*\|\s*-?\d+/, 'type de nombres précis (utiliser number + vérification)'],
  [/\|\s*-?\d+(\.\d+)?\s*[;,)>\]]/, 'type de nombres précis (utiliser number + vérification)'],
  [/\bas const\b/, '« as const »'],
  [/\bsatisfies\b/, '« satisfies »'],
  [/\b(const\s+)?enum\s+[A-Z]/, '« enum »'],
  [/\breadonly\b/, '« readonly »'],
  [/^\s*(public |private |protected )?override\b/m, '« override »'],
  [/\baccessor\s+\w/, '« accessor »'],
  [/^\s*@[A-Za-z]\w*(\(|\s*$)/m, 'décorateur'],
  // Le parseur de Snack sur iPhone a refusé « Parameters<typeof Icone>[0]['nom'] » (« Unexpected token »).
  [/\b(Parameters|ReturnType|ConstructorParameters|InstanceType|ComponentProps|ComponentPropsWithoutRef)</, 'type utilitaire calculé (écrire le type à la main ou l’exporter)'],
  [/^\s*(export\s+)?type\s+\w+\s*=.*(>\s*\[|\w\s*\[\s*['"\d])/, 'type indexé « X[…] » (écrire le type à la main ou l’exporter)'],
  // Aussi dans une annotation (« genre as Commande['genre'] », « (x: Props['nom']) ») : un nom de type en majuscule suivi de ['…'].
  [/\b[A-Z][A-Za-z0-9]*\[\s*['"][A-Za-z_]\w*['"]\s*\]/, 'type indexé « Type[\'champ\'] » (écrire le type à la main ou l’exporter)'],
  [/\bkeyof\b/, '« keyof » (écrire la liste à la main ou utiliser string)'],
  [/\bAlert\.alert\(/, 'Alert.alert (ne s’affiche pas dans l’aperçu web de Snack : utiliser useConfirmation)'],
];

function fichiers(dossier) {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return nom === '__tests__' ? [] : fichiers(chemin);
    return /\.tsx?$/.test(nom) ? [chemin] : [];
  });
}

// Modules interdits : cherchés dans la ligne d'origine (les noms sont entre guillemets).
const MODULES_INTERDITS = [
  [/(from|require\(|import)\s*['"]react-native-svg['"]/, 'react-native-svg (plante dans Snack sur iPhone : dessiner avec des View)'],
  [/(from|require\(|import)\s*['"]react-native-reanimated['"]/, 'react-native-reanimated (utiliser Animated de React Native)'],
];

// Chaque module importé doit être déclaré dans package.json : Snack ne connaît que ceux-là
// (plus ceux qu'il fournit lui-même). Un module seulement présent « par ricochet » plante sur iPhone.
const pkg = JSON.parse(readFileSync(join(racine, 'package.json'), 'utf8'));
const declares = new Set([...Object.keys(pkg.dependencies), 'react', 'react-native', 'expo']);
const nomPaquet = (chemin) => (chemin.startsWith('@') ? chemin.split('/').slice(0, 2).join('/') : chemin.split('/')[0]);

const erreurs = [];
const sources = fichiers(join(racine, 'src'));
for (const fichier of sources) {
  const nom = relative(racine, fichier);
  const lignes = readFileSync(fichier, 'utf8').split('\n');
  lignes.forEach((ligne, i) => {
    const code = ligne.replace(/\/\/.*$/, '').replace(/'[^']*'|"[^"]*"|`[^`]*`/g, "''");
    if (/^\s*\*|^\s*\/\*/.test(code)) return; // commentaires de documentation
    for (const m of ligne.matchAll(/(?:from|require\(|import)\s*['"]([^'"./][^'"]*)['"]/g)) {
      const paquet = nomPaquet(m[1]);
      if (!declares.has(paquet)) erreurs.push(`${nom}:${i + 1} module « ${paquet} » absent de package.json (Snack ne le trouvera pas)`);
    }
    for (const [motif, quoi] of MODULES_INTERDITS) {
      if (motif.test(ligne)) erreurs.push(`${nom}:${i + 1} ${quoi} → ${ligne.trim()}`);
    }
    for (const [motif, quoi] of INTERDITS) {
      if (motif.test(code)) erreurs.push(`${nom}:${i + 1} ${quoi} → ${ligne.trim()}`);
    }
  });
  try {
    babel.transformSync(lignes.join('\n'), {
      filename: nom.replace(/^src\//, ''),
      presets: ['@react-native/babel-preset'],
      babelrc: false,
      configFile: false,
    });
  } catch (e) {
    erreurs.push(`${nom} : refusé par le transformateur de Snack → ${e.message.split('\n')[0]}`);
  }
}

if (erreurs.length) {
  console.error('❌ Code incompatible avec Expo Snack :');
  for (const e of erreurs) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`✅ Compatible Snack : ${sources.length} fichiers vérifiés.`);
