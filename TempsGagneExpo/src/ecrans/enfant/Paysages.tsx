import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Balance, Chute, Decor, Derive, Flotte, Pulse } from '../../ui/Anime';
import { alpha } from '../../ui/theme';

/**
 * Paysages des zones de l'île (demande du 17/12/2026 : « dans la jungle je veux vraiment la voir,
 * à la plage je veux voir l'eau », fonds détaillés en relief). Faits avec des View, des dégradés
 * et les images 3D Fluent Emoji : aucun dessin repris d'un autre jeu.
 *  - partout : un carrelage de losanges en relief (bord clair en haut, ombre en bas) ;
 *  - la plage : la mer à gauche avec l'écume et des vagues qui bougent, le sable à droite ;
 *  - la jungle : des buissons en relief sur les bords et des lianes qui se balancent ;
 *  - les montagnes : des sommets enneigés au loin et de la neige qui tombe ;
 *  - le ciel : de gros nuages en relief qui glissent et des étoiles qui brillent.
 */

/** Nombre pseudo-aléatoire stable (0 à 1) : le paysage reste le même d'un affichage à l'autre. */
function hasard(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Couleur à mi-chemin entre deux couleurs « #RRGGBB ». */
function melange(a: string, b: string): string {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) => Math.round((n(a, i) + n(b, i)) / 2).toString(16).padStart(2, '0'));
  return `#${c.join('')}`;
}

/** Petits décors posés dans le fondu entre deux zones (zone d'arrivée). */
const DECORS_DU_PASSAGE: string[][] = [[], [], ['herbe', 'hibiscus', 'herbe'], ['rocher', 'sapin', 'rocher'], ['nuage', 'colombe', 'nuage']];

/**
 * Passage doux d'une zone à la suivante (demande du 17/12/2026 : « la liaison est trop soudaine,
 * fais un dégradé ») : sur 300 points, le paysage du dessus s'efface, les deux couleurs se mélangent,
 * puis le paysage du dessous apparaît. Quelques décors de la zone suivante annoncent l'arrivée.
 */
export function Passage({ y, largeur, avant, apres, zone }: { y: number; largeur: number; avant: string; apres: string; zone: number }) {
  const H = 300;
  const decors = DECORS_DU_PASSAGE[zone] ?? [];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, width: largeur, top: y - H / 2, height: H }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <LinearGradient
        colors={[alpha(avant, 0), avant, melange(avant, apres), apres, alpha(apres, 0)]}
        locations={[0, 0.3, 0.5, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      {decors.map((nom, i) => {
        const gauche = i % 2 === 0;
        const t = nom === 'nuage' ? 44 : 30;
        return (
          <Flotte key={i} amplitude={3} duree={1600 + i * 200} style={{ position: 'absolute', top: H / 2 - 30 + i * 26, left: gauche ? 8 + i * 6 : largeur - t - 8 }}>
            <Decor nom={nom} taille={t} />
          </Flotte>
        );
      })}
    </View>
  );
}

/** Largeur de la mer sur la plage (part de la largeur de la carte). */
export const PART_MER = 0.27;

/** Images des décors posés à côté de chaque étape, selon le côté (à gauche, sur la plage, c'est la mer). */
export function decorsDuCote(zone: number, aGauche: boolean): string[] {
  if (zone === 1) return aGauche ? ['bateau', 'dauphin', 'tortue', 'poisson', 'vague'] : ['palmier', 'parasol', 'crabe', 'coquillage', 'ile'];
  if (zone === 2) return ['arbre', 'singe', 'perroquet', 'champignon', 'hibiscus', 'papillon', 'lezard', 'arbre'];
  if (zone === 3) return ['sapin', 'rocher', 'bonhomme', 'sapin', 'montagne'];
  return ['colombe', 'cerfVolant', 'etoile', 'parachute', 'oiseau', 'arcEnCiel', 'lune'];
}

/** Carrelage de losanges en relief, très léger, posé sur le fond de la zone. */
function Losanges({ largeur, hauteur, clair, fonce }: { largeur: number; hauteur: number; clair: string; fonce: string }) {
  const D = 88;
  const cote = D / Math.SQRT2;
  const cases: ReactNode[] = [];
  const lignes = Math.ceil(hauteur / (D / 2)) + 2;
  const colonnes = Math.ceil(largeur / D) + 2;
  for (let r = 0; r < lignes; r++) {
    for (let c = 0; c < colonnes; c++) {
      const cx = c * D + (r % 2 ? D / 2 : 0) - D / 2;
      const cy = r * (D / 2) - D / 2;
      cases.push(
        <View
          key={`${r}-${c}`}
          style={[
            styles.losange,
            {
              left: cx - cote / 2,
              top: cy - cote / 2,
              width: cote,
              height: cote,
              borderTopColor: clair,
              borderLeftColor: clair,
              borderBottomColor: fonce,
              borderRightColor: fonce,
            },
          ]}
        />,
      );
    }
  }
  return <>{cases}</>;
}

