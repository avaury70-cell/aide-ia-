import { bilanVide, demarrerSession, gagner, resteMinutes, retirer } from '../minutes';
import {
  Commande, GenreCommande, appliquerCommande, commandesAFaire, doitPrendreReglages, estCodeLiaison, estEnLigne, nettoyerCode,
  noterCommandesFaites, texteCode, texteErreurServeur, texteVu,
} from '../synchro';
import { tachesParDefaut, terminerTache } from '../taches';

const MIN = 60000;
const t0 = new Date(2026, 11, 17, 15, 0).getTime();
const cmd = (id: number, genre: string, valeur = {}): Commande => ({ id, genre: genre as GenreCommande, valeur });

describe('retirer du temps', () => {
  test('retire 15 min, jamais sous le temps déjà utilisé', () => {
    let b = gagner(bilanVide(t0), 60, 120).bilan;
    expect(retirer(b, 15, t0)).toEqual({ bilan: { ...b, gagnees: 45 }, retirees: 15 });
    b = demarrerSession(b, t0);
    // 50 min utilisées (et une seconde de la 51e) : on ne peut descendre qu'à 51.
    const r = retirer(b, 15, t0 + 50 * MIN + 1000);
    expect(r.bilan.gagnees).toBe(51);
    expect(r.retirees).toBe(9);
    expect(retirer(bilanVide(t0), 15, t0).retirees).toBe(0);
  });
});

describe('commandes du parent', () => {
  const base = { bilan: gagner(bilanVide(t0), 20, 60).bilan, taches: terminerTache(tachesParDefaut('ile'), tachesParDefaut('ile')[0].id) };

  test('donner et retirer du temps, sans dépasser le maximum', () => {
    let v = appliquerCommande(base, cmd(1, 'donner', { minutes: 15 }), 60, t0);
    expect(v.bilan.gagnees).toBe(35);
    v = appliquerCommande(v, cmd(2, 'donner', { minutes: 60 }), 60, t0);
    expect(v.bilan.gagnees).toBe(60);
    v = appliquerCommande(v, cmd(3, 'retirer', { minutes: 15 }), 60, t0);
    expect(resteMinutes(v.bilan, t0)).toBe(45);
  });

  test('arrêter le temps en cours', () => {
    const enCours = { ...base, bilan: demarrerSession(base.bilan, t0) };
    const v = appliquerCommande(enCours, cmd(1, 'arreter'), 60, t0 + 5 * MIN);
    expect(v.bilan.sessionDebut).toBeNull();
    expect(resteMinutes(v.bilan, t0 + 10 * MIN)).toBe(15);
  });

  test('valider une tâche donne ses minutes ; ajouter, changer et supprimer une tâche', () => {
    const id = base.taches[0].id;
    let v = appliquerCommande(base, cmd(1, 'validerTache', { id }), 60, t0);
    expect(v.taches[0].etat).toBe('validee');
    expect(v.bilan.gagnees).toBe(20 + base.taches[0].minutes);
    v = appliquerCommande(v, cmd(7, 'ajouterTache', { titre: 'Plier mon linge', minutes: 10, emoji: '🧺' }), 60, t0);
    const nouvelle = v.taches[v.taches.length - 1];
    expect(nouvelle).toMatchObject({ titre: 'Plier mon linge', minutes: 10, emoji: '🧺', id: 'perso-7' });
    v = appliquerCommande(v, cmd(8, 'minutesTache', { id: 'perso-7', minutes: 20 }), 60, t0);
    expect(v.taches[v.taches.length - 1].minutes).toBe(20);
    v = appliquerCommande(v, cmd(9, 'supprimerTache', { id: 'perso-7' }), 60, t0);
    expect(v.taches.find((x) => x.id === 'perso-7')).toBeUndefined();
  });

  test('refuser une tâche la remet à faire', () => {
    const id = base.taches[0].id;
    expect(appliquerCommande(base, cmd(1, 'refuserTache', { id }), 60, t0).taches[0].etat).toBe('aFaire');
  });

  test('une commande n’est jamais faite deux fois, et dans l’ordre', () => {
    const recues = [cmd(5, 'donner'), cmd(3, 'retirer'), cmd(4, 'pirate'), cmd(2, 'arreter')];
    expect(commandesAFaire(recues, [2]).map((c) => c.id)).toEqual([3, 5]);
    expect(noterCommandesFaites([1, 2], [2, 3])).toEqual([1, 2, 3]);
    expect(noterCommandesFaites(Array.from({ length: 100 }, (_, i) => i), [500])).toHaveLength(100);
  });
});

describe('liaison', () => {
  test('réglages : on prend ceux du serveur s’ils sont plus récents', () => {
    expect(doitPrendreReglages(3, 2)).toBe(true);
    expect(doitPrendreReglages(2, 2)).toBe(false);
  });

  test('code à 6 chiffres', () => {
    expect(nettoyerCode('482 913')).toBe('482913');
    expect(nettoyerCode('12a34567')).toBe('123456');
    expect(estCodeLiaison('482913')).toBe(true);
    expect(estCodeLiaison('48291')).toBe(false);
    expect(texteCode('482913')).toBe('482 913');
  });

  test('vu il y a…', () => {
    expect(texteVu(null, t0)).toBe('jamais');
    expect(texteVu(t0 - 20000, t0)).toBe("à l'instant");
    expect(texteVu(t0 - 5 * MIN, t0)).toBe('il y a 5 min');
    expect(texteVu(t0 - 3 * 60 * MIN, t0)).toBe('il y a 3 h');
    expect(texteVu(t0 - 48 * 60 * MIN, t0)).toBe('il y a 2 jours');
    expect(estEnLigne(t0 - 20000, t0)).toBe(true);
    expect(estEnLigne(t0 - 2 * MIN, t0)).toBe(false);
  });

  test('erreurs du serveur en français', () => {
    expect(texteErreurServeur('code_invalide')).toMatch(/expiré/);
    expect(texteErreurServeur('Anonymous sign-ins are disabled')).toMatch(/anonymous/);
    expect(texteErreurServeur('reseau')).toMatch(/internet/);
  });
});
