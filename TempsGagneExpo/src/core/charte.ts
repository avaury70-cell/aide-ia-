/** Valeurs de la charte « Temps Gagné ». Source unique, testée pour le contraste AA. */
export const Couleurs = {
  fond: '#EEE8FF',
  fondParent: '#F6F3FF',
  blanc: '#FFFFFF',
  encre: '#2A2145',
  texteSecondaire: '#5E5480',
  violet: '#6A47F5',
  violetPresse: '#4C2FD1',
  peche: '#FFD7C2',
  menthe: '#C9F0DE',
  soleil: '#FFE69A',
  ombreSombre: '#D2C8EE',
  ombreClaire: '#FFFFFF',
  // Tranches d'âge
  cabane: '#FFE0B8',
  ile: '#CDEBFF',
  soleilTranche: '#FFE6B0',
  discussionHaut: '#241B45',
  discussionBas: '#1A1433',
  discussionAccentDebut: '#8B6BFF',
  discussionAccentFin: '#FF8FB8',
} as const;

/** Charte « orange » des écrans d'abonnement. */
export const CouleursAbonnement = {
  orange: '#FF5A1F',
  orangeOmbre: '#E8430A',
  jaune: '#FFB21E',
  bleuNuit: '#1E2A4A',
  fond: '#FFFFFF',
} as const;

export const Formes = {
  rayonPetit: 22,
  rayonMoyen: 28,
  rayonGrand: 36,
  ombreDecalage: 8,
  ombreFlou: 16,
  /** Hauteur minimale des boutons chez les petits (3–8 ans). */
  hauteurBoutonPetits: 60,
  /** Hauteur minimale des boutons ailleurs (au-dessus des 44 pt recommandés par Apple). */
  hauteurBoutonStandard: 52,
} as const;

/** Seuils de contraste WCAG niveau AA. */
export const ContrasteAA = { texte: 4.5, grandTexte: 3 } as const;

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
