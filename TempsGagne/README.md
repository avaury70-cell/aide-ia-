# Temps Gagné

Application iPhone de contrôle parental : les jeux et réseaux de l'enfant sont mis en pause, et l'enfant
gagne des minutes d'écran en réussissant des exercices calés sur les programmes de l'Éducation nationale.

Cahier des charges complet et décisions : [CLAUDE.md](CLAUDE.md).

## Ouvrir le projet sur un Mac

1. Installer Xcode 16 ou plus récent.
2. Ouvrir `TempsGagne/TempsGagne.xcodeproj`.
3. Dans chaque cible (app et 3 extensions), onglet *Signing & Capabilities*, choisir son équipe Apple
   (ou remplir `DEVELOPMENT_TEAM` dans `project.yml` puis lancer `xcodegen generate`).
4. Lancer sur un **vrai iPhone** pour tout ce qui touche à Screen Time (le simulateur ne met pas d'apps en pause).

## Structure

| Dossier | Rôle |
|---|---|
| `App/` | L'application SwiftUI |
| `Extensions/Monitor` | Suivi des horaires et des minutes (DeviceActivityMonitor) |
| `Extensions/ShieldConfig` | Écran de pause aux couleurs de l'app, avec Lenti |
| `Extensions/ShieldAction` | Bouton « Gagner du temps » de l'écran de pause |
| `Packages/TempsGagneKit` | `TGCore` (logique, testable partout) et `TGDesign` (charte, polices, mascottes) |
| `Scripts/` | Vérification des règles de confidentialité |

## Vérifications automatiques

À chaque envoi sur GitHub, le workflow *Temps Gagné (iOS)* :
- vérifie les règles absolues (ni caméra, ni micro, ni traceur…) ;
- lance les tests de logique (Linux et macOS) ;
- compile l'app et ses 3 extensions pour le simulateur iOS.

## Polices

Quicksand et Baloo 2, sous licence SIL Open Font License (`Packages/TempsGagneKit/Sources/TGDesign/Resources/Fonts`).
