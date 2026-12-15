import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Couleurs, alpha } from './theme';

/**
 * Cercle du temps d'écran : 60 petits traits autour d'un cadran, colorés selon la part restante
 * (dessiné avec des View, sans bibliothèque de dessin).
 */
export function AnneauTemps({
  part,
  taille = 220,
  couleur = Couleurs.orange,
  fond = alpha(Couleurs.violet, 0.12),
  children,
}: {
  /** De 0 à 1. */
  part: number;
  taille?: number;
  couleur?: string;
  fond?: string;
  children?: ReactNode;
}) {
  const n = 60;
  const p = Math.max(0, Math.min(1, Number.isFinite(part) ? part : 0));
  const pleins = Math.round(p * n);
  const hauteur = Math.max(10, Math.round(taille * 0.075));
  const largeur = Math.max(4, Math.round(taille * 0.022));
  const rayon = taille / 2 - hauteur / 2;
  return (
    <View style={{ width: taille, height: taille }}>
      {Array.from({ length: n }, (_, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: taille / 2 - largeur / 2,
            top: taille / 2 - hauteur / 2,
            width: largeur,
            height: hauteur,
            borderRadius: largeur / 2,
            backgroundColor: i < pleins ? couleur : fond,
            transform: [{ rotate: `${(i * 360) / n}deg` }, { translateY: -rayon }],
          }}
        />
      ))}
      <View style={[StyleSheet.absoluteFill, styles.centre]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { alignItems: 'center', justifyContent: 'center' },
});
