import { STATS_VIDES, niveauExpertDe, noterPartie } from '../badges';
import { problemesExercice } from '../exercices';
import { NIVEAUX_EXPERT, exercicesExpert, niveauOuvert, niveauReussi, niveauxExpert } from '../mathsExpert';
import { RANGS, medailleDuNiveau, rangDe } from '../rangs';

/** Hasard rejouable (pour des tests stables). */
function graine(n: number): () => number {
  let x = n;
  return () => {
    x = (x * 16807) % 2147483647;
    return (x - 1) / 2147483646;
  };
}

describe('Maths Expert', () => {
  test('5 niveaux par cycle, chacun avec un titre', () => {
    for (const cycle of [1, 2, 3, 4]) {
      const n = niveauxExpert(cycle);
      expect(n.length).toBe(NIVEAUX_EXPERT);
      expect(n.every((x) => x.titre.length > 0)).toBe(true);
    }
  });

  test('les exercices générés sont valides, la bonne réponse est juste, sans doublon de choix', () => {
    for (const cycle of [1, 2, 3, 4]) {
      for (let niveau = 1; niveau <= NIVEAUX_EXPERT; niveau++) {
        for (let essai = 1; essai <= 40; essai++) {
          const liste = exercicesExpert(cycle, niveau, 5, graine(essai * 31 + niveau * 7 + cycle));
          expect(liste.length).toBe(5);
          for (const e of liste) {
            expect({ id: e.id, problemes: problemesExercice(e) }).toEqual({ id: e.id, problemes: [] });
            const choix = e.choix ?? [];
            expect(new Set(choix).size).toBe(choix.length);
            expect(choix.length).toBe(cycle === 1 ? 3 : 4);
            expect(e.aRelire).toBe(true);
          }
        }
      }
    }
  });

  test('les calculs sont justes', () => {
    const e = exercicesExpert(2, 3, 5, graine(3));
    for (const x of e) {
      const m = /^(\d+) × (\d+) = \?$/.exec(x.consigne);
      expect(m).not.toBeNull();
      if (m) expect((x.choix ?? [])[x.bonneReponse ?? 0]).toBe(String(Number(m[1]) * Number(m[2])));
    }
    for (const x of exercicesExpert(4, 4, 5, graine(9))) {
      const m = /de (\d+) = \?$/.exec(x.consigne);
      if (m) expect(Number((x.choix ?? [])[x.bonneReponse ?? 0]) ** 2).toBe(Number(m[1]));
    }
  });

  test('un niveau se réussit avec 4 sur 5 ; il ouvre le suivant', () => {
    expect(niveauReussi(4, 2)).toBe(true);
    expect(niveauReussi(3, 2)).toBe(false);
    expect(niveauReussi(0, 1)).toBe(true);
    expect(niveauOuvert(0)).toBe(1);
    expect(niveauOuvert(2)).toBe(3);
    expect(niveauOuvert(5)).toBe(5);
  });

  test('le meilleur niveau est retenu et ne redescend jamais', () => {
    let s = noterPartie(STATS_VIDES, 4, '2026-12-17', { matiere: 'Mathématiques', activite: 'c2-expert', niveauExpertReussi: 2 });
    s = noterPartie(s, 5, '2026-12-17', { matiere: 'Mathématiques', activite: 'c2-expert', niveauExpertReussi: 1 });
    expect(niveauExpertDe(s, 'c2-expert')).toBe(2);
    expect(niveauExpertDe(s, 'c3-expert')).toBe(0);
    expect((s.parMatiere ?? {})['Mathématiques']).toBe(9);
  });
});

describe('Rangs par matière', () => {
  test('5 rangs, seuils croissants, une médaille chacun', () => {
    expect(RANGS.length).toBe(5);
    for (let i = 1; i < RANGS.length; i++) expect(RANGS[i].seuil).toBeGreaterThan(RANGS[i - 1].seuil);
    expect(new Set(RANGS.map((r) => r.medaille)).size).toBe(5);
    expect(medailleDuNiveau(1)).toBe('bronze');
    expect(medailleDuNiveau(5)).toBe('diamant');
  });

  test('rang et progression', () => {
    expect(rangDe(0).rang).toBeNull();
    expect(rangDe(0).restant).toBe(5);
    expect(rangDe(5).rang?.nom).toBe('Apprenti');
    expect(rangDe(12).prochain?.nom).toBe('Explorateur');
    expect(rangDe(12).restant).toBe(8);
    expect(rangDe(250).rang?.nom).toBe('Légende');
    expect(rangDe(250).prochain).toBeNull();
    expect(rangDe(250).part).toBe(1);
  });

  test('les anciennes statistiques (sans matières) restent lisibles', () => {
    const anciennes = { partiesJouees: 3, bonnesReponses: 10, tachesValidees: 0, joursJoues: [] };
    const s = noterPartie(anciennes, 2, '2026-12-17', { matiere: 'Français' });
    expect((s.parMatiere ?? {})['Français']).toBe(2);
  });
});
