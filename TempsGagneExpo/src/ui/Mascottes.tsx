import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleProp, Text, View, ViewStyle } from 'react-native';
import { INFO_MASCOTTE, Mascotte, PoseMarmotte, nomMascotte } from '../core/mascotte';
import { Couleurs } from './theme';

// Dessins PROVISOIRES des mascottes (grille de 100 × 100), en attendant ceux du dossier design/
// (Momo, Mascotte-Pixel, Mascotte-Tic, Mascotte-Lumi, Mascotte-Lenti).
// Faits uniquement avec des formes de React Native (pas de react-native-svg) : ainsi l'app
// fonctionne aussi dans Expo Snack sur iPhone, où react-native-svg plante au démarrage.

const T = {
  brun: '#BA7A4D',
  brunFonce: '#734A33',
  creme: '#F5D6B3',
  rose: '#FF9EA8',
  museau: '#4A2E21',
};

const ENCRE = Couleurs.encre;

// ——— Petites formes, en coordonnées de la grille 100 × 100 ———

type Forme = { couleur: string; opacite?: number; rotation?: number };

/** Ovale de centre (cx, cy) et de rayons rx, ry, éventuellement tourné (en degrés). */
function Ovale({ cx, cy, rx, ry, couleur, opacite = 1, rotation = 0 }: Forme & { cx: number; cy: number; rx: number; ry: number }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: cx - rx,
        top: cy - ry,
        width: rx * 2,
        height: ry * 2,
        borderRadius: Math.max(rx, ry),
        backgroundColor: couleur,
        opacity: opacite,
        transform: [{ rotate: `${rotation}deg` }],
      }}
    />
  );
}

function Rond({ cx, cy, r, couleur, opacite }: Forme & { cx: number; cy: number; r: number }) {
  return <Ovale cx={cx} cy={cy} rx={r} ry={r} couleur={couleur} opacite={opacite} />;
}

/** Rectangle aux coins arrondis. */
function Pave({ x, y, l, h, arrondi = 0, couleur, opacite = 1, rotation = 0 }: Forme & { x: number; y: number; l: number; h: number; arrondi?: number }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: l,
        height: h,
        borderRadius: arrondi,
        backgroundColor: couleur,
        opacity: opacite,
        transform: [{ rotate: `${rotation}deg` }],
      }}
    />
  );
}

/** Trait de (x1, y1) à (x2, y2), d'épaisseur e, aux bouts arrondis. */
function Trait({ x1, y1, x2, y2, e = 2, couleur }: { x1: number; y1: number; x2: number; y2: number; e?: number; couleur: string }) {
  const longueurTrait = Math.hypot(x2 - x1, y2 - y1);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <Pave
      x={(x1 + x2) / 2 - longueurTrait / 2 - e / 2}
      y={(y1 + y2) / 2 - e / 2}
      l={longueurTrait + e}
      h={e}
      arrondi={e / 2}
      couleur={couleur}
      rotation={angle}
    />
  );
}

/** Arc de cercle : « creux » vers le bas (sourire, œil fermé) ou vers le haut (œil rieur). */
function Arc({ x, y, l, e = 2, couleur, versLeHaut }: { x: number; y: number; l: number; e?: number; couleur: string; versLeHaut?: boolean }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: x - l,
        top: versLeHaut ? y - l / 2 : y - (l * 3) / 2,
        width: l * 2,
        height: l * 2,
        borderRadius: l,
        borderWidth: e,
        borderColor: 'transparent',
        borderBottomColor: versLeHaut ? 'transparent' : couleur,
        borderTopColor: versLeHaut ? couleur : 'transparent',
      }}
    />
  );
}

