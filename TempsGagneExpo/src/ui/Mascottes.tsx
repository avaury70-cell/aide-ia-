import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { INFO_MASCOTTE, Mascotte, PoseMarmotte, nomMascotte } from '../core/mascotte';
import { Couleurs } from './theme';

// Dessins PROVISOIRES des mascottes (carré de 100 × 100), en attendant les SVG du dossier design/
// (Momo, Mascotte-Pixel, Mascotte-Tic, Mascotte-Lumi, Mascotte-Lenti).

const T = {
  brun: '#BA7A4D',
  brunFonce: '#734A33',
  creme: '#F5D6B3',
  rose: '#FF9EA8',
  museau: '#4A2E21',
};

const ENCRE = Couleurs.encre;

/** Œil ouvert avec reflet. */
function Oeil({ x, y, r = 3.4 }: { x: number; y: number; r?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={ENCRE} />
      <Circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.35} fill="#FFFFFF" />
    </G>
  );
}

/** Œil rieur « ^ » ou fermé « ‿ ». */
function OeilFerme({ x, y, rieur, couleur = ENCRE }: { x: number; y: number; rieur: boolean; couleur?: string }) {
  const d = rieur ? `M ${x - 3.5} ${y + 1.5} Q ${x} ${y - 3} ${x + 3.5} ${y + 1.5}` : `M ${x - 3.5} ${y - 1.5} Q ${x} ${y + 3} ${x + 3.5} ${y - 1.5}`;
  return <Path d={d} stroke={couleur} strokeWidth={2.4} strokeLinecap="round" fill="none" />;
}

function Sourire({ x, y, l = 4, couleur = ENCRE, e = 1.8 }: { x: number; y: number; l?: number; couleur?: string; e?: number }) {
  return <Path d={`M ${x - l} ${y} Q ${x} ${y + l} ${x + l} ${y}`} stroke={couleur} strokeWidth={e} strokeLinecap="round" fill="none" />;
}

function DessinMarmotte({ pose }: { pose: PoseMarmotte }) {
  return (
    <G>
      {[31, 69].map((x) => (
        <G key={x}>
          <Circle cx={x} cy={19} r={7.5} fill={T.brun} />
          <Circle cx={x} cy={19} r={4} fill={T.rose} opacity={0.8} />
        </G>
      ))}
      {pose === 'bravo' && (
        <G>
          <Ellipse cx={20} cy={40} rx={6} ry={12} fill={T.brun} transform="rotate(-30 20 40)" />
          <Ellipse cx={80} cy={40} rx={6} ry={12} fill={T.brun} transform="rotate(30 80 40)" />
        </G>
      )}
      <Ellipse cx={50} cy={63} rx={30} ry={31} fill={T.brun} />
      <Ellipse cx={50} cy={69} rx={18} ry={20} fill={T.creme} />
      <Ellipse cx={37} cy={94} rx={9} ry={4.5} fill={T.brunFonce} />
      <Ellipse cx={63} cy={94} rx={9} ry={4.5} fill={T.brunFonce} />
      <Ellipse cx={50} cy={36} rx={24} ry={21} fill={T.brun} />
      <Ellipse cx={50} cy={45} rx={12} ry={8.5} fill={T.creme} />
      <Circle cx={35} cy={43} r={4} fill={T.rose} opacity={0.55} />
      <Circle cx={65} cy={43} r={4} fill={T.rose} opacity={0.55} />
      <Ellipse cx={50} cy={40.5} rx={4.2} ry={3} fill={T.museau} />
      <Rect x={47.6} y={46} width={4.8} height={5.5} rx={1.2} fill="#FFFFFF" />
      {(pose === 'repos' || pose === 'chrono') && (
        <G>
          <Oeil x={41} y={33} />
          <Oeil x={59} y={33} />
        </G>
      )}
      {pose === 'bravo' && (
        <G>
          <OeilFerme x={41} y={33} rieur />
          <OeilFerme x={59} y={33} rieur />
        </G>
      )}
      {pose === 'dodo' && (
        <G>
          <OeilFerme x={41} y={34} rieur={false} />
          <OeilFerme x={59} y={34} rieur={false} />
        </G>
      )}
      {pose !== 'bravo' && (
        <G>
          <Ellipse cx={25} cy={63} rx={6} ry={10} fill={T.brun} transform="rotate(15 25 63)" />
          <Ellipse cx={75} cy={63} rx={6} ry={10} fill={T.brun} transform="rotate(-15 75 63)" />
        </G>
      )}
      {pose === 'chrono' && (
        <G>
          <Rect x={74} y={52} width={4} height={4} rx={1} fill={Couleurs.violetPresse} />
          <Circle cx={76} cy={66} r={10.5} fill={Couleurs.violet} />
          <Circle cx={76} cy={66} r={8} fill="#FFFFFF" />
          <Line x1={76} y1={66} x2={76} y2={60} stroke={ENCRE} strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={76} y1={66} x2={80} y2={68} stroke={Couleurs.violet} strokeWidth={1.8} strokeLinecap="round" />
        </G>
      )}
      {pose === 'dodo' && (
        <G>
          <SvgText x={78} y={23} fontSize={10} fontWeight="900" fill={Couleurs.violet}>z</SvgText>
          <SvgText x={86} y={13} fontSize={14} fontWeight="900" fill={Couleurs.violet}>Z</SvgText>
        </G>
      )}
      {pose === 'bravo' && (
        <G>
          <Path d="M12 16 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" fill={Couleurs.soleil} />
          <Path d="M88 14 l2.4 5 5 2.4 -5 2.4 -2.4 5 -2.4 -5 -5 -2.4 5 -2.4z" fill={Couleurs.soleil} />
        </G>
      )}
    </G>
  );
}

