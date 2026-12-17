import { badges, lumiere, noterPartie, STATS_VIDES } from '../badges';
import { apresReponse, choisirExercices, NIVEAU_INITIAL, problemesExercice } from '../exercices';
import { decalerHeure, estNuit, HORAIRES_PAR_DEFAUT, texteHeure } from '../horaires';
import {
  arreterSession, bilanDuJour, bilanVide, demarrerSession, finSession, gagner, resteMinutes, resteMs, utiliseMs,
} from '../minutes';
import { distanceMetres, doitEnregistrer, estPerimee, texteIlYA } from '../position';
import { minutesGagnees, decalerMinutesJeu, minutesParDefaut, reglageDuJeu } from '../reglagesJeux';
import { ajouterTache, changerMinutesTache, refuserTache, supprimerTache, tachesParDefaut, terminerTache, validerTache } from '../taches';
import { TRANCHES, INFO_TRANCHE } from '../trancheAge';
import { estActiviteExpert } from '../mathsExpert';
import { TOUS_LES_EXERCICES, activitesDuCycle, exercicesDuCycle } from '../../contenu';

const MIDI = new Date(2026, 11, 15, 12, 0).getTime();
const MIN = 60000;

describe('minutes', () => {
  test('gagner sans dépasser le plafond', () => {
    let b = bilanVide(MIDI);
    const r1 = gagner(b, 20, 30);
    expect(r1.ajoutees).toBe(20);
    const r2 = gagner(r1.bilan, 20, 30);
    expect(r2.ajoutees).toBe(10);
    expect(r2.bilan.gagnees).toBe(30);
    b = r2.bilan;
    expect(gagner(b, 5, 30).ajoutees).toBe(0);
  });

  test('une session consomme le temps, puis s’arrête', () => {
    let b = gagner(bilanVide(MIDI), 10, 60).bilan;
    b = demarrerSession(b, MIDI);
    expect(resteMinutes(b, MIDI + 4 * MIN)).toBe(6);
    expect(finSession(b, MIDI)).toBe(MIDI + 10 * MIN);
    b = arreterSession(b, MIDI + 4 * MIN);
    expect(b.sessionDebut).toBeNull();
    expect(resteMs(b, MIDI + 30 * MIN)).toBe(6 * MIN);
    // Une session trop longue ne décompte pas plus que le temps gagné.
    b = arreterSession(demarrerSession(b, MIDI + 30 * MIN), MIDI + 120 * MIN);
    expect(utiliseMs(b, MIDI + 120 * MIN)).toBe(10 * MIN);
    expect(resteMs(b, MIDI + 120 * MIN)).toBe(0);
  });

  test('pas de session sans temps gagné ; nouveau jour = remise à zéro', () => {
    const b = bilanVide(MIDI);
    expect(demarrerSession(b, MIDI).sessionDebut).toBeNull();
    const hier = gagner(bilanVide(MIDI - 24 * 60 * MIN), 30, 60).bilan;
    expect(bilanDuJour(hier, MIDI).gagnees).toBe(0);
    expect(bilanDuJour(hier, MIDI - 24 * 60 * MIN + MIN).gagnees).toBe(30);
  });
});

describe('mode nuit', () => {
  const a = (h: number, m = 0) => new Date(2026, 11, 15, h, m).getTime();
  test('nuit qui passe minuit (20 h 30 → 7 h)', () => {
    expect(estNuit(a(21), HORAIRES_PAR_DEFAUT)).toBe(true);
    expect(estNuit(a(3), HORAIRES_PAR_DEFAUT)).toBe(true);
    expect(estNuit(a(7), HORAIRES_PAR_DEFAUT)).toBe(false);
    expect(estNuit(a(20, 29), HORAIRES_PAR_DEFAUT)).toBe(false);
    expect(estNuit(a(21), { ...HORAIRES_PAR_DEFAUT, modeNuitActif: false })).toBe(false);
  });
  test('sieste (13 h → 15 h) et heures', () => {
    const h = { modeNuitActif: true, coucher: 13 * 60, lever: 15 * 60 };
    expect(estNuit(a(14), h)).toBe(true);
    expect(estNuit(a(16), h)).toBe(false);
    expect(decalerHeure(23 * 60 + 45, 30)).toBe(15);
    expect(decalerHeure(10, -15)).toBe(24 * 60 - 5);
    expect(texteHeure(20 * 60 + 30)).toBe('20 h 30');
    expect(texteHeure(7 * 60)).toBe('7 h');
  });
});

