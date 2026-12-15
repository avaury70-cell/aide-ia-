import { HORAIRES_PAR_DEFAUT } from '../horaires';
import { bilanVide, demarrerSession, gagner, arreterSession } from '../minutes';
import {
  ECOLE_PAR_DEFAUT, PAUSE_PAR_DEFAUT, Protections, appliquerPause, avantSession, basculerJour, blocageActuel,
  dansPlage, decalerDansListe, finPrevue, limiteDuJour, noterJour, prochaineHeure, septDerniersJours,
} from '../protection';

const MIN = 60000;
// Mardi 15 décembre 2026.
const a = (h: number, m = 0, jour = 15) => new Date(2026, 11, jour, h, m).getTime();
const base: Protections = { horaires: HORAIRES_PAR_DEFAUT, ecole: ECOLE_PAR_DEFAUT, pause: PAUSE_PAR_DEFAUT, bloqueJusqua: null };

describe('pause obligatoire', () => {
  test('après 30 min d’affilée, 10 min de pause', () => {
    let b = gagner(bilanVide(a(14)), 60, 120).bilan;
    b = demarrerSession(avantSession(b, a(14), PAUSE_PAR_DEFAUT), a(14));
    expect(appliquerPause(b, a(14, 29), PAUSE_PAR_DEFAUT).sessionDebut).not.toBeNull();
    const p = appliquerPause(b, a(14, 30), PAUSE_PAR_DEFAUT);
    expect(p.sessionDebut).toBeNull();
    expect(p.pauseJusqua).toBe(a(14, 40));
    expect(blocageActuel(a(14, 35), p, base)).toEqual({ raison: 'pause', jusqua: a(14, 40) });
    expect(blocageActuel(a(14, 40), p, base)).toBeNull();
  });

  test('arrêter puis rouvrir tout de suite ne remet pas le compteur à zéro', () => {
    let b = gagner(bilanVide(a(14)), 60, 120).bilan;
    b = demarrerSession(avantSession(b, a(14), PAUSE_PAR_DEFAUT), a(14));
    b = arreterSession(b, a(14, 20));
    b = demarrerSession(avantSession(b, a(14, 22), PAUSE_PAR_DEFAUT), a(14, 22));
    expect(appliquerPause(b, a(14, 32), PAUSE_PAR_DEFAUT).sessionDebut).toBeNull();
    // Après 10 min de repos, on repart de zéro.
    let c = arreterSession(demarrerSession(gagner(bilanVide(a(14)), 60, 120).bilan, a(14)), a(14, 20));
    c = demarrerSession(avantSession(c, a(14, 30), PAUSE_PAR_DEFAUT), a(14, 30));
    expect(appliquerPause(c, a(14, 55), PAUSE_PAR_DEFAUT).sessionDebut).not.toBeNull();
  });

  test('désactivée : pas de pause', () => {
    const b = demarrerSession(gagner(bilanVide(a(14)), 60, 120).bilan, a(14));
    expect(appliquerPause(b, a(15), { ...PAUSE_PAR_DEFAUT, active: false }).sessionDebut).not.toBeNull();
  });
});

describe('blocages', () => {
  const ecole = { ...ECOLE_PAR_DEFAUT, active: true };
  test('école : les jours choisis seulement', () => {
    expect(dansPlage(a(10), ecole)).toBe(true); // mardi
    expect(dansPlage(a(10, 0, 16), ecole)).toBe(false); // mercredi
    expect(dansPlage(a(17), ecole)).toBe(false);
    expect(dansPlage(a(10), ECOLE_PAR_DEFAUT)).toBe(false); // désactivée
    expect(basculerJour(ecole, 3).jours).toContain(3);
    expect(basculerJour(ecole, 1).jours).not.toContain(1);
  });

  test('le parent passe avant tout ; nuit ; école', () => {
    const b = bilanVide(a(10));
    expect(blocageActuel(a(10), b, { ...base, ecole })).toEqual({ raison: 'ecole', jusqua: a(16, 30) });
    expect(blocageActuel(a(10), b, { ...base, bloqueJusqua: a(11) })?.raison).toBe('parent');
    expect(blocageActuel(a(11), b, { ...base, bloqueJusqua: a(11) })).toBeNull();
    expect(blocageActuel(a(22), b, base)).toEqual({ raison: 'nuit', jusqua: a(7, 0, 16) });
  });

  test('fin prévue : le premier de fin du temps, pause, coucher', () => {
    let b = gagner(bilanVide(a(20)), 60, 120).bilan;
    b = demarrerSession(b, a(20));
    expect(finPrevue(a(20), b, base)).toBe(a(20, 30)); // coucher 20 h 30 = pause 30 min
    expect(finPrevue(a(20), b, { ...base, horaires: { ...HORAIRES_PAR_DEFAUT, modeNuitActif: false } })).toBe(a(20, 30));
    expect(finPrevue(a(20), b, { ...base, pause: { ...PAUSE_PAR_DEFAUT, active: false }, horaires: { ...HORAIRES_PAR_DEFAUT, coucher: 23 * 60 } })).toBe(a(21));
    expect(finPrevue(a(20), bilanVide(a(20)), base)).toBeNull();
  });

  test('heures', () => {
    expect(prochaineHeure(a(22), 7 * 60)).toBe(a(7, 0, 16));
    expect(prochaineHeure(a(6), 7 * 60)).toBe(a(7));
  });
});

describe('limites et historique', () => {
  test('limite du week-end', () => {
    expect(limiteDuJour(a(10), 60, 120)).toBe(60); // mardi
    expect(limiteDuJour(a(10, 0, 19), 60, 120)).toBe(120); // samedi
    expect(limiteDuJour(a(10, 0, 19), 60, null)).toBe(60);
    expect(decalerDansListe([5, 10, 15], 10, 1)).toBe(15);
    expect(decalerDansListe([5, 10, 15], 5, -1)).toBe(5);
  });

  test('7 derniers jours, 14 jours gardés', () => {
    let h = {};
    for (let j = 1; j <= 20; j++) h = noterJour(h, `2026-12-${String(j).padStart(2, '0')}`, j);
    expect(Object.keys(h)).toHaveLength(14);
    const sept = septDerniersJours(h, a(12), 42);
    expect(sept).toHaveLength(7);
    expect(sept[6]).toEqual({ jour: '2026-12-15', libelle: 'Auj.', minutes: 42 });
    expect(sept[5].minutes).toBe(14);
    expect(sept[5].libelle).toBe('Lun');
  });
});
