import { ReactNode, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleProp, View, ViewStyle } from 'react-native';

/**
 * Petites animations qui rendent l'app « vivante » (demande du 17/12/2026) : ça flotte, ça tourne,
 * ça respire, ça apparaît. Faites avec `Animated` de React Native (pas de reanimated : Snack).
 * Toutes s'arrêtent si « Réduire les animations » est activé sur l'iPhone.
 */

/** Suit le réglage « Réduire les animations » de l'iPhone. */
export function useReduireAnimations(): boolean {
  const [reduire, setReduire] = useState(false);
  useEffect(() => {
    let actif = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => actif && setReduire(v)).catch(() => {});
    const abonnement = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduire);
    return () => {
      actif = false;
      abonnement.remove();
    };
  }, []);
  return reduire;
}

/** Une valeur qui va de 0 à 1 et revient, en boucle (durée d'un aller). */
function useBoucle(duree: number, actif: boolean, allerRetour = true, delai = 0): Animated.Value {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    v.setValue(0);
    if (!actif) return;
    const etapes = allerRetour
      ? [
          Animated.timing(v, { toValue: 1, duration: duree, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: duree, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]
      : [Animated.timing(v, { toValue: 1, duration: duree, easing: Easing.linear, useNativeDriver: true })];
    const boucle = Animated.loop(Animated.sequence(etapes));
    const id = setTimeout(() => boucle.start(), delai);
    return () => {
      clearTimeout(id);
      boucle.stop();
    };
  }, [actif, duree, allerRetour, delai, v]);
  return v;
}

type PropsAnime = { children?: ReactNode; style?: StyleProp<ViewStyle>; delai?: number };

/** Monte et descend doucement (amplitude en points). */
export function Flotte({ children, style, amplitude = 6, duree = 1600, delai = 0 }: PropsAnime & { amplitude?: number; duree?: number }) {
  const reduire = useReduireAnimations();
  const v = useBoucle(duree, !reduire, true, delai);
  const ty = v.interpolate({ inputRange: [0, 1], outputRange: [0, -amplitude] });
  return <Animated.View style={[style, { transform: [{ translateY: ty }] }]}>{children}</Animated.View>;
}

/** Tourne sans fin (un tour en `duree` ms). */
export function Tourne({ children, style, duree = 20000 }: PropsAnime & { duree?: number }) {
  const reduire = useReduireAnimations();
  const v = useBoucle(duree, !reduire, false);
  const r = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return <Animated.View style={[style, { transform: [{ rotate: r }] }]}>{children}</Animated.View>;
}

/** Se balance de gauche à droite (bateau, palmier). */
export function Balance({ children, style, angle = 8, duree = 1800, delai = 0 }: PropsAnime & { angle?: number; duree?: number }) {
  const reduire = useReduireAnimations();
  const v = useBoucle(duree, !reduire, true, delai);
  const r = v.interpolate({ inputRange: [0, 1], outputRange: [`-${angle}deg`, `${angle}deg`] });
  return <Animated.View style={[style, { transform: [{ rotate: r }] }]}>{children}</Animated.View>;
}

/** Grossit un peu puis revient (bouton à toucher, étape suivante). */
export function Pulse({ children, style, echelle = 1.08, duree = 900, delai = 0 }: PropsAnime & { echelle?: number; duree?: number }) {
  const reduire = useReduireAnimations();
  const v = useBoucle(duree, !reduire, true, delai);
  const s = v.interpolate({ inputRange: [0, 1], outputRange: [1, echelle] });
  return <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>;
}

/** Glisse lentement d'un bord à l'autre, puis recommence (nuages). */
export function Derive({ children, style, distance = 60, duree = 9000, delai = 0 }: PropsAnime & { distance?: number; duree?: number }) {
  const reduire = useReduireAnimations();
  const v = useBoucle(duree, !reduire, true, delai);
  const tx = v.interpolate({ inputRange: [0, 1], outputRange: [0, distance] });
  return <Animated.View style={[style, { transform: [{ translateX: tx }] }]}>{children}</Animated.View>;
}

/** Tombe doucement puis recommence (flocons, feuilles), en s'effaçant en bas. */
export function Chute({ children, style, distance = 120, duree = 5000, delai = 0 }: PropsAnime & { distance?: number; duree?: number }) {
  const reduire = useReduireAnimations();
  const v = useBoucle(duree, !reduire, false, delai);
  const ty = v.interpolate({ inputRange: [0, 1], outputRange: [0, distance] });
  const tx = v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 10, 0] });
  const o = v.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] });
  return <Animated.View style={[style, { opacity: reduire ? 1 : o, transform: [{ translateY: ty }, { translateX: tx }] }]}>{children}</Animated.View>;
}

