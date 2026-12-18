import { Chemin, etoilesPour, noterEtape } from './chemin';
import { CompteRendu, ErreurNotee, comptesRendusGardes, noterDansCompteRendu, rangerCompteRendu } from './compteRendu';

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
  /** Le chemin de l'île : étoiles par étape jouée. */
  chemin?: Chemin;
  /** Compte rendu du jour pour le parent, et celui du dernier jour joué avant. */
  compteRendu?: CompteRendu;
  compteRenduAvant?: CompteRendu;
  /** Comptes rendus des 7 derniers jours joués (18/12/2026), partagés avec le parent. */
  comptesRendus?: CompteRendu[];
  /** Les dernières parties (100 au plus), pour la page « Résultats » du parent. */
  parties?: PartieResumee[];
};

/** Une partie, telle que le parent la voit dans « Résultats ». */
export type PartieResumee = {
  /** Heure de fin (horodatage). */
  quand: number;
  /** « 2026-12-17 » */
  jour: string;
  /** Titre du jeu. */
  jeu: string;
  matiere: string;
  bonnes: number;
  questions: number;
  /** Minutes gagnées (0 si le parent n'a pas activé « temps à gagner »). */
  minutes: number;
};

export const PARTIES_GARDEES = 100;

/** Ce que la partie apporte en plus des bonnes réponses. */
export type InfosPartie = {
  matiere?: string;
  activite?: string;
  niveauExpertReussi?: number;
  /** Étape du chemin jouée (absente : partie lancée hors du chemin). */
  etape?: number;
  /** Nombre de questions de la partie. */
  questions?: number;
  /** Minutes vraiment ajoutées. */
  minutes?: number;
  /** Questions ratées (pour le compte rendu du parent). */
  erreurs?: ErreurNotee[];
  /** Titre du jeu et heure de fin (pour la liste des parties du parent). */
  titre?: string;
  quand?: number;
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

export function noterPartie(s: Statistiques, bonnes: number, jour: string, infos: InfosPartie = {}): Statistiques {
  const jours = s.joursJoues.includes(jour) ? s.joursJoues : [...s.joursJoues, jour].slice(-30);
  const parMatiere = { ...(s.parMatiere ?? {}) };
  if (infos.matiere) parMatiere[infos.matiere] = (parMatiere[infos.matiere] ?? 0) + bonnes;
  const expert = { ...(s.expert ?? {}) };
  if (infos.activite && infos.niveauExpertReussi) {
    expert[infos.activite] = Math.max(expert[infos.activite] ?? 0, infos.niveauExpertReussi);
  }
  const questions = infos.questions ?? 0;
  const chemin = infos.etape ? noterEtape(s.chemin, infos.etape, etoilesPour(bonnes, questions)) : s.chemin;
  // Un nouveau jour : le compte rendu d'avant est gardé pour « hier ».
  const nouveauJour = !!s.compteRendu && s.compteRendu.jour !== jour;
  const compteRendu = noterDansCompteRendu(s.compteRendu, jour, {
    matiere: infos.matiere ?? 'Autre',
    bonnes,
    questions,
    minutes: infos.minutes ?? 0,
    erreurs: infos.erreurs ?? [],
  });
  return {
    ...s,
    partiesJouees: s.partiesJouees + 1,
    bonnesReponses: s.bonnesReponses + bonnes,
    joursJoues: jours,
    parMatiere,
    expert,
    chemin,
    compteRendu,
    compteRenduAvant: nouveauJour ? s.compteRendu : s.compteRenduAvant,
    comptesRendus: rangerCompteRendu(comptesRendusGardes(s), compteRendu),
    parties: [
      ...(s.parties ?? []),
      {
        quand: infos.quand ?? Date.now(),
        jour,
        jeu: infos.titre ?? infos.activite ?? 'Jeu',
        matiere: infos.matiere ?? 'Autre',
        bonnes,
        questions,
        minutes: infos.minutes ?? 0,
      },
    ].slice(-PARTIES_GARDEES),
  };
}

/** Meilleur niveau de Maths Expert réussi pour une activité (0 : aucun). */
export function niveauExpertDe(s: Statistiques, activite: string): number {
  return (s.expert ?? {})[activite] ?? 0;
}
