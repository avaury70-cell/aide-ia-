/** Événements notés sur l'iPhone de l'enfant, affichés dans le journal du parent (synchronisés à l'étape 6). */
export type GenreEvenement =
  | 'demandeGagnerDuTemps'
  | 'fermeturePause'
  | 'autorisationPerdue'
  | 'autorisationRetrouvee'
  | 'pauseActivee'
  | 'pauseSuspendue'
  | 'codeParentBloque'
  | 'partieTerminee'
  | 'tempsOuvert'
  | 'tempsTermine'
  | 'tacheTerminee'
  | 'tacheAnnulee'
  | 'tacheValidee'
  | 'positionActivee'
  | 'positionDesactivee'
  | 'ecranBloque'
  | 'ecranDebloque'
  | 'tempsDonne'
  | 'tempsArrete'
  | 'tempsRetire'
  | 'reglagesRecus'
  | 'telephoneRelie'
  | 'pauseObligatoire';

export type EvenementJournal = {
  genre: GenreEvenement;
  date: number;
  /** Temps ajouté (positif) ou retiré (négatif), en minutes, s'il y en a. */
  minutes?: number;
};

/** Événements qui changent le temps de l'enfant (historique « + 15 min / − 10 min »). */
export function mouvementsDeTemps(journal: EvenementJournal[]): EvenementJournal[] {
  return journal.filter((e) => typeof e.minutes === 'number' && e.minutes !== 0);
}

export const TAILLE_MAX_JOURNAL = 200;

export const LIBELLE_EVENEMENT: Record<GenreEvenement, string> = {
  demandeGagnerDuTemps: 'A touché « Gagner du temps » sur une app en pause',
  fermeturePause: 'A fermé une app en pause',
  autorisationPerdue: "⚠️ Autorisation Temps d'écran retirée : le blocage ne fonctionne plus",
  autorisationRetrouvee: "Autorisation Temps d'écran rétablie",
  pauseActivee: 'Pause activée ou apps modifiées',
  pauseSuspendue: 'Pause suspendue par le parent',
  codeParentBloque: "Trop d'essais de code parent",
  partieTerminee: 'A fini une partie de jeu',
  tempsOuvert: 'A ouvert ses apps avec son temps gagné',
  tempsTermine: 'Temps gagné terminé : les apps sont de nouveau en pause',
  tacheTerminee: 'A fini une tâche : à vérifier',
  tacheAnnulee: 'A annulé « J’ai fini » : pas encore fini',
  tacheValidee: 'Tâche validée par le parent',
  positionActivee: 'Position activée par le parent',
  positionDesactivee: 'Position désactivée par le parent',
  ecranBloque: "Écran bloqué par le parent",
  ecranDebloque: "Écran débloqué par le parent",
  tempsDonne: 'Temps donné par le parent',
  tempsArrete: 'Temps en cours arrêté par le parent',
  tempsRetire: 'Temps retiré par le parent',
  reglagesRecus: "Réglages changés depuis l'iPhone du parent",
  telephoneRelie: "iPhone relié à celui du parent",
  pauseObligatoire: "Pause obligatoire : trop d'écran d'affilée",
};

/** Ajoute un événement en gardant les 200 derniers. */
export function ajouterEvenement(journal: EvenementJournal[], evenement: EvenementJournal): EvenementJournal[] {
  return [...journal, evenement].slice(-TAILLE_MAX_JOURNAL);
}
