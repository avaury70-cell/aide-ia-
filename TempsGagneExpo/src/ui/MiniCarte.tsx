import { StyleSheet, View } from 'react-native';
import { Texte } from './Texte';
import { Couleurs, alpha } from './theme';

/**
 * Petit plan décoratif avec une épingle (aucun service de carte dans l'app : le bouton « Ouvrir dans Plans »
 * ouvre l'app Plans d'Apple pour voir la vraie carte).
 */
export function MiniCarte() {
  return (
    <View style={styles.carte} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.rue, { top: '30%', left: 0, right: 0, height: 14 }]} />
      <View style={[styles.rue, { top: '70%', left: 0, right: 0, height: 10 }]} />
      <View style={[styles.rue, { left: '25%', top: 0, bottom: 0, width: 12 }]} />
      <View style={[styles.rue, { left: '72%', top: 0, bottom: 0, width: 16 }]} />
      <View style={[styles.parc, { top: '40%', left: '33%' }]} />
      <View style={styles.halo} />
      <Texte style={styles.epingle} allowFontScaling={false}>📍</Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { height: 150, borderRadius: 24, backgroundColor: '#EAF1E4', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  rue: { position: 'absolute', backgroundColor: Couleurs.blanc },
  parc: { position: 'absolute', width: 70, height: 40, borderRadius: 12, backgroundColor: '#CFE8C2' },
  halo: { position: 'absolute', width: 70, height: 70, borderRadius: 35, backgroundColor: alpha(Couleurs.violet, 0.18) },
  epingle: { fontSize: 40, lineHeight: 48, marginTop: -20 },
});
