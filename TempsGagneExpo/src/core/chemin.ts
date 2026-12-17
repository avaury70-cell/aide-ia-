/**
 * Le chemin de l'île (refait le 17/12/2026) : une longue route d'étapes numérotées, une partie par étape.
 * Les jeux se suivent le long du chemin. Rien n'est jamais bloqué : l'enfant peut jouer n'importe quelle
 * étape ; on retient seulement les étoiles gagnées à chaque étape (le « vrai suivi »).
 */

/** Étoiles d'une étape (0 à 3) selon les bonnes réponses. */
export function etoilesPour(bonnes: number, total: number): number {
  if (total <= 0 || bonnes <= 0) return 0;
  if (bonnes >= total) return 3;
  if (bonnes / total >= 0.6) return 2;
  return 1;
}

/** Étoiles par étape (« 12 » → 3). Une étape présente est une étape jouée. */
export type Chemin = Record<string, number>;

/** Enregistre une étape jouée ; on garde le meilleur nombre d'étoiles. */
export function noterEtape(chemin: Chemin | undefined, etape: number, etoiles: number): Chemin {
  const c = { ...(chemin ?? {}) };
  const avant = c[String(etape)];
  c[String(etape)] = avant === undefined ? etoiles : Math.max(avant, etoiles);
  return c;
}

export function etapeJouee(chemin: Chemin | undefined, etape: number): boolean {
  return (chemin ?? {})[String(etape)] !== undefined;
}

/** Étape où se trouve l'enfant : la première pas encore jouée (les étapes commencent à 1). */
export function etapeActuelle(chemin: Chemin | undefined): number {
  let n = 1;
  while (etapeJouee(chemin, n)) n++;
  return n;
}

/** Total des étoiles gagnées sur le chemin. */
export function totalEtoiles(chemin: Chemin | undefined): number {
  return Object.values(chemin ?? {}).reduce((a, b) => a + b, 0);
}

/** Le jeu d'une étape : les jeux se suivent dans l'ordre, puis recommencent. */
export function indexJeuDeEtape(etape: number, nombreDeJeux: number): number {
  if (nombreDeJeux <= 0) return -1;
  return (etape - 1) % nombreDeJeux;
}

/** Une zone tous les 10 pas, chacune avec son décor. */
export const ETAPES_PAR_ZONE = 10;

export type Zone = { numero: number; nom: string; fond: [string, string]; decors: string[] };

export const ZONES: Zone[] = [
  { numero: 1, nom: 'La plage', fond: ['#FFE6A8', '#F5CF7A'], decors: ['palmier', 'parasol', 'crabe', 'coquillage', 'tortue'] },
  { numero: 2, nom: 'La jungle', fond: ['#47B872', '#1F7A45'], decors: ['arbre', 'singe', 'perroquet', 'champignon', 'hibiscus', 'papillon', 'lezard'] },
  { numero: 3, nom: 'Les montagnes', fond: ['#D2DEF2', '#9DB0D3'], decors: ['sapin', 'rocher', 'montagneNeige', 'bonhomme', 'sapin', 'montagne'] },
  { numero: 4, nom: 'Le ciel', fond: ['#7CC6FF', '#CDEBFF'], decors: ['colombe', 'cerfVolant', 'etoile', 'parachute', 'oiseau', 'arcEnCiel'] },
];

/** Zone d'une étape (après la dernière, on recommence le tour des zones). */
export function zoneDe(etape: number): Zone {
  const i = Math.floor((Math.max(1, etape) - 1) / ETAPES_PAR_ZONE);
  return ZONES[i % ZONES.length];
}

/** Étapes qui restent avant la zone suivante. */
export function etapesAvantZoneSuivante(etape: number): number {
  return ETAPES_PAR_ZONE - ((Math.max(1, etape) - 1) % ETAPES_PAR_ZONE);
}

/** Étapes montrées sur la carte : un peu du passé, l'étape actuelle et la suite (aucune n'est fermée). */
export function etapesVisibles(actuelle: number, avant = 3, apres = 11): number[] {
  const debut = Math.max(1, actuelle - avant);
  return Array.from({ length: actuelle + apres - debut + 1 }, (_, i) => debut + i);
}