function DessinPixel() {
  return (
    <G>
      <Line x1={50} y1={4} x2={50} y2={10} stroke={Couleurs.violetPresse} strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx={50} cy={4} r={3} fill={Couleurs.soleil} />
      <Rect x={28} y={9} width={44} height={26} rx={9} fill={Couleurs.violet} />
      <Rect x={33} y={13.5} width={34} height={17} rx={6} fill={ENCRE} />
      <Circle cx={43} cy={21} r={3} fill={Couleurs.menthe} />
      <Circle cx={57} cy={21} r={3} fill={Couleurs.menthe} />
      <Sourire x={50} y={25} l={3.5} couleur={Couleurs.menthe} />
      <Rect x={30} y={38} width={40} height={7} rx={3.5} fill={Couleurs.violetPresse} />
      <Rect x={30} y={87} width={40} height={7} rx={3.5} fill={Couleurs.violetPresse} />
      <Path d="M34 45 L66 45 Q64 60 53 66 Q64 72 66 87 L34 87 Q36 72 47 66 Q36 60 34 45 Z" fill={Couleurs.ile} />
      <Path d="M40 53 L60 53 L51 64 L49 64 Z" fill={Couleurs.soleil} />
      <Line x1={50} y1={66} x2={50} y2={78} stroke={Couleurs.soleil} strokeWidth={1.4} />
      <Path d="M38 87 Q50 72 62 87 Z" fill={Couleurs.soleil} />
      <Path d="M30 52 L20 62 L22 70" stroke={Couleurs.violetPresse} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M70 52 L80 62 L78 70" stroke={Couleurs.violetPresse} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </G>
  );
}

function DessinTic() {
  const centre = { x: 55, y: 62 };
  const n = 26;
  const points: string[] = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (0.95 + (1.15 * i) / n);
    const [rx, ry] = i % 2 === 0 ? [34, 28] : [42, 36];
    points.push(`${(centre.x + Math.cos(a) * rx).toFixed(1)},${(centre.y + Math.sin(a) * ry).toFixed(1)}`);
  }
  points.push('88,80', '30,82');
  return (
    <G>
      <Path d={`M ${points.join(' L ')} Z`} fill={T.brunFonce} />
      <Ellipse cx={57} cy={66} rx={30} ry={22} fill={T.brun} />
      <Ellipse cx={32} cy={68} rx={19} ry={15} fill={T.creme} />
      <Circle cx={14} cy={70} r={4} fill={T.museau} />
      <Oeil x={29} y={63} r={3} />
      <Circle cx={34} cy={74} r={3.5} fill={T.rose} opacity={0.6} />
      <Sourire x={21} y={76} l={3.5} couleur={T.museau} />
      <Ellipse cx={40} cy={88} rx={7} ry={4} fill={T.brunFonce} />
      <Ellipse cx={70} cy={88} rx={7} ry={4} fill={T.brunFonce} />
      <Ellipse cx={78} cy={30} rx={5} ry={9} fill={Couleurs.menthe} transform="rotate(35 78 30)" />
    </G>
  );
}

