import { Activite, Exercice } from '../core/exercices';
import { serie } from './outils';

/** Cycle 2 (CP, CE1, CE2 — 6 à 8 ans). */

export const ACTIVITES_CYCLE2: Activite[] = [
  { id: 'c2-phrase', cycle: 2, titre: 'La phrase mystère', texte: 'Trouve le mot qui manque', mascotte: 'lumi', emoji: '🔤', matiere: 'Français' },
  { id: 'c2-dictee', cycle: 2, titre: 'La dictée', texte: 'Écoute et choisis le bon mot', mascotte: 'marmotte', emoji: '🔊', matiere: 'Français' },
  { id: 'c2-marche', cycle: 2, titre: 'Le marché aux fruits', texte: 'Calcule les prix', mascotte: 'pixel', emoji: '🍎', matiere: 'Mathématiques' },
  { id: 'c2-complements', cycle: 2, titre: 'Memory à 10', texte: 'Les nombres qui font 10', mascotte: 'tic', emoji: '🧠', matiere: 'Mathématiques' },
  { id: 'c2-lettres', cycle: 2, titre: 'La chasse aux lettres', texte: 'Lettres, sons et syllabes', mascotte: 'lumi', emoji: '🔎', matiere: 'Français' },
];

export const EXERCICES_CYCLE2: Exercice[] = [
  ...serie(2, 'c2-phrase', 'Français', 'Étude de la langue : la phrase et l’accord du verbe', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Il fait froid, je mets mon …', choix: ['manteau', 'maillot', 'parasol'], bonneReponse: 0 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'La nuit, on voit la … dans le ciel.', choix: ['plage', 'lune', 'fourchette'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Le chat … du lait.', choix: ['boivent', 'bois', 'boit'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Les enfants … dans la cour.', choix: ['jouent', 'joue', 'jouer'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Les … volent dans le ciel.', choix: ['oiseau', 'oiseaux', 'poissons'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Je … à l’école à pied.', choix: ['vont', 'va', 'vais'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 2, type: 'choix', consigne: 'Nous … une histoire avant de dormir.', choix: ['lisons', 'lisez', 'lit'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 2, type: 'choix', consigne: 'Tu … très vite !', choix: ['courent', 'cours', 'court'], bonneReponse: 1, explication: 'Avec « tu », le verbe se termine souvent par « s ».' },
  ]),
  ...serie(2, 'c2-dictee', 'Français', 'Étude de la langue : orthographe des mots fréquents', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'dictee', consigne: 'Écoute le mot, puis choisis la bonne écriture', mot: 'maison', choix: ['maison', 'mézon', 'maisson'], bonneReponse: 0 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'dictee', consigne: 'Écoute le mot, puis choisis la bonne écriture', mot: 'bateau', choix: ['bato', 'bateau', 'battaux'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'dictee', consigne: 'Écoute le mot, puis choisis la bonne écriture', mot: 'lapin', choix: ['lapain', 'lappin', 'lapin'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'dictee', consigne: 'Écoute le mot, puis choisis la bonne écriture', mot: 'chocolat', choix: ['chocolat', 'chocola', 'chokolat'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'dictee', consigne: 'Écoute le mot, puis choisis la bonne écriture', mot: 'papillon', choix: ['papiyon', 'papillon', 'papilon'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 2, type: 'dictee', consigne: 'Écoute le mot, puis choisis la bonne écriture', mot: 'éléphant', choix: ['éléfant', 'éléphan', 'éléphant'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 2, type: 'dictee', consigne: 'Écoute le mot, puis choisis la bonne écriture', mot: 'toujours', choix: ['toujours', 'toujour', 'tousjours'], bonneReponse: 0 },
  ]),
  ...serie(2, 'c2-marche', 'Mathématiques', 'Nombres et calculs : résoudre des problèmes (la monnaie)', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Une pomme coûte 1 €. Combien coûtent 3 pommes ?', illustration: '🍎🍎🍎', choix: ['3 €', '2 €', '4 €'], bonneReponse: 0 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Une banane coûte 2 € et une poire 3 €. Combien pour les deux ?', illustration: '🍌🍐', choix: ['6 €', '5 €', '4 €'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Tu as 10 €. Tu achètes un melon à 4 €. Combien te reste-t-il ?', illustration: '🍈', choix: ['14 €', '5 €', '6 €'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Un citron coûte 2 €. Combien coûtent 4 citrons ?', illustration: '🍋🍋🍋🍋', choix: ['8 €', '6 €', '10 €'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de pièces de 2 € faut-il pour faire 10 € ?', illustration: '🪙', choix: ['4', '5', '8'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 2, type: 'choix', consigne: '12 fraises sont partagées entre 3 enfants. Combien chacun ?', illustration: '🍓', choix: ['3', '6', '4'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 2, type: 'choix', consigne: 'Tu paies 7 € avec un billet de 20 €. Combien te rend-on ?', illustration: '💶', choix: ['13 €', '27 €', '12 €'], bonneReponse: 0 },
  ]),
  ...serie(2, 'c2-complements', 'Mathématiques', 'Nombres et calculs : calcul mental (compléments)', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'paires', consigne: 'Retrouve les nombres qui font 10 ensemble', paires: [['3', '7'], ['4', '6'], ['1', '9']] },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'paires', consigne: 'Retrouve les nombres qui font 10 ensemble', paires: [['2', '8'], ['5', '5'], ['10', '0']] },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'paires', consigne: 'Retrouve les nombres qui font 10 ensemble', paires: [['3', '7'], ['2', '8'], ['4', '6'], ['1', '9']] },
    { niveau: 'CE2', difficulte: 3, minutes: 2, type: 'paires', consigne: 'Retrouve les nombres qui font 100 ensemble', paires: [['30', '70'], ['60', '40'], ['25', '75'], ['90', '10']] },
    { niveau: 'CE2', difficulte: 3, minutes: 2, type: 'paires', consigne: 'Retrouve les calculs qui donnent le même résultat', paires: [['2 + 3', '5'], ['4 + 4', '8'], ['10 − 3', '7'], ['6 + 6', '12']] },
  ]),
  ...serie(2, 'c2-lettres', 'Français', 'Lecture : identifier les mots, les lettres et les sons', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel mot commence par « ch » ?', choix: ['chat', 'sac', 'lune'], bonneReponse: 0 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quelle lettre manque ? b…teau', illustration: '⛵', choix: ['o', 'a', 'i'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel mot commence par la même lettre que « soleil » ?', choix: ['lapin', 'mouton', 'serpent'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Dans quel mot entends-tu le son « on » ?', choix: ['ballon', 'banane', 'tapis'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de syllabes dans « banane » ?', choix: ['2', '3', '4'], bonneReponse: 1, explication: 'ba – na – ne : 3 syllabes.' },
    { niveau: 'CE2', difficulte: 3, minutes: 2, type: 'choix', consigne: 'Quelle lettre manque ? l…pin', illustration: '🐰', choix: ['e', 'o', 'a'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 2, type: 'choix', consigne: 'Quel mot est rangé en premier dans le dictionnaire ?', choix: ['arbre', 'bateau', 'zèbre'], bonneReponse: 0 },
  ]),
];
