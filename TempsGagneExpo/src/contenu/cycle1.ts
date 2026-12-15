import { Activite, Exercice } from '../core/exercices';
import { serie } from './outils';

/** Cycle 1 (PS, MS, GS — 3 à 5 ans) : des images, 3 choix au plus, aucune erreur punie. */

export const ACTIVITES_CYCLE1: Activite[] = [
  { id: 'c1-couleurs', cycle: 1, titre: 'Les couleurs', texte: 'Trouve la bonne couleur', mascotte: 'marmotte', emoji: '🎨', matiere: 'Activités artistiques' },
  { id: 'c1-compter', cycle: 1, titre: 'Compter', texte: 'Compte avec la marmotte', mascotte: 'pixel', emoji: '🔢', matiere: 'Mathématiques' },
  { id: 'c1-ombres', cycle: 1, titre: 'Les ombres', texte: 'À qui est cette ombre ?', mascotte: 'lenti', emoji: '🌓', matiere: 'Explorer le monde' },
  { id: 'c1-paires', cycle: 1, titre: 'Les paires', texte: 'Qui va avec qui ?', mascotte: 'tic', emoji: '🃏', matiere: 'Explorer le monde' },
  { id: 'c1-histoire', cycle: 1, titre: 'Histoire en images', texte: "Remets l'histoire dans l'ordre", mascotte: 'lumi', emoji: '📚', matiere: 'Langage' },
];

export const EXERCICES_CYCLE1: Exercice[] = [
  ...serie(1, 'c1-couleurs', 'Activités artistiques', 'Observer et nommer les couleurs', [
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Touche le fruit rouge', choix: ['🍓', '🍌', '🥝'], bonneReponse: 0 },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Touche le fruit jaune', choix: ['🍇', '🍋', '🍓'], bonneReponse: 1 },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Touche le rond bleu', choix: ['🔴', '🟢', '🔵'], bonneReponse: 2 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Touche ce qui est vert', choix: ['🐸', '🐷', '🐥'], bonneReponse: 0 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Touche le carré orange', choix: ['🟪', '🟧', '🟫'], bonneReponse: 1 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Touche ce qui est blanc', choix: ['☃️', '🍫', '🍅'], bonneReponse: 0 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Le bleu et le jaune mélangés donnent…', choix: ['🟩', '🟥', '🟪'], bonneReponse: 0, explication: 'Bleu + jaune = vert !' },
  ]),
  ...serie(1, 'c1-compter', 'Mathématiques', 'Les nombres : dénombrer jusqu’à 10', [
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Combien de pommes ?', illustration: '🍎🍎', choix: ['1', '2', '3'], bonneReponse: 1 },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Combien de ballons ?', illustration: '🎈🎈🎈', choix: ['3', '2', '4'], bonneReponse: 0 },
    { niveau: 'MS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'Combien d’étoiles ?', illustration: '⭐⭐⭐⭐', choix: ['5', '3', '4'], bonneReponse: 2 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Combien de poissons ?', illustration: '🐟🐟🐟🐟🐟', choix: ['5', '6', '4'], bonneReponse: 0 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'Combien de fleurs ?', illustration: '🌼🌼🌼🌼🌼🌼', choix: ['7', '6', '5'], bonneReponse: 1 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Combien de coccinelles ?', illustration: '🐞🐞🐞🐞🐞🐞🐞🐞', choix: ['9', '7', '8'], bonneReponse: 2 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Combien de bonbons ?', illustration: '🍬🍬🍬🍬🍬🍬🍬🍬🍬🍬', choix: ['10', '9', '8'], bonneReponse: 0 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'Où y a-t-il le plus de ballons ?', choix: ['🎈🎈', '🎈🎈🎈🎈', '🎈'], bonneReponse: 1 },
  ]),
  ...serie(1, 'c1-ombres', 'Explorer le monde', 'Explorer les formes et les objets', [
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'À qui est cette ombre ?', illustration: '🐘', ombre: true, choix: ['🐘', '🐭', '🐔'], bonneReponse: 0 },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'choix', consigne: 'À qui est cette ombre ?', illustration: '🐰', ombre: true, choix: ['🐢', '🐰', '🐟'], bonneReponse: 1 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'À qui est cette ombre ?', illustration: '🦒', ombre: true, choix: ['🐴', '🐪', '🦒'], bonneReponse: 2 },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'choix', consigne: 'À quoi est cette ombre ?', illustration: '✂️', ombre: true, choix: ['✂️', '🔑', '🥄'], bonneReponse: 0 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'À qui est cette ombre ?', illustration: '🦋', ombre: true, choix: ['🐝', '🦋', '🐞'], bonneReponse: 1 },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'choix', consigne: 'À quoi est cette ombre ?', illustration: '🚲', ombre: true, choix: ['🛴', '🚗', '🚲'], bonneReponse: 2 },
  ]),
  ...serie(1, 'c1-paires', 'Explorer le monde', 'Le vivant et les objets du quotidien', [
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'paires', consigne: 'Retrouve les images pareilles', paires: [['🐶', '🐶'], ['🐱', '🐱']] },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'paires', consigne: 'Retrouve les images pareilles', paires: [['🍎', '🍎'], ['🚗', '🚗'], ['⭐', '⭐']] },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'paires', consigne: 'Qui donne quoi ?', paires: [['🐔', '🥚'], ['🐄', '🥛'], ['🐝', '🍯']] },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'paires', consigne: 'Qui devient qui ?', paires: [['🐣', '🐔'], ['🐛', '🦋'], ['🌱', '🌳']] },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'paires', consigne: 'Qui va avec qui ?', paires: [['🔑', '🚪'], ['🪥', '🦷'], ['🧦', '🦶'], ['🧤', '✋']] },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'paires', consigne: 'Où vit-il ?', paires: [['🐟', '🌊'], ['🐦', '🪺'], ['🐝', '🌸'], ['🐻‍❄️', '🧊']] },
  ]),
  ...serie(1, 'c1-histoire', 'Langage', 'Mobiliser le langage : raconter dans l’ordre', [
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'ordre', consigne: "Touche les images dans l'ordre : le poussin naît", elements: ['🥚', '🐣', '🐥'] },
    { niveau: 'PS', difficulte: 1, minutes: 1, type: 'ordre', consigne: "Touche les images dans l'ordre : l'arbre pousse", elements: ['🌱', '🌿', '🌳'] },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'ordre', consigne: "Touche les images dans l'ordre : le bonhomme de neige", elements: ['❄️', '⛄', '💧'] },
    { niveau: 'MS', difficulte: 2, minutes: 1, type: 'ordre', consigne: "Touche les images dans l'ordre : je m'habille pour sortir", elements: ['🧦', '👟', '🚶'] },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'ordre', consigne: "Touche les images dans l'ordre : le matin", elements: ['🛏️', '🥣', '🪥', '🎒'] },
    { niveau: 'GS', difficulte: 3, minutes: 1, type: 'ordre', consigne: "Touche les images dans l'ordre : la chenille", elements: ['🥚', '🐛', '🦋'] },
  ]),
];
