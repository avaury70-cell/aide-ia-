# Temps Gagné (Expo) — cahier des charges et décisions

Application iPhone de contrôle parental pour les familles françaises : les jeux et réseaux de l'enfant
sont mis en pause, et l'enfant gagne des minutes d'écran en réussissant des exercices calés sur les
programmes de l'Éducation nationale. Toute l'interface est en français.

**Ce dossier est la version active du projet** (Expo / React Native, choisie le 15/12/2026 parce que le
porteur du projet travaille sous Windows, sans Mac). Le dossier `../TempsGagne/` (SwiftUI) est conservé
pour mémoire et n'est plus développé.

Lire aussi `AGENTS.md` (règles Expo : Expo Router dans `src/app`, `npx expo install`, ne jamais modifier
`ios/` ou `android/` à la main).

## Règles absolues (non négociables)

- Aucune photo, caméra ni vidéo. Jamais de `NSCameraUsageDescription` ni `NSPhotoLibraryUsageDescription`.
- Aucun micro ni reconnaissance vocale. Pas de `NSMicrophoneUsageDescription` ni `NSSpeechRecognitionUsageDescription`.
- Pas de sport ni d'exercice physique dans les défis.
- Tout se fait au toucher. Seul son autorisé : la dictée (l'app lit les mots), avec un bouton pour l'activer.
  `expo-speech` n'est autorisé que dans un fichier dont le chemin contient « dictee ».
- Pas de publicité, pas de traceur, pas de SDK d'analyse tiers.
- Données sur l'enfant : **prénom, âge et, si le parent l'active, sa position** (décision du 15/12/2026). Rien d'autre.
- Les tâches de la maison sont validées en personne par le parent (pas de photo).
- `npm run verifier` (`scripts/verifier-confidentialite.mjs`) vérifie ces règles à chaque envoi (CI).

## TypeScript simple, compatible Expo Snack (règle du 15/12/2026)

L'app se teste dans Expo Snack (le porteur du projet n'installe rien sur son PC). Donc :
- pas de types de nombres précis (`1 | 2 | 3`) → `number` + commentaire + fonction de vérification
  (ex. `estCycleValide`, `estAgeValide` dans `src/core/trancheAge.ts`) ;
- pas de `as const`, `satisfies`, `enum` / `const enum`, `readonly`, `override`, `accessor`, décorateurs ;
- les types qui listent des textes (`'parent' | 'enfant'`) sont permis ;
- pas de `react-native-reanimated` (animations avec `Animated` de React Native) ;
- pas de `react-native-svg` : dans Snack sur iPhone, son paquet embarque une copie de React Native et plante
  (« PlatformConstants could not be found ») ; les mascottes sont dessinées avec des `View` ;
- pas de `Alert.alert` (rien ne s'affiche dans l'aperçu web) : utiliser `useConfirmation` (`src/ui/Confirmation.tsx`) ;
- chaque module importé doit être déclaré dans `package.json` (sinon Snack ne le trouve pas sur iPhone) ;
- `npm run verifier:snack` contrôle tout ça (CI), y compris le passage dans le transformateur de Snack ;
- `npm run verifier:paquets-snack` télécharge le paquet iPhone que Snack prépare pour chaque dépendance et refuse
  ceux qui embarquent une copie de React Native (ils plantent dans Expo Go alors que l'aperçu web marche) ;
- `node scripts/lien-snack.mjs` fabrique le lien Snack (après avoir poussé sur GitHub).

## Décisions prises

| Sujet | Décision |
|---|---|
| Technologie | Expo SDK 58, React Native, TypeScript strict, Expo Router (`src/app`) |
| Emplacement | Sous-dossier `TempsGagneExpo/` du dépôt `aide-ia-` |
| Vérification | GitHub Actions (`.github/workflows/temps-gagne-expo.yml`) : confidentialité, typage, tests, bundle iOS |
| Screen Time | Bibliothèque `react-native-device-activity` (FamilyControls, ManagedSettings, DeviceActivity + 3 extensions dans `targets/`) |
| Mode démo | Dans Expo Go (pas de module natif), la pause et le choix des apps sont simulés ; tout le reste fonctionne |
| Identifiants | `fr.tempsgagne.app`, `group.fr.tempsgagne.shared` ; Team ID Apple à remplir dans `app.json` (`A_REMPLIR`) |
| Temps par défaut par âge | C'est le **plafond** de minutes gagnables par jour (30 / 60 / 90 / 120 min) |
| Nom de la marmotte | Le nom choisi par l'enfant remplace partout le nom par défaut (y compris « Compte avec Momo ») ; balises `{marmotte}`, `{de marmotte}`, `{que marmotte}` (`src/core/gabarit.ts`) |
| Mascottes | Dessins provisoires en formes React Native (`src/ui/Mascottes.tsx`) en attendant ceux de `design/` (à importer en images PNG) |
| Code parent | Salé + étiré (SHA-256 × 2000, en TypeScript pur), stocké dans `expo-secure-store` ; blocage progressif après 5 erreurs |
| Persistance | `AsyncStorage` (configuration, journal, sélection) ; synchronisation parent ↔ enfant à décider à l'étape 6 (CloudKit n'est pas directement accessible depuis Expo) |
| Localisation | Niveau « dernière position » : carte avec la dernière position + zones (arrivée école, départ maison). Désactivé par défaut ; données chiffrées ; seule la dernière position est gardée, historique effacé après 24 h ; l'enfant voit « Tes parents voient où tu es ». Étape 6. |

