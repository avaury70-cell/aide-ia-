import { Exercice } from '../core/exercices';

type Champs = Omit<Exercice, 'id' | 'cycle' | 'activite' | 'matiere' | 'domaine' | 'aRelire'>;

/**
 * Fabrique les exercices d'une activité : cycle, matière et domaine sont communs.
 * Tout le contenu est marqué « à relire par un enseignant » (aRelire) avant publication.
 */
export function serie(cycle: number, activite: string, matiere: string, domaine: string, liste: Champs[]): Exercice[] {
  return liste.map((e, i) => ({ ...e, id: `${activite}-${i + 1}`, cycle, activite, matiere, domaine, aRelire: true }));
}
