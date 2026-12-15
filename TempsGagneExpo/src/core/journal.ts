/** Événements notés sur l'iPhone de l'enfant, affichés dans le journal du parent (synchronisés à l'étape 6). */
export type GenreEvenement =
  | 'demandeGagnerDuTemps'
  | 'fermeturePause'
  | 'autorisationPerdue'
  | 'autorisationRetrouvee'
  | 'pauseActivee'
  | 'pauseSuspendue'
  | 'codeParentBloque';

export type EvenementJournal = { genre: GenreEvenement; date: number };

export const TAILLE_MAX_JOURNAL = 200;

export const LIBELLE_EVENEMENT: Record<GenreEvenement, string> = {
  demandeGagnerDuTemps: 'A touché « Gagner du temps » sur une app en pause',
  fermeturePause: 'A fermé une app en pause',
  autorisationPerdue: "⚠️ Autorisation Temps d'écran retirée : le blocage ne fonctionne plus",
  autorisationRetrouvee: "Autorisation Temps d'écran rétablie",
  pauseActivee: 'Pause activée ou apps modifiées',
  pauseSuspendue: 'Pause suspendue par le parent',
  codeParentBloque: "Trop d'essais de code parent",
};

/** Ajoute un événement en gardant les 200 derniers. */
export function ajouterEvenement(journal: EvenementJournal[], evenement: EvenementJournal): EvenementJournal[] {
  return [...journal, evenement].slice(-TAILLE_MAX_JOURNAL);
}
