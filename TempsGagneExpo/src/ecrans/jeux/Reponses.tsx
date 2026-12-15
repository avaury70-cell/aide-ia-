import { Pressable, StyleSheet, View } from 'react-native';
import { Icone } from '../../ui/Elements';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices } from '../../ui/theme';

/** Une réponse est « une image » si elle ne contient ni lettre ni chiffre (emoji). */
export function estImage(texte: string): boolean {
  return !/[\p{L}\d]/u.test(texte);
}

export type EtatCase = 'neutre' | 'juste' | 'faux' | 'grise';

const COULEURS_CASE: Record<EtatCase, { fond: string; bord: string }> = {
  neutre: { fond: Couleurs.blanc, bord: Couleurs.bordure },
  juste: { fond: Couleurs.menthe, bord: Couleurs.succes },
  faux: { fond: Couleurs.peche, bord: Couleurs.orange },
  grise: { fond: Couleurs.carteGrise, bord: Couleurs.carteGrise },
};

/** Case de réponse : grande image (emoji) ou texte, au toucher. */
export function CaseReponse({
  texte,
  etat = 'neutre',
  onPress,
  desactive,
  libelle,
}: {
  texte: string;
  etat?: EtatCase;
  onPress: () => void;
  desactive?: boolean;
  libelle?: string;
}) {
  const image = estImage(texte);
  const c = COULEURS_CASE[etat];
  return (
    <Pressable
      onPress={onPress}
      disabled={desactive}
      accessibilityRole="button"
      accessibilityLabel={libelle ?? texte}
      accessibilityState={{ disabled: !!desactive, selected: etat === 'juste' }}
      style={({ pressed }) => [
        image ? styles.caseImage : styles.caseTexte,
        { backgroundColor: c.fond, borderColor: c.bord, transform: [{ scale: pressed ? 0.96 : 1 }], opacity: etat === 'grise' ? 0.45 : 1 },
      ]}
    >
      <Texte
        centre
        style={image ? styles.emoji : styles.texte}
        couleur={Couleurs.encre}
        allowFontScaling={!image}
      >
        {texte}
      </Texte>
      {etat === 'juste' ? (
        <View style={styles.marque}>
          <Icone nom="checkmark-circle" taille={22} couleur={Couleurs.succes} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  caseImage: {
    flexGrow: 1,
    flexBasis: '28%',
    minHeight: 96,
    borderRadius: 24,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  caseTexte: {
    minHeight: 60,
    borderRadius: 20,
    borderWidth: 3,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  emoji: { fontSize: 44, lineHeight: 54 },
  texte: { fontFamily: Polices.bold, fontSize: 19, lineHeight: 25 },
  marque: { position: 'absolute', top: 6, right: 6 },
});