## Contraintes Screen Time avec Expo

- `react-native-device-activity` ne fonctionne **ni dans Expo Go ni sur simulateur** : il faut un « development build ».
- D'après la documentation de la bibliothèque : tant qu'Apple n'a pas accordé l'entitlement **Family Controls
  (Distribution)** pour les 4 identifiants (`fr.tempsgagne.app`, `.ActivityMonitor`, `.ShieldAction`,
  `.ShieldConfiguration`), on ne peut construire qu'en local avec Xcode (Mac). Avec l'accord, EAS Build
  (cloud, sans Mac) fonctionne.
- La bibliothèque n'expose pas `denyAppRemoval` ni `requireAutomaticDateAndTime` : il faudra un petit module natif.
- Maximum 20 surveillances DeviceActivity simultanées (limite de la bibliothèque).

## Screen Time : ce que dit la documentation Apple (vérifié le 15/12/2026)

Source : pages JSON de developer.apple.com (`/tutorials/data/documentation/...json`).

- `requestAuthorization(for: .child)` : « A parent or guardian must authenticate a child's account ».
  Le compte enfant doit être connecté sur l'appareil. Âge maximum : non précisé.
- `.individual` : le système lève les restrictions, l'utilisateur peut supprimer l'app. On n'utilise donc que `.child`.
- Protection contre la suppression de notre app ou le retrait de l'autorisation en mode enfant : **non écrite**
  dans la doc ; à vérifier sur un vrai iPhone.
- L'état peut changer hors de l'app (« a child graduating to an adult account, or a parent changing the status
  in Settings ») : observé via `AuthorizationCenter.$authorizationStatus` → journal `autorisationPerdue`.
- `application.denyAppRemoval` et `denyAppInstallation` (iOS 15+) : empêchent de supprimer / installer des apps.
- `dateAndTime.requireAutomaticDateAndTime` (iOS 15+) : empêche de changer la date et l'heure.
- `ShieldActionResponse.openParentalControlsApp` : ouvre notre app depuis l'écran de pause (disponibilité à confirmer
  dans le SDK ; sinon notification).
- `FamilyActivityPicker` sur l'iPhone du parent : affiche les apps des iPhones enfants autorisés. Utiliser ces jetons
  sur l'iPhone de l'enfant n'est pas documenté → choix des apps fait sur l'iPhone de l'enfant (code parent).
- DeviceActivity : `intervalDidStart/End` seulement quand l'appareil est utilisé ; limites (durée, nombre) non écrites.
- Entitlement de distribution : demande sur developer.apple.com/contact/request/family-controls-distribution,
  **une demande par cible** (app + chacune des 3 extensions).
- Loi française de 2026 sur les réseaux sociaux avant 15 ans : formulation à valider avec le porteur du projet.

## Architecture

- `src/core/` : logique pure, testée (tranches, mascottes, nom de la marmotte + filtre, code parent, SHA-256,
  profil, étapes de configuration, journal, sélection, charte + contraste AA).
