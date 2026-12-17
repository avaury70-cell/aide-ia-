import { INFO_TRANCHE, TRANCHES, nomLibreAutorise, trancheDepuisAge, trancheSuivante } from '../trancheAge';
import { INFO_MASCOTTE, nomMascotte } from '../mascotte';
import { choisirIdee, estInapproprie, ideesNoms, nomMarmotteAffiche, proposerNom } from '../nomMarmotte';
import { rendreGabarit } from '../gabarit';
import { ContrasteAA, Couleurs, CouleursAbonnement, TEINTES_CARTES, contraste } from '../charte';
import { texteDuree } from '../texte';

const erreur = <T, E>(r: { ok: true; valeur: T } | { ok: false; erreur: E }) => (r.ok ? null : r.erreur);

describe('tranches d’âge', () => {
  test('tranche selon l’âge', () => {
    expect(trancheDepuisAge(2)).toBeNull();
    expect([3, 5].map(trancheDepuisAge)).toEqual(['cabane', 'cabane']);
    expect([6, 8].map(trancheDepuisAge)).toEqual(['ile', 'ile']);
    expect([9, 11].map(trancheDepuisAge)).toEqual(['soleil', 'soleil']);
    expect([12, 14].map(trancheDepuisAge)).toEqual(['discussion', 'discussion']);
    expect(trancheDepuisAge(15)).toBeNull();
  });

  test('plafonds et noms par défaut', () => {
    expect(TRANCHES.map((t) => INFO_TRANCHE[t].plafondParDefautMinutes)).toEqual([30, 60, 90, 120]);
    expect(TRANCHES.map((t) => INFO_TRANCHE[t].nomMarmotteParDefaut)).toEqual(['Pompon', 'Nino', 'Chrono', 'Zeph']);
  });

  test('classes et tranche suivante', () => {
    expect(INFO_TRANCHE.soleil.classes).toEqual(['CM1', 'CM2', '6e']);
    expect(trancheSuivante('cabane')).toBe('ile');
    expect(trancheSuivante('discussion')).toBeNull();
    expect(nomLibreAutorise('cabane')).toBe(false);
    expect(nomLibreAutorise('ile')).toBe(true);
  });
});

describe('nom de la marmotte', () => {
  test('nom valide, en attente du parent', () => {
    expect(proposerNom('  biscuit  ')).toEqual({ ok: true, valeur: { valeur: 'Biscuit', etat: 'enAttenteParent' } });
    expect(erreur(proposerNom('Élise-Rose'))).toBeNull();
    const r = proposerNom('Petit   Loup');
    expect(r.ok && r.valeur.valeur).toBe('Petit Loup');
  });

  test('longueur, vide et caractères', () => {
    expect(erreur(proposerNom('Abcdefghijkl'))).toBeNull();
    expect(erreur(proposerNom('Abcdefghijklm'))).toBe('tropLong');
    expect(erreur(proposerNom('Élodieéééééé'))).toBeNull();
    expect(erreur(proposerNom('   '))).toBe('vide');
    expect(erreur(proposerNom('Robot3000'))).toBe('caracteresInterdits');
    expect(erreur(proposerNom('Momo!'))).toBe('caracteresInterdits');
    expect(erreur(proposerNom('--'))).toBe('caracteresInterdits');
  });

  test('filtre des mots inappropriés', () => {
    for (const nom of ['Merde', 'MÈRRRDE', 'Gros Connard', 'con', 'Petit con']) {
      expect(erreur(proposerNom(nom))).toBe('inapproprie');
    }
    expect(estInapproprie('m3rde')).toBe(true);
  });

  test('pas de faux positifs courants', () => {
    for (const nom of ['Conan', 'Constance', 'Biscotte', 'Culbuto', 'Gros Câlin', 'Bitoune', 'Pompon']) {
      expect(erreur(proposerNom(nom))).toBeNull();
    }
  });

  test('idées par tranche', () => {
    for (const t of TRANCHES) {
      const idees = ideesNoms(t);
      expect(idees).toHaveLength(4);
      expect(idees[0]).toBe(INFO_TRANCHE[t].nomMarmotteParDefaut);
      idees.forEach((i) => expect(erreur(proposerNom(i))).toBeNull());
    }
    expect(choisirIdee('Noisette', 'cabane')?.etat).toBe('valide');
    expect(choisirIdee('Noisette', 'discussion')).toBeNull();
  });

  test('nom affiché', () => {
    expect(nomMarmotteAffiche(null, 'ile')).toBe('Nino');
    expect(nomMarmotteAffiche({ valeur: 'Biscuit', etat: 'enAttenteParent' }, 'ile')).toBe('Nino');
    expect(nomMarmotteAffiche({ valeur: 'Biscuit', etat: 'refuse' }, 'ile')).toBe('Nino');
    expect(nomMarmotteAffiche({ valeur: 'Biscuit', etat: 'valide' }, 'ile')).toBe('Biscuit');
  });
});

