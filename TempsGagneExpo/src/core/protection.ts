import { BilanJour, arreterSession, cleJour, resteMs } from './minutes';
import { Horaires, estNuit, texteHeure } from './horaires';

/**
 * Protection de l'enfant : ce qui limite le temps d'écran, quoi qu'il ait gagné.
 * - limite par jour (une autre limite possible le week-end) ;
 * - pause obligatoire : après X minutes d'écran d'affilée, Y minutes de pause ;
 * - mode nuit (horaires.ts) et heures d'école ;
 * - blocage immédiat par le parent.
 * Logique pure, testée.
 */

// ——— Heures d'école ———

export type PlageHoraire = {
  active: boolean;
  /** Minutes depuis minuit. */
  debut: number;
  /** Minutes depuis minuit (après le début). */
  fin: number;
  /** Jours concernés : 0 = dimanche, 1 = lundi … 6 = samedi. */
  jours: number[];
};

/** Désactivées par défaut : le parent choisit ses jours (le mercredi varie selon les écoles). */
export const ECOLE_PAR_DEFAUT: PlageHoraire = { active: false, debut: 8 * 60 + 30, fin: 16 * 60 + 30, jours: [1, 2, 4, 5] };

/** Jours dans l'ordre de la semaine française (lundi d'abord). */
export const JOURS_SEMAINE: { numero: number; court: string; long: string }[] = [
  { numero: 1, court: 'Lun', long: 'lundi' },
  { numero: 2, court: 'Mar', long: 'mardi' },
  { numero: 3, court: 'Mer', long: 'mercredi' },
  { numero: 4, court: 'Jeu', long: 'jeudi' },
  { numero: 5, court: 'Ven', long: 'vendredi' },
  { numero: 6, court: 'Sam', long: 'samedi' },
  { numero: 0, court: 'Dim', long: 'dimanche' },
];

function minutesDuJour(date: number): number {
  const d = new Date(date);
  return d.getHours() * 60 + d.getMinutes();
}

export function dansPlage(date: number, p: PlageHoraire): boolean {
  if (!p.active || p.debut >= p.fin) return false;
  const jour = new Date(date).getDay();
  const m = minutesDuJour(date);
  return p.jours.includes(jour) && m >= p.debut && m < p.fin;
}

/** Ajoute ou retire un jour de la plage. */
export function basculerJour(p: PlageHoraire, jour: number): PlageHoraire {
  const jours = p.jours.includes(jour) ? p.jours.filter((j) => j !== jour) : [...p.jours, jour].sort();
  return { ...p, jours };
}

/** Prochain moment (après `date`) où l'horloge affiche `minutes` (minutes depuis minuit). */
export function prochaineHeure(date: number, minutes: number): number {
  const d = new Date(date);
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  if (d.getTime() <= date) d.setDate(d.getDate() + 1);
  return d.getTime();
}

// ——— Limite par jour ———

export function estWeekend(date: number): boolean {
  const j = new Date(date).getDay();
  return j === 0 || j === 6;
}

/** Limite du jour : celle du week-end si elle existe et qu'on est samedi ou dimanche. */
export function limiteDuJour(date: number, semaine: number, weekend: number | null): number {
  return estWeekend(date) && weekend !== null ? weekend : semaine;
}

// ——— Pause obligatoire ———

export type PauseObligatoire = {
  active: boolean;
  /** Minutes d'écran d'affilée au maximum. */
  ecranMax: number;
  /** Minutes de pause ensuite. */
  duree: number;
};

export const PAUSE_PAR_DEFAUT: PauseObligatoire = { active: true, ecranMax: 30, duree: 10 };
export const CHOIX_ECRAN_MAX: number[] = [15, 20, 30, 45, 60, 90];
export const CHOIX_DUREE_PAUSE: number[] = [5, 10, 15, 20, 30];

/** Valeur suivante ou précédente dans une liste de choix. */
export function decalerDansListe(liste: number[], valeur: number, sens: number): number {
  if (sens > 0) return liste.find((v) => v > valeur) ?? liste[liste.length - 1];
  const avant = liste.filter((v) => v < valeur);
  return avant.length > 0 ? avant[avant.length - 1] : liste[0];
}

/** Écran utilisé d'affilée (ms), session en cours comprise. */
export function ecranContinuMs(bilan: BilanJour, maintenant: number): number {
  const enCours = bilan.sessionDebut === null ? 0 : Math.max(0, maintenant - bilan.sessionDebut);
  return (bilan.serieMs ?? 0) + enCours;
}

/** Avant d'ouvrir les apps : si l'enfant s'est reposé assez longtemps, le compteur « d'affilée » repart de zéro. */
export function avantSession(bilan: BilanJour, maintenant: number, pause: PauseObligatoire): BilanJour {
  const repos = bilan.derniereFin === null ? Infinity : maintenant - bilan.derniereFin;
  if (repos >= pause.duree * 60000) return { ...bilan, serieMs: 0 };
  return bilan;
}

/** Pendant une session : si l'écran a été utilisé trop longtemps d'affilée, on arrête et la pause commence. */
export function appliquerPause(bilan: BilanJour, maintenant: number, pause: PauseObligatoire): BilanJour {
  if (!pause.active || bilan.sessionDebut === null) return bilan;
  if (ecranContinuMs(bilan, maintenant) < pause.ecranMax * 60000) return bilan;
  const arrete = arreterSession(bilan, maintenant);
  return { ...arrete, serieMs: 0, pauseJusqua: maintenant + pause.duree * 60000 };
}

