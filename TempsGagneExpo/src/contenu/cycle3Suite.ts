import { Activite, Exercice } from '../core/exercices';
import { serie } from './outils';

/**
 * Cycle 3 (CM1, CM2, 6e — 9 à 11 ans) : jeux ajoutés le 17/12/2026 pour que la route de l'île se répète
 * moins. Dans le cadre des programmes du cycle 3. À relire par un enseignant.
 */

export const ACTIVITES_CYCLE3_SUITE: Activite[] = [
  { id: 'c3-geometrie', cycle: 3, titre: 'Géométrie', texte: 'Angles, périmètres, aires', mascotte: 'pixel', emoji: '📐', matiere: 'Mathématiques' },
  { id: 'c3-lecture', cycle: 3, titre: 'Lis et comprends', texte: "Lire un texte, trouver l'indice", mascotte: 'lumi', emoji: '📖', matiere: 'Français' },
  { id: 'c3-anglais', cycle: 3, titre: 'English quiz', texte: 'Vocabulaire et phrases en anglais', mascotte: 'lumi', emoji: '🇬🇧', matiere: 'Anglais' },
  { id: 'c3-durees', cycle: 3, titre: 'Durées et horaires', texte: 'Heures, minutes, calendrier', mascotte: 'tic', emoji: '⏰', matiere: 'Mathématiques' },
  { id: 'c3-homophones', cycle: 3, titre: 'Homophones', texte: 'a ou à, et ou est, son ou sont', mascotte: 'marmotte', emoji: '✏️', matiere: 'Français' },
  { id: 'c3-logique', cycle: 3, titre: 'Suites logiques', texte: 'Trouve la règle', mascotte: 'pixel', emoji: '🧩', matiere: 'Mathématiques' },
  { id: 'c3-vocabulaire', cycle: 3, titre: 'Synonymes et contraires', texte: 'Enrichis ton vocabulaire', mascotte: 'lenti', emoji: '📚', matiere: 'Français' },
  { id: 'c3-memory', cycle: 3, titre: 'Memory des conversions', texte: 'Retrouve les paires', mascotte: 'tic', emoji: '🧠', matiere: 'Mathématiques' },
];

