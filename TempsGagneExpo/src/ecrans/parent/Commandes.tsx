import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Bouton } from '../../ui/Bouton';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices } from '../../ui/theme';

/** Petites commandes des réglages du parent : interrupteur, réglette − / +, choix en pastilles. */

export function Interrupteur({ valeur, onChange, libelle }: { valeur: boolean; onChange: (v: boolean) => void; libelle: string }) {
  return (
    <Switch
      value={valeur}
      onValueChange={onChange}
      trackColor={{ true: Couleurs.violet, false: Couleurs.bordure }}
      thumbColor={Couleurs.blanc}
      ios_backgroundColor={Couleurs.bordure}
      // Aperçu web : même rond blanc que sur iPhone.
      {...({ activeThumbColor: Couleurs.blanc } as object)}
      accessibilityLabel={libelle}
    />
  );
}

export function Reglette({ valeur, moins, plus, libelle, petite }: { valeur: string; moins: () => void; plus: () => void; libelle: string; petite?: boolean }) {
  return (
    <View
      style={styles.reglette}
      accessible
      accessibilityLabel={`${libelle} : ${valeur}`}
      accessibilityRole="adjustable"
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'increment' ? plus() : moins())}
    >
      <View style={petite ? styles.boutonPetit : styles.bouton}>
        <Bouton titre="−" variante="secondaire" onPress={moins} indice={`Diminuer : ${libelle}`} />
      </View>
      <Texte variante={petite ? 'corpsFort' : 'titre'} centre style={{ flex: 1 }}>
        {valeur}
      </Texte>
      <View style={petite ? styles.boutonPetit : styles.bouton}>
        <Bouton titre="+" variante="secondaire" onPress={plus} indice={`Augmenter : ${libelle}`} />
      </View>
    </View>
  );
}

/** Choix d'une valeur parmi quelques pastilles (ex. Automatique / Facile / Moyen / Difficile). */
export function ChoixPastilles({
  options,
  valeur,
  onChange,
  libelle,
}: {
  options: { cle: string; libelle: string }[];
  valeur: string;
  onChange: (cle: string) => void;
  libelle: string;
}) {
  return (
    <View style={styles.pastilles} accessibilityLabel={libelle}>
      {options.map((o) => {
        const choisi = o.cle === valeur;
        return (
          <Pressable
            key={o.cle}
            onPress={() => onChange(o.cle)}
            accessibilityRole="radio"
            accessibilityState={{ checked: choisi }}
            accessibilityLabel={`${libelle} : ${o.libelle}`}
            style={({ pressed }) => [
              styles.pastille,
              { backgroundColor: choisi ? Couleurs.violet : Couleurs.blanc, opacity: pressed ? 0.75 : 1 },
            ]}
          >
            <Texte variante="legende" couleur={choisi ? Couleurs.blanc : Couleurs.encre} style={{ fontFamily: Polices.extraBold }}>
              {o.libelle}
            </Texte>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  reglette: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bouton: { width: 72 },
  boutonPetit: { width: 60 },
  pastilles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pastille: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Couleurs.bordure,
  },
});
