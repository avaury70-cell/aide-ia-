import { Text, TextProps } from 'react-native';
import { Couleurs, StyleTexte, Textes } from './theme';

type Props = TextProps & { variante?: StyleTexte; couleur?: string; centre?: boolean };

/** Texte de la charte (Quicksand). Suit la taille de texte choisie dans les réglages de l'iPhone. */
export function Texte({ variante = 'corps', couleur = Couleurs.encre, centre, style, ...reste }: Props) {
  return (
    <Text
      maxFontSizeMultiplier={2}
      {...reste}
      style={[Textes[variante], { color: couleur }, centre && { textAlign: 'center' }, style]}
    />
  );
}