describe('difficulté adaptée', () => {
  test('monte après 3 réussites, baisse après 2 échecs', () => {
    let n = NIVEAU_INITIAL;
    n = apresReponse(apresReponse(n, true), true);
    expect(n.difficulte).toBe(1);
    n = apresReponse(n, true);
    expect(n.difficulte).toBe(2);
    n = apresReponse(n, false);
    expect(n.difficulte).toBe(2);
    n = apresReponse(n, false);
    expect(n.difficulte).toBe(1);
    // Jamais en dessous de 1 ni au-dessus de 3.
    expect(apresReponse(apresReponse(n, false), false).difficulte).toBe(1);
  });

  test('choix des exercices d’une partie', () => {
    const liste = choisirExercices(TOUS_LES_EXERCICES, 'c3-tables', 3, [], 5, () => 0.5);
    expect(liste).toHaveLength(5);
    expect(liste.every((e) => e.activite === 'c3-tables')).toBe(true);
    expect(liste[0].difficulte).toBe(3);
    // Les exercices déjà faits passent après les nouveaux.
    const faits = liste.map((e) => e.id);
    const suite = choisirExercices(TOUS_LES_EXERCICES, 'c3-tables', 3, faits, 4, () => 0.5);
    expect(suite.every((e) => !faits.includes(e.id))).toBe(true);
  });
});

describe('contenu pédagogique', () => {
  test('chaque exercice est complet et jouable', () => {
    const erreurs = TOUS_LES_EXERCICES.flatMap((e) => problemesExercice(e).map((p) => `${e.id} : ${p}`));
    expect(erreurs).toEqual([]);
  });

  test('identifiants uniques, tout est à relire par un enseignant', () => {
    const ids = TOUS_LES_EXERCICES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(TOUS_LES_EXERCICES.every((e) => e.aRelire)).toBe(true);
  });

  test('au moins 30 exercices par tranche, et chaque activité a de quoi jouer', () => {
    for (const t of TRANCHES) {
      const cycle = INFO_TRANCHE[t].cycle;
      expect({ t, n: exercicesDuCycle(cycle).length >= 30 }).toEqual({ t, n: true });
      for (const a of activitesDuCycle(cycle).filter((x) => !estActiviteExpert(x.id))) {
        const n = TOUS_LES_EXERCICES.filter((e) => e.activite === a.id).length;
        expect({ a: a.id, assez: n >= 5 }).toEqual({ a: a.id, assez: true });
      }
    }
  });

  test('chaque question a une bonne réponse parmi ses choix (3 choix au plus chez les 3–5 ans)', () => {
    for (const e of TOUS_LES_EXERCICES) {
      if (e.type === 'choix' || e.type === 'dictee') {
        const n = (e.choix ?? []).length;
        const ok = n >= 2 && e.bonneReponse !== undefined && e.bonneReponse >= 0 && e.bonneReponse < n && new Set(e.choix).size === n;
        expect({ id: e.id, ok }).toEqual({ id: e.id, ok: true });
        if (e.cycle === 1) expect({ id: e.id, n: n <= 3 }).toEqual({ id: e.id, n: true });
      }
    }
  });

  test('au moins 11 jeux par âge (17 dès 6 ans) (la route de l’île se répète moins)', () => {
    for (const cycle of [1, 2, 3, 4]) expect({ cycle, ok: activitesDuCycle(cycle).length >= 11 }).toEqual({ cycle, ok: true });
    for (const cycle of [2, 3, 4]) expect({ cycle, ok: activitesDuCycle(cycle).length >= 17 }).toEqual({ cycle, ok: true });
  });

  test('les classes correspondent au cycle', () => {
    for (const e of TOUS_LES_EXERCICES) {
      const tranche = TRANCHES.find((t) => INFO_TRANCHE[t].cycle === e.cycle);
      expect({ id: e.id, ok: !!tranche && (INFO_TRANCHE[tranche].classes as string[]).includes(e.niveau) }).toEqual({ id: e.id, ok: true });
    }
  });

  test('chaque âge à partir de 6 ans a du français, des maths et de la culture (monde, histoire, géographie, sciences)', () => {
    for (const cycle of [2, 3, 4]) {
      const matieres = activitesDuCycle(cycle).map((a) => a.matiere);
      expect({ cycle, francais: matieres.includes('Français') }).toEqual({ cycle, francais: true });
      expect({ cycle, maths: matieres.includes('Mathématiques') }).toEqual({ cycle, maths: true });
      const culture = matieres.filter((m) => /monde|Histoire|Géographie|Sciences/.test(m)).length;
      expect({ cycle, culture: culture >= 1 }).toEqual({ cycle, culture: true });
    }
  });

  test('aucun sport ni exercice physique dans les défis', () => {
    const interdit = /sport|courir|cours autour|saute|sauts|pompes|squat|abdos|gainage|étirement/i;
    const textes = TOUS_LES_EXERCICES.map((e) => e.consigne);
    expect(textes.filter((t) => interdit.test(t) && !t.startsWith('Tu …'))).toEqual([]);
  });
});