/** Triangle pointe en bas (ou en haut), de largeur l et de hauteur h, coin haut-gauche en (x, y). */
function Triangle({ x, y, l, h, couleur, pointeEnHaut }: { x: number; y: number; l: number; h: number; couleur: string; pointeEnHaut?: boolean }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 0,
        height: 0,
        borderLeftWidth: l / 2,
        borderRightWidth: l / 2,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopWidth: pointeEnHaut ? 0 : h,
        borderBottomWidth: pointeEnHaut ? h : 0,
        borderTopColor: couleur,
        borderBottomColor: couleur,
      }}
    />
  );
}

/** Étoile à 4 branches (deux losanges croisés). */
function Etoile({ cx, cy, r, couleur }: { cx: number; cy: number; r: number; couleur: string }) {
  const c = r * 0.75;
  return (
    <>
      <Pave x={cx - c / 2} y={cy - c / 2} l={c} h={c} couleur={couleur} rotation={45} />
      <Ovale cx={cx} cy={cy} rx={r * 0.32} ry={r} couleur={couleur} />
      <Ovale cx={cx} cy={cy} rx={r} ry={r * 0.32} couleur={couleur} />
    </>
  );
}

function Lettre({ x, y, taille, texte }: { x: number; y: number; taille: number; texte: string }) {
  return (
    <Text
      allowFontScaling={false}
      style={{ position: 'absolute', left: x, top: y - taille, fontSize: taille, lineHeight: taille * 1.1, fontWeight: '900', color: Couleurs.violet }}
    >
      {texte}
    </Text>
  );
}

/** Œil ouvert avec reflet. */
function Oeil({ x, y, r = 3.4 }: { x: number; y: number; r?: number }) {
  return (
    <>
      <Rond cx={x} cy={y} r={r} couleur={ENCRE} />
      <Rond cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.35} couleur="#FFFFFF" />
    </>
  );
}

/** Œil rieur « ^ » ou fermé « ‿ ». */
function OeilFerme({ x, y, rieur, couleur = ENCRE }: { x: number; y: number; rieur: boolean; couleur?: string }) {
  return <Arc x={x} y={y} l={3.5} e={2.2} couleur={couleur} versLeHaut={rieur} />;
}

function Sourire({ x, y, l = 4, couleur = ENCRE, e = 1.8 }: { x: number; y: number; l?: number; couleur?: string; e?: number }) {
  return <Arc x={x} y={y} l={l} e={e} couleur={couleur} />;
}

// ——— Les mascottes ———

