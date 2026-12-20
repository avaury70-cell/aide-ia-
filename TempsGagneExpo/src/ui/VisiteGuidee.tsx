import { ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Dimensions, Modal, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bouton } from './Bouton';
import { contexteDurable } from './contexteDurable';
import { Texte } from './Texte';
import { Couleurs, Polices, alpha } from './theme';

/**
 * Visite guidée interactive de l'espace parent (refaite le 20/12/2026 : « un meilleur tuto qui montre
 * réellement les endroits, avec des changements de page ») : l'écran s'assombrit, seul l'élément expliqué
 * reste éclairé dans un cadre, une bulle explique ; la visite change d'onglet et fait défiler la page
 * d'elle-même. Au premier passage, puis Réglages › Compte › « Revoir la visite guidée ».
 *
 * Les éléments à montrer sont enveloppés dans <CibleVisite id="…"> ; la page qui défile (PageVive)
 * s'annonce avec `useDefilementVisite`, pour que la visite puisse l'amener à l'élément.
 */

const CLE_VISITE = 'tg.visite-parent-vue';

/** Ce qu'on utilise d'une vue : sa position à l'écran (écrit à la main, TypeScript simple). */
type Mesurable = { measureInWindow(rappel: (x: number, y: number, l: number, h: number) => void): void };

/** Ce qu'on utilise de la page qui défile. */
type Defilable = { scrollTo(position: { y: number; animated?: boolean }): void };

type Registre = {
  cibles: Record<string, Mesurable | null>;
  defilement: Defilable | null;
  decalage: number;
};

const REGISTRE_VIDE: Registre = { cibles: {}, defilement: null, decalage: 0 };

const ContexteVisite = contexteDurable<Registre>('visite', REGISTRE_VIDE);

/** Donne aux cibles et à la page un registre commun (un par espace parent). */
export function FournisseurVisite({ children }: { children: ReactNode }) {
  const registre = useRef<Registre>({ cibles: {}, defilement: null, decalage: 0 }).current;
  return <ContexteVisite.Provider value={registre}>{children}</ContexteVisite.Provider>;
}

export function useRegistreVisite(): Registre {
  return useContext(ContexteVisite);
}

/** Pour la page qui défile : se faire connaître de la visite et noter où on en est. */
export function useDefilementVisite(): { ref: (v: Defilable | null) => void; surDefilement: (y: number) => void } {
  const r = useContext(ContexteVisite);
  return {
    ref: (v) => {
      r.defilement = v;
    },
    surDefilement: (y) => {
      r.decalage = y;
    },
  };
}

/** Un endroit que la visite peut montrer. */
export function CibleVisite({ id, children, style }: { id: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const r = useContext(ContexteVisite);
  return (
    <View
      collapsable={false}
      style={style}
      ref={(v) => {
        r.cibles[id] = v;
      }}
    >
      {children}
    </View>
  );
}

export type EtapeVisite = {
  /** Onglet à afficher pendant l'étape. */
  onglet: string;
  /** Élément à éclairer (absent : bulle au milieu de l'écran). */
  cible?: string;
  /** Élément fixe (barre d'onglets) : on ne fait pas défiler la page. */
  fixe?: boolean;
  titre: string;
  texte: string;
};

/** Montre la visite au premier passage. `revoir()` la relance. */
export function useVisiteGuidee(): { visible: boolean; fermer: () => void; revoir: () => void } {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let actif = true;
    AsyncStorage.getItem(CLE_VISITE)
      .then((v) => {
        if (actif && !v) setVisible(true);
      })
      .catch(() => {});
    return () => {
      actif = false;
    };
  }, []);
  return {
    visible,
    fermer: () => {
      setVisible(false);
      AsyncStorage.setItem(CLE_VISITE, '1').catch(() => {});
    },
    revoir: () => setVisible(true),
  };
}

type Cadre = { x: number; y: number; l: number; h: number };

const MARGE = 6;