describe('gabarits', () => {
  test('remplacement et élision', () => {
    expect(rendreGabarit('Compte avec {marmotte}', 'Nino')).toBe('Compte avec Nino');
    expect(rendreGabarit('La dictée {de marmotte}', 'Nino')).toBe('La dictée de Nino');
    expect(rendreGabarit('La dictée {de marmotte}', 'Éclair')).toBe("La dictée d'Éclair");
    expect(rendreGabarit('Plus vite {que marmotte} !', 'Orion')).toBe("Plus vite qu'Orion !");
    expect(rendreGabarit('Plus vite {que marmotte} !', 'Zeph')).toBe('Plus vite que Zeph !');
  });
});

describe('mascottes', () => {
  test('noms', () => {
    expect(nomMascotte('marmotte', 'Biscuit')).toBe('Biscuit');
    expect(nomMascotte('pixel', 'Biscuit')).toBe('Pixel');
    expect(Object.values(INFO_MASCOTTE).map((m) => m.nomFixe).filter(Boolean)).toEqual(['Pixel', 'Tic', 'Lumi', 'Lenti']);
  });
});

describe('charte', () => {
  test('contrastes extrêmes', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 2);
    expect(contraste('#6A47F5', '#6A47F5')).toBeCloseTo(1, 3);
  });

  test('accessibilité : contraste AA du texte', () => {
    const paires: [string, string, string][] = [
      ['encre sur fond', Couleurs.encre, Couleurs.fond],
      ['encre sur fond parent', Couleurs.encre, Couleurs.fondParent],
      ['encre sur carte blanche', Couleurs.encre, Couleurs.blanc],
      ['texte secondaire sur fond', Couleurs.texteSecondaire, Couleurs.fond],
      ['texte secondaire sur blanc', Couleurs.texteSecondaire, Couleurs.blanc],
      ['blanc sur violet', Couleurs.blanc, Couleurs.violet],
      ['blanc sur violet pressé', Couleurs.blanc, Couleurs.violetPresse],
      ['encre sur pêche', Couleurs.encre, Couleurs.peche],
      ['encre sur menthe', Couleurs.encre, Couleurs.menthe],
      ['encre sur soleil', Couleurs.encre, Couleurs.soleil],
      ['encre sur cabane', Couleurs.encre, Couleurs.cabane],
      ['encre sur île', Couleurs.encre, Couleurs.ile],
      ['encre sur soleil (tranche)', Couleurs.encre, Couleurs.soleilTranche],
      ['blanc sur discussion', Couleurs.blanc, Couleurs.discussionHaut],
      ['blanc sur bleu nuit', Couleurs.blanc, CouleursAbonnement.bleuNuit],
      ['violet sur violet clair', Couleurs.violet, Couleurs.violetClair],
      ['blanc sur pastille temps', Couleurs.blanc, Couleurs.temps],
      ['succès sur menthe', Couleurs.succes, Couleurs.menthe],
      ['blanc sur succès', Couleurs.blanc, Couleurs.succes],
      ['encre sur violet clair', Couleurs.encre, Couleurs.violetClair],
      ['texte secondaire sur cabane', Couleurs.texteSecondaire, Couleurs.cabane],
      ['texte secondaire sur île', Couleurs.texteSecondaire, Couleurs.ile],
      ['blanc sur en-tête violet (haut)', Couleurs.blanc, Couleurs.violetVif],
      ['blanc sur en-tête violet (bas)', Couleurs.blanc, Couleurs.violetVifBas],
      ['encre sur carte grise', Couleurs.encre, Couleurs.carteGrise],
      ['texte secondaire sur carte grise', Couleurs.texteSecondaire, Couleurs.carteGrise],
      ['violet sur carte grise', Couleurs.violet, Couleurs.carteGrise],
      ['blanc sur défi violet', Couleurs.blanc, Couleurs.violet],
      ['blanc sur défi bleu', Couleurs.blanc, Couleurs.bleuDefi],
      ['blanc sur défi vert', Couleurs.blanc, Couleurs.vertDefi],
      ['encre sur la mer', Couleurs.encre, Couleurs.mer],
      ['encre sur le sable', Couleurs.encre, Couleurs.sable],
      ['bleu nuit sur blanc', CouleursAbonnement.bleuNuit, CouleursAbonnement.fond],
    ];
    for (const [nom, texte, fond] of paires) {
      expect({ nom, ok: contraste(texte, fond) >= ContrasteAA.texte }).toEqual({ nom, ok: true });
    }
    // Cartes de jeux : texte blanc sur les deux bouts du dégradé, et couleur foncée de la pilule sur blanc.
    for (const [haut, bas] of TEINTES_CARTES) {
      expect({ haut, ok: contraste(Couleurs.blanc, haut) >= ContrasteAA.texte }).toEqual({ haut, ok: true });
      expect({ bas, ok: contraste(bas, Couleurs.blanc) >= ContrasteAA.texte }).toEqual({ bas, ok: true });
    }
    // Le bouton orange de l'abonnement n'atteint AA qu'en grand texte gras.
    expect(contraste(Couleurs.blanc, CouleursAbonnement.orange)).toBeGreaterThanOrEqual(ContrasteAA.grandTexte);
    // Bouton orange « + 15 min » : texte blanc très gras de 20 pt (grand texte au sens WCAG).
    expect(contraste(Couleurs.blanc, Couleurs.orange)).toBeGreaterThanOrEqual(ContrasteAA.grandTexte);
    expect(contraste(Couleurs.blanc, Couleurs.orangePresse)).toBeGreaterThanOrEqual(ContrasteAA.grandTexte);
  });
});