/** Halo qui s'agrandit et s'efface, en boucle (« c'est ici ! »). */
export function Onde({ taille, couleur, style }: { taille: number; couleur: string; style?: StyleProp<ViewStyle> }) {
  const reduire = useReduireAnimations();
  const v = useBoucle(1600, !reduire, false);
  if (reduire) return null;
  const s = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] });
  const o = v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', width: taille, height: taille, borderRadius: taille / 2, backgroundColor: couleur },
        style,
        { opacity: o, transform: [{ scale: s }] },
      ]}
    />
  );
}

/** Apparaît en glissant vers le haut, avec un petit délai (pour les listes : délai = rang × 60 ms). */
export function Apparait({ children, style, delai = 0 }: PropsAnime) {
  const reduire = useReduireAnimations();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduire) {
      v.setValue(1);
      return;
    }
    const a = Animated.spring(v, { toValue: 1, delay: delai, damping: 14, stiffness: 140, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [reduire, delai, v]);
  const ty = v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: ty }] }]}>{children}</Animated.View>;
}

// Décors 3D « Fluent Emoji » (licence MIT, voir src/images/LICENCE-fluent-emoji.txt).
export const DECORS: Record<string, number> = {
  soleil: require('../images/decor/soleil.png'),
  nuage: require('../images/decor/nuage.png'),
  bateau: require('../images/decor/bateau.png'),
  palmier: require('../images/decor/palmier.png'),
  etincelles: require('../images/decor/etincelles.png'),
  arcEnCiel: require('../images/decor/arc-en-ciel.png'),
  sablier: require('../images/decor/sablier.png'),
  coche: require('../images/decor/coche.png'),
  coquillage: require('../images/decor/coquillage.png'),
  poisson: require('../images/decor/poisson.png'),
  crabe: require('../images/decor/crabe.png'),
  dauphin: require('../images/decor/dauphin.png'),
  parasol: require('../images/decor/parasol.png'),
  vague: require('../images/decor/vague.png'),
  tortue: require('../images/decor/tortue.png'),
  ile: require('../images/decor/ile.png'),
  arbre: require('../images/decor/arbre.png'),
  herbe: require('../images/decor/herbe.png'),
  hibiscus: require('../images/decor/hibiscus.png'),
  singe: require('../images/decor/singe.png'),
  perroquet: require('../images/decor/perroquet.png'),
  champignon: require('../images/decor/champignon.png'),
  feuille: require('../images/decor/feuille.png'),
  lezard: require('../images/decor/lezard.png'),
  papillon: require('../images/decor/papillon.png'),
  montagne: require('../images/decor/montagne.png'),
  montagneNeige: require('../images/decor/montagne-neige.png'),
  sapin: require('../images/decor/sapin.png'),
  rocher: require('../images/decor/rocher.png'),
  flocon: require('../images/decor/flocon.png'),
  bonhomme: require('../images/decor/bonhomme-de-neige.png'),
  colombe: require('../images/decor/colombe.png'),
  cerfVolant: require('../images/decor/cerf-volant.png'),
  etoile: require('../images/decor/etoile.png'),
  parachute: require('../images/decor/parachute.png'),
  oiseau: require('../images/decor/oiseau.png'),
  lune: require('../images/decor/lune.png'),
};

/** Image de décor (cachée à VoiceOver). */
export function Decor({ nom, taille, style }: { nom: string; taille: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={DECORS[nom]} style={{ width: taille, height: taille }} resizeMode="contain" />
    </View>
  );
}

const COULEURS_CONFETTIS = ['#FF5A8A', '#FFC23D', '#4FC3F7', '#7C5CFF', '#38D39F', '#FF8A3D'];

/** Pluie de confettis (écran « Bravo ! »), une seule fois. Rien si « Réduire les animations ». */
export function Confettis({ largeur = 340, hauteur = 520, nombre = 28 }: { largeur?: number; hauteur?: number; nombre?: number }) {
  const reduire = useReduireAnimations();
  const pieces = useRef(
    Array.from({ length: nombre }, (_, i) => ({
      x: Math.random() * largeur,
      v: new Animated.Value(0),
      delai: Math.random() * 400,
      duree: 1600 + Math.random() * 1400,
      couleur: COULEURS_CONFETTIS[i % COULEURS_CONFETTIS.length],
      tour: Math.random() > 0.5 ? 1 : -1,
      rond: i % 3 === 0,
    })),
  ).current;
  useEffect(() => {
    if (reduire) return;
    const a = Animated.parallel(
      pieces.map((p) => Animated.timing(p.v, { toValue: 1, duration: p.duree, delay: p.delai, easing: Easing.out(Easing.quad), useNativeDriver: true })),
    );
    a.start();
    return () => a.stop();
  }, [reduire, pieces]);
  if (reduire) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: largeur, height: hauteur }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: p.x,
            top: -20,
            width: p.rond ? 10 : 8,
            height: p.rond ? 10 : 14,
            borderRadius: p.rond ? 5 : 2,
            backgroundColor: p.couleur,
            opacity: p.v.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, hauteur] }) },
              { translateX: p.v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 18 * p.tour, -10 * p.tour] }) },
              { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${540 * p.tour}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}
