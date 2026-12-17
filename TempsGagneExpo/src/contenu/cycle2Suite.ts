import { Activite, Exercice } from '../core/exercices';
import { serie } from './outils';

/**
 * Cycle 2 (CP, CE1, CE2 — 6 à 8 ans) : jeux ajoutés le 17/12/2026 pour que la route de l'île se répète
 * moins. Dans le cadre des programmes du cycle 2. À relire par un enseignant.
 */

export const ACTIVITES_CYCLE2_SUITE: Activite[] = [
  { id: 'c2-heure', cycle: 2, titre: "Lire l'heure", texte: "L'horloge et les durées", mascotte: 'marmotte', emoji: '🕒', matiere: 'Mathématiques' },
  { id: 'c2-lecture', cycle: 2, titre: 'Lis et comprends', texte: 'Une petite histoire, une question', mascotte: 'lumi', emoji: '📖', matiere: 'Français' },
  { id: 'c2-monnaie', cycle: 2, titre: 'La monnaie', texte: 'Euros et centimes', mascotte: 'tic', emoji: '💶', matiere: 'Mathématiques' },
  { id: 'c2-anglais', cycle: 2, titre: "Mots d'anglais", texte: 'Couleurs, nombres, animaux', mascotte: 'lumi', emoji: '🇬🇧', matiere: 'Anglais' },
  { id: 'c2-formes', cycle: 2, titre: 'Les formes', texte: 'Carré, triangle, cercle', mascotte: 'pixel', emoji: '📐', matiere: 'Mathématiques' },
  { id: 'c2-sons', cycle: 2, titre: 'Le bon son', texte: 'Les sons et les lettres', mascotte: 'marmotte', emoji: '🔡', matiere: 'Français' },
  { id: 'c2-logique', cycle: 2, titre: 'Suites logiques', texte: 'Trouve ce qui vient après', mascotte: 'tic', emoji: '🧩', matiere: 'Mathématiques' },
  { id: 'c2-contraires', cycle: 2, titre: 'Les contraires', texte: "Des mots qui disent l'inverse", mascotte: 'lenti', emoji: '↔️', matiere: 'Français' },
];

