import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Couleurs, Formes } from './theme';

type Props = {
  children?: ReactNode;
  rayon?: number;
  couleur?: string;
  /** Relief « enfoncé » (champ de saisie, bouton pressé). */
  enfonce?: boolean;
  surFondSombre?: boolean;
  style?: StyleProp<ViewStyle>;
  styleInterieur?: StyleProp<ViewStyle>;
};

/**
 * Relief « pâte à modeler » : ombre sombre en bas à droite (#D2C8EE), claire en haut à gauche (#FFFFFF).
 * iOS ne dessine qu'une ombre par vue : on superpose donc deux vues.
 */
export function Pate({ children, rayon = Formes.rayonMoyen, couleur = Couleurs.blanc, enfonce, surFondSombre, style, styleInterieur }: Props) {
  const d = enfonce ? Formes.ombreDecalage / 3 : Formes.ombreDecalage;
  const flou = (enfonce ? Formes.ombreFlou / 3 : Formes.ombreFlou) / 2;
  return (
    <View
      style={[
        {
          borderRadius: rayon,
          shadowColor: surFondSombre ? '#000000' : Couleurs.ombreSombre,
          shadowOpacity: surFondSombre ? 0.45 : 1,
          shadowRadius: flou,
          shadowOffset: { width: d, height: d },
        },
        style,
      ]}
    >
      <View
        style={[
          styles.interieur,
          {
            borderRadius: rayon,
            backgroundColor: couleur,
            shadowColor: surFondSombre ? '#FFFFFF' : Couleurs.ombreClaire,
            shadowOpacity: surFondSombre ? 0.06 : 1,
            shadowRadius: flou,
            shadowOffset: { width: -d, height: -d },
          },
          styleInterieur,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

/** Carte blanche en relief, avec une marge intérieure. */
export function Carte({ children, couleur, style }: { children?: ReactNode; couleur?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pate couleur={couleur} style={style} styleInterieur={styles.carte}>
      {children}
    </Pate>
  );
}

const styles = StyleSheet.create({
  interieur: { flexGrow: 1 },
  carte: { padding: 20, gap: 12 },
});
