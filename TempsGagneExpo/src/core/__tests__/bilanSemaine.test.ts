import { bilanSemaine } from '../bilanSemaine';
import { cleJour } from '../minutes';
import { Tache, annulerTache, terminerTache, validerTache } from '../taches';

const MAINTENANT = new Date(2026, 11, 18, 15, 0).getTime(); // vendredi 18 décembre 2026
const jour = (n: number) => {
  const d = new Date(MAINTENANT);
  d.setDate(d.getDate() - n);
  return cleJour(d.getTime());
};

describe('bilan de la semaine', () => {
  test('compare les 7 derniers jours aux 7 d’avant', () => {
    const historique: Record<string, number> = {};
    for (let i = 1; i <= 6; i++) historique[jour(i)] = 60;
    for (let i = 7; i <= 13; i++) historique[jour(i)] = 80;
    const b = bilanSemaine({ historique, maintenant: MAINTENANT, aujourdhui: 60, journal: [], comptesRendus: [], semaine: 60, weekend: null });
    expect(b.minutes).toBe(420);
    expect(b.moyenne).toBe(60);
    expect(b.avant).toBe(560);
    expect(b.evolution).toBe(-25);
    expect(b.joursAuMax).toBe(7);
    expect(b.phrase).toContain('En baisse de 25 %');
  });

  test('premier bilan sans semaine d’avant, gestes du parent et jeux comptés', () => {
    const t = MAINTENANT - 3600000;
    const b = bilanSemaine({
      historique: { [jour(2)]: 90 },
      maintenant: MAINTENANT,
      aujourdhui: 10,
      journal: [
        { genre: 'ecranBloque', date: t },
        { genre: 'tempsDonne', date: t, minutes: 15 },
        { genre: 'tempsRetire', date: t, minutes: -10 },
        { genre: 'tacheValidee', date: t },
        { genre: 'ecranBloque', date: MAINTENANT - 20 * 86400000 },
      ],
      comptesRendus: [{ jour: jour(1), parties: 2, bonnes: 8, questions: 10, minutesGagnees: 0, parMatiere: {}, erreurs: [] }],
      semaine: 60,
      weekend: null,
    });
    expect(b.evolution).toBeNull();
    expect(b.phrase).toContain('Premier bilan');
    expect(b.blocages).toBe(1);
    expect(b.donne).toBe(15);
    expect(b.retire).toBe(10);
    expect(b.tachesValidees).toBe(1);
    expect(b.parties).toBe(2);
    expect(b.jourLePlus).toEqual({ jour: jour(2), minutes: 90 });
  });
});

describe('tâches : l’enfant peut annuler « J’ai fini »', () => {
  const liste: Tache[] = [{ id: 'a', titre: 'Ranger', emoji: '🛏️', minutes: 10, etat: 'aFaire' }];
  test('tant que le parent n’a pas vérifié', () => {
    const finie = terminerTache(liste, 'a');
    expect(finie[0].etat).toBe('aValider');
    expect(annulerTache(finie, 'a')[0].etat).toBe('aFaire');
  });
  test('pas après la validation du parent', () => {
    const validee = validerTache(terminerTache(liste, 'a'), 'a').taches;
    expect(annulerTache(validee, 'a')[0].etat).toBe('validee');
  });
});