export const EXERCICES_CYCLE2_SUITE: Exercice[] = [
  ...serie(2, 'c2-heure', 'Mathématiques', "Grandeurs et mesures : lire l'heure", [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quelle heure est-il ?', illustration: '🕒', choix: ['3 h', '12 h', '9 h'], bonneReponse: 0 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quelle heure est-il ?', illustration: '🕘', choix: ['6 h', '9 h', '3 h'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quelle heure est-il ?', illustration: '🕛', choix: ['6 h', '11 h', '12 h'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quelle heure est-il ?', illustration: '🕡', choix: ['6 h 30', '12 h 30', '6 h'], bonneReponse: 0, explication: 'La petite aiguille est entre le 6 et le 7, la grande sur le 6 : 6 h et demie.' },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Il est 8 h. Dans 1 heure, il sera…', choix: ['7 h', '9 h', '10 h'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de minutes dans une demi-heure ?', choix: ['15', '50', '30'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Il est 10 h 45. Dans 15 minutes, il sera…', choix: ['11 h', '10 h 60', '11 h 15'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quelle heure est-il ?', illustration: '🕥', choix: ['11 h 30', '10 h 30', '10 h'], bonneReponse: 1 },
  ]),
  ...serie(2, 'c2-lecture', 'Français', "Lecture et compréhension de l'écrit", [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Lis : « Lili a un chat noir. » De quelle couleur est le chat ?', choix: ['blanc', 'noir', 'roux'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Lis : « Tom joue au ballon dans le jardin. » Où joue Tom ?', choix: ['dans la cuisine', "à l'école", 'dans le jardin'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: "Lis : « Le matin, Sami boit du lait, puis il part à l'école. » Que fait Sami en premier ?", choix: ["Il part à l'école", 'Il boit du lait', 'Il dort'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Lis : « Il pleut. Jade prend son parapluie. » Pourquoi Jade prend-elle son parapluie ?', choix: ["parce qu'il pleut", "parce qu'il fait chaud", 'pour jouer'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: "Lis : « Le chien de Paul s'appelle Biscuit. » Qui est Biscuit ?", choix: ['Paul', 'un gâteau', 'le chien'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Lis : « Emma a 8 ans. Sa sœur a 2 ans de plus. » Quel âge a sa sœur ?', choix: ['6 ans', '10 ans', '8 ans'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Lis : « Le renard, affamé, cherchait à manger. » Que veut dire « affamé » ?', choix: ['qui a très faim', 'qui a très froid', 'qui est fatigué'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Lis : « Noé rit aux éclats en lisant sa BD. » Comment se sent Noé ?', choix: ['triste', 'en colère', 'joyeux'], bonneReponse: 2 },
  ]),
  ...serie(2, 'c2-monnaie', 'Mathématiques', 'Grandeurs et mesures : la monnaie', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Combien font 2 € + 2 € ?', illustration: '🪙🪙', choix: ['3 €', '4 €', '5 €'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Combien de pièces de 1 € faut-il pour faire 5 € ?', choix: ['5', '1', '10'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Un billet de 10 € et un billet de 5 €, ça fait…', choix: ['105 €', '15 €', '50 €'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Une glace coûte 3 €. Tu donnes 5 €. Combien te rend-on ?', illustration: '🍦', choix: ['2 €', '8 €', '3 €'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de billets de 10 € pour faire 50 € ?', choix: ['10', '50', '5'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 2, minutes: 2, type: 'choix', consigne: '50 centimes + 50 centimes = ?', choix: ['1 €', '100 €', '55 centimes'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Un cahier coûte 2 € 50. Combien coûtent 2 cahiers ?', choix: ['4 € 50', '5 €', '5 € 50'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Tu as 20 €. Tu achètes un livre à 12 € et un stylo à 3 €. Combien te reste-t-il ?', choix: ['8 €', '15 €', '5 €', '35 €'], bonneReponse: 2 },
  ]),
  ...serie(2, 'c2-anglais', 'Anglais', 'Langues vivantes : anglais', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Comment dit-on « chat » en anglais ?', illustration: '🐱', choix: ['dog', 'cat', 'bird'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Comment dit-on « rouge » en anglais ?', illustration: '🔴', choix: ['red', 'blue', 'green'], bonneReponse: 0 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: '« Hello » veut dire…', choix: ['Merci', 'Au revoir', 'Bonjour'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: '« Three », c’est quel nombre ?', choix: ['2', '3', '8'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Comment dit-on « chien » en anglais ?', illustration: '🐶', choix: ['dog', 'cow', 'duck'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: '« Thank you » veut dire…', choix: ['Pardon', 'Merci', 'S’il te plaît'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: '« Yellow », c’est quelle couleur ?', choix: ['🟢', '🟣', '🟡'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Comment dit-on « pomme » en anglais ?', illustration: '🍎', choix: ['apple', 'orange', 'banana'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: '« Monday », c’est quel jour ?', choix: ['Dimanche', 'Lundi', 'Mardi'], bonneReponse: 1 },
  ]),
  ...serie(2, 'c2-formes', 'Mathématiques', 'Espace et géométrie : reconnaître les figures et les solides', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Combien de côtés a un triangle ?', illustration: '🔺', choix: ['3', '4', '5'], bonneReponse: 0 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quelle figure est ronde ?', choix: ['le carré', 'le cercle', 'le triangle'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Combien de côtés a un carré ?', choix: ['3', '6', '4'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Les côtés d’un carré sont…', choix: ['tous de la même longueur', 'tous différents', 'tous ronds'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de sommets (de coins) a un rectangle ?', choix: ['3', '4', '5'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de faces a un cube ?', illustration: '🎲', choix: ['4', '8', '6'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quel solide a la forme d’un ballon ?', choix: ['la boule', 'le cube', 'la pyramide'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Où trouve-t-on un angle droit ?', choix: ['au milieu d’un cercle', 'au coin d’une feuille de papier', 'sur une boule'], bonneReponse: 1 },
  ]),
  ...serie(2, 'c2-sons', 'Français', 'Lecture : relier les sons et les lettres', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel mot commence par le son [m] ?', choix: ['moto', 'vélo', 'bus'], bonneReponse: 0 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Dans quel mot entends-tu le son [ou] ?', choix: ['lapin', 'loup', 'lune'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel mot commence comme « soleil » ?', choix: ['tomate', 'radis', 'salade'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Dans quel mot entends-tu le son [on] ?', choix: ['ballon', 'table', 'fusée'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quel mot rime avec « bateau » ?', choix: ['maison', 'gâteau', 'table'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de syllabes dans « chocolat » ?', choix: ['2', '4', '3'], bonneReponse: 2, explication: 'cho – co – lat : 3 syllabes.' },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Dans quel mot la lettre « c » fait-elle le son [s] ?', choix: ['citron', 'car', 'cube'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Dans quel mot la lettre « g » fait-elle le son [j] ?', choix: ['gare', 'girafe', 'gomme'], bonneReponse: 1 },
  ]),
  ...serie(2, 'c2-logique', 'Mathématiques', 'Nombres et calculs : suites de nombres', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: '2, 4, 6, 8… Quel nombre vient après ?', choix: ['9', '10', '12'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: '10, 20, 30… Quel nombre vient après ?', choix: ['40', '31', '50'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: '5, 10, 15, 20… Quel nombre vient après ?', choix: ['21', '30', '25'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: '20, 18, 16, 14… Quel nombre vient après ?', choix: ['13', '12', '10'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: '1, 3, 5, 7… Quel nombre vient après ?', choix: ['9', '8', '10'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 2, minutes: 2, type: 'choix', consigne: '100, 200, 300… Quel nombre vient après ?', choix: ['301', '1 000', '400'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: '1, 2, 4, 8… Quel nombre vient après ?', choix: ['10', '16', '12'], bonneReponse: 1, explication: 'Chaque nombre est le double du précédent : 8 + 8 = 16.' },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: '3, 6, 9, 12… Quel nombre vient après ?', choix: ['15', '13', '18'], bonneReponse: 0 },
  ]),
  ...serie(2, 'c2-contraires', 'Français', 'Étude de la langue : vocabulaire', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel est le contraire de « grand » ?', choix: ['petit', 'gros', 'long'], bonneReponse: 0 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel est le contraire de « chaud » ?', choix: ['beau', 'froid', 'doux'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quel est le contraire de « monter » ?', choix: ['grimper', 'entrer', 'descendre'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quel est le contraire de « ouvrir » ?', choix: ['fermer', 'pousser', 'tourner'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quel est le contraire de « toujours » ?', choix: ['souvent', 'jamais', 'encore'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quel est le contraire de « possible » ?', choix: ['dépossible', 'nonpossible', 'impossible'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quel mot veut dire la même chose que « content » ?', choix: ['joyeux', 'triste', 'fâché'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quel est le contraire de « rapide » ?', choix: ['vite', 'lent', 'fort'], bonneReponse: 1 },
  ]),
];
