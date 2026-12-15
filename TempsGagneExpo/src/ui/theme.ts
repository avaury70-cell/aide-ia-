import { TextStyle } from 'react-native';
import { Couleurs, Formes } from '../core/charte';
import { INFO_TRANCHE, TrancheAge } from '../core/trancheAge';

export { Couleurs, CouleursAbonnement, Formes, alpha } from '../core/charte';

/** Polices chargées dans app/_layout.tsx (Quicksand pour l'app, Baloo 2 pour l'abonnement). */
export const Polices = {
  medium: 'Quicksand_500Medium',
  semiBold: 'Quicksand_600SemiBold',
  bold: 'Quicksand_700Bold',
  balooMedium: 'Baloo2_500Medium',
  balooSemiBold: 'Baloo2_600SemiBold',
  balooBold: 'Baloo2_700Bold',
  balooExtraBold: 'Baloo2_800ExtraBold',
} as const;

export type StyleTexte = 'grandTitre' | 'titre' | 'sousTitre' | 'corps' | 'corpsFort' | 'legende' | 'bouton' | 'grandChiffre';

/** Styles de texte. La taille suit le réglage de taille de texte de l'iPhone (allowFontScaling). */
export const Textes: Record<StyleTexte, TextStyle> = {
  grandTitre: { fontFamily: Polices.bold, fontSize: 34, lineHeight: 40 },
  titre: { fontFamily: Polices.bold, fontSize: 26, lineHeight: 32 },
  sousTitre: { fontFamily: Polices.semiBold, fontSize: 20, lineHeight: 26 },
  corps: { fontFamily: Polices.medium, fontSize: 17, lineHeight: 24 },
  corpsFort: { fontFamily: Polices.semiBold, fontSize: 17, lineHeight: 24 },
  legende: { fontFamily: Polices.medium, fontSize: 14, lineHeight: 19 },
  bouton: { fontFamily: Polices.bold, fontSize: 19, lineHeight: 24 },
  grandChiffre: { fontFamily: Polices.bold, fontSize: 56, lineHeight: 64 },
};

export function fondDeTranche(t: TrancheAge): string {
  switch (t) {
    case 'cabane': return Couleurs.cabane;
    case 'ile': return Couleurs.ile;
    case 'soleil': return Couleurs.soleilTranche;
    case 'discussion': return Couleurs.discussionHaut;
  }
}

export function hauteurBouton(t: TrancheAge | null): number {
  return t === 'cabane' || t === 'ile' ? Formes.hauteurBoutonPetits : Formes.hauteurBoutonStandard;
}

export { INFO_TRANCHE };