function DessinMarmotte({ pose }: { pose: PoseMarmotte }) {
  return (
    <>
      {[31, 69].map((x) => (
        <View key={x}>
          <Rond cx={x} cy={19} r={7.5} couleur={T.brun} />
          <Rond cx={x} cy={19} r={4} couleur={T.rose} opacite={0.8} />
        </View>
      ))}
      {pose === 'bravo' && (
        <>
          <Ovale cx={20} cy={40} rx={6} ry={12} couleur={T.brun} rotation={-30} />
          <Ovale cx={80} cy={40} rx={6} ry={12} couleur={T.brun} rotation={30} />
        </>
      )}
      <Ovale cx={50} cy={63} rx={30} ry={31} couleur={T.brun} />
      <Ovale cx={50} cy={69} rx={18} ry={20} couleur={T.creme} />
      <Ovale cx={37} cy={94} rx={9} ry={4.5} couleur={T.brunFonce} />
      <Ovale cx={63} cy={94} rx={9} ry={4.5} couleur={T.brunFonce} />
      <Ovale cx={50} cy={36} rx={24} ry={21} couleur={T.brun} />
      <Ovale cx={50} cy={45} rx={12} ry={8.5} couleur={T.creme} />
      <Rond cx={35} cy={43} r={4} couleur={T.rose} opacite={0.55} />
      <Rond cx={65} cy={43} r={4} couleur={T.rose} opacite={0.55} />
      <Ovale cx={50} cy={40.5} rx={4.2} ry={3} couleur={T.museau} />
      <Pave x={47.6} y={46} l={4.8} h={5.5} arrondi={1.2} couleur="#FFFFFF" />
      {(pose === 'repos' || pose === 'chrono') && (
        <>
          <Oeil x={41} y={33} />
          <Oeil x={59} y={33} />
        </>
      )}
      {pose === 'bravo' && (
        <>
          <OeilFerme x={41} y={33} rieur />
          <OeilFerme x={59} y={33} rieur />
        </>
      )}
      {pose === 'dodo' && (
        <>
          <OeilFerme x={41} y={34} rieur={false} />
          <OeilFerme x={59} y={34} rieur={false} />
        </>
      )}
      {pose !== 'bravo' && (
        <>
          <Ovale cx={25} cy={63} rx={6} ry={10} couleur={T.brun} rotation={15} />
          <Ovale cx={75} cy={63} rx={6} ry={10} couleur={T.brun} rotation={-15} />
        </>
      )}
      {pose === 'chrono' && (
        <>
          <Pave x={74} y={52} l={4} h={4} arrondi={1} couleur={Couleurs.violetPresse} />
          <Rond cx={76} cy={66} r={10.5} couleur={Couleurs.violet} />
          <Rond cx={76} cy={66} r={8} couleur="#FFFFFF" />
          <Trait x1={76} y1={66} x2={76} y2={60} e={1.8} couleur={ENCRE} />
          <Trait x1={76} y1={66} x2={80} y2={68} e={1.8} couleur={Couleurs.violet} />
        </>
      )}
      {pose === 'dodo' && (
        <>
          <Lettre x={78} y={23} taille={10} texte="z" />
          <Lettre x={86} y={13} taille={14} texte="Z" />
        </>
      )}
      {pose === 'bravo' && (
        <>
          <Etoile cx={12} cy={22} r={6} couleur={Couleurs.soleil} />
          <Etoile cx={88} cy={21.4} r={7.4} couleur={Couleurs.soleil} />
        </>
      )}
    </>
  );
}

function DessinPixel() {
  return (
    <>
      <Trait x1={50} y1={4} x2={50} y2={10} e={2.2} couleur={Couleurs.violetPresse} />
      <Rond cx={50} cy={4} r={3} couleur={Couleurs.soleil} />
      <Pave x={28} y={9} l={44} h={26} arrondi={9} couleur={Couleurs.violet} />
      <Pave x={33} y={13.5} l={34} h={17} arrondi={6} couleur={ENCRE} />
      <Rond cx={43} cy={21} r={3} couleur={Couleurs.menthe} />
      <Rond cx={57} cy={21} r={3} couleur={Couleurs.menthe} />
      <Sourire x={50} y={25} l={3.5} couleur={Couleurs.menthe} />
      {/* Bras */}
      <Trait x1={30} y1={52} x2={20} y2={62} e={3} couleur={Couleurs.violetPresse} />
      <Trait x1={20} y1={62} x2={22} y2={70} e={3} couleur={Couleurs.violetPresse} />
      <Trait x1={70} y1={52} x2={80} y2={62} e={3} couleur={Couleurs.violetPresse} />
      <Trait x1={80} y1={62} x2={78} y2={70} e={3} couleur={Couleurs.violetPresse} />
      {/* Sablier : verre, sable en haut, filet de sable, tas en bas */}
      <Triangle x={34} y={45} l={32} h={21} couleur={Couleurs.ile} />
      <Triangle x={34} y={66} l={32} h={21} couleur={Couleurs.ile} pointeEnHaut />
      <Triangle x={40} y={53} l={20} h={11} couleur={Couleurs.soleil} />
      <Trait x1={50} y1={64} x2={50} y2={78} e={1.4} couleur={Couleurs.soleil} />
      <Triangle x={38} y={76} l={24} h={11} couleur={Couleurs.soleil} pointeEnHaut />
      <Pave x={30} y={38} l={40} h={7} arrondi={3.5} couleur={Couleurs.violetPresse} />
      <Pave x={30} y={87} l={40} h={7} arrondi={3.5} couleur={Couleurs.violetPresse} />
    </>
  );
}

