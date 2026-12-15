/** Les 4 tranches d'âge. Chacune a sa propre interface côté enfant. */
export type TrancheAge = 'cabane' | 'ile' | 'soleil' | 'discussion';

export const TRANCHES: TrancheAge[] = ['cabane', 'ile', 'soleil', 'discussion'];

export type Classe =
  | 'PS' | 'MS' | 'GS'
  | 'CP' | 'CE1' | 'CE2'
  | 'CM1' | 'CM2' | '6e'
  | '5e' | '4e' | '3e';

type InfoTranche = {
  ages: [number, number];
  /** Cycle de l'Éducation nationale : 1, 2, 3 ou 4 (voir estCycleValide). */
  cycle: number;
  classes: Classe[];
  nomInterface: string;
  /** Plafond par défaut des minutes gagnables par jour (modifiable par le parent). */
  plafondParDefautMinutes: number;
  /** Nom par défaut de la marmotte, avant que l'enfant ne la baptise. */
  nomMarmotteParDefaut: string;
};

export const INFO_TRANCHE: Record<TrancheAge, InfoTranche> = {
  cabane: { ages: [3, 5], cycle: 1, classes: ['PS', 'MS', 'GS'], nomInterface: 'La cabane', plafondParDefautMinutes: 30, nomMarmotteParDefaut: 'Pompon' },
  ile: { ages: [6, 8], cycle: 2, classes: ['CP', 'CE1', 'CE2'], nomInterface: "L'île", plafondParDefautMinutes: 60, nomMarmotteParDefaut: 'Nino' },
  soleil: { ages: [9, 11], cycle: 3, classes: ['CM1', 'CM2', '6e'], nomInterface: 'Le soleil', plafondParDefautMinutes: 90, nomMarmotteParDefaut: 'Chrono' },
  discussion: { ages: [12, 14], cycle: 4, classes: ['5e', '4e', '3e'], nomInterface: 'La discussion', plafondParDefautMinutes: 120, nomMarmotteParDefaut: 'Zeph' },
};

// ——— Vérifications à l'exécution (remplacent les types de nombres précis) ———

export const AGE_MIN = 3;
export const AGE_MAX = 14;

/** Le cycle doit être 1, 2, 3 ou 4. */
export function estCycleValide(cycle: number): boolean {
  return Number.isInteger(cycle) && cycle >= 1 && cycle <= 4;
}

/** L'âge doit être un nombre entier entre 3 et 14 ans. */
export function estAgeValide(age: number): boolean {
  return Number.isInteger(age) && age >= AGE_MIN && age <= AGE_MAX;
}

/** Vrai si le texte est une des 4 tranches (utile pour relire des données enregistrées). */
export function estTrancheValide(t: string): boolean {
  return TRANCHES.indexOf(t as TrancheAge) !== -1;
}

/** Tranche correspondant à un âge, ou `null` hors de l'app (moins de 3 ans, plus de 14 ans). */
export function trancheDepuisAge(age: number): TrancheAge | null {
  return TRANCHES.find((t) => age >= INFO_TRANCHE[t].ages[0] && age <= INFO_TRANCHE[t].ages[1]) ?? null;
}

/** Libellé affiché au parent : « 6–8 ans ». */
export function libelleTranche(t: TrancheAge): string {
  const [min, max] = INFO_TRANCHE[t].ages;
  return `${min}–${max} ans`;
}

/** Tranche suivante, proposée au parent à l'anniversaire. Rien ne change sans son accord. */
export function trancheSuivante(t: TrancheAge): TrancheAge | null {
  const i = TRANCHES.indexOf(t);
  return TRANCHES[i + 1] ?? null;
}

/** Les 3–5 ans choisissent le nom de leur mascotte parmi des idées, sans clavier. */
export function nomLibreAutorise(t: TrancheAge): boolean {
  return t !== 'cabane';
}
