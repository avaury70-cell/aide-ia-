import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Couleurs, Formes } from './theme';

type Props = {
  children?: ReactNode;
  rayon?: number;
  couleur?: string;
  /** Aspect « appuyé » (bouton pressé, champ de saisie) : ombre presque effacée. */
  enfonce?: boolean;
  surFondSombre?: boolean;
  /** Sans ombre (cartes gris lavande posées sur la feuille blanche). */
  plat?: boolean;
  style?: StyleProp<ViewStyle>;
  styleInterieur?: StyleProp<ViewStyle>;
};

/**
 * Surface de la charte : carte plate aux coins arrondis, posée sur une ombre douce et diffuse.
 * (Le nom « Pate » est historique : la charte 1 imitait la pâte à modeler.)
 */
export function Pate({ children, rayon = Formes.rayonMoyen, couleur = Couleurs.blanc, enfonce, surFondSombre, plat, style, styleInterieur }: Props) {
  return (
    <View
      style={[
        plat
          ? { borderRadius: rayon, backgroundColor: couleur }
          : {
          borderRadius: rayon,
          backgroundColor: couleur,
          shadowColor: surFondSombre ? '#000000' : Couleurs.ombreSombre,
          shadowOpacity: surFondSombre ? 0.35 : enfonce ? Formes.ombreOpacite / 2 : Formes.ombreOpacite,
          shadowRadius: enfonce ? Formes.ombreFlou / 3 : Formes.ombreFlou,
          shadowOffset: { width: 0, height: enfonce ? 2 : Formes.ombreDecalage },
          elevation: enfonce ? 1 : 3,
        },
        style,
      ]}
    >
      <View style={[styles.interieur, { borderRadius: rayon }, styleInterieur]}>{children}</View>
    </View>
  );
}

/** Carte blanche avec une marge intérieure. */
export function Carte({ children, couleur, style }: { children?: ReactNode; couleur?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pate couleur={couleur} style={style} styleInterieur={styles.carte}>
      {children}
    </Pate>
  );
}

/** Carte gris lavande, sans ombre, pour la feuille blanche des écrans d'accueil. */
export function CarteGrise({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Pate couleur={Couleurs.carteGrise} plat rayon={Formes.rayonGrand} style={style} styleInterieur={styles.carte}>
      {children}
    </Pate>
  );
}

const styles = StyleSheet.create({
  interieur: { flexGrow: 1 },
  carte: { padding: 20, gap: 12 },
});