/** Piquants du hérisson, en éventail sur le dos. */
const PIQUANTS = Array.from({ length: 11 }, (_, i) => {
  const a = Math.PI * (1.0 + (1.0 * i) / 10);
  return { cx: 57 + Math.cos(a) * 33, cy: 64 + Math.sin(a) * 26, rotation: (a * 180) / Math.PI + 90 };
});

function DessinTic() {
  return (
    <>
      {PIQUANTS.map((p, i) => (
        <Ovale key={i} cx={p.cx} cy={p.cy} rx={5} ry={11} couleur={T.brunFonce} rotation={p.rotation} />
      ))}
      <Ovale cx={60} cy={60} rx={32} ry={24} couleur={T.brunFonce} />
      <Ovale cx={57} cy={66} rx={30} ry={22} couleur={T.brun} />
      <Ovale cx={32} cy={68} rx={19} ry={15} couleur={T.creme} />
      <Rond cx={14} cy={70} r={4} couleur={T.museau} />
      <Oeil x={29} y={63} r={3} />
      <Rond cx={34} cy={74} r={3.5} couleur={T.rose} opacite={0.6} />
      <Sourire x={21} y={76} l={3.5} couleur={T.museau} />
      <Ovale cx={40} cy={88} rx={7} ry={4} couleur={T.brunFonce} />
      <Ovale cx={70} cy={88} rx={7} ry={4} couleur={T.brunFonce} />
      <Ovale cx={78} cy={30} rx={5} ry={9} couleur={Couleurs.menthe} rotation={35} />
    </>
  );
}

function DessinLumi({ lumiere }: { lumiere: number }) {
  const l = Math.max(0, Math.min(1, lumiere));
  const halo = 14 + 22 * l;
  // Halo : cercles de plus en plus petits et opaques (remplace le dégradé).
  const couches = [1, 0.8, 0.6, 0.42];
  return (
    <>
      {couches.map((k, i) => (
        <Rond key={k} cx={50} cy={70} r={halo * k} couleur={Couleurs.soleil} opacite={(0.12 + 0.18 * l) * (i + 1) * 0.5} />
      ))}
      <Ovale cx={33} cy={44} rx={12} ry={18} couleur="#FFFFFF" opacite={0.85} rotation={-35} />
      <Ovale cx={67} cy={44} rx={12} ry={18} couleur="#FFFFFF" opacite={0.85} rotation={35} />
      <Ovale cx={50} cy={68} rx={13} ry={15} couleur={Couleurs.soleil} />
      <Ovale cx={50} cy={72} rx={8} ry={9} couleur="#FFFFFF" opacite={0.4 + 0.5 * l} />
      <Ovale cx={50} cy={50} rx={11} ry={10} couleur={Couleurs.violet} />
      <Trait x1={44} y1={20} x2={38} y2={8} e={2} couleur={Couleurs.violetPresse} />
      <Trait x1={56} y1={20} x2={62} y2={8} e={2} couleur={Couleurs.violetPresse} />
      <Rond cx={50} cy={32} r={14} couleur={Couleurs.violet} />
      <Rond cx={38} cy={8} r={3} couleur={Couleurs.soleil} />
      <Rond cx={62} cy={8} r={3} couleur={Couleurs.soleil} />
      <Rond cx={44.5} cy={31} r={4.5} couleur="#FFFFFF" />
      <Rond cx={55.5} cy={31} r={4.5} couleur="#FFFFFF" />
      <Oeil x={45} y={31.5} r={2.6} />
      <Oeil x={56} y={31.5} r={2.6} />
      <Sourire x={50} y={37} l={3.5} couleur="#FFFFFF" />
    </>
  );
}