function DessinLumi({ lumiere }: { lumiere: number }) {
  const l = Math.max(0, Math.min(1, lumiere));
  const halo = 14 + 22 * l;
  return (
    <G>
      <Defs>
        <RadialGradient id="halo" cx="50" cy="70" r={halo} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={Couleurs.soleil} stopOpacity={0.35 + 0.6 * l} />
          <Stop offset="1" stopColor={Couleurs.soleil} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={50} cy={70} r={halo} fill="url(#halo)" />
      <Ellipse cx={33} cy={44} rx={12} ry={18} fill="#FFFFFF" opacity={0.85} transform="rotate(-35 33 44)" />
      <Ellipse cx={67} cy={44} rx={12} ry={18} fill="#FFFFFF" opacity={0.85} transform="rotate(35 67 44)" />
      <Ellipse cx={50} cy={68} rx={13} ry={15} fill={Couleurs.soleil} />
      <Ellipse cx={50} cy={72} rx={8} ry={9} fill="#FFFFFF" opacity={0.4 + 0.5 * l} />
      <Ellipse cx={50} cy={50} rx={11} ry={10} fill={Couleurs.violet} />
      <Circle cx={50} cy={32} r={14} fill={Couleurs.violet} />
      <Line x1={44} y1={20} x2={38} y2={8} stroke={Couleurs.violetPresse} strokeWidth={2} strokeLinecap="round" />
      <Line x1={56} y1={20} x2={62} y2={8} stroke={Couleurs.violetPresse} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={38} cy={8} r={3} fill={Couleurs.soleil} />
      <Circle cx={62} cy={8} r={3} fill={Couleurs.soleil} />
      <Circle cx={44.5} cy={31} r={4.5} fill="#FFFFFF" />
      <Circle cx={55.5} cy={31} r={4.5} fill="#FFFFFF" />
      <Oeil x={45} y={31.5} r={2.6} />
      <Oeil x={56} y={31.5} r={2.6} />
      <Sourire x={50} y={37} l={3.5} couleur="#FFFFFF" />
    </G>
  );
}

function DessinLenti({ endormi }: { endormi: boolean }) {
  const pelage = '#B89473';
  return (
    <G>
      <Rect x={0} y={12} width={100} height={8} rx={4} fill="#8C664D" />
      <Ellipse cx={84} cy={10} rx={5} ry={3} fill={Couleurs.menthe} transform="rotate(-20 84 10)" />
      <Ellipse cx={28} cy={26} rx={7} ry={14} fill={pelage} transform="rotate(15 28 26)" />
      <Ellipse cx={72} cy={26} rx={7} ry={14} fill={pelage} transform="rotate(-15 72 26)" />
      <Circle cx={50} cy={58} r={33} fill={pelage} />
      <Ellipse cx={50} cy={62} rx={26} ry={21} fill="#F2E0C7" />
      <Ellipse cx={38} cy={58} rx={9.5} ry={6} fill={T.brunFonce} transform="rotate(-20 38 58)" />
      <Ellipse cx={62} cy={58} rx={9.5} ry={6} fill={T.brunFonce} transform="rotate(20 62 58)" />
      {endormi ? (
        <G>
          <OeilFerme x={38} y={58} rieur={false} couleur="#FFFFFF" />
          <OeilFerme x={62} y={58} rieur={false} couleur="#FFFFFF" />
          <SvgText x={83} y={43} fontSize={9} fontWeight="900" fill={Couleurs.violet}>z</SvgText>
          <SvgText x={90} y={33} fontSize={12} fontWeight="900" fill={Couleurs.violet}>Z</SvgText>
        </G>
      ) : (
        <G>
          <Circle cx={38} cy={58} r={3.4} fill="#FFFFFF" />
          <Circle cx={62} cy={58} r={3.4} fill="#FFFFFF" />
          <Oeil x={38} y={58} r={2.3} />
          <Oeil x={62} y={58} r={2.3} />
        </G>
      )}
      <Ellipse cx={50} cy={67} rx={5} ry={3.5} fill={T.museau} />
      <Sourire x={50} y={72} l={5} couleur={T.museau} e={2} />
      <Circle cx={32} cy={70} r={3.5} fill={T.rose} opacity={0.5} />
      <Circle cx={68} cy={70} r={3.5} fill={T.rose} opacity={0.5} />
    </G>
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
      <Svg width={taille} height={taille} viewBox="0 0 100 100">
        {mascotte === 'marmotte' && <DessinMarmotte pose={pose} />}
        {mascotte === 'pixel' && <DessinPixel />}
        {mascotte === 'tic' && <DessinTic />}
        {mascotte === 'lumi' && <DessinLumi lumiere={lumiere} />}
        {mascotte === 'lenti' && <DessinLenti endormi={pose === 'dodo'} />}
      </Svg>
    </Animated.View>
  );
}
