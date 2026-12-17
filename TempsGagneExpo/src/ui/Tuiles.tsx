import { ReactNode, useRef } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReduireAnimations } from './Anime';
import { Icone, NomIcone } from './Elements';
import { teinteIcone } from './PageVive';
import { Texte } from './Texte';
import { Couleurs, Polices, alpha } from './theme';

/**
 * Éléments interactifs de l'espace parent (refait le 17/12/2026, « plus ergonomique, plus joli, interactif ») :
 * tuiles qui rebondissent au toucher et panneaux qui montent du bas de l'écran.
 */

/** Zone à toucher qui s'enfonce puis rebondit (avec un petit retour haptique). */
export function Rebond({
  children,
  onPress,
  libelle,
  indice,
  desactive,
  style,
  role = 'button',
}: {
  children: ReactNode;
  onPress: () => void;
  libelle: string;
  indice?: string;
  desactive?: boolean;
  style?: StyleProp<ViewStyle>;
  role?: 'button' | 'switch';
}) {
  const reduire = useReduireAnimations();
  const echelle = useRef(new Animated.Value(1)).current;
  const vers = (v: number) => {
    if (reduire) return;
    Animated.spring(echelle, { toValue: v, damping: 9, stiffness: 320, useNativeDriver: true }).start();
  };
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      onPressIn={() => vers(0.94)}
      onPressOut={() => vers(1)}
      disabled={desactive}
      accessibilityRole={role}
      accessibilityLabel={libelle}
      accessibilityHint={indice}
      accessibilityState={{ disabled: !!desactive }}
      style={style}
    >
      <Animated.View style={{ transform: [{ scale: echelle }], opacity: desactive ? 0.5 : 1 }}>{children}</Animated.View>
    </Pressable>
  );
}

/** Gros bouton carré blanc (sur l'en-tête violet) : icône dans une bulle colorée et un mot. */
export function TuileAction({
  icone,
  titre,
  teinte,
  onPress,
  desactive,
  libelle,
}: {
  icone: NomIcone;
  titre: string;
  teinte: [string, string];
  onPress: () => void;
  desactive?: boolean;
  libelle?: string;
}) {
  return (
    <Rebond onPress={onPress} libelle={libelle ?? titre} desactive={desactive} style={{ flex: 1 }}>
      <View style={styles.tuileAction}>
        <LinearGradient colors={teinte} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bulleAction}>
          <Icone nom={icone} taille={24} couleur={Couleurs.blanc} />
        </LinearGradient>
        <Texte variante="legende" centre style={{ fontFamily: Polices.extraBold, fontSize: 13, lineHeight: 16 }} numberOfLines={2} allowFontScaling={false}>
          {titre}
        </Texte>
      </View>
    </Rebond>
  );
}

/** Tuile d'un menu en grille (Réglages) : dégradé de couleur, icône, titre, résumé et état (activé / désactivé). */
export function TuileMenu({
  icone,
  titre,
  resume,
  actif,
  onPress,
}: {
  icone: NomIcone;
  titre: string;
  resume: string;
  /** `undefined` : pas d'état à montrer. */
  actif?: boolean;
  onPress: () => void;
}) {
  const teinte = teinteIcone(icone);
  return (
    <Rebond
      onPress={onPress}
      libelle={`${titre}. ${resume}${actif === undefined ? '' : actif ? '. Activé' : '. Désactivé'}`}
      indice="Ouvre le réglage"
      style={styles.tuileMenuZone}
    >
      <LinearGradient colors={teinte} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tuileMenu}>
        <View pointerEvents="none" style={styles.rondDecor} />
        <View style={styles.ligneHaut}>
          <View style={styles.bulleMenu}>
            <Icone nom={icone} taille={22} couleur={teinte[1]} />
          </View>
          {actif === undefined ? null : (
            <View style={[styles.etat, { backgroundColor: actif ? Couleurs.blanc : alpha(Couleurs.blanc, 0.25) }]}>
              <View style={[styles.point, { backgroundColor: actif ? '#16A06A' : Couleurs.blanc }]} />
              <Texte variante="legende" couleur={actif ? Couleurs.encre : Couleurs.blanc} style={{ fontFamily: Polices.bold, fontSize: 12, lineHeight: 15 }} allowFontScaling={false}>
                {actif ? 'Activé' : 'Arrêté'}
              </Texte>
            </View>
          )}
        </View>
        <Texte variante="corpsFort" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} numberOfLines={2}>
          {titre}
        </Texte>
        <Texte variante="legende" couleur={Couleurs.blanc} numberOfLines={2}>
          {resume}
        </Texte>
      </LinearGradient>
    </Rebond>
  );
}

