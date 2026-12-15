# Temps Gagné — cahier des charges et décisions

Application iPhone de contrôle parental pour les familles françaises : les jeux et réseaux de l'enfant
sont mis en pause, et l'enfant gagne des minutes d'écran en réussissant des exercices calés sur les
programmes de l'Éducation nationale. Toute l'interface est en français.

## Règles absolues (non négociables)

- Aucune photo, caméra ni vidéo. Jamais de `NSCameraUsageDescription` ni `NSPhotoLibraryUsageDescription`.
- Aucun micro ni reconnaissance vocale. Pas de `NSMicrophoneUsageDescription` ni `NSSpeechRecognitionUsageDescription`.
- Pas de sport ni d'exercice physique dans les défis.
- Tout se fait au toucher. Seul son autorisé : la dictée (l'app lit les mots), avec un bouton pour l'activer.
- Pas de publicité, pas de traceur, pas de SDK d'analyse tiers.
- Données sur l'enfant : **prénom, âge et, si le parent l'active, sa position** (décision du 15/12/2026). Rien d'autre.
- Les tâches de la maison sont validées en personne par le parent (pas de photo).
- `Scripts/verifier-confidentialite.sh` vérifie ces règles à chaque envoi (CI).

## Décisions prises

| Sujet | Décision |
|---|---|
| Emplacement | Sous-dossier `TempsGagne/` du dépôt `aide-ia-` |
| Compilation | GitHub Actions (`.github/workflows/temps-gagne.yml`) : tests Linux + build iOS sur macOS |
| Projet Xcode | Décrit par `project.yml` (XcodeGen) ; le `.xcodeproj` généré est versionné |
| Identifiants | `fr.tempsgagne.app`, `group.fr.tempsgagne.shared`, `iCloud.fr.tempsgagne` ; Team ID à remplir |
| Temps par défaut par âge | C'est le **plafond** de minutes gagnables par jour (30 / 60 / 90 / 120 min) |
| Nom de la marmotte | Le nom choisi par l'enfant remplace partout le nom par défaut (y compris « Compte avec Momo ») ; balises `{marmotte}`, `{de marmotte}`, `{que marmotte}` (`Gabarit`) |
| Mascottes | Dessins provisoires SwiftUI en attendant les SVG de `design/` |
| Localisation | Niveau « dernière position » : carte avec la dernière position + zones (arrivée école, départ maison). Désactivé par défaut ; champs CloudKit chiffrés ; seule la dernière position est gardée, historique effacé après 24 h ; l'enfant voit « Tes parents voient où tu es ». Étape 6. |
| Persistance | Petits fichiers JSON dans l'App Group (extensions à mémoire limitée) ; CloudKit via `CKSyncEngine` + `CKShare` (zone « Famille ») |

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

```
TempsGagne/
├── project.yml                 XcodeGen
├── App/                        app SwiftUI (MVVM)
├── Extensions/Monitor          DeviceActivityMonitor
├── Extensions/ShieldConfig     écran de pause (Lenti)
├── Extensions/ShieldAction     bouton « Gagner du temps »
├── Packages/TempsGagneKit
│   ├── TGCore                  logique pure, testable sur Linux
│   ├── TGDesign                charte SwiftUI, polices, mascottes
│   └── TGScreenTime            autorisation, pause, protections (iOS)
└── Scripts/                    vérifications
```

Modules à venir : `TGContent` (exercices JSON), `TGSync` (CloudKit).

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

- Police Quicksand 500/600/700 (embarquée). Fond `#EEE8FF`, encre `#2A2145`, texte secondaire `#5E5480`,
  violet `#6A47F5` (pressé `#4C2FD1`), pêche `#FFD7C2`, menthe `#C9F0DE`, soleil `#FFE69A`.
- « Pâte à modeler » : ombres 8/8/16 `#D2C8EE` et -8/-8/16 `#FFFFFF`, rayons 22–36, boutons ≥ 60 pt chez les petits.
- Tranches : cabane `#FFE0B8`, île `#CDEBFF`, soleil `#FFE6B0`, discussion `#241B45 → #1A1433`, accent `#8B6BFF → #FF8FB8`.
- Parent : fond `#F6F3FF`, cartes blanches.
- Abonnement : orange `#FF5A1F` (ombre `#E8430A`), jaune `#FFB21E`, bleu nuit `#1E2A4A`, fond blanc, vagues, Baloo 2 (500–800).
- Accessibilité : Dynamic Type, VoiceOver sur tous les boutons, contraste AA (testé dans `CharteTests`).

## Abonnement

14 jours d'essai, 3,99 €/mois ou 29,99 €/an (−37 %). Tous les enfants inclus. StoreKit 2, restauration, gestion dans les réglages.

## Étapes

1. ✅ Projet, cibles, App Group, charte, mascottes provisoires.
2. Choix du mode, autorisation Family Controls, choix des apps, pause.
3. Moteur des minutes : gagner, dépenser, plafond, horaires, mode nuit.
4. Moteur d'exercices + JSON, interface de l'île (6–8 ans).
5. Les 3 autres interfaces.
6. Espace parent, CloudKit, notifications, alertes, localisation.
7. Tâches maison validées en personne.
8. StoreKit 2, essai, paywall.
9. Tests, accessibilité, textes App Store, étiquette de confidentialité.

À la fin de chaque étape : ça compile (CI), les tests passent, résumé de ce qui marche et de ce qui reste.

## Commandes utiles

- Tests de logique : `swift test --package-path TempsGagne/Packages/TempsGagneKit`
- Règles : `TempsGagne/Scripts/verifier-confidentialite.sh`
- Régénérer le projet après modification de `project.yml` : `cd TempsGagne && xcodegen generate`
