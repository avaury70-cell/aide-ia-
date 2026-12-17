import { Activite, Exercice } from '../core/exercices';
import { serie } from './outils';

/**
 * Cycle 1 (3 à 5 ans) : jeux ajoutés le 17/12/2026 (« il n'y a que 12 jeux » : la route se répétait).
 * Images, 3 choix au plus, aucune erreur punie. À relire par un enseignant.
 */

export const ACTIVITES_CYCLE1_SUITE: Activite[] = [
  { id: 'c1-formes', cycle: 1, titre: 'Les formes', texte: 'Rond, carré, triangle', mascotte: 'pixel', emoji: '🔺', matiere: 'Mathématiques' },
  { id: 'c1-suites', cycle: 1, titre: 'Les suites', texte: "Qu'est-ce qui vient après ?", mascotte: 'tic', emoji: '🔁', matiere: 'Mathématiques' },
  { id: 'c1-intrus', cycle: 1, titre: "L'intrus", texte: "Lequel n'est pas de la famille ?", mascotte: 'lenti', emoji: '🙈', matiere: 'Explorer le monde' },
  { id: 'c1-saisons', cycle: 1, titre: 'Les saisons', texte: 'Il fait chaud ou froid ?', mascotte: 'marmotte', emoji: '🌦️', matiere: 'Explorer le monde' },
  { id: 'c1-taille', cycle: 1, titre: 'Grand ou petit ?', texte: 'Compare les tailles', mascotte: 'lumi', emoji: '🐘', matiere: 'Mathématiques' },
];

export const EXERCICES_CYCLE1_SUITE: Exercice[] = [
  ...serie(1, 'c1-formes', 'Mathématiques', 'Explorer des formes', [
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Touche le rond', choix: ['🔵', '🟦', '🔺'], bonneReponse: 0 },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Touche le carré', choix: ['🔺', '🟩', '🟢'], bonneReponse: 1 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Touche le triangle', choix: ['⭕', '🟨', '🔺'], bonneReponse: 2 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: "Touche l'étoile", choix: ['🌙', '⭐', '❤️'], bonneReponse: 1 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Quelle forme ressemble à une roue ?', choix: ['🔺', '🟥', '⭕'], bonneReponse: 2 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Touche le cœur', choix: ['❤️', '🔷', '🔶'], bonneReponse: 0 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Quelle forme a 3 côtés ?', choix: ['🟦', '🔺', '⚪'], bonneReponse: 1, explication: 'Le triangle a 3 côtés et 3 pointes.' },
  ]),
  ...serie(1, 'c1-suites', 'Mathématiques', 'Explorer des suites organisées', [
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: "Qu'est-ce qui vient après ?", illustration: '🔴🔵🔴🔵🔴', choix: ['🔵', '🔴', '🟢'], bonneReponse: 0 },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: "Qu'est-ce qui vient après ?", illustration: '🍎🍌🍎🍌🍎', choix: ['🍎', '🍇', '🍌'], bonneReponse: 2 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: "Qu'est-ce qui vient après ?", illustration: '⭐⭐🌙⭐⭐🌙⭐⭐', choix: ['⭐', '🌙', '☀️'], bonneReponse: 1 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: "Qu'est-ce qui vient après ?", illustration: '🐶🐱🐶🐱🐶', choix: ['🐱', '🐶', '🐭'], bonneReponse: 0 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: "Qu'est-ce qui vient après ?", illustration: '🟥🟨🟦🟥🟨🟦🟥', choix: ['🟥', '🟦', '🟨'], bonneReponse: 2 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: "Qu'est-ce qui vient après ?", illustration: '🌱🌿🌳🌱🌿', choix: ['🌳', '🌱', '🌿'], bonneReponse: 0 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: "Qu'est-ce qui vient après ?", illustration: '1️⃣2️⃣3️⃣1️⃣2️⃣', choix: ['1️⃣', '3️⃣', '2️⃣'], bonneReponse: 1 },
  ]),
  ...serie(1, 'c1-intrus', 'Explorer le monde', 'Explorer le monde : trier et classer', [
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: "Touche celui qui n'est pas un animal", choix: ['🐶', '🚗', '🐱'], bonneReponse: 1 },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: "Touche celui qui n'est pas un fruit", choix: ['🍎', '🍌', '👟'], bonneReponse: 2 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Touche celui qui ne vole pas', choix: ['🐟', '🐦', '🦋'], bonneReponse: 0 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Touche celui qui ne se mange pas', choix: ['🍞', '🧸', '🧀'], bonneReponse: 1 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Touche celui qui ne roule pas', choix: ['🚲', '🚗', '⛵'], bonneReponse: 2 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: "Touche celui qui ne vit pas dans l'eau", choix: ['🐿️', '🐠', '🐙'], bonneReponse: 0 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: "Touche celui qui n'est pas un vêtement", choix: ['👕', '🥄', '🧢'], bonneReponse: 1 },
  ]),
  ...serie(1, 'c1-saisons', 'Explorer le monde', 'Se repérer dans le temps : les saisons et la météo', [
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Il neige ! Que mets-tu ?', choix: ['🩳', '🧤', '👙'], bonneReponse: 1 },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Il pleut ! Que prends-tu ?', choix: ['☂️', '🕶️', '🏖️'], bonneReponse: 0 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Il fait très chaud. Que mets-tu sur la tête ?', choix: ['🧣', '🧤', '🧢'], bonneReponse: 2 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Quand peut-on faire un bonhomme de neige ?', choix: ['☀️', '❄️', '🍂'], bonneReponse: 1 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'En automne, que voit-on tomber des arbres ?', choix: ['🍂', '🌸', '❄️'], bonneReponse: 0 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Au printemps, que voit-on pousser ?', choix: ['⛄', '🌸', '🍂'], bonneReponse: 1 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Que voit-on dans le ciel la nuit ?', choix: ['🌈', '☀️', '🌙'], bonneReponse: 2 },
  ]),
  ...serie(1, 'c1-taille', 'Mathématiques', 'Explorer des grandeurs : comparer', [
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Touche le plus gros animal', choix: ['🐭', '🐘', '🐥'], bonneReponse: 1 },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Touche le plus petit animal', choix: ['🐜', '🐴', '🐻'], bonneReponse: 0 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Lequel est le plus lourd ?', choix: ['🪶', '🎈', '🪨'], bonneReponse: 2 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Lequel est le plus haut ?', choix: ['⛺', '🏢', '🏠'], bonneReponse: 1 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Lequel va le plus vite ?', choix: ['🐌', '🐢', '🚀'], bonneReponse: 2 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Lequel est le plus long ?', choix: ['📎', '🐍', '🐞'], bonneReponse: 1 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Lequel est le plus petit ?', choix: ['🐟', '🐬', '🐳'], bonneReponse: 0 },
  ]),
];
