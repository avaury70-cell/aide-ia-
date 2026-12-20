# Temps Gagné (Expo) — cahier des charges et décisions

Application iPhone de **contrôle parental** pour les familles françaises (décision du 17/12/2026 : « une véritable
app de contrôle parental, pas seulement une app qui donne du temps d'écran ») : temps d'écran maximum, blocage
total de l'iPhone, nuit, école, pause des yeux, filtre des sites pour adultes, position et trajets, résultats
scolaires de l'enfant. **En option** (choix du parent, désactivée par défaut), l'enfant gagne ses minutes d'écran
en réussissant des exercices calés sur les programmes de l'Éducation nationale. Toute l'interface est en français.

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
- Données sur l'enfant : **prénom, âge, ses résultats aux jeux et, si le parent l'active, sa position et ses trajets des dernières 24 h** (décisions du 15 et du 17/12/2026). Rien d'autre.
- Appels, SMS, iMessage, détail des apps ouvertes : **impossibles à lire sur iPhone** (Apple l'interdit à toute app). Demandé le 17/12/2026 ; l'app l'explique au parent et le guide vers le Temps d'écran d'Apple (Partage familial : activité par app, limites de communication, sécurité des communications, demander l'achat), Réglages › « Appels, SMS et apps ».
- Les tâches de la maison sont validées en personne par le parent (pas de photo).
- `npm run verifier` (`scripts/verifier-confidentialite.mjs`) vérifie ces règles à chaque envoi (CI).

## TypeScript simple, compatible Expo Snack (règle du 15/12/2026)

L'app se teste dans Expo Snack (le porteur du projet n'installe rien sur son PC). Donc :
- pas de types de nombres précis (`1 | 2 | 3`) → `number` + commentaire + fonction de vérification
  (ex. `estCycleValide`, `estAgeValide` dans `src/core/trancheAge.ts`) ;
- pas de `as const`, `satisfies`, `enum` / `const enum`, `readonly`, `override`, `accessor`, décorateurs ;
- pas de types calculés : `keyof`, `X['champ']`, `X[0]`, `Parameters<…>`, `ReturnType<…>`, `ComponentProps<…>`
  (le parseur de Snack sur iPhone a planté sur `Parameters<typeof Icone>[0]['nom']`) → écrire le type à la main ;
- les types qui listent des textes (`'parent' | 'enfant'`) sont permis ;
- pas de `react-native-reanimated` (animations avec `Animated` de React Native) ;
- pas de `react-native-svg` : dans Snack sur iPhone, son paquet embarque une copie de React Native et plante
  (« PlatformConstants could not be found ») ; les mascottes sont des images PNG (`Image` de React Native) ;
