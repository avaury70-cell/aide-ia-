import { STATS_VIDES, noterPartie } from '../badges';
import { compteRenduVide, comptesRendusGardes, joursDeLaSemaine, resumer } from '../compteRendu';
import { bilanVide, maximumDuJour, crediterTempsFixe, gagner, resteMinutes, retirer } from '../minutes';
import { PointTrajet, ajouterAuTrajet, resumeTrajet, texteDistance, trajetRecent } from '../position';
import { BLOCAGE_SANS_FIN, ECOLE_PAR_DEFAUT, PAUSE_PAR_DEFAUT, blocageActuel, estBlocageSansFin } from '../protection';
import { HORAIRES_PAR_DEFAUT } from '../horaires';
import { appreciation, dernieresParties, resultatsParMatiere, resultatsSemaine } from '../resultats';

const MIDI = new Date(2026, 11, 17, 12, 0).getTime();

describe('contrôle parental sans temps à gagner', () => {
  test('le temps du jour est le maximum fixé par le parent', () => {
    const b = crediterTempsFixe(bilanVide(MIDI), 60, MIDI);
    expect(b.gagnees).toBe(60);
    expect(resteMinutes(b, MIDI)).toBe(60);
    // Rien ne change tant que le maximum reste le même.
    expect(crediterTempsFixe(b, 60, MIDI)).toBe(b);
  });

  test('le maximum change dans la journée : l’écart suit, ce que le parent a retiré reste retiré', () => {
    let b = crediterTempsFixe(bilanVide(MIDI), 60, MIDI);
    b = retirer(b, 10, MIDI).bilan; // 50
    b = crediterTempsFixe(b, 90, MIDI); // + 30
    expect(b.gagnees).toBe(80);
    b = crediterTempsFixe(b, 30, MIDI); // − 60
    expect(b.gagnees).toBe(20);
  });

  test('jamais sous le temps déjà utilisé', () => {
    let b = crediterTempsFixe(bilanVide(MIDI), 60, MIDI);
    b = { ...b, utiliseMs: 45 * 60000 };
    b = crediterTempsFixe(b, 15, MIDI);
    expect(b.gagnees).toBe(45);
  });

  test('avec le temps à gagner, rien n’est donné d’office', () => {
    expect(gagner(bilanVide(MIDI), 0, 60).bilan.gagnees).toBe(0);
  });
});

describe('blocage total', () => {
  const p = { horaires: { ...HORAIRES_PAR_DEFAUT, modeNuitActif: false }, ecole: ECOLE_PAR_DEFAUT, pause: PAUSE_PAR_DEFAUT, bloqueJusqua: BLOCAGE_SANS_FIN };
  test('« jusqu’à ce que je débloque » bloque, sans heure de fin', () => {
    expect(estBlocageSansFin(BLOCAGE_SANS_FIN)).toBe(true);
    expect(blocageActuel(MIDI, bilanVide(MIDI), p)).toEqual({ raison: 'parent', jusqua: null });
  });
  test('débloqué par le parent', () => {
    expect(blocageActuel(MIDI, bilanVide(MIDI), { ...p, bloqueJusqua: null })).toBeNull();
  });
});

describe('résultats pour le parent', () => {
  let s = STATS_VIDES;
  s = noterPartie(s, 4, '2026-12-17', { matiere: 'Mathématiques', titre: 'Calcul mental', questions: 5, quand: MIDI });
  s = noterPartie(s, 2, '2026-12-17', { matiere: 'Français', titre: 'La dictée', questions: 5, quand: MIDI + 1000 });
  s = noterPartie(s, 5, '2026-12-15', { matiere: 'Mathématiques', titre: 'Lire l’heure', questions: 5, quand: MIDI - 2 * 86400000 });
  const parties = s.parties ?? [];

  test('chaque partie est gardée avec son jeu et son score', () => {
    expect(parties).toHaveLength(3);
    expect(parties[0]).toMatchObject({ jeu: 'Calcul mental', bonnes: 4, questions: 5, jour: '2026-12-17' });
  });

  test('les 7 derniers jours', () => {
    const semaine = resultatsSemaine(parties, MIDI);
    expect(semaine).toHaveLength(7);
    expect(semaine[6]).toMatchObject({ libelle: 'Auj.', parties: 2, bonnes: 6, questions: 10 });
    expect(semaine[4]).toMatchObject({ parties: 1, bonnes: 5 });
  });

  test('par matière, la plus jouée en premier', () => {
    const m = resultatsParMatiere(parties, resultatsSemaine(parties, MIDI).map((j) => j.jour));
    expect(m[0]).toEqual({ matiere: 'Mathématiques', parties: 2, bonnes: 9, questions: 10 });
    expect(m[1].matiere).toBe('Français');
  });

  test('dernières parties et appréciation calme', () => {
    expect(dernieresParties(parties, 1)[0].jeu).toBe('La dictée');
    expect(appreciation(9, 10).texte).toBe('Très bien');
    expect(appreciation(2, 5).texte).toBe('À revoir ensemble');
    expect(appreciation(0, 0).niveau).toBe(0);
  });

  test('100 parties au plus', () => {
    let t = STATS_VIDES;
    for (let i = 0; i < 120; i++) t = noterPartie(t, 1, '2026-12-17', { questions: 5 });
    expect(t.parties).toHaveLength(100);
  });
});

