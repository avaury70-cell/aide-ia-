import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleProp, View, ViewStyle } from 'react-native';
import { INFO_MASCOTTE, Mascotte, PoseMarmotte, nomMascotte } from '../core/mascotte';

// Mascottes : illustrations 3D de la bibliothèque libre « Fluent Emoji » de Microsoft (licence MIT,
// voir src/images/LICENCE-fluent-emoji.txt), choisies le 17/12/2026 pour remplacer les dessins provisoires
// faits de formes (jugés « trop IA »). Images PNG locales : rien n'est chargé depuis internet.

const IMAGES: Record<Mascotte, number> = {
  marmotte: require('../images/mascottes/marmotte.png'),
  pixel: require('../images/mascottes/robot.png'),
  tic: require('../images/mascottes/herisson.png'),
  lumi: require('../images/mascottes/luciole.png'),
  lenti: require('../images/mascottes/paresseux.png'),
};

/** Petit objet posé à côté de la marmotte selon sa pose. */
const ACCESSOIRES: Record<string, number> = {
  chrono: require('../images/mascottes/chrono.png'),
  bravo: require('../images/mascottes/fete.png'),
  dodo: require('../images/mascottes/zzz.png'),
};

type Props = {
  mascotte: Mascotte;
  taille?: number;
  pose?: PoseMarmotte;
  /** Nom choisi par l'enfant (lu par VoiceOver). */
  nomMarmotte?: string;
  /** Lumière de Lumi, de 0 à 1 (halo doré). */
  lumiere?: number;
  anime?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Masquer pour VoiceOver (mascotte décorative à côté d'un texte qui la nomme). */
  decorative?: boolean;
};

/** Suit le réglage « Réduire les animations » de l'iPhone. */
function useReduireAnimations(): boolean {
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

/**
 * Une mascotte de la bande, animée : respiration douce au repos, petits sauts au « bravo ».
 * Les animations s'arrêtent si « Réduire les animations » est activé sur l'iPhone.
 */
export function MascotteVue({ mascotte, taille = 120, pose = 'repos', nomMarmotte = 'Nino', lumiere = 0.6, anime = true, style, decorative }: Props) {
  const reduire = useReduireAnimations();
  const actif = anime && !reduire;
  const respiration = useRef(new Animated.Value(0)).current;
  const saut = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    respiration.setValue(0);
    saut.setValue(0);
    if (!actif) return;
    const boucle =
      pose === 'bravo'
        ? Animated.loop(
            Animated.sequence([
              Animated.spring(saut, { toValue: -1, damping: 6, stiffness: 220, useNativeDriver: true }),
              Animated.spring(saut, { toValue: 0, damping: 8, stiffness: 220, useNativeDriver: true }),
              Animated.delay(500),
            ]),
          )
        : Animated.loop(
            Animated.sequence([
              Animated.timing(respiration, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
              Animated.timing(respiration, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
            ]),
          );
    boucle.start();
    return () => boucle.stop();
  }, [actif, pose, respiration, saut]);

  // Gonflement ancré en bas (les pieds restent au sol).
  const sautAbs = saut.interpolate({ inputRange: [-1, 0, 1], outputRange: [1, 0, 1] });
  const sy = Animated.add(1, Animated.add(Animated.multiply(respiration, 0.03), Animated.multiply(sautAbs, 0.05)));
  const sx = Animated.add(1, Animated.multiply(respiration, 0.012));
  const ty = Animated.add(Animated.multiply(saut, taille * 0.15), Animated.multiply(Animated.add(sy, -1), -taille / 2));
  const styleAnime = { transform: [{ translateY: ty }, { scaleX: sx }, { scaleY: sy }] };

  const nom = nomMascotte(mascotte, nomMarmotte);
  const base = `${nom}, ${INFO_MASCOTTE[mascotte].espece}`;
  const libelle =
    mascotte !== 'marmotte' || pose === 'repos'
      ? base
      : pose === 'chrono'
        ? `${base}, avec son chronomètre`
        : pose === 'bravo'
          ? `${base} saute de joie`
          : `${base} dort`;

  const accessoire = mascotte === 'marmotte' || mascotte === 'lenti' ? ACCESSOIRES[pose] : undefined;
  const halo = mascotte === 'lumi' ? Math.max(0.15, Math.min(1, lumiere)) : 0;
  const dort = pose === 'dodo';

  return (
    <View
      style={[{ width: taille, height: taille }, style]}
      accessible={!decorative}
      accessibilityRole="image"
      accessibilityLabel={decorative ? undefined : libelle}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'}
      accessibilityElementsHidden={decorative}
    >
      {halo > 0 ? (
        // Lumière de Lumi : un halo doré qui grandit avec la progression.
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: taille * (0.5 - 0.42 * halo),
            top: taille * (0.5 - 0.42 * halo),
            width: taille * 0.84 * halo,
            height: taille * 0.84 * halo,
            borderRadius: taille,
            backgroundColor: '#FFE27A',
            opacity: 0.55,
            transform: [{ scale: 1.25 }],
          }}
        />
      ) : null}
      <Animated.View style={[{ width: taille, height: taille }, styleAnime]}>
        <Image
          source={IMAGES[mascotte]}
          style={{ width: taille, height: taille, opacity: dort ? 0.85 : 1 }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
      {accessoire !== undefined ? (
        <Image
          source={accessoire}
          resizeMode="contain"
          style={{ position: 'absolute', width: taille * 0.42, height: taille * 0.42, right: -taille * 0.06, top: -taille * 0.04 }}
        />
      ) : null}
    </View>
  );
}
