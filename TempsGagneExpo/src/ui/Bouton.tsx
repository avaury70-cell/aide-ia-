import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Texte } from './Texte';
import { Couleurs, Polices, alpha, hauteurBouton } from './theme';
import { useTranche } from './TrancheContexte';

type Props = {
  titre: string;
  onPress: () => void;
  /**
   * principal : violet plein ; secondaire : blanc bordé ; blanc : blanc plein (sur l'en-tête violet) ;
   * orange : récompense « + 15 min » (texte blanc très gras, plus grand pour rester lisible).
   */
  variante?: 'principal' | 'secondaire' | 'blanc' | 'orange';
  desactive?: boolean;
  chargement?: boolean;
  indice?: string;
  icone?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Bouton pilule de la charte (violet, blanc bordé, blanc plein ou orange). 60 pt de haut minimum chez les 3–8 ans. */
export function Bouton({ titre, onPress, variante = 'principal', desactive, chargement, indice, icone, style }: Props) {
  const tranche = useTranche();
  const hauteur = hauteurBouton(tranche);
  const inactif = desactive || chargement;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titre}
      accessibilityHint={indice}
      accessibilityState={{ disabled: !!inactif, busy: !!chargement }}
      disabled={inactif}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={style}
    >
      {({ pressed }) => {
        // Bouton inactif : fond gris clair et texte gris foncé, lisible sur tous les fonds (plus de transparence,
        // qui rendait le texte illisible sur l'en-tête violet).
        if (inactif && !chargement) {
          return (
            <View style={[styles.plein, styles.inactif, { minHeight: hauteur, borderRadius: hauteur / 2 }]}>
              <Contenu titre={titre} couleur={Couleurs.texteSecondaire} icone={icone} grand={variante === 'orange'} />
            </View>
          );
        }
        if (variante === 'secondaire') {
          return (
            <View
              style={[
                styles.secondaire,
                {
                  minHeight: hauteur,
                  borderRadius: hauteur / 2,
                  backgroundColor: pressed ? Couleurs.violetClair : Couleurs.blanc,
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <Contenu titre={titre} couleur={Couleurs.violet} icone={icone} />
            </View>
          );
        }
        const teinte = TEINTES[variante];
        return (
          <View
            style={[
              styles.plein,
              {
                minHeight: hauteur,
                borderRadius: hauteur / 2,
                backgroundColor: pressed ? teinte.presse : teinte.fond,
                transform: [{ scale: pressed ? 0.97 : 1 }],
                // Halo doux (boxShadow : même rendu sur iPhone et dans l'aperçu web).
                boxShadow: pressed ? `0px 2px 6px ${teinte.halo}` : `0px 8px 16px ${teinte.halo}`,
              },
            ]}
          >
            {chargement ? (
              <ActivityIndicator color={teinte.texte} />
            ) : (
              <Contenu titre={titre} couleur={teinte.texte} icone={icone} grand={variante === 'orange'} />
            )}
          </View>
        );
      }}
    </Pressable>
  );
}

const TEINTES = {
  principal: { fond: Couleurs.violet, presse: Couleurs.violetPresse, texte: Couleurs.blanc, halo: alpha(Couleurs.violet, 0.28) },
  blanc: { fond: Couleurs.blanc, presse: Couleurs.violetClair, texte: Couleurs.encre, halo: alpha(Couleurs.ombreSombre, 0.18) },
  orange: { fond: Couleurs.orange, presse: Couleurs.orangePresse, texte: Couleurs.blanc, halo: alpha(Couleurs.orange, 0.3) },
};

function Contenu({ titre, couleur, icone, grand }: { titre: string; couleur: string; icone?: ReactNode; grand?: boolean }) {
  return (
    <View style={styles.contenu}>
      {icone}
      <Texte variante="bouton" couleur={couleur} centre style={grand ? styles.texteGrand : undefined}>
        {titre}
      </Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  inactif: { backgroundColor: Couleurs.carteGrise, borderWidth: 2, borderColor: Couleurs.bordure },
  plein: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  secondaire: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: Couleurs.bordure,
  },
  contenu: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  texteGrand: { fontFamily: Polices.extraBold, fontSize: 20, lineHeight: 26 },
});
