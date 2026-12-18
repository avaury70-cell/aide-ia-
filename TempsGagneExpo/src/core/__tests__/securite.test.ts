import { sha256Hex } from '../sha256';
import { VERROU_INITIAL, attenteRestante, creerCode, essayerCode, verifierCode } from '../codeParent';
import {
  AGES_POSSIBLES, etapePrecedente, etapeSuivante, nomMarmotteDuProfil, nouveauProfil, numeroEtape,
  reseauxSociauxInterdits, retourPermis, verifierPrenom,
} from '../profil';
import { TAILLE_MAX_JOURNAL, ajouterEvenement, EvenementJournal } from '../journal';

const erreur = <T, E>(r: { ok: true; valeur: T } | { ok: false; erreur: E }) => (r.ok ? null : r.erreur);

describe('SHA-256', () => {
  test('vecteurs officiels', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    );
    expect(sha256Hex('a'.repeat(1_000_000))).toBe('cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0');
  });
});

describe('code parent', () => {
  test('création et vérification', () => {
    const r = creerCode('2580', '2580');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(verifierCode('2580', r.valeur)).toBe(true);
    expect(verifierCode('2581', r.valeur)).toBe(false);
    expect(r.valeur.empreinte).not.toContain('2580');
  });

  test('sel différent à chaque fois', () => {
    const a = creerCode('2580', '2580');
    const b = creerCode('2580', '2580');
    expect(a.ok && b.ok && a.valeur.empreinte !== b.valeur.empreinte).toBe(true);
  });

  test('format, codes trop simples, confirmation', () => {
    for (const c of ['258', '25801', '25a0', '٢٥٨٠']) expect(erreur(creerCode(c, c))).toBe('format');
    for (const c of ['0000', '7777', '1234', '6789', '4321', '1212', '0909']) expect(erreur(creerCode(c, c))).toBe('tropSimple');
    for (const c of ['2580', '1357', '8024']) expect(erreur(creerCode(c, c))).toBeNull();
    expect(erreur(creerCode('2580', '2581'))).toBe('confirmationDifferente');
  });
});

describe('verrou du code parent', () => {
  const r = creerCode('2580', '2580', 'sel-test');
  if (!r.ok) throw new Error('code de test invalide');
  const code = r.valeur;

  test('blocage progressif', () => {
    let verrou = VERROU_INITIAL;
    const t0 = 1_000_000_000;
    for (const restants of [4, 3, 2, 1]) {
      const e = essayerCode(verrou, '0000', code, t0);
      verrou = e.verrou;
      expect(e.resultat).toEqual({ type: 'mauvais', essaisRestants: restants });
    }
    let e = essayerCode(verrou, '0000', code, t0);
    verrou = e.verrou;
    expect(e.resultat).toEqual({ type: 'bloque', jusqua: t0 + 30_000 });
    // Pendant le blocage, même le bon code est refusé.
    e = essayerCode(verrou, '2580', code, t0 + 10_000);
    expect(e.resultat).toEqual({ type: 'bloque', jusqua: t0 + 30_000 });
    expect(attenteRestante(verrou, t0 + 10_000)).toBe(20_000);

    // Deuxième série : attente doublée.
    const t1 = t0 + 31_000;
    for (let i = 0; i < 4; i++) verrou = essayerCode(verrou, '0000', code, t1).verrou;
    e = essayerCode(verrou, '0000', code, t1);
    verrou = e.verrou;
    expect(e.resultat).toEqual({ type: 'bloque', jusqua: t1 + 60_000 });

    // Le bon code remet tout à zéro.
    e = essayerCode(verrou, '2580', code, t1 + 61_000);
    expect(e.resultat).toEqual({ type: 'bon' });
    expect(e.verrou).toEqual(VERROU_INITIAL);
  });

  test('attente plafonnée à 15 min', () => {
    let verrou = VERROU_INITIAL;
    let t = 0;
    let derniere = 0;
    for (let serie = 0; serie < 10; serie++) {
      for (let i = 0; i < 5; i++) verrou = essayerCode(verrou, '0000', code, t).verrou;
      derniere = attenteRestante(verrou, t);
      t += derniere + 1000;
    }
    expect(derniere).toBe(15 * 60_000);
  });
});

describe('profil de l’enfant', () => {
  test('tranche, nom affiché, réseaux sociaux', () => {
    expect(nouveauProfil('Léo', 7).tranche).toBe('ile');
    expect(nouveauProfil('Léo', 7, 'soleil').tranche).toBe('soleil');
    const p = nouveauProfil('Léo', 10);
    expect(nomMarmotteDuProfil(p)).toBe('Chrono');
    expect(nomMarmotteDuProfil({ ...p, nomMarmotte: { valeur: 'Biscuit', etat: 'valide' } })).toBe('Biscuit');
    expect(reseauxSociauxInterdits(nouveauProfil('Léo', 14))).toBe(true);
    expect(AGES_POSSIBLES[0]).toBe(3);
    expect(AGES_POSSIBLES[AGES_POSSIBLES.length - 1]).toBe(14);
  });

  test('prénom', () => {
    expect(verifierPrenom('  léo ')).toEqual({ ok: true, valeur: 'Léo' });
    expect(verifierPrenom('Marie-Ève')).toEqual({ ok: true, valeur: 'Marie-Ève' });
    expect(erreur(verifierPrenom(' '))).toBe('vide');
    expect(erreur(verifierPrenom('Léo2'))).toBe('caracteresInterdits');
    expect(erreur(verifierPrenom('a'.repeat(21)))).toBe('tropLong');
  });
});

describe('étapes de configuration', () => {
  test('ordre, numéros et retour', () => {
    expect(etapeSuivante('bienvenue')).toBe('profil');
    expect(etapeSuivante('nomMascotte')).toBe('termine');
    expect(etapeSuivante('termine')).toBe('termine');
    expect(etapePrecedente('bienvenue')).toBeNull();
    expect(numeroEtape('tempsEcran')).toBe(4);
    expect(numeroEtape('choixApps')).toBe(5);
    expect(numeroEtape('bienvenue')).toBeNull();
    expect(retourPermis('profil')).toBe(true);
    expect(retourPermis('codeParent')).toBe(false);
  });
});

describe('journal', () => {
  test('limité aux 200 derniers', () => {
    let journal: EvenementJournal[] = [];
    for (let i = 0; i < 205; i++) journal = ajouterEvenement(journal, { genre: 'pauseActivee', date: i });
    expect(journal).toHaveLength(TAILLE_MAX_JOURNAL);
    expect(journal[0].date).toBe(5);
  });
});

import { selectionVide, texteSelection } from '../selection';

describe('résumé du choix d’apps', () => {
  test('texte', () => {
    expect(texteSelection({ applicationCount: 0, categoryCount: 0, webDomainCount: 0 })).toBe('Rien de choisi');
    expect(texteSelection({ applicationCount: 1, categoryCount: 0, webDomainCount: 0 })).toBe('1 app');
    expect(texteSelection({ applicationCount: 3, categoryCount: 2, webDomainCount: 0 })).toBe('3 apps et 2 catégories');
    expect(texteSelection({ applicationCount: 3, categoryCount: 2, webDomainCount: 1 })).toBe('3 apps, 2 catégories et 1 site');
    expect(selectionVide({ applicationCount: 0, categoryCount: 0, webDomainCount: 0 })).toBe(true);
  });
});
