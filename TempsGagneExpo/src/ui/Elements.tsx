import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Mascotte, PoseMarmotte } from '../core/mascotte';
import { MascotteVue } from './Mascottes';
import { Texte } from './Texte';
import { Couleurs } from './theme';

/** En-tête d'un écran : mascotte, titre et explication. */
export function EnTete({
  mascotte,
  pose,
  nomMarmotte,
  titre,
  texte,
  taille = 130,
  sombre,
}: {
  mascotte: Mascotte;
  pose?: PoseMarmotte;
  nomMarmotte?: string;
  titre: string;
  texte?: string;
  taille?: number;
  sombre?: boolean;
}) {
  return (
    <View style={styles.entete}>
      <MascotteVue mascotte={mascotte} pose={pose} nomMarmotte={nomMarmotte} taille={taille} />
      <Texte variante="titre" centre accessibilityRole="header" couleur={sombre ? '#FFFFFF' : Couleurs.encre}>
        {titre}
      </Texte>
      {texte ? (
        <Texte centre couleur={sombre ? 'rgba(255,255,255,0.85)' : Couleurs.texteSecondaire}>
          {texte}
        </Texte>
      ) : null}
    </View>
  );
}

/** Barre de progression « Étape 2 sur 5 ». */
export function Progression({ numero, total }: { numero: number; total: number }) {
  return (
    <View style={styles.progression} accessible accessibilityLabel={`Étape ${numero} sur ${total}`}>
      <View style={styles.barres}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.barre, { backgroundColor: i < numero ? Couleurs.violet : Couleurs.ombreSombre }]} />
        ))}
      </View>
      <Texte variante="legende" couleur={Couleurs.texteSecondaire} centre>
        Étape {numero} sur {total}
      </Texte>
    </View>
  );
}

/**
 * Nom d'une icône Ionicons (ex. « time », « lock-closed »). Écrit en simple texte : le parseur de Snack
 * sur iPhone refuse les types calculés (`keyof typeof …`, `X[…]`).
 */
export type NomIcone = string;

/** Ligne d'explication avec une icône. */
export function LigneInfo({ icone, children }: { icone: NomIcone; children: ReactNode }) {
  return (
    <View style={styles.ligne}>
      <Ionicons name={icone as any} size={20} color={Couleurs.violet} style={styles.icone} accessibilityElementsHidden importantForAccessibility="no" />
      <Texte style={styles.texteLigne}>{children}</Texte>
    </View>
  );
}

export function Icone({ nom, taille = 20, couleur = Couleurs.violet }: { nom: NomIcone; taille?: number; couleur?: string }) {
  return <Ionicons name={nom as any} size={taille} color={couleur} accessibilityElementsHidden importantForAccessibility="no" />;
}

const styles = StyleSheet.create({
  entete: { alignItems: 'center', gap: 14 },
  progression: { gap: 6, flex: 1 },
  barres: { flexDirection: 'row', gap: 6 },
  barre: { flex: 1, height: 6, borderRadius: 3 },
  ligne: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  icone: { width: 26, marginTop: 2 },
  texteLigne: { flex: 1 },
});