export const EXERCICES_CYCLE3_SUITE: Exercice[] = [
  ...serie(3, 'c3-geometrie', 'Mathématiques', 'Espace et géométrie ; grandeurs et mesures', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel est le périmètre d’un carré de 5 cm de côté ?', choix: ['10 cm', '20 cm', '25 cm'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Un angle droit mesure…', choix: ['90°', '45°', '180°'], bonneReponse: 0 },
    { niveau: 'CM1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien d’axes de symétrie a un carré ?', choix: ['1', '2', '4'], bonneReponse: 2 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quelle est l’aire d’un rectangle de 6 cm sur 4 cm ?', choix: ['10 cm²', '24 cm²', '20 cm²'], bonneReponse: 1 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Un triangle qui a 3 côtés égaux est…', choix: ['équilatéral', 'isocèle', 'rectangle'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Deux droites qui ne se croisent jamais sont…', choix: ['perpendiculaires', 'sécantes', 'parallèles'], bonneReponse: 2 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Le rayon d’un cercle mesure 4 cm. Combien mesure son diamètre ?', choix: ['2 cm', '8 cm', '16 cm'], bonneReponse: 1 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Un angle de 120° est…', choix: ['obtus', 'aigu', 'droit'], bonneReponse: 0, explication: 'Plus grand qu’un angle droit (90°) et plus petit qu’un angle plat (180°) : il est obtus.' },
  ]),
  ...serie(3, 'c3-lecture', 'Français', "Lecture et compréhension de l'écrit", [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Lis : « Malgré la pluie, Inès alla au marché. » Inès est-elle allée au marché ?', choix: ['Oui', 'Non', 'On ne sait pas'], bonneReponse: 0 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Lis : « Le vieux phare veillait sur le port depuis cent ans. » Où se trouve le phare ?', choix: ['dans une forêt', 'près d’un port', 'en montagne'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Lis : « Arthur bâilla, ses yeux se fermaient tout seuls. » Comment se sent Arthur ?', choix: ['fâché', 'pressé', 'fatigué'], bonneReponse: 2 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: '« Il était une fois un roi… » Quel genre de texte commence souvent ainsi ?', choix: ['un conte', 'une recette', 'une lettre'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Lis : « La salle était si silencieuse qu’on aurait entendu une mouche voler. » Cela veut dire que…', choix: ['il y avait des mouches', 'il n’y avait presque aucun bruit', 'la salle était vide'], bonneReponse: 1 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Lis : « Zoé arriva la première, suivie de Max, puis de Léo. » Qui est arrivé en dernier ?', choix: ['Zoé', 'Max', 'Léo'], bonneReponse: 2 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Lis : « Ulysse rentra enfin chez lui, vingt ans après son départ. » Combien de temps Ulysse a-t-il été absent ?', choix: ['2 ans', '20 ans', '10 ans'], bonneReponse: 1 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Dans une fable, la phrase qui donne la leçon s’appelle…', choix: ['la morale', 'le titre', 'la rime'], bonneReponse: 0 },
  ]),
  ...serie(3, 'c3-anglais', 'Anglais', 'Langues vivantes : anglais', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: '« I am hungry » veut dire…', choix: ['J’ai froid', 'J’ai faim', 'Je suis content'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Comment dit-on « la cuisine » en anglais ?', choix: ['the kitchen', 'the bedroom', 'the garden'], bonneReponse: 0 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: '« Twelve », c’est quel nombre ?', choix: ['20', '2', '12'], bonneReponse: 2 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Complète : « She … my sister. »', choix: ['am', 'is', 'are'], bonneReponse: 1 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: '« What time is it? » veut dire…', choix: ['Quelle heure est-il ?', 'Quel temps fait-il ?', 'Quel âge as-tu ?'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Comment dit-on « mercredi » en anglais ?', choix: ['Thursday', 'Tuesday', 'Wednesday'], bonneReponse: 2 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Complète : « They … watching a film. »', choix: ['is', 'are', 'am'], bonneReponse: 1 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Le passé de « go » est…', choix: ['went', 'goed', 'goes'], bonneReponse: 0 },
  ]),
  ...serie(3, 'c3-durees', 'Mathématiques', 'Grandeurs et mesures : durées', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Combien de minutes dans 2 heures ?', choix: ['100', '120', '200'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Un film commence à 15 h 20 et dure 1 h 30. À quelle heure finit-il ?', choix: ['16 h 50', '16 h 30', '17 h 20'], bonneReponse: 0 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Combien de jours compte le mois d’avril ?', choix: ['31', '28', '30'], bonneReponse: 2 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de secondes dans 3 minutes ?', choix: ['180', '300', '30'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Il est 23 h 45. Dans 30 minutes, il sera…', choix: ['24 h 15', '0 h 15', '23 h 75'], bonneReponse: 1 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de jours dans une année bissextile ?', choix: ['365', '360', '366'], bonneReponse: 2 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Un siècle, c’est…', choix: ['100 ans', '10 ans', '1 000 ans'], bonneReponse: 0 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Combien de temps s’écoule-t-il de 8 h 50 à 10 h 15 ?', choix: ['1 h 35', '1 h 25', '2 h 25'], bonneReponse: 1, explication: 'De 8 h 50 à 9 h 50 : 1 h ; de 9 h 50 à 10 h 15 : 25 min.' },
  ]),
  ...serie(3, 'c3-homophones', 'Français', 'Étude de la langue : orthographe grammaticale', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Il … un vélo rouge.', choix: ['a', 'à'], bonneReponse: 0, explication: 'On peut dire « il avait » : c’est le verbe avoir, sans accent.' },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Je vais … la bibliothèque.', choix: ['a', 'à'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Le ciel … bleu.', choix: ['et', 'est'], bonneReponse: 1, explication: 'On peut dire « le ciel était bleu » : c’est le verbe être.' },
    { niveau: 'CM1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Les enfants … partis.', choix: ['sont', 'son'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Elle range … cartable.', choix: ['sont', 'son'], bonneReponse: 1 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Ils … faim.', choix: ['ont', 'on'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: '… dit qu’il fera beau demain.', choix: ['Ont', 'On'], bonneReponse: 1 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Je ne sais pas … il habite.', choix: ['ou', 'où'], bonneReponse: 1, explication: '« où » avec un accent indique un lieu.' },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Il a oublié … clés sur la table.', choix: ['ses', 'ces', 'c’est'], bonneReponse: 0, explication: 'Ce sont les clés à lui : « ses ».' },
  ]),
  ...serie(3, 'c3-logique', 'Mathématiques', 'Nombres et calculs : suites et régularités', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: '7, 14, 21, 28… Quel nombre vient après ?', choix: ['30', '35', '42'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: '1 000, 900, 800… Quel nombre vient après ?', choix: ['700', '600', '790'], bonneReponse: 0 },
    { niveau: 'CM1', difficulte: 2, minutes: 2, type: 'choix', consigne: '2, 5, 8, 11… Quel nombre vient après ?', choix: ['13', '15', '14'], bonneReponse: 2 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: '1, 4, 9, 16… Quel nombre vient après ?', choix: ['20', '25', '24'], bonneReponse: 1, explication: 'Ce sont 1×1, 2×2, 3×3, 4×4… puis 5×5 = 25.' },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: '0,5 ; 1 ; 1,5 ; 2… Quel nombre vient après ?', choix: ['2,5', '3', '2,1'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: '3, 6, 12, 24… Quel nombre vient après ?', choix: ['36', '30', '48'], bonneReponse: 2 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: '1, 1, 2, 3, 5, 8… Quel nombre vient après ?', choix: ['11', '13', '10'], bonneReponse: 1, explication: 'Chaque nombre est la somme des deux précédents : 5 + 8 = 13.' },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: '81, 27, 9, 3… Quel nombre vient après ?', choix: ['1', '0', '2'], bonneReponse: 0 },
  ]),
  ...serie(3, 'c3-vocabulaire', 'Français', 'Étude de la langue : vocabulaire', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel mot veut dire la même chose que « débuter » ?', choix: ['terminer', 'commencer', 'attendre'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel mot veut dire la même chose que « effrayé » ?', choix: ['apeuré', 'amusé', 'étonné'], bonneReponse: 0 },
    { niveau: 'CM1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quel est le contraire de « généreux » ?', choix: ['gentil', 'riche', 'avare'], bonneReponse: 2 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quel mot est de la même famille que « terre » ?', choix: ['tirer', 'terrain', 'tarte'], bonneReponse: 1 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Dans « refaire », que veut dire « re- » ?', choix: ['encore une fois', 'ne pas', 'avant'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quel mot veut dire la même chose que « immense » ?', choix: ['minuscule', 'étroit', 'gigantesque'], bonneReponse: 2 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quel mot veut dire la même chose que « bienveillant » ?', choix: ['méchant', 'gentil', 'bavard'], bonneReponse: 1 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quel est le contraire de « augmenter » ?', choix: ['diminuer', 'grandir', 'ajouter'], bonneReponse: 0 },
  ]),
  ...serie(3, 'c3-memory', 'Mathématiques', 'Grandeurs et mesures : conversions', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'paires', consigne: 'Retrouve les longueurs égales', paires: [['1 m', '100 cm'], ['1 km', '1 000 m'], ['1 cm', '10 mm']] },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'paires', consigne: 'Retrouve les masses égales', paires: [['1 kg', '1 000 g'], ['1 t', '1 000 kg'], ['500 g', '½ kg']] },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'paires', consigne: 'Retrouve les durées égales', paires: [['1 h', '60 min'], ['1 min', '60 s'], ['1 jour', '24 h'], ['½ h', '30 min']] },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'paires', consigne: 'Retrouve les nombres égaux', paires: [['½', '0,5'], ['¼', '0,25'], ['¾', '0,75'], ['1/10', '0,1']] },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'paires', consigne: 'Retrouve les contenances égales', paires: [['1 L', '100 cL'], ['1 dL', '10 cL'], ['1 cL', '10 mL']] },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'paires', consigne: 'Retrouve chaque pourcentage', paires: [['50 %', 'la moitié'], ['25 %', 'le quart'], ['10 %', 'un dixième'], ['100 %', 'le tout']] },
  ]),
];