/** Grille à deux colonnes. */
export function Grille({ children }: { children: ReactNode }) {
  return <View style={styles.grille}>{children}</View>;
}

/**
 * Panneau qui monte du bas de l'écran, avec un en-tête coloré (icône, titre) et une croix.
 * Pour régler une chose à la fois sans faire défiler une longue page.
 */
export function Feuille({
  visible,
  icone,
  titre,
  sousTitre,
  fermer,
  children,
}: {
  visible: boolean;
  icone: NomIcone;
  titre: string;
  sousTitre?: string;
  fermer: () => void;
  children: ReactNode;
}) {
  const marges = useSafeAreaInsets();
  const teinte = teinteIcone(icone);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={fermer}>
      <View style={styles.voile}>
        <Pressable style={{ flex: 1 }} onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer le panneau" />
        <View style={[styles.feuille, { paddingBottom: Math.max(marges.bottom, 16) }]}>
          <LinearGradient colors={teinte} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.enteteFeuille}>
            <View pointerEvents="none" style={[styles.rondDecor, { width: 140, height: 140, right: -30, top: -60 }]} />
            <View style={styles.bulleFeuille}>
              <Icone nom={icone} taille={26} couleur={teinte[1]} />
            </View>
            <View style={{ flex: 1 }}>
              <Texte variante="titre" couleur={Couleurs.blanc} accessibilityRole="header">
                {titre}
              </Texte>
              {sousTitre ? (
                <Texte variante="legende" couleur={Couleurs.blanc}>
                  {sousTitre}
                </Texte>
              ) : null}
            </View>
            <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer" hitSlop={10} style={styles.croix}>
              <Icone nom="close" taille={22} couleur={Couleurs.blanc} />
            </Pressable>
          </LinearGradient>
          <ScrollView contentContainerStyle={styles.contenuFeuille} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tuileAction: {
    backgroundColor: Couleurs.blanc,
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: 2,
    alignItems: 'center',
    gap: 6,
    minHeight: 96,
  },
  bulleAction: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  grille: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  tuileMenuZone: { width: '48.5%' },
  tuileMenu: { borderRadius: 24, padding: 14, gap: 4, minHeight: 138, overflow: 'hidden' },
  ligneHaut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  bulleMenu: { width: 42, height: 42, borderRadius: 14, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  etat: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  point: { width: 7, height: 7, borderRadius: 4 },
  rondDecor: { position: 'absolute', width: 90, height: 90, borderRadius: 45, right: -24, bottom: -30, backgroundColor: alpha('#FFFFFF', 0.12) },
  voile: { flex: 1, backgroundColor: alpha('#1B1640', 0.45) },
  feuille: { maxHeight: '90%', backgroundColor: Couleurs.blanc, borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' },
  enteteFeuille: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, overflow: 'hidden' },
  bulleFeuille: { width: 50, height: 50, borderRadius: 16, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  croix: { width: 40, height: 40, borderRadius: 20, backgroundColor: alpha('#FFFFFF', 0.22), alignItems: 'center', justifyContent: 'center' },
  contenuFeuille: { padding: 18, gap: 14 },
});
