import { TextStyle } from 'react-native';
import { Couleurs, Formes } from '../core/charte';
import { INFO_TRANCHE, TrancheAge } from '../core/trancheAge';

export { Couleurs, CouleursAbonnement, Formes, alpha } from '../core/charte';

/** Polices chargées dans app/_layout.tsx (Nunito pour l'app, Baloo 2 pour l'abonnement). */
export const Polices = {
  medium: 'Nunito_500Medium',
  semiBold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extraBold: 'Nunito_800ExtraBold',
  balooMedium: 'Baloo2_500Medium',
  balooSemiBold: 'Baloo2_600SemiBold',
  balooBold: 'Baloo2_700Bold',
  balooExtraBold: 'Baloo2_800ExtraBold',
};

export type StyleTexte = 'grandTitre' | 'titre' | 'sousTitre' | 'corps' | 'corpsFort' | 'legende' | 'bouton' | 'grandChiffre';

/** Styles de texte. La taille suit le réglage de taille de texte de l'iPhone (allowFontScaling). */
export const Textes: Record<StyleTexte, TextStyle> = {
  grandTitre: { fontFamily: Polices.extraBold, fontSize: 32, lineHeight: 38 },
  titre: { fontFamily: Polices.extraBold, fontSize: 24, lineHeight: 30 },
  sousTitre: { fontFamily: Polices.bold, fontSize: 19, lineHeight: 25 },
  corps: { fontFamily: Polices.medium, fontSize: 17, lineHeight: 24 },
  corpsFort: { fontFamily: Polices.semiBold, fontSize: 17, lineHeight: 24 },
  legende: { fontFamily: Polices.medium, fontSize: 14, lineHeight: 19 },
  bouton: { fontFamily: Polices.bold, fontSize: 18, lineHeight: 24 },
  grandChiffre: { fontFamily: Polices.extraBold, fontSize: 52, lineHeight: 60 },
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
