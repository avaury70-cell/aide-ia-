import { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TrancheAge } from '../core/trancheAge';
import { Couleurs, fondDeTranche } from './theme';
import { TrancheContexte } from './TrancheContexte';

type Props = {
  children: ReactNode;
  /** Couleur de l'interface de l'enfant ; sans tranche : lavande (ou fond parent). */
  tranche?: TrancheAge | null;
  parent?: boolean;
  /** Contenu défilant (par défaut). */
  defilement?: boolean;
  /** Fixe la tranche pour les boutons (taille 60 pt chez les petits). */
  trancheBoutons?: TrancheAge | null;
};

/** Fond pleine page de la charte, avec marges de sécurité et défilement. */
export function Fond({ children, tranche, parent, defilement = true, trancheBoutons }: Props) {
  const contenu = defilement ? (
    <ScrollView contentContainerStyle={styles.defilement} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
      {children}
    </ScrollView>
  ) : (
    <View style={styles.fixe}>{children}</View>
  );
  const page = (
    <TrancheContexte.Provider value={trancheBoutons === undefined ? tranche ?? null : trancheBoutons}>
      <SafeAreaView style={styles.plein} edges={['top', 'bottom', 'left', 'right']}>
        {contenu}
      </SafeAreaView>
    </TrancheContexte.Provider>
  );
  if (tranche === 'discussion') {
    return (
      <LinearGradient colors={[Couleurs.discussionHaut, Couleurs.discussionBas]} style={styles.plein}>
        {page}
      </LinearGradient>
    );
  }
  const couleur = tranche ? fondDeTranche(tranche) : parent ? Couleurs.fondParent : Couleurs.fond;
  return <View style={[styles.plein, { backgroundColor: couleur }]}>{page}</View>;
}

const styles = StyleSheet.create({
  plein: { flex: 1 },
  defilement: { padding: 24, gap: 24, flexGrow: 1 },
  fixe: { flex: 1, padding: 24, gap: 24 },
});