describe('durées', () => {
  test('texte', () => {
    expect([0, 30, 60, 90, 125, -5].map(texteDuree)).toEqual(['0 min', '30 min', '1 h', '1 h 30', '2 h 5', '0 min']);
  });
});

import { AGE_MAX, AGE_MIN, estAgeValide, estCycleValide, estTrancheValide } from '../trancheAge';
import { nouveauProfil, profilValide } from '../profil';

describe('vérifications à l’exécution', () => {
  test('chaque tranche a un cycle entre 1 et 4, dans l’ordre', () => {
    TRANCHES.forEach((t, i) => {
      expect(estCycleValide(INFO_TRANCHE[t].cycle)).toBe(true);
      expect(INFO_TRANCHE[t].cycle).toBe(i + 1);
    });
    expect(estCycleValide(0)).toBe(false);
    expect(estCycleValide(5)).toBe(false);
    expect(estCycleValide(2.5)).toBe(false);
  });

  test('âge entre 3 et 14 ans, nombre entier', () => {
    expect(AGE_MIN).toBe(3);
    expect(AGE_MAX).toBe(14);
    expect(estAgeValide(3)).toBe(true);
    expect(estAgeValide(14)).toBe(true);
    expect(estAgeValide(2)).toBe(false);
    expect(estAgeValide(15)).toBe(false);
    expect(estAgeValide(7.5)).toBe(false);
    expect(estAgeValide(NaN)).toBe(false);
  });

  test('tranche et profil', () => {
    expect(estTrancheValide('ile')).toBe(true);
    expect(estTrancheValide('plage')).toBe(false);
    expect(profilValide(nouveauProfil('Léo', 7))).toBe(true);
    expect(profilValide({ ...nouveauProfil('Léo', 7), age: 20 })).toBe(false);
    expect(profilValide({ ...nouveauProfil('Léo', 7), prenom: '' })).toBe(false);
  });
});

describe('mascottes selon l’âge', () => {
  const { ESPECES } = require('../mascotte');
  const { TRANCHES } = require('../trancheAge');
  const fs = require('fs');
  const path = require('path');
  test('chaque âge a 5 animaux différents, et une image pour chacun', () => {
    const fichiers: Record<string, string> = { marmotte: 'guide', pixel: 'quiz', tic: 'taches', lumi: 'profil', lenti: 'pause' };
    for (const t of TRANCHES) {
      const especes = Object.values(ESPECES[t]);
      expect(new Set(especes).size).toBe(5);
      for (const role of Object.keys(fichiers)) {
        const image = path.join(process.cwd(), 'src/images/mascottes', t, `${fichiers[role]}.png`);
        expect({ image, existe: fs.existsSync(image) }).toEqual({ image, existe: true });
      }
    }
  });
});