/** Boule en relief (dégradé clair en haut à gauche, foncé en bas à droite) : feuillage, nuage. */
function Boule({ x, y, taille, couleurs }: { x: number; y: number; taille: number; couleurs: [string, string] }) {
  return (
    <LinearGradient
      colors={couleurs}
      start={{ x: 0.2, y: 0.1 }}
      end={{ x: 0.85, y: 0.95 }}
      style={{ position: 'absolute', left: x - taille / 2, top: y - taille / 2, width: taille, height: taille, borderRadius: taille / 2 }}
    />
  );
}

/** Buisson de la jungle : trois boules vertes et une ombre dessous. */
function Buisson({ x, y, taille, graine }: { x: number; y: number; taille: number; graine: number }) {
  const verts: [string, string][] = [
    ['#6BD68A', '#2E8B4E'],
    ['#4CC274', '#1E6B3A'],
    ['#86E09B', '#3A9A58'],
  ];
  return (
    <>
      <View style={[styles.ombre, { left: x - taille * 0.7, top: y + taille * 0.25, width: taille * 1.4, height: taille * 0.35, borderRadius: taille }]} />
      <Boule x={x - taille * 0.35} y={y + taille * 0.05} taille={taille * 0.8} couleurs={verts[graine % 3]} />
      <Boule x={x + taille * 0.35} y={y + taille * 0.08} taille={taille * 0.75} couleurs={verts[(graine + 1) % 3]} />
      <Boule x={x} y={y - taille * 0.2} taille={taille} couleurs={verts[(graine + 2) % 3]} />
    </>
  );
}

/** Nuage en relief : quatre boules blanches. */
function Nuage({ taille }: { taille: number }) {
  const blanc: [string, string] = ['#FFFFFF', '#D3E6F8'];
  return (
    <View style={{ width: taille * 1.8, height: taille }}>
      <Boule x={taille * 0.45} y={taille * 0.62} taille={taille * 0.7} couleurs={blanc} />
      <Boule x={taille * 0.9} y={taille * 0.45} taille={taille * 0.95} couleurs={blanc} />
      <Boule x={taille * 1.35} y={taille * 0.62} taille={taille * 0.7} couleurs={blanc} />
      <View style={[styles.baseNuage, { left: taille * 0.3, top: taille * 0.62, width: taille * 1.2, height: taille * 0.34, borderRadius: taille * 0.17 }]} />
    </View>
  );
}

/** Liane qui pend du haut de la zone, avec des feuilles, et se balance. */
function Liane({ x, longueur, graine }: { x: number; longueur: number; graine: number }) {
  const feuilles: ReactNode[] = [];
  for (let i = 1; i * 26 < longueur; i++) {
    const cote = i % 2 ? -1 : 1;
    feuilles.push(<View key={i} style={[styles.feuille, { top: i * 26, left: 1 + cote * 7 - 7, transform: [{ rotate: `${cote * 35}deg` }] }]} />);
  }
  return (
    <Balance angle={4} duree={2600 + graine * 200} delai={graine * 300} style={{ position: 'absolute', left: x, top: -longueur, height: longueur * 2, width: 16, alignItems: 'center' }}>
      <View style={{ position: 'absolute', top: longueur, height: longueur, width: 16, alignItems: 'center' }}>
        <View style={[styles.corde, { height: longueur }]} />
        {feuilles}
      </View>
    </Balance>
  );
}

