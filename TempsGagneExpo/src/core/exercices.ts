import { Mascotte } from './mascotte';

/**
 * Moteur d'exercices (étape 4). Les exercices sont rangés par cycle dans `src/contenu/`.
 * Tout se fait au toucher : choisir une réponse, retrouver des paires, remettre dans l'ordre,
 * ou écouter un mot (dictée, seul son de l'app) et choisir la bonne écriture.
 */

export type TypeExercice = 'choix' | 'paires' | 'ordre' | 'dictee';

export type Exercice = {
  id: string;
  /** Cycle de l'Éducation nationale (1 à 4). */
  cycle: number;
  /** Classe visée (PS… 3e). */
  niveau: string;
  matiere: string;
  /** Domaine du programme (intitulé officiel abrégé). */
  domaine: string;
  /** Activité (jeu) à laquelle appartient l'exercice. */
  activite: string;
  /** 1 (facile), 2 ou 3 (difficile). */
  difficulte: number;
  /** Minutes gagnées si la réponse est juste. */
  minutes: number;
  /** Contenu à faire relire par un enseignant avant publication. */
  aRelire: boolean;
  type: TypeExercice;
  consigne: string;
  /** Grand dessin (emoji) au-dessus des réponses. */
  illustration?: string;
  /** L'illustration est montrée en ombre (jeu des ombres). */
  ombre?: boolean;
  /** Réponses proposées (choix, dictée). */
  choix?: string[];
  /** Position de la bonne réponse dans `choix`. */
  bonneReponse?: number;
  /** Mot lu à voix haute (dictée). */
  mot?: string;
  /** Paires à retrouver (memory). */
  paires?: [string, string][];
  /** Éléments dans le bon ordre (ils sont mélangés à l'affichage). */
  elements?: string[];
  /** Petite explication montrée après la réponse. */
  explication?: string;
  /** Secondes pour répondre (quiz chrono) ; aucune limite si absent. */
  chrono?: number;
};

export type Activite = {
  id: string;
  cycle: number;
  titre: string;
  texte: string;
  mascotte: Mascotte;
  /** Grand emoji de l'activité (sur l'île aux jeux). */
  emoji: string;
  matiere: string;
};

/** Nombre d'exercices d'une partie. */
export const EXERCICES_PAR_PARTIE = 5;

// ——— Difficulté adaptée : monte après 3 réussites de suite, baisse après 2 échecs de suite ———

export type Niveau = { difficulte: number; reussites: number; echecs: number };

export const NIVEAU_INITIAL: Niveau = { difficulte: 1, reussites: 0, echecs: 0 };
export const DIFFICULTE_MIN = 1;
export const DIFFICULTE_MAX = 3;

export function apresReponse(n: Niveau, juste: boolean): Niveau {
  if (juste) {
    const reussites = n.reussites + 1;
    if (reussites >= 3 && n.difficulte < DIFFICULTE_MAX) return { difficulte: n.difficulte + 1, reussites: 0, echecs: 0 };
    return { difficulte: n.difficulte, reussites, echecs: 0 };
  }
  const echecs = n.echecs + 1;
  if (echecs >= 2 && n.difficulte > DIFFICULTE_MIN) return { difficulte: n.difficulte - 1, reussites: 0, echecs: 0 };
  return { difficulte: n.difficulte, reussites: 0, echecs };
}

/** Mélange (Fisher-Yates). `hasard` est injectable pour les tests. */
export function melanger<T>(liste: T[], hasard: () => number = Math.random): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/**
 * Choisit les exercices d'une partie : ceux de l'activité, les plus proches de la difficulté visée d'abord,
 * sans répéter les derniers faits quand c'est possible.
 */
export function choisirExercices(
  tous: Exercice[],
  activite: string,
  difficulte: number,
  dejaFaits: string[] = [],
  nombre: number = EXERCICES_PAR_PARTIE,
  hasard: () => number = Math.random,
): Exercice[] {
  const candidats = tous.filter((e) => e.activite === activite);
  const nouveaux = candidats.filter((e) => !dejaFaits.includes(e.id));
  const reserve = nouveaux.length >= Math.min(nombre, candidats.length) ? nouveaux : candidats;
  const tries = melanger(reserve, hasard).sort((a, b) => Math.abs(a.difficulte - difficulte) - Math.abs(b.difficulte - difficulte));
  return tries.slice(0, nombre);
}

/** Vérifie qu'un exercice est complet et jouable (utilisé par les tests sur tout le contenu). */
export function problemesExercice(e: Exercice): string[] {
  const p: string[] = [];
  if (!e.id || !e.consigne) p.push('id ou consigne manquant');
  if (!(e.cycle >= 1 && e.cycle <= 4)) p.push('cycle hors de 1–4');
  if (!(e.difficulte >= DIFFICULTE_MIN && e.difficulte <= DIFFICULTE_MAX)) p.push('difficulté hors de 1–3');
  if (!(e.minutes >= 1 && e.minutes <= 5)) p.push('minutes hors de 1–5');
  if (e.type === 'choix' || e.type === 'dictee') {
    const n = e.choix?.length ?? 0;
    if (n < 2 || n > 4) p.push('il faut 2 à 4 réponses');
    if (e.cycle === 1 && n > 3) p.push('3 réponses au plus chez les 3–5 ans');
    if (e.bonneReponse === undefined || e.bonneReponse < 0 || e.bonneReponse >= n) p.push('bonne réponse absente');
    if (e.choix && new Set(e.choix).size !== e.choix.length) p.push('réponses en double');
  }
  if (e.type === 'dictee') {
    if (!e.mot) p.push('mot à lire absent');
    else if (e.choix && e.bonneReponse !== undefined && e.choix[e.bonneReponse] !== e.mot) p.push('la bonne réponse doit être le mot lu');
  }
  if (e.type === 'paires' && (!e.paires || e.paires.length < 2 || e.paires.length > 6)) p.push('il faut 2 à 6 paires');
  if (e.type === 'ordre' && (!e.elements || e.elements.length < 3 || e.elements.length > 5)) p.push('il faut 3 à 5 éléments');
  return p;
}