describe('trajets des dernières 24 h', () => {
  const p = (lat: number, lon: number, minutes: number) => ({ latitude: lat, longitude: lon, precision: 20, date: MIDI + minutes * 60000, adresse: null });
  test('ajout, distance, et effacement après 24 h', () => {
    let t = ajouterAuTrajet([], p(45.764, 4.8357, 0));
    t = ajouterAuTrajet(t, p(45.7676, 4.8344, 20));
    const r = resumeTrajet(t);
    expect(r.distance).toBeGreaterThan(350);
    expect(r.distance).toBeLessThan(450);
    expect(texteDistance(r.distance)).toMatch(/m$/);
    expect(texteDistance(2400)).toBe('2,4 km');
    expect(trajetRecent(t, MIDI + 25 * 3600000)).toHaveLength(0);
  });
  test('24 points au plus', () => {
    let t: PointTrajet[] = [];
    for (let i = 0; i < 30; i++) t = ajouterAuTrajet(t, p(45 + i * 0.01, 4.8, i));
    expect(t).toHaveLength(24);
  });
});

describe('temps de base (sans rien faire)', () => {
  const t = new Date(2026, 11, 17, 10, 0).getTime();

  test('maximum du jour : la base seule, ou la base + le temps en plus quand l\'option est activée', () => {
    expect(maximumDuJour(60, 30, false)).toBe(60);
    expect(maximumDuJour(60, 30, true)).toBe(90);
    expect(maximumDuJour(60, -10, true)).toBe(60);
  });

  test("l'enfant a son temps de base dès le matin, puis gagne le reste jusqu'au maximum", () => {
    let b = crediterTempsFixe(bilanVide(t), 30, t, 60);
    expect(b.gagnees).toBe(30);
    expect(resteMinutes(b, t)).toBe(30);
    b = gagner(b, 45, 60).bilan;
    expect(b.gagnees).toBe(60);
  });

  test('augmenter le temps de base ne dépasse jamais le maximum', () => {
    let b = crediterTempsFixe(bilanVide(t), 30, t, 60);
    b = gagner(b, 20, 60).bilan; // 50
    b = crediterTempsFixe(b, 60, t, 60);
    expect(b.gagnees).toBe(60);
    expect(crediterTempsFixe(b, 60, t, 60)).toBe(b);
  });
});

describe('historique jour par jour sur une semaine', () => {
  test('7 jours, du plus ancien à aujourd\'hui', () => {
    const j = joursDeLaSemaine(new Date(2026, 11, 18, 14, 0).getTime());
    expect(j).toHaveLength(7);
    expect(j[6]).toMatchObject({ cle: '2026-12-18', court: 'Auj.', quand: "aujourd'hui" });
    expect(j[5]).toMatchObject({ cle: '2026-12-17', court: 'Hier', quand: 'hier' });
    expect(j[0]).toMatchObject({ cle: '2026-12-12', court: 'Sam', quand: 'samedi 12' });
  });

  test('le compte rendu de chaque jour est gardé 7 jours', () => {
    let s = STATS_VIDES;
    for (let d = 10; d <= 18; d++) s = noterPartie(s, 3, `2026-12-${d}`, { matiere: 'Français', questions: 5 });
    const gardes = comptesRendusGardes(s);
    expect(gardes.map((c) => c.jour)).toEqual(['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']);
    expect(gardes[0].bonnes).toBe(3);
  });

  test('les comptes rendus des anciennes versions (aujourd\'hui et hier) sont repris', () => {
    const vieux = { ...STATS_VIDES, compteRendu: compteRenduVide('2026-12-18'), compteRenduAvant: compteRenduVide('2026-12-17') };
    expect(comptesRendusGardes(vieux).map((c) => c.jour)).toEqual(['2026-12-17', '2026-12-18']);
  });

  test('phrase calme pour un jour passé sans partie', () => {
    expect(resumer(compteRenduVide('2026-12-14'), 'Léo', 'lundi 14').phrase).toBe("Léo n'a pas joué lundi 14.");
  });
});
