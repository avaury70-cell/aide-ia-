/**
 * Rangs et médailles par matière : chaque bonne réponse dans une matière fait monter l'enfant
 * de rang (5 rangs, 5 médailles). Les mêmes médailles récompensent les 5 niveaux de Maths Expert.
 */

export type Medaille = 'bronze' | 'argent' | 'or' | 'trophee' | 'diamant';

export type Rang = { niveau: number; nom: string; medaille: Medaille; seuil: number };

export const RANGS: Rang[] = [
  { niveau: 1, nom: 'Apprenti', medaille: 'bronze', seuil: 5 },
  { niveau: 2, nom: 'Explorateur', medaille: 'argent', seuil: 20 },
  { niveau: 3, nom: 'Champion', medaille: 'or', seuil: 50 },
  { niveau: 4, nom: 'Super-As', medaille: 'trophee', seuil: 100 },
  { niveau: 5, nom: 'Légende', medaille: 'diamant', seuil: 200 },
];

export const NOM_MEDAILLE: Record<Medaille, string> = {
  bronze: 'médaille de bronze',
  argent: "médaille d'argent",
  or: "médaille d'or",
  trophee: 'coupe',
  diamant: 'diamant',
};

export type EtatRang = {
  /** Rang atteint (null : pas encore de médaille). */
  rang: Rang | null;
  /** Rang suivant (null : Légende, le plus haut). */
  prochain: Rang | null;
  /** Bonnes réponses qu'il manque pour le rang suivant. */
  restant: number;
  /** Avancée vers le rang suivant, de 0 à 1. */
  part: number;
};

export function rangDe(bonnes: number): EtatRang {
  let rang: Rang | null = null;
  for (const r of RANGS) if (bonnes >= r.seuil) rang = r;
  const prochain = RANGS.find((r) => bonnes < r.seuil) ?? null;
  if (!prochain) return { rang, prochain: null, restant: 0, part: 1 };
  const depuis = rang ? rang.seuil : 0;
  return { rang, prochain, restant: prochain.seuil - bonnes, part: (bonnes - depuis) / (prochain.seuil - depuis) };
}

/** Médaille d'un niveau de Maths Expert (1 → bronze … 5 → diamant). */
export function medailleDuNiveau(niveau: number): Medaille {
  return RANGS[Math.max(0, Math.min(RANGS.length - 1, niveau - 1))].medaille;
}