// ——— Ce qui bloque l'écran en ce moment ———

export type RaisonBlocage = 'parent' | 'nuit' | 'ecole' | 'pause';

export type Blocage = { raison: RaisonBlocage; jusqua: number | null };

export type Protections = {
  horaires: Horaires;
  ecole: PlageHoraire;
  pause: PauseObligatoire;
  /** Blocage décidé par le parent jusqu'à cette heure, ou null. */
  bloqueJusqua: number | null;
};

/** Pourquoi l'écran est bloqué maintenant (le parent d'abord), ou null s'il ne l'est pas. */
/**
 * Blocage « jusqu'à ce que je débloque » (demande du 17/12/2026 : « le parent doit pouvoir bloquer totalement
 * le téléphone ») : une date très lointaine, que seul le parent lève.
 */
export const BLOCAGE_SANS_FIN = 4102444800000; // 1er janvier 2100

export function estBlocageSansFin(jusqua: number | null): boolean {
  return jusqua !== null && jusqua >= BLOCAGE_SANS_FIN;
}

export function blocageActuel(maintenant: number, bilan: BilanJour, p: Protections): Blocage | null {
  if (p.bloqueJusqua !== null && maintenant < p.bloqueJusqua) return { raison: 'parent', jusqua: estBlocageSansFin(p.bloqueJusqua) ? null : p.bloqueJusqua };
  if (estNuit(maintenant, p.horaires)) return { raison: 'nuit', jusqua: prochaineHeure(maintenant, p.horaires.lever) };
  if (dansPlage(maintenant, p.ecole)) return { raison: 'ecole', jusqua: prochaineHeure(maintenant, p.ecole.fin) };
  if (p.pause.active && bilan.pauseJusqua !== null && maintenant < bilan.pauseJusqua) return { raison: 'pause', jusqua: bilan.pauseJusqua };
  return null;
}

/**
 * Heure à laquelle la session en cours s'arrêtera : fin du temps, pause obligatoire, coucher ou début de l'école
 * (le premier des quatre). null si aucune session.
 */
export function finPrevue(maintenant: number, bilan: BilanJour, p: Protections): number | null {
  if (bilan.sessionDebut === null) return null;
  const fins = [maintenant + resteMs(bilan, maintenant)];
  if (p.pause.active) fins.push(maintenant + Math.max(0, p.pause.ecranMax * 60000 - ecranContinuMs(bilan, maintenant)));
  if (p.horaires.modeNuitActif && p.horaires.coucher !== p.horaires.lever) fins.push(prochaineHeure(maintenant, p.horaires.coucher));
  if (p.ecole.active && p.ecole.jours.includes(new Date(maintenant).getDay()) && minutesDuJour(maintenant) < p.ecole.debut) {
    fins.push(prochaineHeure(maintenant, p.ecole.debut));
  }
  return Math.min(...fins);
}

export function texteHorloge(date: number): string {
  const d = new Date(date);
  return texteHeure(d.getHours() * 60 + d.getMinutes());
}

/** Phrase pour l'enfant. */
export function texteBlocageEnfant(b: Blocage): { titre: string; texte: string } {
  const jusqua = b.jusqua === null ? '' : ` jusqu'à ${texteHorloge(b.jusqua)}`;
  switch (b.raison) {
    case 'parent':
      return { titre: 'Écran en pause', texte: `Ton parent a mis l'écran en pause${jusqua}.` };
    case 'nuit':
      return { titre: 'Bonne nuit !', texte: `Mode nuit${jusqua}. Les apps et les jeux dorment.` };
    case 'ecole':
      return { titre: "C'est l'heure de l'école", texte: `Tout reste en pause${jusqua}.` };
    case 'pause':
      return { titre: 'Pause pour tes yeux', texte: `Lève les yeux de l'écran${jusqua}. Ensuite, tu pourras continuer.` };
  }
}

/** Libellé court pour le parent. */
export const LIBELLE_BLOCAGE: Record<RaisonBlocage, string> = {
  parent: 'Bloqué par toi',
  nuit: 'Mode nuit',
  ecole: "Heures d'école",
  pause: 'Pause obligatoire',
};

// ——— Historique (temps d'écran utilisé par jour) ———

/** Minutes utilisées par jour (« 2026-12-15 » → minutes), 14 jours gardés. */
export type Historique = Record<string, number>;

export function noterJour(h: Historique, jour: string, minutes: number): Historique {
  const n = { ...h, [jour]: Math.max(0, Math.round(minutes)) };
  const cles = Object.keys(n).sort().slice(-14);
  const garde: Historique = {};
  for (const c of cles) garde[c] = n[c];
  return garde;
}

/** Les 7 derniers jours (aujourd'hui en dernier), avec les minutes d'aujourd'hui données à part (en direct). */
export function septDerniersJours(h: Historique, maintenant: number, aujourdhui: number): { jour: string; libelle: string; minutes: number }[] {
  const res: { jour: string; libelle: string; minutes: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(maintenant);
    d.setDate(d.getDate() - i);
    const jour = cleJour(d.getTime());
    const libelle = i === 0 ? 'Auj.' : JOURS_SEMAINE.find((j) => j.numero === d.getDay())?.court ?? '';
    res.push({ jour, libelle, minutes: i === 0 ? aujourdhui : h[jour] ?? 0 });
  }
  return res;
}
