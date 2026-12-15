import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Texte } from './Texte';
import { Pate } from './Pate';
import { Couleurs, hauteurBouton } from './theme';
import { useTranche } from './TrancheContexte';

type Props = {
  titre: string;
  onPress: () => void;
  variante?: 'principal' | 'secondaire';
  desactive?: boolean;
  chargement?: boolean;
  indice?: string;
  icone?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Gros bouton de la charte. 60 pt de haut minimum chez les 3–8 ans. */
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
      style={[{ opacity: inactif && !chargement ? 0.45 : 1 }, style]}
    >
      {({ pressed }) =>
        variante === 'principal' ? (
          <View
            style={[
              styles.principal,
              {
                minHeight: hauteur,
                borderRadius: hauteur / 2,
                backgroundColor: pressed ? Couleurs.violetPresse : Couleurs.violet,
                transform: [{ scale: pressed ? 0.97 : 1 }],
                shadowOffset: { width: 0, height: pressed ? 2 : 6 },
                shadowOpacity: pressed ? 0.2 : 0.45,
              },
            ]}
          >
            {chargement ? <ActivityIndicator color="#FFFFFF" /> : <Contenu titre={titre} couleur="#FFFFFF" icone={icone} />}
          </View>
        ) : (
          <Pate rayon={hauteur / 2} enfonce={pressed} style={{ transform: [{ scale: pressed ? 0.98 : 1 }] }}>
            <View style={[styles.secondaire, { minHeight: hauteur }]}>
              <Contenu titre={titre} couleur={Couleurs.violet} icone={icone} />
            </View>
          </Pate>
        )
      }
    </Pressable>
  );
}

function Contenu({ titre, couleur, icone }: { titre: string; couleur: string; icone?: ReactNode }) {
  return (
    <View style={styles.contenu}>
      {icone}
      <Texte variante="bouton" couleur={couleur} centre>
        {titre}
      </Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  principal: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    shadowColor: Couleurs.violetPresse,
    shadowRadius: 8,
  },
  secondaire: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 12 },
  contenu: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
