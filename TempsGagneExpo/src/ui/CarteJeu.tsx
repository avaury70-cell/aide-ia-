import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { TEINTES_CARTES } from '../core/charte';
import { Mascotte } from '../core/mascotte';
import { Flotte } from './Anime';
import { Icone, NomIcone } from './Elements';
import { MascotteVue } from './Mascottes';
import { Texte } from './Texte';
import { Couleurs, Polices, alpha } from './theme';

/** Teintes des cartes (dégradés vifs, texte blanc lisible) : `TEINTES_CARTES` dans src/core/charte.ts. */
export { TEINTES_CARTES };

export function teinteCarte(i: number): [string, string] {
  return TEINTES_CARTES[((i % TEINTES_CARTES.length) + TEINTES_CARTES.length) % TEINTES_CARTES.length];
}

type Props = {
  teinte: [string, string];
  titre: string;
  texte?: string;
  /** Mascotte dans la grosse bulle (sinon l'emoji seul). */
  mascotte?: Mascotte;
  /** Petit emoji posé sur la bulle (le jeu). */
  emoji?: string;
  /** Texte de la pilule à droite (« Jouer », « + 10 min »). */
  bouton?: string;
  iconeBouton?: NomIcone;
  /** Petite ligne en bas (niveau, médailles…). */
  detail?: string;
  onPress?: () => void;
  desactive?: boolean;
  libelle?: string;
};

/** Grande carte colorée : bulle (mascotte + emoji), titre blanc, texte, pilule d'action. Toute la carte se touche. */
export function CarteJeu({ teinte, titre, texte, mascotte, emoji, bouton, iconeBouton = 'play', detail, onPress, desactive, libelle }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desactive || !onPress}
      accessibilityRole="button"
      accessibilityLabel={libelle ?? [titre, texte, detail, bouton].filter(Boolean).join('. ')}
      accessibilityState={{ disabled: !!desactive }}
      style={({ pressed }) => [styles.ombre, { transform: [{ scale: pressed ? 0.97 : 1 }], opacity: desactive ? 0.6 : 1 }]}
    >
      <LinearGradient colors={teinte} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.carte}>
        {/* Bulles décoratives, pour le côté joyeux. */}
        <View pointerEvents="none" style={[styles.rond, { width: 120, height: 120, right: -30, top: -40 }]} />
        <View pointerEvents="none" style={[styles.rond, { width: 70, height: 70, right: 70, bottom: -36 }]} />

        <View style={styles.bulle}>
          {mascotte ? (
            <Flotte amplitude={3} duree={1700}>
              <MascotteVue mascotte={mascotte} taille={58} anime={false} decorative />
            </Flotte>
          ) : emoji ? (
            <Texte allowFontScaling={false} style={{ fontSize: 38, lineHeight: 46 }}>{emoji}</Texte>
          ) : null}
          {mascotte && emoji ? (
            <View style={styles.badgeEmoji}>
              <Texte allowFontScaling={false} style={{ fontSize: 18, lineHeight: 22 }}>{emoji}</Texte>
            </View>
          ) : null}
        </View>

        <View style={styles.textes}>
          <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} numberOfLines={2}>
            {titre}
          </Texte>
          {texte ? (
            <Texte variante="legende" couleur={Couleurs.blanc} numberOfLines={2}>
              {texte}
            </Texte>
          ) : null}
          <View style={styles.bas}>
            {detail ? (
              <Texte variante="legende" couleur={Couleurs.blanc} style={{ flex: 1, fontFamily: Polices.bold }} numberOfLines={1}>
                {detail}
              </Texte>
            ) : (
              <View style={{ flex: 1 }} />
            )}
            {bouton ? (
              <View style={styles.pilule}>
                <Icone nom={iconeBouton} taille={16} couleur={teinte[1]} />
                <Texte variante="legende" couleur={teinte[1]} style={{ fontFamily: Polices.extraBold }}>
                  {bouton}
                </Texte>
              </View>
            ) : null}
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ombre: { borderRadius: 26, boxShadow: `0px 8px 18px ${alpha('#3B2C86', 0.18)}` },
  carte: { borderRadius: 26, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden', minHeight: 104 },
  rond: { position: 'absolute', borderRadius: 999, backgroundColor: alpha('#FFFFFF', 0.1) },
  bulle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: alpha('#FFFFFF', 0.92),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: alpha('#FFFFFF', 0.5),
  },
  badgeEmoji: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Couleurs.blanc,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: `0px 2px 6px ${alpha('#000000', 0.18)}`,
  },
  textes: { flex: 1, gap: 2 },
  bas: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  pilule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Couleurs.blanc,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    minHeight: 36,
  },
});
