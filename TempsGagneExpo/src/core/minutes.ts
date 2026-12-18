/**
 * Moteur des minutes (étape 3) : l'enfant gagne des minutes en réussissant des défis, jusqu'au plafond
 * du jour, puis les utilise quand il veut (les apps en pause s'ouvrent le temps de la session).
 * Tout repart à zéro chaque jour. Logique pure, testée.
 */

export type BilanJour = {
  /** Jour concerné, au format « 2026-12-15 » (heure de l'iPhone). */
  jour: string;
  /** Minutes gagnées aujourd'hui (jamais plus que le plafond). */
  gagnees: number;
  /** Temps déjà utilisé aujourd'hui, en millisecondes (sessions terminées). */
  utiliseMs: number;
  /** Début de la session en cours (horodatage), ou null si les apps sont en pause. */
  sessionDebut: number | null;
  /** Écran utilisé d'affilée avant la session en cours (ms), pour la pause obligatoire. */
  serieMs: number;
  /** Fin de la dernière session (horodatage), ou null. */
  derniereFin: number | null;
  /** Pause obligatoire en cours jusqu'à cette heure (horodatage), ou null. */
  pauseJusqua: number | null;
  /**
   * Temps donné d'office aujourd'hui quand le parent n'a pas choisi « temps à gagner » (minutes) :
   * le temps du jour est alors simplement le maximum fixé par le parent.
   */
  credite?: number;
};

export function cleJour(date: number): string {
  const d = new Date(date);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const jj = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${jj}`;
}

export function bilanVide(maintenant: number): BilanJour {
  return { jour: cleJour(maintenant), gagnees: 0, utiliseMs: 0, sessionDebut: null, serieMs: 0, derniereFin: null, pauseJusqua: null, credite: 0 };
}

/** Le bilan d'aujourd'hui : si le bilan enregistré date d'un autre jour, on repart de zéro. */
export function bilanDuJour(bilan: BilanJour | null, maintenant: number): BilanJour {
  if (!bilan || bilan.jour !== cleJour(maintenant)) return bilanVide(maintenant);
  // Bilans enregistrés par une ancienne version : on complète les champs manquants.
  return { ...bilanVide(maintenant), ...bilan };
}

/** Temps utilisé, session en cours comprise (ms). */
export function utiliseMs(bilan: BilanJour, maintenant: number): number {
  const enCours = bilan.sessionDebut === null ? 0 : Math.max(0, maintenant - bilan.sessionDebut);
  return bilan.utiliseMs + enCours;
}

/** Temps qu'il reste à utiliser (ms, jamais négatif). */
export function resteMs(bilan: BilanJour, maintenant: number): number {
  return Math.max(0, bilan.gagnees * 60000 - utiliseMs(bilan, maintenant));
}

/** Minutes restantes, arrondies au-dessus (« 1 min » tant qu'il reste quelques secondes). */
export function resteMinutes(bilan: BilanJour, maintenant: number): number {
  return Math.ceil(resteMs(bilan, maintenant) / 60000);
}

/** Minutes encore gagnables aujourd'hui avant le plafond. */
export function gagnablesRestantes(bilan: BilanJour, plafond: number): number {
  return Math.max(0, plafond - bilan.gagnees);
}

/** Ajoute des minutes gagnées, sans dépasser le plafond. Renvoie aussi combien ont vraiment été ajoutées. */
export function gagner(bilan: BilanJour, minutes: number, plafond: number): { bilan: BilanJour; ajoutees: number } {
  const ajoutees = Math.max(0, Math.min(Math.round(minutes), gagnablesRestantes(bilan, plafond)));
  return { bilan: { ...bilan, gagnees: bilan.gagnees + ajoutees }, ajoutees };
}

export function sessionEnCours(bilan: BilanJour): boolean {
  return bilan.sessionDebut !== null;
}

/** Ouvre les apps : démarre une session s'il reste du temps. */
export function demarrerSession(bilan: BilanJour, maintenant: number): BilanJour {
  if (bilan.sessionDebut !== null || resteMs(bilan, maintenant) <= 0) return bilan;
  return { ...bilan, sessionDebut: maintenant };
}

/** Remet la pause : le temps de la session est décompté (sans dépasser ce qui avait été gagné). */
export function arreterSession(bilan: BilanJour, maintenant: number): BilanJour {
  if (bilan.sessionDebut === null) return bilan;
  const utilise = Math.min(bilan.gagnees * 60000, utiliseMs(bilan, maintenant));
  const duree = Math.max(0, utilise - bilan.utiliseMs);
  return { ...bilan, utiliseMs: utilise, sessionDebut: null, serieMs: (bilan.serieMs ?? 0) + duree, derniereFin: maintenant };
}

/** Heure à laquelle la session en cours se termine d'elle-même (horodatage), ou null. */
export function finSession(bilan: BilanJour, maintenant: number): number | null {
  if (bilan.sessionDebut === null) return null;
  return maintenant + resteMs(bilan, maintenant);
}

/**
 * Le parent retire du temps gagné. On ne descend jamais sous le temps déjà utilisé (minute entamée comprise) :
 * s'il ne reste plus rien, la session s'arrête au prochain contrôle. Renvoie aussi combien ont vraiment été retirées.
 */
export function retirer(bilan: BilanJour, minutes: number, maintenant: number): { bilan: BilanJour; retirees: number } {
  const plancher = Math.min(bilan.gagnees, Math.ceil(utiliseMs(bilan, maintenant) / 60000));
  const nouveau = Math.max(plancher, bilan.gagnees - Math.max(0, Math.round(minutes)));
  return { bilan: { ...bilan, gagnees: nouveau }, retirees: bilan.gagnees - nouveau };
}

/**
 * Temps d'écran du jour (refait le 18/12/2026 pour être simple à comprendre) : le parent choisit un **temps de base**,
 * donné chaque jour sans rien faire ; **en option**, l'enfant peut gagner en plus, en jouant, jusqu'à `bonus` minutes.
 * Renvoie le maximum du jour : la base, plus le bonus si l'option est activée.
 */
export function maximumDuJour(base: number, bonus: number, bonusActif: boolean): number {
  const b = Math.max(0, Math.round(base));
  return bonusActif ? b + Math.max(0, Math.round(bonus)) : b;
}

/**
 * Chaque jour, l'enfant a d'office son temps de base, sans rien faire. Si le parent le change dans la journée,
 * l'écart est ajouté ou enlevé (jamais sous le temps déjà utilisé, jamais au-delà du maximum `plafond` quand
 * il est donné). Ce que le parent a retiré à la main reste retiré. Le temps gagné (option) vient en plus.
 */
export function crediterTempsFixe(bilan: BilanJour, maximum: number, maintenant: number, plafond?: number): BilanJour {
  const credite = bilan.credite ?? 0;
  if (credite === maximum) return bilan;
  if (maximum > credite) {
    const ecart = maximum - credite;
    const ajout = plafond === undefined ? ecart : Math.max(0, Math.min(ecart, plafond - bilan.gagnees));
    return { ...bilan, gagnees: bilan.gagnees + ajout, credite: maximum };
  }
  const r = retirer(bilan, credite - maximum, maintenant);
  return { ...r.bilan, credite: maximum };
}