- contextes React créés avec `contexteDurable` (`src/ui/contexteDurable.ts`), jamais `createContext` directement : une mise à jour du code dans Snack réexécutait le fichier et cassait le lien avec le fournisseur (« useEtat doit être utilisé dans <FournisseurEtat> », 18/12/2026) ;
- `npm run snack` envoie la **version exacte installée** de chaque paquet (18/12/2026) : avec « ~58.1.11 », Snack prenait une version sortie le jour même, pas encore préparée chez lui (« pending ») → « Unable to fetch module expo-notifications » sur iPhone ;
- `expo-secure-store` chargé avec `require` dans un `try` (`src/etat/stockage.ts`) : dans Snack sur iPhone, son téléchargement échouait parfois (« Unable to fetch module expo-secure-store », 18/12/2026) et toute l'app plantait ; sans lui, stockage ordinaire (Snack seulement : une vraie app l'a toujours) ;
- pas de `Alert.alert` (rien ne s'affiche dans l'aperçu web) : utiliser `useConfirmation` (`src/ui/Confirmation.tsx`) ;
- chaque module importé doit être déclaré dans `package.json` (sinon Snack ne le trouve pas sur iPhone) ;
- `npm run verifier:snack` contrôle tout ça (CI), y compris le passage dans le transformateur de Snack ;
- `npm run verifier:paquets-snack` télécharge le paquet iPhone que Snack prépare pour chaque dépendance et refuse
  ceux qui embarquent une copie de React Native (ils plantent dans Expo Go alors que l'aperçu web marche) ;
- `npm run snack` (`scripts/enregistrer-snack.mjs`, fichiers suivis par git **et** nouveaux fichiers non ignorés, images comprises) enregistre le projet dans Snack et donne un **lien court** :
  c'est le lien à donner. L'ancien `node scripts/lien-snack.mjs` fait un lien avec une adresse par fichier, devenu
  trop long (« HTTP ERROR 431 » dans le navigateur) ; il ne sert plus qu'aux tests automatiques.

## Priorité : protéger l'enfant (consigne du 15/12/2026)

« Le plus important est le temps d'écran et sa gestion, pas le rajout : le but est de protéger son enfant. »
Les protections passent donc avant le temps gagné, et le temps gagné ne les contourne jamais
(`src/core/protection.ts`, testé dans `src/core/__tests__/protection.test.ts`) :
- temps d'écran **maximum par jour** (lundi–vendredi, et une autre limite possible le week-end) ; le temps gagné ne le dépasse jamais ;
- **pause obligatoire** (active par défaut : 10 min après 30 min d'écran d'affilée ; arrêter puis rouvrir ne remet pas le compteur à zéro tant que la pause n'a pas été faite) ;
- **mode nuit** (actif par défaut) et **heures d'école** (désactivées par défaut, jours au choix) : apps et jeux en pause ;
- **blocage immédiat** par le parent (1 h ou jusqu'au lever), « Arrêter le temps maintenant », et la **roue du temps**
  (`RoueTemps`, sur les deux iPhones, refaite le 17/12/2026) : « Donner » ou « Retirer », durée choisie **minute par minute**
  sur des roues heures / minutes (`src/ui/RoueDuree.tsx`), puis bouton **« Valider : donner X »** pour confirmer (rien ne
  change avant). Jamais au-delà du maximum du jour (pour donner plus, le parent augmente le maximum), jamais sous le temps
  déjà utilisé. Section « Historique du temps » : chaque + / − avec sa cause (`mouvementsDeTemps`, champ `minutes` du journal) ;
- maximums par jour réglés eux aussi minute par minute (`ChoixDuree` : « Modifier », roue, « Valider ») ;
- **alerte « Plus que 5 minutes »** : notification locale programmée sur l'iPhone de l'enfant (`src/etat/alertes.ts`) ;
- espace parent : premier onglet « Écran » (temps du jour, état, gestes du parent, graphique des 7 derniers jours,
  résumé des protections) ; Réglages commencent par « Temps d'écran » et « Pause obligatoire ».
- Mode démo (Expo Go) : tout cela n'agit que tant que l'app est ouverte. Le vrai blocage des apps (fin du temps,
  nuit, école, pause obligatoire, appli fermée) demande le development build (DeviceActivity).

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
| Mascottes (17/12/2026) | Images 3D **Fluent Emoji** de Microsoft (licence MIT, `src/images/LICENCE-fluent-emoji.txt`), PNG locales. **L'animal change avec l'âge** (demande du porteur du projet : « adaptées à l'âge ») : `ESPECES` dans `src/core/mascotte.ts`, images dans `src/images/mascottes/<tranche>/` (guide, quiz, taches, profil, pause). 3–5 ans (peluches) : ourson, poussin, lapin, licorne, koala ; 6–8 ans : renard, pingouin, hérisson, coccinelle, paresseux ; 9–11 ans : lion, robot, pieuvre, chouette, panda ; 12–14 ans : loup, alien pixel, raton laveur, papillon, chat. Les noms restent (nom choisi par l'enfant, Pixel, Tic, Lumi, Lenti). `MascotteVue` prend l'âge de sa prop `tranche`, sinon de l'écran (`TrancheContexte`), sinon de l'enfant (`TrancheDesMascottes` : profil de l'iPhone, ou enfant vu à distance). Accessoires selon la pose (chrono, fête, dodo). `npm run snack` envoie d'abord les images au stockage d'images de Snack (`exp.host/--/api/v2/snack/uploadAsset`, comme l'outil officiel) : une adresse GitHub ne marche pas, Snack lit alors l'image comme du code. |
| Choix de l'âge (17/12/2026) | Menu déroulant (`src/ecrans/configuration/ChoixAge.tsx`) : un champ « 7 ans · souvent en CE1 ▾ » ; la liste s'ouvre en dessous, rangée par tranche (mascotte, interface, temps par jour), chaque âge avec sa classe habituelle. Aucun âge choisi d'avance : « Continuer » le demande. |
| Récompenses (17/12/2026) | **Rangs par matière** (`src/core/rangs.ts`) : Apprenti (bronze, 5 bonnes réponses), Explorateur (argent, 20), Champion (or, 50), Super-As (coupe, 100), Légende (diamant, 200) ; compteurs `parMatiere` dans les statistiques. **Maths Expert** (`src/core/mathsExpert.ts`, activité `c{cycle}-expert`) : 5 niveaux par âge, calculs tirés au hasard à chaque partie (programme du cycle, à relire par un enseignant), 4 bonnes sur 5 pour gagner la médaille du niveau et ouvrir le suivant (3–5 ans : finir suffit). Onglet Moi › « Mes médailles ». |
| Cartes de jeux et menus (17/12/2026) | D'après des captures du Game Center d'iOS envoyées par le porteur du projet (idée seulement, rien de repris), en gardant l'esprit enfant : `CarteJeu` (`src/ui/CarteJeu.tsx`) = grande carte en dégradé vif, bulle blanche avec la mascotte et l'emoji du jeu, titre blanc, pilule blanche « Jouer » / « + 10 min » ; utilisée pour les défis du jour et la carte « Mes tâches » de l'accueil. `LigneReglage` : icône blanche dans un carré arrondi en dégradé coloré (toujours la même couleur pour une même icône). Teintes : `TEINTES_CARTES` (`src/core/charte.ts`, contraste AA testé). |
| Île aux jeux et tâches (17/12/2026) | Refaites à la demande du porteur du projet (« l'île est mal faite »). **Île** (`src/ecrans/enfant/OngletIle.tsx`, refaite encore le 17/12/2026 d'après des captures de jeux « saga » envoyées par le porteur du projet, idée seulement, rien de repris) : une longue route qui serpente à travers des zones (plage, jungle, montagnes, ciel ; 10 étapes par zone, `src/core/chemin.ts`), avec des décors animés. Chaque étape = une partie (les jeux tournent) ; 1 à 3 étoiles gardées par étape (le meilleur score), route dorée là où l'enfant est passé, la carte montre 24 étapes devant l'enfant (demande du 17/12/2026), mascotte « À toi ! » sur l'étape actuelle. **Aucun blocage** : toute étape se joue ; chaque partie fait avancer le chemin. En haut : « Étape N · zone », étoiles, barre de la zone et bouton « Jouer : … ». Toucher une étape ouvre sa fiche en bas (jeu, record, « Jouer »/« Rejouer »). **Paysages en relief** (demande du 17/12/2026, d'après une capture de jeu mobile, idée seulement) : `src/ecrans/enfant/Paysages.tsx` : carrelage de losanges en relief, socles en bois sous les étapes, route avec épaisseur ; plage = mer à gauche (écume, vagues, reflets) et sable ; jungle = grands arbres, buissons, lianes, feuilles qui tombent ; montagnes = sommets enneigés, sapins, neige ; ciel = nuages en relief, étoiles. **Retouches du 17/12/2026** : mer plus étroite (27 % de la largeur), décors à la même échelle que les étapes ; **fondu** de 300 points entre deux zones (`Passage` : le paysage s'efface, les couleurs se mélangent, quelques décors annoncent la zone suivante) ; **nom du jeu écrit sous chaque étape** (plaque blanche, orange sur l'étape actuelle) car l'emoji seul ne suffisait pas aux enfants. Images 3D Fluent Emoji dans `src/images/decor/`. **Tâches** (`OngletTaches.tsx`) : barre « X sur Y faites », une carte en dégradé par tâche avec un gros bouton blanc « J'ai fini ! » ; en attente du parent : carte pointillée et sablier qui tourne ; validée : carte menthe et coche qui pulse. |
| Compte rendu du jour (17/12/2026) | Demandé par le porteur du projet : « une remontée au parent sur les erreurs de l'enfant, avec calme ». Onglet Résultats du parent (iPhone de l'enfant et à distance), `src/ecrans/parent/CompteRenduJour.tsx`, logique `src/core/compteRendu.ts` : aujourd'hui / hier, parties, bonnes réponses, minutes gagnées, une barre par matière, « ça va bien », « à revoir tranquillement », un conseil calme, et les questions ratées avec la bonne réponse (15 au plus). Seules les réponses aux jeux sont notées, partagées par la liaison (dans les statistiques). **Jour par jour sur une semaine (18/12/2026)** : « un historique de plus de 2 jours, chaque jour sur une semaine, les deux » : compte rendu gardé 7 jours (`comptesRendus`, `rangerCompteRendu`, `comptesRendusGardes` qui reprend les anciens `compteRendu` / `compteRenduAvant`) avec un sélecteur des 7 jours (`ChoixJour`, `src/ui/ChoixJour.tsx` ; `joursDeLaSemaine`), un point sous les jours où il s'est passé quelque chose ; historique du temps de l'onglet Écran trié jour par jour (voir « Première page du parent » ; 150 derniers événements partagés avec le parent). |
| Espace parent (17/12/2026) | Refait à la demande du porteur du projet (« plus ergonomique, plus joli, interactif », comme le côté enfant). Éléments communs `src/ui/Tuiles.tsx` : `Rebond` (s'enfonce et rebondit au toucher, petit retour haptique), `TuileAction` (gros bouton carré), `TuileMenu` (tuile en dégradé avec état Activé / Arrêté), `Grille`, `Feuille` (panneau qui monte du bas, en-tête coloré, croix). **Écran** : anneau du temps restant + pastille d'état, trois gros boutons « Donner du temps », « Retirer du temps », « Bloquer l'écran » (chacun ouvre un panneau : roue du temps avec Valider, ou 30 min / 1 h / jusqu'au lever) ; tuiles des protections (ouvrent le réglage) ; compte rendu du jour ; graphique de la semaine (barres qui poussent, toucher un jour affiche son temps) ; « Historique du temps » en frise (6 derniers, « Voir tout »). **Tâches** : en-tête orange avec Tic et la barre des validées, tâches à vérifier en premier en grand, liste compacte, « Ajouter » dans un panneau. **Position** : en-tête bleu avec onde et interrupteur. **Réglages** : « Protection de X : N protections actives sur 5 », puis des tuiles (Temps d'écran, Pause des yeux, Mode nuit, École, Apps en pause, Jeux ; Enfant, Liaison ou Famille, Cet iPhone), chacune ouvre son panneau. Sur iPhone, une fenêtre ne s'ouvre pas par-dessus un panneau : le panneau se ferme d'abord (`apresPanneau`). **iPhone du parent** : une carte en dégradé par enfant (mascotte de son âge, anneau, état, barre du temps, tâches à valider qui pulsent). |
| App vivante (17/12/2026) | `src/ui/Anime.tsx` (avec `Animated` de React Native) : `Flotte`, `Tourne`, `Balance`, `Pulse`, `Derive`, `Onde`, `Apparait`, `Confettis`, `Decor` (images 3D Fluent Emoji dans `src/images/decor/`). Bulles qui flottent dans l'en-tête violet, onglet qui rebondit quand on le touche, cartes qui apparaissent l'une après l'autre, mascottes qui flottent, confettis et étincelles qui tournent sur l'écran « Bravo ». Tout s'arrête si « Réduire les animations » est activé (`useReduireAnimations`). |
| Explications des jeux (17/12/2026) | Carte « Comment jouer » toujours visible au-dessus de chaque question (`src/ecrans/jeux/CommentJouer.tsx`) ; l'explication après la réponse reste jusqu'à « Suivant ». |
| Contrôle parental (17/12/2026) | **Temps à gagner = option** (`tempsAGagner` dans les réglages, désactivé par défaut) : sans elle, l'enfant a chaque jour le maximum fixé par le parent (`crediterTempsFixe`, `src/core/minutes.ts`) ; les jeux restent pour apprendre, sans « + X min » côté enfant. **Blocage total** : « Jusqu'à ce que je débloque » (`BLOCAGE_SANS_FIN`) ; tout blocage du parent bloque **toutes** les apps de l'iPhone de l'enfant (`enableBlockAllMode`, `ScreenTime.toutBloquer`, development build ; appels d'urgence possibles d'après Apple, à vérifier). **Sites pour adultes** bloqués par le filtre automatique d'Apple (`filtreWeb`, actif par défaut, development build). **Résultats** : 5e onglet du parent (`src/ecrans/parent/Resultats.tsx`, logique `src/core/resultats.ts`) : parties et réussite des 7 derniers jours, par matière, compte rendu du jour (déplacé de l'onglet Écran), dernières parties (`stats.parties`, 100 au plus, partagées par la liaison), médailles. |
| Temps d'écran en 2 étapes (17–18/12/2026) | Demandes : « un temps d'écran de base sans rien faire, le parent choisit le temps » puis « un nouvel utilisateur ne comprend pas comment l'app règle le temps : d'abord le temps de base sans que l'enfant joue, et en option du temps en plus grâce aux jeux ». ① **Temps de base** = `plafond` / `plafondWeekend` (réglages), donné chaque jour d'office (`crediterTempsFixe`). ② **En option** (`tempsAGagner`, désactivé par défaut) : jusqu'à `bonusJeux` minutes en plus (30 par défaut, 5 min à 2 h), gagnées avec les jeux et les tâches. Maximum du jour = base + bonus si l'option est activée (`maximumDuJour`, `src/core/minutes.ts` ; `calculerEcran` donne `base` et `plafond`). Écrans : **étape « Combien de temps d'écran par jour ? » dans l'installation** (après le code parent), carte « Son temps d'écran » en haut de l'onglet Écran (①, ② avec interrupteur), Réglages › « 1. Son temps d'écran » ; `ReglageTempsDeBase`, `ReglageBonusJeux` (`src/ecrans/parent/ReglagesEcran.tsx`). Accueil de l'enfant : « X d'écran offertes », « + X à gagner en plus ». |
| Options plus claires (18/12/2026) | Demande : « les options du contrôle parental ne sont pas clairement indiquées, ça doit être plus simple et clair ». **Réglages** : plus de grille de tuiles ; des listes rangées par questions : « 1. Combien de temps par jour ? » (maximum, temps offert), « 2. Quand tout s'arrête ? » (nuit, école, pause des yeux), « 3. Qu'est-ce qui est bloqué ? » (apps, sites pour adultes), « 4. Qu'est-ce que je peux voir ? » (position, résultats, appels/SMS), « En option : apprendre » (gagner du temps, jeux), « Compte ». Chaque ligne = `LigneOption` (`src/ui/PageVive.tsx`) : état écrit en clair (vert « Activé · … » / gris « Désactivé »), **interrupteur direct** quand l'option s'allume ou s'éteint (séparé de la zone qui ouvre le détail). **Écran** : les tuiles des protections (en double avec Réglages) sont remplacées par une seule ligne « Ses protections » qui mène aux Réglages ; « Bloquer l'écran » devient « Bloquer l'iPhone ». |
| Première page du parent (18/12/2026) | Demande : « le parent doit trouver rapidement les commandes principales : suivi du temps, temps d'écran et blocage des applications ; le reste est secondaire, le parent le découvrira au fur et à mesure ; le but est de convertir le client rapidement ». Onglet Écran, dans cet ordre : en-tête (temps restant, « Donner du temps », « Retirer du temps », « Bloquer l'iPhone ») ; **« Blocage des applications »** (« Apps bloquées » avec interrupteur direct sur l'iPhone de l'enfant, « Sites pour adultes ») ; « Son temps d'écran » (base, option) ; **« Suivi du temps »** : le graphique des 7 jours sert à choisir le jour, et l'historique de ce jour s'affiche dessous (tri jour par jour, `SuiviDuTemps` dans `TableauEcran.tsx`) ; en dernier « Autres protections » (nuit, école, pause des yeux → Réglages). Réglages : « 2. Qu'est-ce qui est bloqué ? » passe avant « 3. Quand tout s'arrête ? » ; « Apps en pause » devient « Apps bloquées ». |
| Fiche de l'enfant en plein écran (18/12/2026) | « J'ai juste fait un slide vers le bas et tout s'est retiré » : la fiche de l'enfant (`/enfant`) et l'espace parent (`/espace-parent`) s'ouvrent en plein écran (`fullScreenModal`, `gestureEnabled: false`, `src/app/_layout.tsx`) : faire défiler vers le bas ne les ferme plus ; on ferme avec la croix. |
| Tâches, bilan, visite (18/12/2026) | **Annuler « J'ai fini »** : tant que le parent n'a pas vérifié, l'enfant touche « Oups, pas encore fini » (`annulerTache`, `src/core/taches.ts`, journal `tacheAnnulee`) ; plus possible une fois validée. **Bilan de la semaine** (onglet Écran, entre « Son temps d'écran » et « Suivi du temps ») : `src/core/bilanSemaine.ts` (testé) et `src/ecrans/parent/BilanSemaine.tsx` : total et moyenne des 7 derniers jours, évolution par rapport aux 7 d'avant (historique gardé 14 jours), jours au maximum, blocages, tâches validées, réussite aux jeux, jour le plus chargé, temps donné / retiré. **Visite guidée interactive** (`src/ui/VisiteGuidee.tsx`, refaite le 20/12/2026 : « un meilleur tuto qui montre réellement les endroits, avec des changements de page ») : au premier passage dans l'espace parent, l'écran s'assombrit et seul l'élément expliqué reste éclairé (cadre jaune), une bulle explique (« N sur 13 », Retour, Suivant, Passer) ; la visite fait défiler la page jusqu'à l'élément et change d'onglet d'elle-même : temps restant, Donner / Retirer, Bloquer l'iPhone, Blocage des applications, Son temps d'écran, Bilan, Suivi, puis les onglets Tâches, Position, Résultats, Réglages. Éléments montrés : `<CibleVisite id>` (registre `FournisseurVisite` autour de la page ; `PageVive` annonce sa page qui défile ; onglets : champ `cible` de `BarreOnglets`) ; étapes : `etapesVisite` dans `EspaceParentEnfant.tsx`. Clé `tg.visite-parent-vue` ; Réglages › Compte › « Revoir la visite guidée ». |
| Code parent | Salé + étiré (SHA-256 × 2000, en TypeScript pur), stocké dans `expo-secure-store` ; blocage progressif après 5 erreurs |
| Persistance | `AsyncStorage` (configuration, journal, sélection) |
| Liaison parent ↔ enfant (17/12/2026) | **Supabase** (choisi par le porteur du projet), appelé avec un simple `fetch` (pas de SDK) : `src/etat/synchro/`. Chaque iPhone a un compte **anonyme** (aucun e-mail). Base : `supabase/installation.sql` (tables fermées, tout passe par des fonctions qui vérifient qui appelle ; testé sur PostgreSQL 16). Liaison par **code à 6 chiffres** (15 min, usage unique, 10 essais faux par heure au plus) ; un 2e parent rejoint avec un code « parent ». L'iPhone de l'enfant envoie son état toutes les 15 s (app ouverte) et reçoit les réglages (numéro de version : le parent gagne en cas de conflit) et les commandes (donner, retirer, arrêter, tâches), faites une seule fois. Adresse et clé publique dans `src/etat/synchro/config.ts` (vides = liaison pas configurée, l'app marche quand même). Guide : `supabase/LISEZMOI.md`. |
| Navigation | Espace enfant à 5 onglets en bas (Accueil, Temps avec le cercle, Tâches, Jeux = île aux jeux, Moi) ; espace parent sur l'iPhone de l'enfant à 5 onglets (Écran, Tâches, Position, Résultats, Réglages). **Les jeux passent en second** (demande du 17/12/2026 : « ça ne doit pas être l'option principale ») : l'accueil de l'enfant montre d'abord « Mes règles du jour » (maximum, pause des yeux, nuit, école), puis « Mes tâches », et en dernier « Apprendre en jouant » (un jeu du jour + « Tous les jeux ») ; textes de bienvenue et de configuration centrés sur le contrôle parental ; iPhone du parent à 3 onglets (Enfants, Ajouter, Plus), chaque enfant ouvre la même fiche à 5 onglets, à distance (`/enfant?id=…`, `PanneauParent` + `FournisseurProgressionDistante`) ; onglets faits main (`BarreOnglets` : barre blanche flottante aux coins arrondis, onglet actif en pilule violette avec icône pleine, les autres en icône contour grise ; refaite le 17/12/2026), pas de navigation à onglets d'Expo Router |
| Contenu | `src/contenu/cycle1.ts`…`cycle4.ts` : même forme que les JSON prévus, mais en TypeScript pour que Snack les charge sans réglage |
| Minutes | `src/core/minutes.ts` : gagnées jusqu'au plafond (réglable par le parent, 15 min à 4 h), utilisées par sessions (les apps s'ouvrent), remise à zéro chaque jour. En mode démo, la fin de session n'est contrôlée que si l'app est ouverte ; le vrai blocage à la fin du temps (DeviceActivity) est à faire avec le development build |
| Réglages des jeux (15/12/2026) | `src/core/reglagesJeux.ts` : pour chaque jeu, le parent choisit actif / caché et les minutes d'une partie réussie (par défaut 5 / 10 / 10 / 15 min selon le cycle, de 1 min à 1 h). Difficulté automatique ou imposée (facile, moyen, difficile). Récompense au prorata des bonnes réponses, ou « tout ou rien » avec un seuil (3, 4 ou 5 sur 5). Les 3–5 ans gagnent toujours tout. Le champ `minutes` de chaque exercice ne sert plus à la récompense. |
| Tâches personnalisées (15/12/2026) | Le parent ajoute (titre + image + minutes), supprime et change le temps des tâches (onglet Tâches, « Modifier »). La liste par défaut ne revient que si l'âge change. |
| Retour en arrière (15/12/2026) | Chaque écran a un retour : choix parent / enfant depuis la configuration (bienvenue), l'accueil parent (flèche en haut) et l'espace parent de l'enfant (bouton ⇄ en haut, ou Réglages › Cet iPhone) ; côté enfant, onglet Moi › « Pour les parents » : « Espace parent » et « Revenir au choix parent / enfant », **toujours derrière le code parent**. Revenir au choix **n'efface rien** (`revenirAuChoix`) : rechoisir « enfant » ramène directement à l'espace de l'enfant. Seul « Tout effacer sur cet iPhone » (Réglages › Cet iPhone) supprime tout ; les fenêtres ont un bouton Fermer. |
| Mode nuit | `src/core/horaires.ts` : par défaut 20 h 30 → 7 h, réglable par pas de 15 min ; tout reste en pause et les jeux dorment |
| Localisation | Niveau « dernière position » : carte avec la dernière position + zones (arrivée école, départ maison). Désactivé par défaut ; données chiffrées ; dernière position et trajets des dernières 24 h (24 points au plus, effacés après 24 h, dans le trousseau) ; l'enfant voit « Tes parents voient où tu es ». **Fait (15/12/2026)** : `expo-location`, mise à jour seulement après un déplacement de 200 m (pas de suivi permanent), stockée dans le trousseau, lisible dans l'espace parent de l'iPhone de l'enfant, bouton « Ouvrir dans Plans » (aucun service de carte tiers). **17/12/2026** : visible aussi sur l'iPhone du parent via la liaison Supabase (envoyée seulement si le parent l'a activée ; l'activer à distance fait demander l'accès sur l'iPhone de l'enfant à l'ouverture suivante). **Trajets (17/12/2026)** : onglet Position du parent, « Ses trajets (24 h) » (`src/ecrans/parent/Trajets.tsx`) : plan dessiné à la main (pas de service de carte), départ, maintenant, horaires, distance, liste des lieux (chacun s'ouvre dans Plans), partagés par la liaison. Reste : mises à jour app fermée (development build). Les zones (école, maison) restent à faire. |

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
- `src/etat/` : état de l'app (`EtatApp.tsx`), données de jeu (`Progression.tsx` : minutes, tâches, badges, horaires, position), stockage, localisation.
- `src/etat/synchro/` : liaison avec Supabase (`serveur.ts` : fetch ; `SynchroEnfant.tsx` : iPhone de l'enfant ; `Famille.tsx` : iPhone du parent ; `ProgressionDistante.tsx` : l'enfant vu à distance, même forme que `Progression`). Logique pure : `src/core/synchro.ts`.
- `src/ui/` : charte (thème, pâte à modeler, boutons, mascottes animées, clavier du code).
- `src/contenu/` : exercices et activités par cycle.
- `src/ecrans/` : écrans (`enfant/` : onglets de l'enfant ; `jeux/` : partie et façons de jouer) ; `src/app/` : routes Expo Router.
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

- La marmotte (le guide ; son animal dépend de l'âge : ourson, renard, lion ou loup) : guide du chemin du jour (poses chrono, bravo, dodo). L'enfant la baptise (12 lettres max,
  4 idées par âge, nom validé par le parent, filtre des mots inappropriés ; les 3–5 ans choisissent sans clavier).
- Pixel : défis et quiz (poussin, pingouin, robot ou alien pixel selon l'âge).
- Tic : tâches de la maison (lapin, hérisson, pieuvre ou raton laveur).
- Lumi : profil, badges et médailles (licorne, coccinelle, chouette ou papillon) ; sa lumière grandit avec la progression.
- Lenti : pause et mode nuit (koala, paresseux, panda ou chat).

Animations : respiration au repos, saut au « bravo » (désactivées si « Réduire les animations »).

## Exercices

JSON par niveau (`content/cycle1.json`…) : niveau, matière, domaine du programme, difficulté, minutes gagnées.
Difficulté : monte après 3 réussites, baisse après 2 échecs. Au moins 30 exercices par tranche, marqués
« à relire par un enseignant ».

**Jeux ajoutés le 17/12/2026** (« il n'y a que 12 jeux » : la route de l'île se répétait) : `src/contenu/cycle1Suite.ts`…`cycle4Suite.ts`, mêlés aux premiers dans l'ordre de la route (`entrelacer`), tous à relire par un enseignant.
3–5 ans : les formes, les suites, l'intrus, les saisons, grand ou petit (10 jeux + Petit génie des nombres).
6–8 ans : lire l'heure, lis et comprends, la monnaie, mots d'anglais, les formes, le bon son, suites logiques, les contraires (16 jeux + Maths Expert).
9–11 ans : géométrie, lis et comprends, English quiz, durées et horaires, homophones, suites logiques, synonymes et contraires, memory des conversions (17 + Maths Expert).
12–14 ans : calcul rapide, orthographe, numérique malin, géométrie, English challenge, pourcentages, citoyenneté, culture littéraire (16 + Maths Expert).

Façons de jouer (`src/ecrans/jeux/Vues.tsx`) : choisir (texte ou images, quiz chrono), paires (visibles chez les 3–5 ans,
memory caché ensuite), remettre dans l'ordre, dictée (bouton « Écouter le mot », `src/ui/dictee/lireMot.ts`).
Une partie = 5 exercices ; elle rapporte les minutes réglées par le parent pour ce jeu, au prorata des bonnes réponses du premier coup ou selon le seuil choisi (3–5 ans : on réessaie, rien n'est perdu, tout est gagné).
Jeu des ombres : l'emoji est affiché en silhouette (texte transparent + ombre) ; rendu à vérifier sur iPhone.

- 3–5 ans (images, 3 choix max, aucune erreur punie) : trier les couleurs, jeu des ombres, paires d'images, compter jusqu'à 10 avec la marmotte, histoire en images.
- 6–8 ans (niveau relevé le 15/12/2026, jugé trop enfantin) : calcul mental chrono (doubles, moitiés, tables), grammaire, problèmes (monnaie, heures, mesures), conjugaison, Questionner le monde, dictée de mots fréquents, memory des calculs, ranger des nombres et des mesures.
- 9–11 ans : quiz chrono (tables), mot mystère, fractions-pizza, conjugaison, grammaire, calcul expert (décimaux, divisions, conversions), histoire, géographie, sciences ; 10 pages de lecture (validées par le parent).
- 12–14 ans : vrai ou fake ?, énigmes de maths (dont Pythagore, équations, probabilités), budget de poche, le bon mot, le bon argument, histoire, géographie, sciences ; projet perso (validé par le parent).

## Charte

- Charte v2 (15/12/2026) : style « appli familiale » clair et doux, **inspiré** du style de Kids360 à la demande du porteur
  du projet. On ne reprend **ni** leur logo, **ni** leur police maison, **ni** leurs photos, **ni** leurs écrans à l'identique
  (marque d'un tiers : risque de refus App Store et de litige). Nos mascottes restent les nôtres.
- Police Nunito 500/600/700/800, titres en 800 ; fichiers .ttf rangés dans `src/polices/` (licence SIL OFL) depuis le 18/12/2026, car Snack n'arrivait parfois pas à télécharger `@expo-google-fonts` sur iPhone  ; dans Snack, `npm run snack` remplace ces fichiers par leur adresse sur jsDelivr (cdn.jsdelivr.net, accès ouvert : le stockage de Snack refuse l'aperçu web).
- Fond `#F6F4FB`, encre `#2D3157`, texte secondaire `#646A8E`, violet `#6A4BD8` (pressé `#5435BF`, clair `#ECE7FB`),
  bordure `#E3DDF5`, pêche `#FFE4D4`, menthe `#DDF4E9`, soleil `#FFEFBF`, temps (orange) `#CC4A12`, succès `#127650`.
- Écrans d'accueil (`src/ui/PageVive.tsx`, demandé le 15/12/2026 d'après des captures de Kids360) : en-tête violet vif
  en dégradé `#6C4EEB → #5B3FD9` (avatar, prénom, bouton rond), bloc translucide avec la barre du temps orange
  (`BarreTemps`) et un gros bouton blanc ; puis une feuille blanche aux coins arrondis (32) avec des cartes gris lavande
  `#F3F1FA` sans ombre (`CarteGrise`, `LigneReglage`), des cartes de jeux en dégradé (`CarteJeu`, voir « Cartes de jeux et menus »),
  et une barre d'onglets en bas côté parent (`BarreOnglets`).
  Lisibilité (17/12/2026) : le fond derrière l'en-tête est violet sur toute sa hauteur (plus de calque blanc derrière les
  textes blancs, qui les rendait illisibles) ; seule la feuille est blanche.
- Inspiration Kidslox (17/12/2026, captures montrées par le porteur du projet) : roue de durée, historique + / − du temps.
  Idées seulement : ni logo, ni écrans, ni images repris.
- Écrans de configuration : fond lavande et cartes plates blanches (`Pate`) : rayon 20–28, ombre douce `#3B2C86` à 8 %.
- Boutons en pilule (`Bouton`) : principal violet, secondaire blanc bordé, blanc plein (sur l'en-tête), orange (récompense) ; ≥ 60 pt chez les 3–8 ans.
- Pastilles (`src/ui/Pastille.tsx`) : `PastilleTemps` (orange, « 25 min / 1 h »), `EtiquetteMinutes` (« + 15 min »),
  `Validation` (menthe, coche), `BarreProgression`.
- Tranches : cabane `#FFF1E0`, île `#E5F3FF`, soleil `#FFF5D9`, discussion `#232647 → #171932`, accent `#8C72FF → #FF8FB8`.
- Parent : même fond, cartes blanches.
- Abonnement : orange `#FF5A1F` (ombre `#E8430A`), jaune `#FFB21E`, bleu nuit `#1E2A4A`, fond blanc, vagues, Baloo 2 (500–800).
- Accessibilité : Dynamic Type, VoiceOver sur tous les boutons, contraste AA (testé dans `src/core/__tests__`).

## Abonnement

14 jours d'essai, 3,99 €/mois ou 29,99 €/an (−37 %). Tous les enfants inclus. StoreKit (via un module à choisir à l’étape 8), restauration, gestion dans les réglages.

## Étapes

1. ✅ Projet, charte, mascottes provisoires (refait en Expo).
2. ✅ Choix du mode, autorisation Family Controls, choix des apps, pause (refait en Expo ; à tester sur iPhone avec un development build).
3. ✅ Moteur des minutes : gagner, dépenser, plafond, horaires, mode nuit (le blocage natif à la fin du temps reste à brancher avec le development build).
4. ✅ Moteur d'exercices + contenu des 4 cycles (à relire par un enseignant), île aux jeux (commune aux 4 âges pour l'instant).
5. Les 3 autres interfaces.
6. Espace parent, synchronisation, notifications, alertes, localisation. **En cours (17/12/2026)** : liaison Supabase faite et testée
   (base locale + deux navigateurs), puis branchée sur le vrai projet Supabase du porteur du projet (Irlande, eu-west-1 ;
   `ghrdhmbnnxxbdcdqavzh.supabase.co`, clé publishable dans `config.ts`) : 23 étapes réussies. Reste l'envoi en arrière-plan
   (app fermée) et les notifications au parent, qui demandent le development build.
7. ✅ Tâches maison validées en personne : faites sur l'iPhone de l'enfant (le parent valide avec son code), tâches personnalisées par le parent (ajout, suppression, minutes).
8. Abonnement, essai, paywall.
9. Tests, accessibilité, textes App Store, étiquette de confidentialité.

À la fin de chaque étape : ça compile (CI), les tests passent, résumé de ce qui marche et de ce qui reste.

## Commandes utiles (dans `TempsGagneExpo/`)

- Installer : `npm install`
- Lancer (Expo Go) : `npx expo start` (ou `npm run start:tunnel` si le téléphone n'est pas sur le même Wi-Fi)
- Tests : `npm test` — Typage : `npm run typecheck` — Règles : `npm run verifier` — Snack : `npm run verifier:snack`
- Ajouter un paquet : `npx expo install <paquet>`
