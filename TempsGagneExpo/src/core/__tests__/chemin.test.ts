import { STATS_VIDES, noterPartie } from '../badges';
import {
  ETAPES_PAR_ZONE, etapeActuelle, etapeJouee, etapesAvantZoneSuivante, etapesVisibles, etoilesPour, indexJeuDeEtape, noterEtape, totalEtoiles, zoneDe,
} from '../chemin';
import { compteRenduDe, noterDansCompteRendu, resumer, ERREURS_GARDEES } from '../compteRendu';

describe('chemin de l’île', () => {
  it('donne les étoiles selon les bonnes réponses', () => {
    expect(etoilesPour(5, 5)).toBe(3);
    expect(etoilesPour(3, 5)).toBe(2);
    expect(etoilesPour(1, 5)).toBe(1);
    expect(etoilesPour(0, 5)).toBe(0);
  });

  it('garde le meilleur score et avance sans rien bloquer', () => {
    let c = noterEtape(undefined, 1, 2);
    c = noterEtape(c, 1, 1);
    expect(c['1']).toBe(2);
    expect(etapeActuelle(c)).toBe(2);
    c = noterEtape(c, 5, 3); // on peut jouer plus loin : rien n'est fermé
    expect(etapeJouee(c, 5)).toBe(true);
    expect(etapeActuelle(c)).toBe(2);
    expect(totalEtoiles(c)).toBe(5);
  });

  it('commence à l’étape 1, une étape ratée compte comme jouée', () => {
    expect(etapeActuelle(undefined)).toBe(1);
    expect(etapeActuelle(noterEtape(undefined, 1, 0))).toBe(2);
  });

  it('fait tourner les jeux et les zones', () => {
    expect(indexJeuDeEtape(1, 4)).toBe(0);
    expect(indexJeuDeEtape(6, 4)).toBe(1);
    expect(zoneDe(1).nom).toBe(zoneDe(ETAPES_PAR_ZONE).nom);
    expect(zoneDe(ETAPES_PAR_ZONE + 1).nom).not.toBe(zoneDe(1).nom);
    expect(etapesAvantZoneSuivante(1)).toBe(ETAPES_PAR_ZONE);
    expect(etapesVisibles(2)[0]).toBe(1);
    expect(etapesVisibles(10)).toContain(7);
    expect(etapesVisibles(1)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
  });
});

describe('compte rendu du jour', () => {
  const erreur = { jeu: 'Calcul', matiere: 'Maths', consigne: '7 × 8 ?', bonneReponse: '56' };

  it('additionne les parties et garde les erreurs du jour', () => {
    let cr = noterDansCompteRendu(undefined, 'j1', { matiere: 'Maths', bonnes: 3, questions: 5, minutes: 6, erreurs: [erreur, erreur] });
    cr = noterDansCompteRendu(cr, 'j1', { matiere: 'Français', bonnes: 5, questions: 5, minutes: 10, erreurs: [] });
    expect(cr.parties).toBe(2);
    expect(cr.bonnes).toBe(8);
    expect(cr.minutesGagnees).toBe(16);
    expect(cr.erreurs).toHaveLength(2);
    expect(compteRenduDe(cr, 'j2').parties).toBe(0);
  });

  it('ne garde qu’un nombre limité d’erreurs', () => {
    let cr = noterDansCompteRendu(undefined, 'j1', { matiere: 'Maths', bonnes: 0, questions: 20, minutes: 0, erreurs: Array(20).fill(erreur) });
    expect(cr.erreurs).toHaveLength(ERREURS_GARDEES);
    cr = noterDansCompteRendu(cr, 'j2', { matiere: 'Maths', bonnes: 1, questions: 1, minutes: 1, erreurs: [] });
    expect(cr.erreurs).toHaveLength(0);
  });

  it('résume avec calme', () => {
    const cr = noterDansCompteRendu(undefined, 'j1', { matiere: 'Maths', bonnes: 1, questions: 5, minutes: 2, erreurs: [erreur] });
    const r = resumer(cr, 'Léa');
    expect(r.aRevoir).toEqual(['Maths']);
    expect(r.phrase).toContain('Léa');
    expect(r.phrase + r.conseil).not.toMatch(/nul|mauvais|échec/i);
    expect(resumer(compteRenduDe(undefined, 'j1'), 'Léa').phrase).toContain("pas encore joué");
  });

  it('est rempli par noterPartie, et hier est gardé', () => {
    let s = noterPartie(STATS_VIDES, 4, 'j1', { matiere: 'Maths', etape: 1, questions: 5, minutes: 8, erreurs: [erreur] });
    expect(s.chemin).toEqual({ '1': 2 });
    expect(s.compteRendu?.erreurs).toHaveLength(1);
    s = noterPartie(s, 5, 'j2', { matiere: 'Maths', etape: 2, questions: 5, minutes: 10 });
    expect(s.compteRendu?.jour).toBe('j2');
    expect(s.compteRenduAvant?.jour).toBe('j1');
    expect(etapeActuelle(s.chemin)).toBe(3);
  });
});
