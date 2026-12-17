/** Badges de Lumi : sa lumière grandit avec la progression. Calculés à partir de simples compteurs. */

export type Statistiques = {
  partiesJouees: number;
  bonnesReponses: number;
  tachesValidees: number;
  /** Jours différents où l'enfant a joué (« 2026-12-15 »…), 30 derniers au plus. */
  joursJoues: string[];
  /** Bonnes réponses par matière (« Mathématiques » → 37) : rangs et médailles (`rangs.ts`). */
  parMatiere?: Record<string, number>;
  /** Maths Expert : meilleur niveau réussi par activité (« c2-expert » → 3). */
  expert?: Record<string, number>;
};

/** Ce que la partie apporte en plus des bonnes réponses. */
export type InfosPartie = { matiere?: string; activite?: string; niveauExpertReussi?: number };

export const STATS_VIDES: Statistiques = { partiesJouees: 0, bonnesReponses: 0, tachesValidees: 0, joursJoues: [] };

export type Badge = { id: string; titre: string; emoji: string; texte: string; obtenu: boolean };

export function badges(s: Statistiques): Badge[] {
  return [
    { id: 'premier', titre: 'Premier défi', emoji: '🌟', texte: 'Finir une partie', obtenu: s.partiesJouees >= 1 },
    { id: 'dix', titre: 'Explorateur', emoji: '🧭', texte: 'Finir 10 parties', obtenu: s.partiesJouees >= 10 },
    { id: 'cinquante', titre: 'Tête bien pleine', emoji: '🧠', texte: '50 bonnes réponses', obtenu: s.bonnesReponses >= 50 },
    { id: 'aide', titre: 'Coup de main', emoji: '🦔', texte: '3 tâches validées', obtenu: s.tachesValidees >= 3 },
    { id: 'semaine', titre: 'Régulier', emoji: '📅', texte: 'Jouer 5 jours différents', obtenu: s.joursJoues.length >= 5 },
  ];
}

/** Lumière de Lumi, de 0 à 1 : part des badges obtenus. */
export function lumiere(s: Statistiques): number {
  const liste = badges(s);
  return liste.filter((b) => b.obtenu).length / liste.length;
}

export function noterPartie(s: Statistiques, bonnes: number, jour: string, infos: InfosPartie = {}): Statistiques {
  const jours = s.joursJoues.includes(jour) ? s.joursJoues : [...s.joursJoues, jour].slice(-30);
  const parMatiere = { ...(s.parMatiere ?? {}) };
  if (infos.matiere) parMatiere[infos.matiere] = (parMatiere[infos.matiere] ?? 0) + bonnes;
  const expert = { ...(s.expert ?? {}) };
  if (infos.activite && infos.niveauExpertReussi) {
    expert[infos.activite] = Math.max(expert[infos.activite] ?? 0, infos.niveauExpertReussi);
  }
  return { ...s, partiesJouees: s.partiesJouees + 1, bonnesReponses: s.bonnesReponses + bonnes, joursJoues: jours, parMatiere, expert };
}

/** Meilleur niveau de Maths Expert réussi pour une activité (0 : aucun). */
export function niveauExpertDe(s: Statistiques, activite: string): number {
  return (s.expert ?? {})[activite] ?? 0;
}
