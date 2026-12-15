/**
 * Mode nuit (Lenti) : entre l'heure du coucher et l'heure du lever, tout reste en pause
 * et les défis attendent le lendemain. Les heures sont en minutes depuis minuit (20 h 30 → 1230).
 */

export type Horaires = {
  modeNuitActif: boolean;
  /** Minutes depuis minuit (0–1439). */
  coucher: number;
  /** Minutes depuis minuit (0–1439). */
  lever: number;
};

export const HORAIRES_PAR_DEFAUT: Horaires = { modeNuitActif: true, coucher: 20 * 60 + 30, lever: 7 * 60 };

export const PAS_HORAIRE = 15;

/** Une heure valide est un nombre entier de minutes entre 0 et 1439. */
export function estHeureValide(minutes: number): boolean {
  return Number.isInteger(minutes) && minutes >= 0 && minutes < 24 * 60;
}

/** Ajoute (ou retire) des minutes en restant dans la journée : 23 h 45 + 30 min → 0 h 15. */
export function decalerHeure(minutes: number, decalage: number): number {
  const jour = 24 * 60;
  return (((minutes + decalage) % jour) + jour) % jour;
}

export function texteHeure(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}

/** Vrai si l'heure donnée tombe dans la nuit (gère la nuit qui passe minuit). */
export function estNuit(date: number, h: Horaires): boolean {
  if (!h.modeNuitActif || h.coucher === h.lever) return false;
  const d = new Date(date);
  const m = d.getHours() * 60 + d.getMinutes();
  return h.coucher < h.lever ? m >= h.coucher && m < h.lever : m >= h.coucher || m < h.lever;
}
