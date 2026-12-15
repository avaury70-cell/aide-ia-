import { Activite, Exercice } from '../core/exercices';
import { serie } from './outils';

/** Cycle 4 (5e, 4e, 3e — 12 à 14 ans). Le projet perso est une tâche validée par le parent. */

export const ACTIVITES_CYCLE4: Activite[] = [
  { id: 'c4-vraifake', cycle: 4, titre: 'Vrai ou fake ?', texte: "Démêle le vrai du faux", mascotte: 'pixel', emoji: '📰', matiere: 'Éducation aux médias' },
  { id: 'c4-enigmes', cycle: 4, titre: 'Énigmes de maths', texte: 'Réfléchis avant de répondre', mascotte: 'marmotte', emoji: '🧩', matiere: 'Mathématiques' },
  { id: 'c4-budget', cycle: 4, titre: 'Budget de poche', texte: 'Gère ton argent', mascotte: 'tic', emoji: '💶', matiere: 'Mathématiques' },
  { id: 'c4-bonmot', cycle: 4, titre: 'Le bon mot', texte: 'Homophones et vocabulaire', mascotte: 'lumi', emoji: '📝', matiere: 'Français' },
  { id: 'c4-argument', cycle: 4, titre: 'Le bon argument', texte: 'Convaincre avec des faits', mascotte: 'lenti', emoji: '💬', matiere: 'Français' },
];

const vf = ['Vrai', 'Fake'];