function DessinLenti({ endormi }: { endormi: boolean }) {
  const pelage = '#B89473';
  return (
    <>
      <Pave x={0} y={12} l={100} h={8} arrondi={4} couleur="#8C664D" />
      <Ovale cx={84} cy={10} rx={5} ry={3} couleur={Couleurs.menthe} rotation={-20} />
      <Ovale cx={28} cy={26} rx={7} ry={14} couleur={pelage} rotation={15} />
      <Ovale cx={72} cy={26} rx={7} ry={14} couleur={pelage} rotation={-15} />
      <Rond cx={50} cy={58} r={33} couleur={pelage} />
      <Ovale cx={50} cy={62} rx={26} ry={21} couleur="#F2E0C7" />
      <Ovale cx={38} cy={58} rx={9.5} ry={6} couleur={T.brunFonce} rotation={-20} />
      <Ovale cx={62} cy={58} rx={9.5} ry={6} couleur={T.brunFonce} rotation={20} />
      {endormi ? (
        <>
          <OeilFerme x={38} y={58} rieur={false} couleur="#FFFFFF" />
          <OeilFerme x={62} y={58} rieur={false} couleur="#FFFFFF" />
          <Lettre x={83} y={43} taille={9} texte="z" />
          <Lettre x={90} y={33} taille={12} texte="Z" />
        </>
      ) : (
        <>
          <Rond cx={38} cy={58} r={3.4} couleur="#FFFFFF" />
          <Rond cx={62} cy={58} r={3.4} couleur="#FFFFFF" />
          <Oeil x={38} y={58} r={2.3} />
          <Oeil x={62} y={58} r={2.3} />
        </>
      )}
      <Ovale cx={50} cy={67} rx={5} ry={3.5} couleur={T.museau} />
      <Sourire x={50} y={72} l={5} couleur={T.museau} e={2} />
      <Rond cx={32} cy={70} r={3.5} couleur={T.rose} opacite={0.5} />
      <Rond cx={68} cy={70} r={3.5} couleur={T.rose} opacite={0.5} />
    </>
  );
}

type Props = {
  mascotte: Mascotte;
  taille?: number;
  pose?: PoseMarmotte;
  /** Nom choisi par l'enfant (lu par VoiceOver). */
  nomMarmotte?: string;
  /** Lumière de Lumi, de 0 à 1. */
  lumiere?: number;
  anime?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Masquer pour VoiceOver (mascotte décorative à côté d'un texte qui la nomme). */
  decorative?: boolean;
};

/**
 * Une mascotte de la bande, animée : respiration douce au repos, petits sauts au « bravo ».
 * Les animations s'arrêtent si « Réduire les animations » est activé sur l'iPhone.
 */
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

  // Gonflement ancré en bas (les pieds restent au sol) : sy = 1 + 0,035·r + 0,05·|s|.
  const sautAbs = saut.interpolate({ inputRange: [-1, 0, 1], outputRange: [1, 0, 1] });
  const sy = Animated.add(1, Animated.add(Animated.multiply(respiration, 0.035), Animated.multiply(sautAbs, 0.05)));
  const sx = Animated.add(1, Animated.multiply(respiration, 0.015));
  const ty = Animated.add(Animated.multiply(saut, 18), Animated.multiply(Animated.add(sy, -1), -taille / 2));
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

  return (
    <Animated.View
      style={[{ width: taille, height: taille }, styleAnime, style]}
      accessible={!decorative}
      accessibilityRole="image"
      accessibilityLabel={decorative ? undefined : libelle}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'}
      accessibilityElementsHidden={decorative}
    >
      {/* Grille de 100 × 100 mise à l'échelle de la taille voulue. */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 100,
          height: 100,
          transform: [{ translateX: (taille - 100) / 2 }, { translateY: (taille - 100) / 2 }, { scale: taille / 100 }],
        }}
      >
        {mascotte === 'marmotte' && <DessinMarmotte pose={pose} />}
        {mascotte === 'pixel' && <DessinPixel />}
        {mascotte === 'tic' && <DessinTic />}
        {mascotte === 'lumi' && <DessinLumi lumiere={lumiere} />}
        {mascotte === 'lenti' && <DessinLenti endormi={pose === 'dodo'} />}
      </View>
    </Animated.View>
  );
}
