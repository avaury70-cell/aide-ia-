import { PartieResumee } from './badges';
import { cleJour } from './minutes';

/**
 * Page « Résultats » du parent (demande du 17/12/2026 : « le parent doit pouvoir accéder aux résultats
 * de ses enfants et les visualiser ») : calculs faits à partir des dernières parties. Logique pure, testée.
 */

const JOURS_COURTS = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];

export type JourResultats = { jour: string; libelle: string; parties: number; bonnes: number; questions: number };
export type MatiereResultats = { matiere: string; parties: number; bonnes: number; questions: number };

/** Part de bonnes réponses (0 à 1), 0 s'il n'y a pas eu de question. */
export function reussite(bonnes: number, questions: number): number {
  return questions > 0 ? bonnes / questions : 0;
}

/** Les 7 derniers jours (aujourd'hui en dernier). */
export function resultatsSemaine(parties: PartieResumee[], maintenant: number): JourResultats[] {
  const res: JourResultats[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(maintenant);
    d.setDate(d.getDate() - i);
    const jour = cleJour(d.getTime());
    const du = parties.filter((p) => p.jour === jour);
    res.push({
      jour,
      libelle: i === 0 ? 'Auj.' : JOURS_COURTS[d.getDay()],
      parties: du.length,
      bonnes: du.reduce((n, p) => n + p.bonnes, 0),
      questions: du.reduce((n, p) => n + p.questions, 0),
    });
  }
  return res;
}

/** Résultats par matière sur ces jours-là, la matière la plus jouée en premier. */
export function resultatsParMatiere(parties: PartieResumee[], jours: string[]): MatiereResultats[] {
  const parMatiere: Record<string, MatiereResultats> = {};
  for (const p of parties) {
    if (!jours.includes(p.jour)) continue;
    const m = parMatiere[p.matiere] ?? { matiere: p.matiere, parties: 0, bonnes: 0, questions: 0 };
    parMatiere[p.matiere] = { ...m, parties: m.parties + 1, bonnes: m.bonnes + p.bonnes, questions: m.questions + p.questions };
  }
  return Object.keys(parMatiere)
    .map((k) => parMatiere[k])
    .sort((a, b) => b.questions - a.questions || a.matiere.localeCompare(b.matiere));
}

/** Les dernières parties, la plus récente en premier. */
export function dernieresParties(parties: PartieResumee[], nombre: number): PartieResumee[] {
  return [...parties].sort((a, b) => b.quand - a.quand).slice(0, nombre);
}

/** « Très bien », « Bien », « À revoir » : dit avec calme. */
export function appreciation(bonnes: number, questions: number): { texte: string; niveau: number } {
  if (questions === 0) return { texte: 'Pas encore joué', niveau: 0 };
  const r = reussite(bonnes, questions);
  if (r >= 0.8) return { texte: 'Très bien', niveau: 3 };
  if (r >= 0.5) return { texte: 'Bien', niveau: 2 };
  return { texte: 'À revoir ensemble', niveau: 1 };
}
