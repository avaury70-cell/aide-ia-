import { Activite, Exercice } from '../core/exercices';
import { serie } from './outils';

/** Cycle 3 (CM1, CM2, 6e — 9 à 11 ans). La lecture de 10 pages est une tâche validée par le parent. */

export const ACTIVITES_CYCLE3: Activite[] = [
  { id: 'c3-tables', cycle: 3, titre: 'Quiz chrono', texte: 'Les tables de multiplication', mascotte: 'pixel', emoji: '⏱️', matiere: 'Mathématiques' },
  { id: 'c3-fractions', cycle: 3, titre: 'Fractions-pizza', texte: 'Partage la pizza', mascotte: 'marmotte', emoji: '🍕', matiere: 'Mathématiques' },
  { id: 'c3-mot', cycle: 3, titre: 'Le mot mystère', texte: 'Trouve le mot qui se cache', mascotte: 'lumi', emoji: '🕵️', matiere: 'Français' },
  { id: 'c3-conjugaison', cycle: 3, titre: 'Conjugaison avec Lumi', texte: 'Le bon temps, la bonne forme', mascotte: 'lumi', emoji: '✍️', matiere: 'Français' },
];

const chrono = 15;

export const EXERCICES_CYCLE3: Exercice[] = [
  ...serie(3, 'c3-tables', 'Mathématiques', 'Nombres et calculs : calcul mental (tables)', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, chrono, type: 'choix', consigne: '4 × 7 = ?', choix: ['28', '24', '32', '21'], bonneReponse: 0 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, chrono, type: 'choix', consigne: '6 × 5 = ?', choix: ['35', '30', '25', '36'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, chrono, type: 'choix', consigne: '3 × 9 = ?', choix: ['24', '29', '27', '36'], bonneReponse: 2 },
    { niveau: 'CM1', difficulte: 2, minutes: 2, chrono, type: 'choix', consigne: '6 × 7 = ?', choix: ['42', '48', '36', '49'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, chrono, type: 'choix', consigne: '7 × 8 = ?', choix: ['54', '56', '64', '48'], bonneReponse: 1 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, chrono, type: 'choix', consigne: '9 × 6 = ?', choix: ['56', '45', '54', '63'], bonneReponse: 2 },
    { niveau: 'CM2', difficulte: 3, minutes: 3, chrono, type: 'choix', consigne: '8 × 8 = ?', choix: ['64', '56', '72', '81'], bonneReponse: 0 },
    { niveau: '6e', difficulte: 3, minutes: 3, chrono, type: 'choix', consigne: '9 × 9 = ?', choix: ['72', '81', '99', '89'], bonneReponse: 1 },
    { niveau: '6e', difficulte: 3, minutes: 3, chrono, type: 'choix', consigne: '12 × 5 = ?', choix: ['55', '65', '60', '50'], bonneReponse: 2 },
  ]),
  ...serie(3, 'c3-fractions', 'Mathématiques', 'Nombres et calculs : les fractions', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quelle part de la pizza est colorée ?', illustration: '🟧⬜', choix: ['1/2', '1/3', '2/1'], bonneReponse: 0 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quelle part de la pizza est colorée ?', illustration: '🟧⬜⬜⬜', choix: ['1/3', '1/4', '4/1'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quelle part de la pizza est colorée ?', illustration: '🟧🟧🟧⬜', choix: ['1/4', '3/3', '3/4'], bonneReponse: 2 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quelle part de la pizza est colorée ?', illustration: '🟧🟧⬜⬜⬜', choix: ['2/5', '2/3', '3/5'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quelle fraction est égale à 1/2 ?', choix: ['1/4', '2/4', '2/3'], bonneReponse: 1 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quelle est la plus grande part ?', choix: ['1/8', '1/4', '1/2'], bonneReponse: 2, explication: 'Plus on coupe en morceaux, plus chaque part est petite.' },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Combien font les 3/4 de 20 bonbons ?', illustration: '🍬', choix: ['15', '12', '5'], bonneReponse: 0, explication: '20 ÷ 4 = 5, puis 5 × 3 = 15.' },
  ]),
  ...serie(3, 'c3-mot', 'Français', 'Étude de la langue : le lexique', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Instrument qui mesure la température', choix: ['thermomètre', 'boussole', 'balance'], bonneReponse: 0 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Très grande étendue d’eau salée', choix: ['rivière', 'océan', 'lac'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Personne qui écrit des livres', choix: ['libraire', 'éditeur', 'écrivain'], bonneReponse: 2 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Un synonyme de « content »', choix: ['joyeux', 'triste', 'fâché'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Le contraire de « généreux »', choix: ['gentil', 'avare', 'riche'], bonneReponse: 1 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quel mot est de la même famille que « terre » ?', choix: ['tirer', 'tard', 'terrain'], bonneReponse: 2 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Animal qui peut changer de couleur', illustration: '🦎', choix: ['caméléon', 'crocodile', 'castor'], bonneReponse: 0 },
  ]),
  ...serie(3, 'c3-conjugaison', 'Français', 'Étude de la langue : le verbe et ses temps', [
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Nous (finir) au présent : nous …', choix: ['finissons', 'finons', 'finirons'], bonneReponse: 0 },
    { niveau: 'CM1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Ils (aller) au présent : ils …', choix: ['allent', 'vont', 'iront'], bonneReponse: 1 },
    { niveau: 'CM1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Tu (être) à l’imparfait : tu …', choix: ['es', 'seras', 'étais'], bonneReponse: 2 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Je (chanter) au futur : je …', choix: ['chanterai', 'chanterais', 'chantais'], bonneReponse: 0 },
    { niveau: 'CM2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Vous (faire) au présent : vous …', choix: ['faisez', 'faites', 'ferez'], bonneReponse: 1 },
    { niveau: 'CM2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Elle (prendre) au passé composé : elle …', choix: ['a prendu', 'est pris', 'a pris'], bonneReponse: 2 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Nous (avoir) à l’imparfait : nous …', choix: ['avions', 'avons', 'aurions'], bonneReponse: 0 },
    { niveau: '6e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Ils (pouvoir) au futur : ils …', choix: ['pouvront', 'pourront', 'peuvent'], bonneReponse: 1 },
  ]),
];