/** Le paysage d'une zone, sur toute la hauteur de son bloc. */
export function Paysage({ zone, largeur, hauteur, graine }: { zone: number; largeur: number; hauteur: number; graine: number }) {
  if (largeur <= 0 || hauteur <= 0) return null;
  const elements: ReactNode[] = [];

  if (zone === 1) {
    // La plage : le sable, puis la mer à gauche avec son écume et ses vagues.
    elements.push(<Losanges key="l" largeur={largeur} hauteur={hauteur} clair={alpha('#FFFFFF', 0.35)} fonce={alpha('#B07A2A', 0.12)} />);
    const mer = largeur * PART_MER;
    elements.push(<View key="sable-mouille" style={[styles.bande, { left: mer - 6, width: 34, height: hauteur, backgroundColor: alpha('#C9964A', 0.22) }]} />);
    elements.push(
      <LinearGradient key="mer" colors={['#1565C0', '#29A3E8', '#5BD0F5']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[styles.bande, { left: 0, width: mer, height: hauteur }]} />,
    );
    // Écume : des ronds blancs le long du rivage, recouverts en partie par l'eau.
    for (let y = -10; y < hauteur + 30; y += 30) {
      elements.push(<View key={`ec${y}`} style={[styles.rond, { left: mer - 22, top: y - 22, width: 44, height: 44, borderRadius: 22, backgroundColor: alpha('#FFFFFF', 0.9) }]} />);
    }
    for (let y = -10; y < hauteur + 30; y += 30) {
      elements.push(<View key={`eau${y}`} style={[styles.rond, { left: mer - 26, top: y - 18, width: 36, height: 36, borderRadius: 18, backgroundColor: '#5BD0F5' }]} />);
    }
    // Vagues qui vont et viennent, et reflets qui brillent.
    for (let y = 30, i = 0; y < hauteur; y += 58, i++) {
      const x = 8 + hasard(graine + i) * (mer - 70);
      elements.push(
        <Derive key={`v${y}`} distance={14} duree={2200 + (i % 4) * 300} delai={(i % 5) * 250} style={{ position: 'absolute', left: x, top: y }}>
          <View style={styles.vague} />
          <View style={[styles.vague, { width: 18, marginLeft: 12, marginTop: 4, opacity: 0.6 }]} />
        </Derive>,
      );
    }
    for (let y = 50, i = 0; y < hauteur; y += 130, i++) {
      elements.push(
        <Pulse key={`r${y}`} echelle={1.6} duree={1100 + i * 90} delai={i * 200} style={{ position: 'absolute', left: 14 + hasard(graine + 40 + i) * (mer - 40), top: y }}>
          <View style={styles.reflet} />
        </Pulse>,
      );
    }
  } else if (zone === 2) {
    // La jungle : carrelage vert, lianes en haut, buissons sur les bords.
    elements.push(<Losanges key="l" largeur={largeur} hauteur={hauteur} clair={alpha('#FFFFFF', 0.14)} fonce={alpha('#0B3D20', 0.2)} />);
    for (let y = 40, i = 0; y < hauteur + 40; y += 105, i++) {
      const gauche = i % 2 === 0;
      const t = 50 + hasard(graine + i) * 22;
      elements.push(<Buisson key={`b${y}`} x={gauche ? -6 + hasard(graine + 9 + i) * 14 : largeur + 6 - hasard(graine + 9 + i) * 14} y={y} taille={t} graine={i} />);
      if (i % 3 === 1) elements.push(<Buisson key={`b2${y}`} x={gauche ? largeur - 4 : 4} y={y + 40} taille={t * 0.75} graine={i + 1} />);
    }
    // Grands arbres en arrière-plan sur les deux bords.
    for (let y = -20, i = 0; y < hauteur; y += 125, i++) {
      const gauche = i % 2 === 1;
      const t = 68 + hasard(graine + 90 + i) * 18;
      elements.push(
        <Balance key={`a${y}`} angle={2} duree={3000 + i * 150} delai={i * 200} style={{ position: 'absolute', left: gauche ? -t * 0.3 : largeur - t * 0.7, top: y }}>
          <Decor nom={i % 3 === 2 ? 'palmier' : 'arbre'} taille={t} />
        </Balance>,
      );
    }
    for (let y = 70, i = 0; y < hauteur; y += 170, i++) {
      elements.push(
        <Flotte key={`f${y}`} amplitude={5} duree={1500 + i * 120} style={{ position: 'absolute', left: i % 2 ? largeur - 44 : 10, top: y }}>
          <Decor nom={i % 3 === 0 ? 'hibiscus' : i % 3 === 1 ? 'herbe' : 'champignon'} taille={28} />
        </Flotte>,
      );
    }
    elements.push(<Liane key="li1" x={largeur * 0.06} longueur={140} graine={1} />);
    elements.push(<Liane key="li2" x={largeur * 0.9} longueur={110} graine={2} />);
    elements.push(<Liane key="li3" x={largeur * 0.22} longueur={80} graine={3} />);
    for (let i = 0; i < Math.floor(hauteur / 260); i++) {
      elements.push(
        <Chute key={`fe${i}`} distance={160} duree={5200 + i * 400} delai={i * 900} style={{ position: 'absolute', left: hasard(graine + 70 + i) * (largeur - 30), top: 40 + i * 260 }}>
          <Decor nom="feuille" taille={22} />
        </Chute>,
      );
    }
  } else if (zone === 3) {
    // Les montagnes : carrelage gris-bleu, sommets enneigés sur les bords, neige qui tombe.
    elements.push(<Losanges key="l" largeur={largeur} hauteur={hauteur} clair={alpha('#FFFFFF', 0.4)} fonce={alpha('#4A5D85', 0.14)} />);
    for (let y = 20, i = 0; y < hauteur; y += 150, i++) {
      const gauche = i % 2 === 0;
      const t = 100 + hasard(graine + i) * 30;
      elements.push(<Decor key={`m${y}`} nom={i % 3 === 2 ? 'montagne' : 'montagneNeige'} taille={t} style={{ position: 'absolute', left: gauche ? -t * 0.35 : largeur - t * 0.65, top: y, opacity: 0.95 }} />);
      elements.push(<Decor key={`s${y}`} nom="sapin" taille={40} style={{ position: 'absolute', left: gauche ? t * 0.35 : largeur - t * 0.65 - 26, top: y + t * 0.62 }} />);
    }
    for (let i = 0; i < Math.floor(hauteur / 70); i++) {
      elements.push(
        <Chute key={`n${i}`} distance={140} duree={4200 + (i % 5) * 500} delai={(i % 7) * 600} style={{ position: 'absolute', left: hasard(graine + 30 + i) * (largeur - 16), top: hasard(graine + 50 + i) * (hauteur - 140) }}>
          {i % 3 === 0 ? <Decor nom="flocon" taille={18} /> : <View style={styles.neige} />}
        </Chute>,
      );
    }
  } else {
    // Le ciel : carrelage bleu clair, gros nuages en relief qui glissent, étoiles qui brillent.
    elements.push(<Losanges key="l" largeur={largeur} hauteur={hauteur} clair={alpha('#FFFFFF', 0.3)} fonce={alpha('#2C6FB0', 0.12)} />);
    for (let y = 10, i = 0; y < hauteur; y += 120, i++) {
      const gauche = i % 2 === 0;
      const t = 46 + hasard(graine + i) * 26;
      elements.push(
        <Derive key={`n${y}`} distance={gauche ? 24 : -24} duree={6000 + i * 500} delai={i * 400} style={{ position: 'absolute', left: gauche ? -t * 0.5 : largeur - t * 1.3, top: y }}>
          <Nuage taille={t} />
        </Derive>,
      );
    }
    for (let i = 0; i < Math.floor(hauteur / 90); i++) {
      elements.push(
        <Pulse key={`e${i}`} echelle={1.5} duree={900 + (i % 4) * 200} delai={(i % 6) * 250} style={{ position: 'absolute', left: hasard(graine + 20 + i) * (largeur - 16), top: hasard(graine + 60 + i) * hauteur }}>
          <View style={styles.etoile} />
        </Pulse>,
      );
    }
  }

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {elements}
    </View>
  );
}

const styles = StyleSheet.create({
  losange: { position: 'absolute', borderWidth: 3, transform: [{ rotate: '45deg' }] },
  bande: { position: 'absolute', top: 0 },
  rond: { position: 'absolute' },
  vague: { width: 34, height: 6, borderRadius: 3, backgroundColor: alpha('#FFFFFF', 0.85) },
  reflet: { width: 8, height: 8, borderRadius: 2, backgroundColor: alpha('#FFFFFF', 0.9), transform: [{ rotate: '45deg' }] },
  ombre: { position: 'absolute', backgroundColor: alpha('#0B3D20', 0.3) },
  baseNuage: { position: 'absolute', backgroundColor: '#E8F2FC' },
  corde: { width: 4, borderRadius: 2, backgroundColor: '#6B4A1E' },
  feuille: { position: 'absolute', width: 14, height: 9, borderRadius: 7, backgroundColor: '#3FAE5F' },
  neige: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFFFF' },
  etoile: { width: 7, height: 7, borderRadius: 2, backgroundColor: '#FFF6B0', transform: [{ rotate: '45deg' }] },
});
