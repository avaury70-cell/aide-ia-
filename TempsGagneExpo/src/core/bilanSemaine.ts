import { CompteRendu } from './compteRendu';
import { EvenementJournal } from './journal';
import { cleJour } from './minutes';
import { Historique, limiteDuJour } from './protection';

/**
 * Bilan de la semaine pour le parent (18/12/2026) : les 7 derniers jours comparés aux 7 d'avant,
 * jours où le maximum a été atteint, gestes du parent, tâches et jeux. Logique pure, testée.
 */
export type BilanSemaine = {
  /** Minutes d'écran sur les 7 derniers jours (aujourd'hui compris). */
  minutes: number;
  moyenne: number;
  /** Minutes des 7 jours d'avant, ou null si on n'a rien noté pour eux. */
  avant: number | null;
  /** Évolution en pourcentage par rapport aux 7 jours d'avant (null si pas de comparaison). */
  evolution: number | null;
  joursAuMax: number;
  jourLePlus: { jour: string; minutes: number } | null;
  blocages: number;
  donne: number;
  retire: number;
  tachesValidees: number;
  parties: number;
  bonnes: number;
  questions: number;
  phrase: string;
};

export type EntreeBilan = {
  historique: Historique;
  maintenant: number;
  /** Minutes d'écran d'aujourd'hui (en direct). */
  aujourdhui: number;
  journal: EvenementJournal[];
  comptesRendus: CompteRendu[];
  /** Maximum par jour (lundi–vendredi) et le week-end (null = le même). */
  semaine: number;
  weekend: number | null;
};

function jourDecale(maintenant: number, decalage: number): number {
  const d = new Date(maintenant);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - decalage);
  return d.getTime();
}

export function bilanSemaine(e: EntreeBilan): BilanSemaine {
  const jours: { cle: string; minutes: number; date: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = jourDecale(e.maintenant, i);
    const cle = cleJour(date);
    jours.push({ cle, date, minutes: i === 0 ? Math.max(0, Math.round(e.aujourdhui)) : e.historique[cle] ?? 0 });
  }
  const minutes = jours.reduce((s, j) => s + j.minutes, 0);

  let avant: number | null = null;
  for (let i = 13; i >= 7; i--) {
    const v = e.historique[cleJour(jourDecale(e.maintenant, i))];
    if (typeof v === 'number') avant = (avant ?? 0) + v;
  }
  const evolution = avant !== null && avant > 0 ? Math.round(((minutes - avant) / avant) * 100) : null;

  let joursAuMax = 0;
  let jourLePlus: { jour: string; minutes: number } | null = null;
  for (const j of jours) {
    const limite = limiteDuJour(j.date, e.semaine, e.weekend);
    if (limite > 0 && j.minutes >= limite) joursAuMax++;
    if (j.minutes > 0 && (jourLePlus === null || j.minutes > jourLePlus.minutes)) jourLePlus = { jour: j.cle, minutes: j.minutes };
  }

  const cles = new Set(jours.map((j) => j.cle));
  const evts = e.journal.filter((x) => cles.has(cleJour(x.date)));
  const compte = (g: string) => evts.filter((x) => x.genre === g).length;
  const somme = (g: string) => evts.filter((x) => x.genre === g).reduce((s, x) => s + Math.abs(x.minutes ?? 0), 0);

  const crs = e.comptesRendus.filter((c) => cles.has(c.jour));
  const parties = crs.reduce((s, c) => s + c.parties, 0);
  const bonnes = crs.reduce((s, c) => s + c.bonnes, 0);
  const questions = crs.reduce((s, c) => s + c.questions, 0);

  const moyenne = Math.round(minutes / 7);
  let phrase: string;
  if (evolution === null) phrase = 'Premier bilan : la comparaison avec la semaine d’avant arrivera la semaine prochaine.';
  else if (evolution <= -5) phrase = `En baisse de ${-evolution} % par rapport à la semaine d’avant. Bravo !`;
  else if (evolution >= 5) phrase = `En hausse de ${evolution} % par rapport à la semaine d’avant.`;
  else phrase = 'Stable par rapport à la semaine d’avant.';

  return {
    minutes,
    moyenne,
    avant,
    evolution,
    joursAuMax,
    jourLePlus,
    blocages: compte('ecranBloque'),
    donne: somme('tempsDonne'),
    retire: somme('tempsRetire'),
    tachesValidees: compte('tacheValidee'),
    parties,
    bonnes,
    questions,
    phrase,
  };
}
