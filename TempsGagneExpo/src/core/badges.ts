/** Badges de Lumi : sa lumière grandit avec la progression. Calculés à partir de simples compteurs. */

export type Statistiques = {
  partiesJouees: number;
  bonnesReponses: number;
  tachesValidees: number;
  /** Jours différents où l'enfant a joué (« 2026-12-15 »…), 30 derniers au plus. */
  joursJoues: string[];
};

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

export function noterPartie(s: Statistiques, bonnes: number, jour: string): Statistiques {
  const jours = s.joursJoues.includes(jour) ? s.joursJoues : [...s.joursJoues, jour].slice(-30);
  return { ...s, partiesJouees: s.partiesJouees + 1, bonnesReponses: s.bonnesReponses + bonnes, joursJoues: jours };
}