describe('tâches', () => {
  test('j’ai fini → à valider → validée par le parent', () => {
    let t = tachesParDefaut('ile');
    const id = t[0].id;
    t = terminerTache(t, id);
    expect(t[0].etat).toBe('aValider');
    expect(refuserTache(t, id)[0].etat).toBe('aFaire');
    const r = validerTache(t, id);
    expect(r.taches[0].etat).toBe('validee');
    expect(r.minutes).toBe(t[0].minutes);
    expect(validerTache(r.taches, id).minutes).toBe(0);
  });
});

describe('tâches personnalisées par le parent', () => {
  test('ajouter, changer le temps, supprimer', () => {
    let t = tachesParDefaut('soleil');
    const n = t.length;
    expect(ajouterTache(t, '   ', 10, '⭐', 'x')).toHaveLength(n);
    t = ajouterTache(t, ' Plier mon linge ', 90, '🧺', 'perso-1');
    expect(t).toHaveLength(n + 1);
    expect(t[n]).toEqual({ id: 'perso-1', titre: 'Plier mon linge', emoji: '🧺', minutes: 60, etat: 'aFaire' });
    t = changerMinutesTache(t, 'perso-1', 0);
    expect(t[n].minutes).toBe(1);
    expect(supprimerTache(t, 'perso-1')).toHaveLength(n);
  });
});

describe('réglages des jeux', () => {
  test('minutes par défaut selon l’âge, réglage du parent', () => {
    expect(minutesParDefaut(1)).toBe(5);
    expect(minutesParDefaut(2)).toBe(10);
    expect(minutesParDefaut(4)).toBe(15);
    expect(reglageDuJeu(undefined, 'c2-calcul', 2)).toEqual({ actif: true, minutes: 10 });
    expect(reglageDuJeu({ 'c2-calcul': { actif: false, minutes: 20 } }, 'c2-calcul', 2)).toEqual({ actif: false, minutes: 20 });
    expect(reglageDuJeu({ 'c2-calcul': { actif: true, minutes: 0 } }, 'c2-calcul', 2).minutes).toBe(10);
  });

  test('réglette des minutes', () => {
    expect(decalerMinutesJeu(10, 1)).toBe(15);
    expect(decalerMinutesJeu(10, -1)).toBe(5);
    expect(decalerMinutesJeu(1, -1)).toBe(1);
    expect(decalerMinutesJeu(60, 1)).toBe(60);
    expect(decalerMinutesJeu(7, 1)).toBe(10);
  });

  test('minutes gagnées : prorata, seuil, 3–5 ans', () => {
    expect(minutesGagnees(10, 5, 5, false, 0)).toBe(10);
    expect(minutesGagnees(10, 3, 5, false, 0)).toBe(6);
    expect(minutesGagnees(10, 0, 5, false, 0)).toBe(0);
    expect(minutesGagnees(10, 3, 5, false, 4)).toBe(0);
    expect(minutesGagnees(10, 4, 5, false, 4)).toBe(10);
    expect(minutesGagnees(5, 0, 5, true, 5)).toBe(5);
    expect(minutesGagnees(10, 0, 0, false, 0)).toBe(0);
  });
});

describe('badges', () => {
  test('la lumière de Lumi grandit', () => {
    expect(lumiere(STATS_VIDES)).toBe(0);
    const s = noterPartie(STATS_VIDES, 4, '2026-12-15');
    expect(badges(s).find((b) => b.id === 'premier')?.obtenu).toBe(true);
    expect(noterPartie(s, 1, '2026-12-15').joursJoues).toHaveLength(1);
    expect(lumiere(s)).toBeGreaterThan(0);
  });
});

describe('position', () => {
  const p = (lat: number, lon: number, date: number) => ({ latitude: lat, longitude: lon, precision: 20, date, adresse: null });
  test('distance', () => {
    // Paris (Notre-Dame) → Tour Eiffel : environ 4,1 km.
    const d = distanceMetres({ latitude: 48.853, longitude: 2.3499 }, { latitude: 48.8584, longitude: 2.2945 });
    expect(d).toBeGreaterThan(3900);
    expect(d).toBeLessThan(4300);
  });
  test('mise à jour seulement après un vrai déplacement, effacée après 24 h', () => {
    const a = p(48.853, 2.3499, MIDI);
    expect(doitEnregistrer(null, a)).toBe(true);
    expect(doitEnregistrer(a, p(48.8531, 2.35, MIDI + MIN))).toBe(false);
    expect(doitEnregistrer(a, p(48.856, 2.3499, MIDI + MIN))).toBe(true);
    expect(estPerimee(a, MIDI + 25 * 60 * MIN)).toBe(true);
    expect(texteIlYA(MIDI, MIDI + 5 * MIN)).toBe('il y a 5 min');
  });
});
