import { useEffect, useRef } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Texte } from './Texte';
import { Couleurs, Polices, alpha } from './theme';

/** Ce dont on a besoin de la liste qui défile (écrit à la main : règle Snack). */
type Defilable = { scrollTo: (o: { y: number; animated: boolean }) => void };

const HAUTEUR = 44;
const VISIBLES = 5;

/**
 * Une roue de chiffres qui défile (comme le réglage d'un réveil) : la valeur au centre est choisie.
 * VoiceOver : glisser vers le haut ou le bas change la valeur (élément « ajustable »).
 */
export function RoueChiffres({
  valeurs,
  valeur,
  onChange,
  texte,
  libelle,
  largeur = 76,
}: {
  valeurs: number[];
  valeur: number;
  onChange: (v: number) => void;
  /** Texte de chaque valeur (« 05 »…). */
  texte: (v: number) => string;
  /** Nom lu par VoiceOver (« heures »…). */
  libelle: string;
  largeur?: number;
}) {
  const ref = useRef<Defilable | null>(null);
  const index = Math.max(0, valeurs.indexOf(valeur));
  const dernier = useRef(index);
  // Identifiant de la minuterie (son type diffère entre iPhone et navigateur).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const minuterie = useRef<any>(null);

  // La valeur change de l'extérieur : la roue suit.
  useEffect(() => {
    if (dernier.current !== index) {
      dernier.current = index;
      ref.current?.scrollTo({ y: index * HAUTEUR, animated: true });
    }
  }, [index]);

  const choisir = (y: number) => {
    const i = Math.max(0, Math.min(valeurs.length - 1, Math.round(y / HAUTEUR)));
    if (i !== dernier.current) {
      dernier.current = i;
      Haptics.selectionAsync().catch(() => {});
      onChange(valeurs[i]);
    }
    ref.current?.scrollTo({ y: i * HAUTEUR, animated: true });
  };

  // Fin du défilement : sur iPhone, l'élan s'arrête ; dans un navigateur, on attend un court instant sans mouvement.
  const surDefilement = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    if (minuterie.current) clearTimeout(minuterie.current);
    minuterie.current = setTimeout(() => choisir(y), 140);
  };

  const pas = (d: number) => {
    const i = Math.max(0, Math.min(valeurs.length - 1, index + d));
    dernier.current = i;
    onChange(valeurs[i]);
    ref.current?.scrollTo({ y: i * HAUTEUR, animated: true });
  };

  return (
    <View
      style={{ width: largeur, height: HAUTEUR * VISIBLES }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={libelle}
      accessibilityValue={{ text: `${texte(valeur)} ${libelle}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => pas(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <View pointerEvents="none" style={styles.bande} />
      <ScrollView
        ref={(r) => {
          ref.current = r as unknown as Defilable;
        }}
        showsVerticalScrollIndicator={false}
        snapToInterval={HAUTEUR}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: index * HAUTEUR }}
        contentContainerStyle={{ paddingVertical: HAUTEUR * ((VISIBLES - 1) / 2) }}
        onScroll={surDefilement}
        scrollEventThrottle={32}
        nestedScrollEnabled
      >
        {valeurs.map((v, i) => {
          const ecart = Math.abs(i - index);
          return (
            <Pressable key={v} onPress={() => pas(i - index)} style={styles.case}>
              <Texte
                allowFontScaling={false}
                centre
                couleur={ecart === 0 ? Couleurs.encre : Couleurs.texteSecondaire}
                style={{ fontFamily: ecart === 0 ? Polices.extraBold : Polices.semiBold, fontSize: ecart === 0 ? 30 : 22, lineHeight: 36, opacity: ecart > 1 ? 0.45 : 1 }}
              >
                {texte(v)}
              </Texte>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const deuxChiffres = (n: number) => String(n).padStart(2, '0');

/**
 * Durée en heures et minutes, choisie minute par minute avec deux roues.
 * La valeur reste entre `min` et `max` (en minutes).
 */
export function RoueDuree({
  minutes,
  onChange,
  max,
  min = 0,
  libelle,
}: {
  minutes: number;
  onChange: (m: number) => void;
  max: number;
  min?: number;
  libelle: string;
}) {
  const borne = (m: number) => Math.max(min, Math.min(max, m));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const heures = Array.from({ length: Math.floor(max / 60) + 1 }, (_, i) => i);
  const listeMinutes = Array.from({ length: 60 }, (_, i) => i);
  return (
    <View style={styles.duree} accessibilityLabel={libelle}>
      <RoueChiffres valeurs={heures} valeur={h} texte={deuxChiffres} libelle="heures" onChange={(v) => onChange(borne(v * 60 + m))} />
      <Texte variante="titre" couleur={Couleurs.encre}>
        h
      </Texte>
      <RoueChiffres valeurs={listeMinutes} valeur={m} texte={deuxChiffres} libelle="minutes" onChange={(v) => onChange(borne(h * 60 + v))} />
      <Texte variante="titre" couleur={Couleurs.encre}>
        min
      </Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  bande: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: HAUTEUR * ((VISIBLES - 1) / 2),
    height: HAUTEUR,
    borderRadius: 14,
    backgroundColor: alpha(Couleurs.violet, 0.1),
  },
  case: { height: HAUTEUR, justifyContent: 'center' },
  duree: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Couleurs.blanc,
    borderRadius: 24,
    paddingHorizontal: 12,
  },
});
