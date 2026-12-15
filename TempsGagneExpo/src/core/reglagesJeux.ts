/**
 * Réglages du parent pour chaque jeu : actif ou non, et minutes gagnées par partie.
 * Plus deux réglages communs : la difficulté (automatique ou imposée) et les bonnes réponses exigées.
 */

export type ReglageJeu = {
  /** Le jeu apparaît sur l'île aux jeux. */
  actif: boolean;
  /** Minutes gagnées pour une partie parfaite (5 bonnes réponses sur 5). */
  minutes: number;
};

/** Minutes par partie proposées par défaut, selon le cycle (1 à 4). */
export function minutesParDefaut(cycle: number): number {
  if (cycle === 1) return 5;
  if (cycle === 4) return 15;
  return 10;
}

/** Valeurs proposées au parent pour les minutes d'une partie. */
export const CHOIX_MINUTES_JEU: number[] = [1, 2, 3, 5, 10, 15, 20, 25, 30, 45, 60];

/** Valeur suivante (sens 1) ou précédente (sens −1) dans CHOIX_MINUTES_JEU. */
export function decalerMinutesJeu(minutes: number, sens: number): number {
  const liste = CHOIX_MINUTES_JEU;
  if (sens > 0) return liste.find((m) => m > minutes) ?? liste[liste.length - 1];
  const plusPetites = liste.filter((m) => m < minutes);
  return plusPetites.length > 0 ? plusPetites[plusPetites.length - 1] : liste[0];
}

/** Réglage d'un jeu : celui du parent, sinon actif avec les minutes par défaut du cycle. */
export function reglageDuJeu(reglages: Record<string, ReglageJeu> | undefined, activite: string, cycle: number): ReglageJeu {
  const r = reglages ? reglages[activite] : undefined;
  return {
    actif: r ? r.actif !== false : true,
    minutes: r && Number.isFinite(r.minutes) && r.minutes > 0 ? r.minutes : minutesParDefaut(cycle),
  };
}

/**
 * Minutes gagnées à la fin d'une partie.
 * - 3–5 ans (bienveillant) : toute la récompense, aucune erreur n'est punie.
 * - seuil = 0 : au prorata des bonnes réponses (3 sur 5 → 3/5 des minutes, arrondi).
 * - seuil > 0 : toute la récompense si au moins « seuil » bonnes réponses, sinon rien.
 */
export function minutesGagnees(minutesJeu: number, bonnes: number, total: number, bienveillant: boolean, seuil: number): number {
  if (total <= 0 || minutesJeu <= 0) return 0;
  if (bienveillant) return minutesJeu;
  if (seuil > 0) return bonnes >= Math.min(seuil, total) ? minutesJeu : 0;
  return Math.round((minutesJeu * Math.max(0, Math.min(bonnes, total))) / total);
}

/** Choix de difficulté du parent : null = automatique (s'adapte), sinon 1, 2 ou 3. */
export const CHOIX_DIFFICULTE: { valeur: number | null; libelle: string }[] = [
  { valeur: null, libelle: 'Automatique' },
  { valeur: 1, libelle: 'Facile' },
  { valeur: 2, libelle: 'Moyen' },
  { valeur: 3, libelle: 'Difficile' },
];

/** Choix des bonnes réponses exigées : 0 = au prorata. */
export const CHOIX_SEUIL: { valeur: number; libelle: string }[] = [
  { valeur: 0, libelle: 'Au prorata' },
  { valeur: 3, libelle: '3 sur 5' },
  { valeur: 4, libelle: '4 sur 5' },
  { valeur: 5, libelle: '5 sur 5' },
];
