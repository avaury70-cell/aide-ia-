# Temps Gagné

Application iPhone de contrôle parental : les jeux de l'enfant sont en pause, il gagne du temps d'écran
en faisant des exercices du programme scolaire.

## Essayer l'app sur ton iPhone depuis Windows (mode démo)

Il n'y a besoin ni de Mac ni de compte développeur Apple pour cette partie.

1. Sur l'iPhone : installe **Expo Go** depuis l'App Store.
2. Sur le PC Windows : installe **Node.js** (version « LTS ») depuis nodejs.org, et **Git** depuis git-scm.com.
3. Ouvre « Invite de commandes » (touche Windows, tape `cmd`) et tape ces commandes, une par une :

   ```bash
   git clone -b claude/elegant-fermi-aqfn1b https://github.com/avaury70-cell/aide-ia-.git
   ```

   ```bash
   cd aide-ia-\TempsGagneExpo
   ```

   ```bash
   npm install
   ```

   ```bash
   npx expo start --tunnel
   ```

4. Un QR code s'affiche. Scanne-le avec l'appareil photo de l'iPhone : l'app s'ouvre dans Expo Go.

Dans Expo Go, l'app tourne en **mode démo** : tout l'écran fonctionne (choix du mode, profil, code parent,
nom de la marmotte, espace parent), mais la vraie mise en pause des apps est simulée, car Apple ne
permet Screen Time que dans une vraie app installée.

## Avoir la vraie pause des apps (Screen Time)

1. Créer un compte **Apple Developer** (99 €/an) et noter le **Team ID**, puis le mettre dans `app.json`
   à la place de `A_REMPLIR`.
2. Demander à Apple l'autorisation **Family Controls (Distribution)** sur
   developer.apple.com/contact/request/family-controls-distribution, une demande pour chacun de ces
   identifiants : `fr.tempsgagne.app`, `fr.tempsgagne.app.ActivityMonitor`, `fr.tempsgagne.app.ShieldAction`,
   `fr.tempsgagne.app.ShieldConfiguration`. La réponse d'Apple peut prendre plusieurs semaines.
3. Une fois l'accord reçu, construire l'app dans le cloud avec **EAS Build** (`npx eas build -p ios`),
   sans Mac.

## Pour les développeurs

- `npm test` : tests — `npm run typecheck` : typage — `npm run verifier` : règles de confidentialité.
- `node scripts/lien-snack.mjs` : lien pour tester dans Snack + Expo Go sans rien installer (après avoir poussé).
- Décisions et cahier des charges : `CLAUDE.md`.