export function VisiteGuidee({
  visible,
  fermer,
  etapes,
  allerA,
}: {
  visible: boolean;
  fermer: () => void;
  etapes: EtapeVisite[];
  /** Change d'onglet. */
  allerA: (onglet: string) => void;
}) {
  const r = useContext(ContexteVisite);
  const [n, setN] = useState(0);
  const [cadre, setCadre] = useState<Cadre | null>(null);
  const [pret, setPret] = useState(false);
  const etape = etapes[Math.min(n, etapes.length - 1)];
  const derniere = n >= etapes.length - 1;

  useEffect(() => {
    if (visible) setN(0);
  }, [visible]);

  // À chaque étape : on change d'onglet, on amène l'élément à l'écran, puis on le mesure.
  useEffect(() => {
    if (!visible) return;
    let actif = true;
    const annulations: (() => void)[] = [];
    const attendre = (ms: number, f: () => void) => {
      const id = setTimeout(() => {
        if (actif) f();
      }, ms);
      annulations.push(() => clearTimeout(id));
    };
    setPret(false);
    setCadre(null);
    allerA(etape.onglet);
    const mesurer = (dejaDefile: boolean) => {
      const v = etape.cible ? r.cibles[etape.cible] : null;
      if (!v) {
        setPret(true);
        return;
      }
      v.measureInWindow((x, y, l, h) => {
        if (!actif) return;
        const H = Dimensions.get('window').height;
        const hors = y < 90 || y + Math.min(h, H * 0.4) > H - 250;
        if (!etape.fixe && !dejaDefile && hors && r.defilement) {
          r.defilement.scrollTo({ y: Math.max(0, r.decalage + y - 120), animated: true });
          attendre(500, () => mesurer(true));
          return;
        }
        setCadre({ x, y, l, h });
        setPret(true);
      });
    };
    attendre(etape.cible ? 450 : 150, () => mesurer(false));
    return () => {
      actif = false;
      annulations.forEach((a) => a());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, n]);

  const terminer = () => {
    allerA('resume');
    setTimeout(() => r.defilement?.scrollTo({ y: 0, animated: true }), 150);
    fermer();
  };

  const { width: L, height: H } = Dimensions.get('window');
  const c = cadre ? { x: cadre.x - MARGE, y: cadre.y - MARGE, l: cadre.l + 2 * MARGE, h: cadre.h + 2 * MARGE } : null;
  // La bulle va sous l'élément s'il est en haut de l'écran, au-dessus sinon.
  const bulleEnBas = c ? c.y + c.h / 2 < H / 2 : false;
  const voile = alpha('#130F33', 0.72);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={terminer}>
      <View style={StyleSheet.absoluteFill}>
        {c ? (
          <>
            <View style={[styles.voile, { backgroundColor: voile, left: 0, right: 0, top: 0, height: Math.max(0, c.y) }]} />
            <View style={[styles.voile, { backgroundColor: voile, left: 0, right: 0, top: c.y + c.h, bottom: 0 }]} />
            <View style={[styles.voile, { backgroundColor: voile, left: 0, width: Math.max(0, c.x), top: c.y, height: c.h }]} />
            <View style={[styles.voile, { backgroundColor: voile, left: c.x + c.l, right: 0, top: c.y, height: c.h }]} />
            <View pointerEvents="none" style={[styles.cadre, { left: c.x, top: c.y, width: c.l, height: c.h }]} />
          </>
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: voile }]} />
        )}

        {pret ? (
          <View
            style={[
              styles.bulle,
              { width: L - 32 },
              c ? (bulleEnBas ? { top: Math.min(c.y + c.h + 14, H - 260) } : { bottom: Math.min(H - c.y + 14, H - 260) }) : { top: H / 2 - 150 },
            ]}
            accessibilityViewIsModal
          >
            <View style={styles.haut}>
              <Texte variante="legende" couleur={Couleurs.texteSecondaire} style={{ fontFamily: Polices.bold }}>
                {n + 1} sur {etapes.length}
              </Texte>
              {derniere ? null : (
                <Pressable onPress={terminer} accessibilityRole="button" accessibilityLabel="Passer la visite" hitSlop={12}>
                  <Texte variante="corpsFort" couleur={Couleurs.violet}>
                    Passer
                  </Texte>
                </Pressable>
              )}
            </View>
            <Texte variante="sousTitre" accessibilityRole="header" style={{ fontFamily: Polices.extraBold }}>
              {etape.titre}
            </Texte>
            <Texte couleur={Couleurs.texteSecondaire}>{etape.texte}</Texte>
            <View style={styles.points} accessible accessibilityLabel={`Étape ${n + 1} sur ${etapes.length}`}>
              {etapes.map((x, i) => (
                <View key={`${i}-${x.titre}`} style={[styles.point, i === n && styles.pointActif]} />
              ))}
            </View>
            <View style={styles.boutons}>
              {n > 0 ? (
                <View style={{ flex: 1 }}>
                  <Bouton titre="Retour" variante="secondaire" onPress={() => setN(n - 1)} />
                </View>
              ) : null}
              <View style={{ flex: 1 }}>
                <Bouton titre={derniere ? "C'est parti !" : 'Suivant'} onPress={() => (derniere ? terminer() : setN(n + 1))} />
              </View>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  voile: { position: 'absolute' },
  cadre: { position: 'absolute', borderRadius: 22, borderWidth: 3, borderColor: '#FFD34D', boxShadow: '0px 0px 18px rgba(255, 211, 77, 0.9)' },
  bulle: { position: 'absolute', left: 16, backgroundColor: Couleurs.blanc, borderRadius: 26, padding: 18, gap: 10 },
  haut: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  points: { flexDirection: 'row', gap: 5, alignSelf: 'center', flexWrap: 'wrap' },
  point: { width: 7, height: 7, borderRadius: 4, backgroundColor: Couleurs.bordure },
  pointActif: { width: 20, backgroundColor: Couleurs.violet },
  boutons: { flexDirection: 'row', gap: 10 },
});
