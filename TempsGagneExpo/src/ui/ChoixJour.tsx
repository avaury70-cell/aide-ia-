import { Pressable, StyleSheet, View } from 'react-native';
import { JourDeLaSemaine } from '../core/compteRendu';
import { Texte } from './Texte';
import { Couleurs, Polices } from './theme';

/**
 * Choix d'un jour parmi les 7 derniers (18/12/2026 : « un historique chaque jour sur une semaine »).
 * `marques` : jours où il s'est passé quelque chose (petit point sous le jour).
 */
export function ChoixJour({
  jours,
  choisi,
  choisir,
  marques = [],
}: {
  jours: JourDeLaSemaine[];
  choisi: string;
  choisir: (cle: string) => void;
  marques?: string[];
}) {
  return (
    <View style={styles.ligne} accessibilityRole="tablist">
      {jours.map((j) => {
        const actif = j.cle === choisi;
        const marque = marques.includes(j.cle);
        return (
          <Pressable
            key={j.cle}
            onPress={() => choisir(j.cle)}
            accessibilityRole="tab"
            accessibilityState={{ selected: actif }}
            accessibilityLabel={j.quand}
            style={[styles.jour, actif ? styles.actif : null]}
          >
            <Texte variante="legende" couleur={actif ? Couleurs.blanc : Couleurs.texteSecondaire} style={{ fontFamily: Polices.bold }} allowFontScaling={false}>
              {j.court}
            </Texte>
            <Texte variante="corpsFort" couleur={actif ? Couleurs.blanc : Couleurs.encre} allowFontScaling={false}>
              {j.numero}
            </Texte>
            <View style={[styles.point, { backgroundColor: marque ? (actif ? Couleurs.blanc : Couleurs.violet) : 'transparent' }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', backgroundColor: Couleurs.blanc, borderRadius: 18, padding: 4, gap: 2 },
  jour: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 14, minHeight: 56, gap: 1 },
  actif: { backgroundColor: Couleurs.violet },
  point: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
});
