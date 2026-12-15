import { Activite, Exercice } from '../core/exercices';
import { ACTIVITES_CYCLE1, EXERCICES_CYCLE1 } from './cycle1';
import { ACTIVITES_CYCLE2, EXERCICES_CYCLE2 } from './cycle2';
import { ACTIVITES_CYCLE3, EXERCICES_CYCLE3 } from './cycle3';
import { ACTIVITES_CYCLE4, EXERCICES_CYCLE4 } from './cycle4';

/**
 * Contenu pédagogique, par cycle. Écrit en TypeScript plutôt qu'en JSON pour que Snack le charge sans
 * réglage ; la forme des données est la même que celle prévue pour les fichiers JSON.
 */
export const TOUS_LES_EXERCICES: Exercice[] = [...EXERCICES_CYCLE1, ...EXERCICES_CYCLE2, ...EXERCICES_CYCLE3, ...EXERCICES_CYCLE4];
export const TOUTES_LES_ACTIVITES: Activite[] = [...ACTIVITES_CYCLE1, ...ACTIVITES_CYCLE2, ...ACTIVITES_CYCLE3, ...ACTIVITES_CYCLE4];

export function activitesDuCycle(cycle: number): Activite[] {
  return TOUTES_LES_ACTIVITES.filter((a) => a.cycle === cycle);
}

export function exercicesDuCycle(cycle: number): Exercice[] {
  return TOUS_LES_EXERCICES.filter((e) => e.cycle === cycle);
}