export const EXERCICES_CYCLE4: Exercice[] = [
  ...serie(4, 'c4-vraifake', 'Éducation aux médias', 'EMC et EMI : vérifier une information', [
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: 'Au niveau de la mer, l’eau bout à 100 °C.', choix: vf, bonneReponse: 0 },
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: 'Un titre en majuscules avec « INCROYABLE !!! » prouve qu’une info est vraie.', choix: vf, bonneReponse: 1, explication: 'Un titre choc cherche les clics. Il ne prouve rien.' },
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: 'Avant de partager une info, on peut vérifier sa source et sa date.', choix: vf, bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Une vraie photo peut être sortie de son contexte pour faire croire autre chose.', choix: vf, bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'La Grande Muraille de Chine se voit à l’œil nu depuis la Lune.', choix: vf, bonneReponse: 1, explication: 'Elle est bien trop étroite pour être vue de si loin.' },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Nous n’utilisons que 10 % de notre cerveau.', choix: vf, bonneReponse: 1, explication: 'C’est une idée reçue : toutes les zones du cerveau servent.' },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Le cœur humain a quatre cavités : deux oreillettes et deux ventricules.', choix: vf, bonneReponse: 0 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'La foudre ne tombe jamais deux fois au même endroit.', choix: vf, bonneReponse: 1, explication: 'Les grands bâtiments sont frappés plusieurs fois par an.' },
  ]),
  ...serie(4, 'c4-enigmes', 'Mathématiques', 'Nombres et calculs : résoudre des problèmes', [
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: '−3 + 5 = ?', choix: ['2', '−8', '8', '−2'], bonneReponse: 0 },
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: 'Combien mesure un angle droit ?', choix: ['45°', '90°', '180°', '360°'], bonneReponse: 1 },
    { niveau: '5e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Quelle est la somme des angles d’un triangle ?', choix: ['90°', '360°', '180°', '270°'], bonneReponse: 2 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Je pense à un nombre. Je le multiplie par 3, puis j’ajoute 4 : j’obtiens 19. Quel est ce nombre ?', choix: ['5', '6', '7', '4'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'x + 7 = 12. Combien vaut x ?', choix: ['19', '5', '7', '−5'], bonneReponse: 1 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Combien vaut 2³ ?', choix: ['6', '9', '8', '5'], bonneReponse: 2 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Un rectangle a un périmètre de 20 cm et une longueur de 6 cm. Quelle est sa largeur ?', choix: ['4 cm', '8 cm', '14 cm', '2 cm'], bonneReponse: 0 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Deux nombres qui se suivent ont pour somme 37. Quel est le plus petit ?', choix: ['17', '18', '19', '20'], bonneReponse: 1 },
  ]),
  ...serie(4, 'c4-budget', 'Mathématiques', 'Proportionnalité et pourcentages', [
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: 'Tu mets 6 € de côté chaque semaine. En combien de semaines auras-tu 30 € ?', choix: ['5', '6', '4', '24'], bonneReponse: 0 },
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: 'Avec une carte cadeau de 50 €, tu achètes 2 livres à 12,50 € chacun. Combien reste-t-il ?', choix: ['37,50 €', '25 €', '30 €', '12,50 €'], bonneReponse: 1 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Tu reçois 20 € par mois et tu en économises 25 %. Combien mets-tu de côté ?', choix: ['2,50 €', '4 €', '5 €', '15 €'], bonneReponse: 2 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Un jeu à 40 € est soldé à −20 %. Quel est son nouveau prix ?', choix: ['32 €', '20 €', '38 €', '36 €'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Un abonnement coûte 9,99 € par mois. Combien environ sur un an ?', choix: ['100 €', '120 €', '150 €', '60 €'], bonneReponse: 1 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Un prix de 15 € augmente de 10 %. Quel est le nouveau prix ?', choix: ['15,10 €', '25 €', '16,50 €', '16 €'], bonneReponse: 2 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Le moins cher au kilo : 500 g à 2 € ou 1 kg à 3,50 € ?', choix: ['1 kg à 3,50 €', '500 g à 2 €', 'Le même prix'], bonneReponse: 0, explication: '500 g à 2 €, c’est 4 € le kilo.' },
  ]),
  ...serie(4, 'c4-bonmot', 'Français', 'Étude de la langue : homophones et lexique', [
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: 'Il … faim.', choix: ['a', 'à'], bonneReponse: 0, explication: 'On peut dire « il avait faim » : c’est le verbe avoir.' },
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: 'Je vais … la piscine.', choix: ['a', 'à'], bonneReponse: 1 },
    { niveau: '5e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Ils … partis tôt.', choix: ['son', 'sont'], bonneReponse: 1, explication: 'On peut dire « ils étaient partis » : c’est le verbe être.' },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Elle range … affaires (les siennes).', choix: ['ses', 'ces', 'c’est'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Il … lave les mains.', choix: ['ce', 'se'], bonneReponse: 1 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: '… habites-tu ?', choix: ['Ou', 'Où'], bonneReponse: 1, explication: '« Où » avec un accent indique le lieu.' },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Un synonyme de « rapide »', choix: ['véloce', 'lent', 'lourd'], bonneReponse: 0 },
  ]),
  ...serie(4, 'c4-argument', 'Français', 'Argumenter : distinguer faits, opinions et arguments', [
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: 'Laquelle est une opinion (et non un fait) ?', choix: ['Le film dure 2 heures.', 'Ce film est le meilleur de l’année.', 'Le film est sorti en mars.'], bonneReponse: 1 },
    { niveau: '5e', difficulte: 1, minutes: 3, type: 'choix', consigne: 'Quel mot introduit une opposition ?', choix: ['donc', 'de plus', 'cependant'], bonneReponse: 2 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Quel mot introduit une conséquence ?', choix: ['donc', 'mais', 'pourtant'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 3, type: 'choix', consigne: 'Quel argument est le plus solide pour moins d’écrans le soir ?', choix: ['Parce que c’est comme ça.', 'La lumière des écrans peut retarder l’endormissement.', 'Tout le monde le dit.'], bonneReponse: 1 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Dans un débat, quand on n’est pas d’accord, il vaut mieux…', choix: ['parler plus fort que l’autre', 'changer de sujet', 'répondre à son argument, poliment'], bonneReponse: 2 },
  ]),
];
