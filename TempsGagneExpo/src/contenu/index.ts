import { Activite, Exercice } from '../core/exercices';
import { ACTIVITES_CYCLE1, EXERCICES_CYCLE1 } from './cycle1';
import { ACTIVITES_CYCLE1_SUITE, EXERCICES_CYCLE1_SUITE } from './cycle1Suite';
import { ACTIVITES_CYCLE2, EXERCICES_CYCLE2 } from './cycle2';
import { ACTIVITES_CYCLE2_SUITE, EXERCICES_CYCLE2_SUITE } from './cycle2Suite';
import { ACTIVITES_CYCLE3, EXERCICES_CYCLE3 } from './cycle3';
import { ACTIVITES_CYCLE3_SUITE, EXERCICES_CYCLE3_SUITE } from './cycle3Suite';
import { ACTIVITES_CYCLE4, EXERCICES_CYCLE4 } from './cycle4';
import { ACTIVITES_CYCLE4_SUITE, EXERCICES_CYCLE4_SUITE } from './cycle4Suite';

/**
 * Contenu pédagogique, par cycle. Écrit en TypeScript plutôt qu'en JSON pour que Snack le charge sans
 * réglage ; la forme des données est la même que celle prévue pour les fichiers JSON.
 */
export const TOUS_LES_EXERCICES: Exercice[] = [
  ...EXERCICES_CYCLE1, ...EXERCICES_CYCLE2, ...EXERCICES_CYCLE3, ...EXERCICES_CYCLE4,
  ...EXERCICES_CYCLE1_SUITE, ...EXERCICES_CYCLE2_SUITE, ...EXERCICES_CYCLE3_SUITE, ...EXERCICES_CYCLE4_SUITE,
];
/** « Maths Expert » : 5 niveaux avec médailles, calculs tirés au hasard (`src/core/mathsExpert.ts`). */
export const ACTIVITES_EXPERT: Activite[] = [1, 2, 3, 4].map((cycle) => ({
  id: `c${cycle}-expert`,
  cycle,
  titre: cycle === 1 ? 'Petit génie des nombres' : 'Maths Expert',
  texte: '5 niveaux, 5 médailles à gagner',
  mascotte: 'pixel',
  emoji: '🏆',
  matiere: 'Mathématiques',
}));

/** Les jeux ajoutés le 17/12/2026 alternent avec les premiers, pour varier la route de l'île. */
function entrelacer(a: Activite[], b: Activite[]): Activite[] {
  const liste: Activite[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) liste.push(a[i]);
    if (b[i]) liste.push(b[i]);
  }
  return liste;
}

export const TOUTES_LES_ACTIVITES: Activite[] = [
  ...entrelacer(ACTIVITES_CYCLE1, ACTIVITES_CYCLE1_SUITE),
  ...entrelacer(ACTIVITES_CYCLE2, ACTIVITES_CYCLE2_SUITE),
  ...entrelacer(ACTIVITES_CYCLE3, ACTIVITES_CYCLE3_SUITE),
  ...entrelacer(ACTIVITES_CYCLE4, ACTIVITES_CYCLE4_SUITE),
  ...ACTIVITES_EXPERT,
];

export function activitesDuCycle(cycle: number): Activite[] {
  return TOUTES_LES_ACTIVITES.filter((a) => a.cycle === cycle);
}

export function exercicesDuCycle(cycle: number): Exercice[] {
  return TOUS_LES_EXERCICES.filter((e) => e.cycle === cycle);
}
