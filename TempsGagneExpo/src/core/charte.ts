/**
 * Valeurs de la charte « Temps Gagné » (version 2, décembre 2026) : style clair et aéré —
 * en-tête violet vif, feuille blanche arrondie, cartes gris lavande, boutons pilule,
 * barre de temps et boutons de récompense orange, cartes de défis colorées. Source unique, testée pour le contraste AA.
 */
export const Couleurs = {
  fond: '#F6F4FB',
  fondParent: '#F6F4FB',
  blanc: '#FFFFFF',
  encre: '#2D3157',
  texteSecondaire: '#646A8E',
  violet: '#6A4BD8',
  violetPresse: '#5435BF',
  /** Fond des puces et des éléments sélectionnés. */
  violetClair: '#ECE7FB',
  /** Bordure discrète des boutons secondaires et des champs. */
  bordure: '#E3DDF5',
  peche: '#FFE4D4',
  menthe: '#DDF4E9',
  soleil: '#FFEFBF',
  /** Pastille du temps d'écran (texte blanc dessus). */
  temps: '#CC4A12',
  /** Réussite : « Tâche validée », coches (texte blanc dessus, ou sur menthe). */
  succes: '#127650',
  /** En-tête violet vif des écrans d'accueil (dégradé, texte blanc dessus). */
  violetVif: '#6C4EEB',
  violetVifBas: '#5B3FD9',
  /** Cartes posées sur la feuille blanche (gris lavande, sans ombre). */
  carteGrise: '#F3F1FA',
  /** Boutons de récompense « + 15 min » et barre du temps (texte blanc très gras, ≥ 19 pt). */
  orange: '#E8650F',
  orangePresse: '#CF5408',
  /** Cartes de défis colorées (texte blanc dessus). */
  bleuDefi: '#2A68CF',
  vertDefi: '#0F7A53',
  /** L'île aux jeux : la mer et le sable. */
  mer: '#CDEBFF',
  sable: '#FFE7B3',
  /** Couleur des ombres (utilisée avec une faible opacité). */
  ombreSombre: '#3B2C86',
  ombreClaire: '#FFFFFF',
  // Tranches d'âge
  cabane: '#FFF1E0',
  ile: '#E5F3FF',
  soleilTranche: '#FFF5D9',
  discussionHaut: '#232647',
  discussionBas: '#171932',
  discussionAccentDebut: '#8C72FF',
  discussionAccentFin: '#FF8FB8',
};

/** Charte « orange » des écrans d'abonnement. */
export const CouleursAbonnement = {
  orange: '#FF5A1F',
  orangeOmbre: '#E8430A',
  jaune: '#FFB21E',
  bleuNuit: '#1E2A4A',
  fond: '#FFFFFF',
};

export const Formes = {
  rayonPetit: 14,
  rayonMoyen: 20,
  rayonGrand: 28,
  ombreDecalage: 6,
  ombreFlou: 18,
  /** Opacité de l'ombre douce des cartes. */
  ombreOpacite: 0.08,
  /** Hauteur minimale des boutons chez les petits (3–8 ans). */
  hauteurBoutonPetits: 60,
  /** Hauteur minimale des boutons ailleurs (au-dessus des 44 pt recommandés par Apple). */
  hauteurBoutonStandard: 52,
};

/** Seuils de contraste WCAG niveau AA. */
export const ContrasteAA = { texte: 4.5, grandTexte: 3 };

export function rvb(hex: string): [number, number, number] {
  const h = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`Code couleur invalide : ${hex}`);
  const v = parseInt(h, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

/** Luminance relative (WCAG 2.x). */
export function luminance(hex: string): number {
  const [r, g, b] = rvb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rapport de contraste WCAG entre deux couleurs (de 1 à 21). */
export function contraste(a: string, b: string): number {
  const [clair, fonce] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (clair + 0.05) / (fonce + 0.05);
}

/** Couleur avec transparence : alpha('#6A47F5', 0.4) → 'rgba(106,71,245,0.4)'. */
export function alpha(hex: string, opacite: number): string {
  const [r, g, b] = rvb(hex);
  return `rgba(${r},${g},${b},${opacite})`;
}

/**
 * Teintes des grandes cartes de jeux et des carrés d'icônes (dégradé du haut vers le bas).
 * Inspiré des cartes « Game Center » d'iOS (idée seulement), en version enfant. Toutes assez foncées
 * pour un texte blanc lisible (contraste AA, testé), et lisibles en texte sur fond blanc (pilule).
 */
export const TEINTES_CARTES: [string, string][] = [
  ['#7656EE', '#5333CF'], // violet
  ['#2F6FDB', '#1F4FB0'], // bleu
  ['#12875A', '#0B6646'], // vert
  ['#C93A76', '#9E2459'], // framboise
  ['#11808F', '#0B5F6B'], // lagon
  ['#C2521A', '#9A3E10'], // abricot
];