- `src/screentime/` : façade sur `react-native-device-activity` (chargée seulement si le module natif existe).
- `src/etat/` : état de l'app (`EtatApp.tsx`, contexte React) et stockage.
- `src/ui/` : charte (thème, pâte à modeler, boutons, mascottes animées, clavier du code).
- `src/ecrans/` : écrans ; `src/app/` : routes Expo Router.
- `targets/` : extensions iOS (moniteur, écran de pause, action de l'écran de pause).

## Les 4 tranches d'âge

| Âge | Classes | Interface | Plafond par défaut | Marmotte |
|---|---|---|---|---|
| 3–5 | PS, MS, GS (cycle 1) | La cabane : maison en coupe, une pièce par mascotte, presque pas de texte | 30 min | Pompon |
| 6–8 | CP, CE1, CE2 (cycle 2) | L'île : une île par mascotte, un chemin, « prochaine étape » visible | 1 h | Nino |
| 9–11 | CM1, CM2, 6e (cycle 3) | Le soleil : une jauge à remplir, les défis autour | 1 h 30 | Chrono |
| 12–14 | 5e, 4e, 3e (cycle 4) | La discussion : tchat écrit avec la bande, réponses par boutons, fond sombre | 2 h | Zeph |

À l'anniversaire, l'app propose au parent de passer à l'interface suivante ; rien ne change sans son accord.

## La bande

- La marmotte : guide du chemin du jour (poses chrono, bravo, dodo). L'enfant la baptise (12 lettres max,
  4 idées par âge, nom validé par le parent, filtre des mots inappropriés ; les 3–5 ans choisissent sans clavier).
- Pixel, le robot-sablier : défis et quiz.
- Tic, le hérisson : tâches de la maison.
- Lumi, la luciole : profil et badges ; sa lumière grandit avec la progression.
- Lenti, le paresseux : pause et mode nuit.

Animations : respiration au repos, saut au « bravo » (désactivées si « Réduire les animations »).

## Exercices

JSON par niveau (`content/cycle1.json`…) : niveau, matière, domaine du programme, difficulté, minutes gagnées.
Difficulté : monte après 3 réussites, baisse après 2 échecs. Au moins 30 exercices par tranche, marqués
« à relire par un enseignant ».

- 3–5 ans (images, 3 choix max, aucune erreur punie) : trier les couleurs, jeu des ombres, paires d'images, compter jusqu'à 10 avec la marmotte, histoire en images.
- 6–8 ans : phrase mystère, dictée (l'app lit), marché aux fruits, memory des compléments à 10, chasse aux lettres.
- 9–11 ans : quiz chrono (tables), mot mystère, fractions-pizza, conjugaison avec Lumi, 10 pages de lecture (validées par le parent).
- 12–14 ans : vrai ou fake ?, énigmes de maths, budget de poche, le bon mot, le bon argument, projet perso (validé par le parent).

## Charte

- Police Quicksand 500/600/700 (`@expo-google-fonts/quicksand`). Fond `#EEE8FF`, encre `#2A2145`, texte secondaire `#5E5480`,
  violet `#6A47F5` (pressé `#4C2FD1`), pêche `#FFD7C2`, menthe `#C9F0DE`, soleil `#FFE69A`.
- « Pâte à modeler » : ombres 8/8/16 `#D2C8EE` et -8/-8/16 `#FFFFFF`, rayons 22–36, boutons ≥ 60 pt chez les petits.
- Tranches : cabane `#FFE0B8`, île `#CDEBFF`, soleil `#FFE6B0`, discussion `#241B45 → #1A1433`, accent `#8B6BFF → #FF8FB8`.
- Parent : fond `#F6F3FF`, cartes blanches.
- Abonnement : orange `#FF5A1F` (ombre `#E8430A`), jaune `#FFB21E`, bleu nuit `#1E2A4A`, fond blanc, vagues, Baloo 2 (500–800).
- Accessibilité : Dynamic Type, VoiceOver sur tous les boutons, contraste AA (testé dans `src/core/__tests__`).

## Abonnement

14 jours d'essai, 3,99 €/mois ou 29,99 €/an (−37 %). Tous les enfants inclus. StoreKit (via un module à choisir à l’étape 8), restauration, gestion dans les réglages.

## Étapes

1. ✅ Projet, charte, mascottes provisoires (refait en Expo).
2. ✅ Choix du mode, autorisation Family Controls, choix des apps, pause (refait en Expo ; à tester sur iPhone avec un development build).
3. Moteur des minutes : gagner, dépenser, plafond, horaires, mode nuit.
4. Moteur d'exercices + JSON, interface de l'île (6–8 ans).
5. Les 3 autres interfaces.
6. Espace parent, synchronisation, notifications, alertes, localisation.
7. Tâches maison validées en personne.
8. Abonnement, essai, paywall.
9. Tests, accessibilité, textes App Store, étiquette de confidentialité.

À la fin de chaque étape : ça compile (CI), les tests passent, résumé de ce qui marche et de ce qui reste.

## Commandes utiles (dans `TempsGagneExpo/`)

- Installer : `npm install`
- Lancer (Expo Go) : `npx expo start` (ou `npm run start:tunnel` si le téléphone n'est pas sur le même Wi-Fi)
- Tests : `npm test` — Typage : `npm run typecheck` — Règles : `npm run verifier` — Snack : `npm run verifier:snack`
- Ajouter un paquet : `npx expo install <paquet>`
