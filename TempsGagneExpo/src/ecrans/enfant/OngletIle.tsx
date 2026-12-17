import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { niveauExpertDe } from '../../core/badges';
import { Activite } from '../../core/exercices';
import { NIVEAUX_EXPERT, estActiviteExpert } from '../../core/mathsExpert';
import { texteDuree } from '../../core/texte';
import { INFO_TRANCHE } from '../../core/trancheAge';
import { CarteBlocage } from './commun';
import { activitesDuCycle } from '../../contenu';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { Balance, Decor, Derive, Flotte, Onde, Pulse, Tourne } from '../../ui/Anime';
import { Bouton } from '../../ui/Bouton';
import { teinteCarte } from '../../ui/CarteJeu';
import { Icone } from '../../ui/Elements';
import { MascotteVue } from '../../ui/Mascottes';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices, alpha } from '../../ui/theme';

/** Décalage gauche / droite de chaque étape : le chemin serpente (en points depuis le centre). */
const DECALAGES = [0, 62, 86, 52, -10, -70, -88, -50];

function decalage(i: number): number {
  return DECALAGES[i % DECALAGES.length];
}

/**
 * L'île aux jeux (refaite le 17/12/2026) : une carte d'aventure vivante. Le chemin serpente entre les
 * étapes (une grosse bulle colorée par jeu) ; l'étape conseillée pulse, la mascotte flotte à côté.
 * Toucher une étape ouvre sa fiche juste en dessous, avec le bouton « Jouer ».
 */
export function OngletIle({ jouer }: { jouer: (a: Activite) => void }) {
  const etat = useEtat();
  const prog = useProgression();
  const cycle = INFO_TRANCHE[etat.profil?.tranche ?? 'ile'].cycle;
  // Seulement les jeux laissés actifs par le parent.
  const activites = activitesDuCycle(cycle).filter((a) => prog.reglageJeu(a.id, a.cycle).actif);
  // Prochaine étape : le jeu le moins joué récemment.
  const prochaine = [...activites].sort((a, b) => prog.dejaFaits(a.id).length - prog.dejaFaits(b.id).length)[0];
  const [choisi, setChoisi] = useState<string | null>(null);
  const idChoisi = choisi ?? prochaine?.id ?? null;
  const bloque = !!prog.blocage;

  const choisir = (id: string) => {
    Haptics.selectionAsync().catch(() => {});
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setChoisi(id);
  };

  return (
    <>
      <View style={styles.titre}>
        <Texte variante="titre" accessibilityRole="header" style={{ flex: 1 }}>
          L'île aux jeux
        </Texte>
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Touche une étape
        </Texte>
      </View>
      <CarteBlocage compacte />
      {activites.length === 0 ? (
        <CarteGrise>
          <Texte variante="corpsFort">Aucun jeu pour l'instant.</Texte>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>Ton parent peut en activer : cadenas, puis Réglages, puis Jeux.</Texte>
        </CarteGrise>
      ) : null}

      {activites.length > 0 ? (
        <LinearGradient colors={['#BFE6FF', '#E4F5FF', '#FFF2D2']} locations={[0, 0.45, 1]} style={styles.carte}>
          {/* Le décor vit : le soleil tourne, les nuages glissent, le bateau se balance. */}
          <Tourne duree={24000} style={styles.soleil}>
            <Decor nom="soleil" taille={70} />
          </Tourne>
          <Derive distance={90} duree={11000} style={[styles.abs, { top: 18, left: 8 }]}>
            <Decor nom="nuage" taille={54} />
          </Derive>
          <Derive distance={-70} duree={14000} delai={1500} style={[styles.abs, { top: 120, right: 0 }]}>
            <Decor nom="nuage" taille={38} />
          </Derive>
          <Balance angle={6} duree={2200} style={[styles.abs, { top: '38%', left: 6 }]}>
            <Flotte amplitude={4} duree={1800}>
              <Decor nom="bateau" taille={48} />
            </Flotte>
          </Balance>
          <Flotte amplitude={8} duree={2400} delai={600} style={[styles.abs, { top: '62%', right: 8 }]}>
            <Decor nom="poisson" taille={40} />
          </Flotte>
          <Balance angle={4} duree={2600} style={[styles.abs, { bottom: 18, left: 10 }]}>
            <Decor nom="palmier" taille={64} />
          </Balance>
          <Decor nom="coquillage" taille={34} style={[styles.abs, { bottom: 14, right: 18 }]} />

          <View style={styles.chemin}>
            {activites.map((a, i) => {
              const ouvert = a.id === idChoisi;
              return (
                <View key={a.id}>
                  {i > 0 ? <Pointilles de={decalage(i - 1)} a={decalage(i)} /> : null}
                  <Etape
                    activite={a}
                    rang={i}
                    prochaine={a.id === prochaine?.id}
                    choisie={ouvert}
                    desactive={bloque}
                    onPress={() => choisir(a.id)}
                  />
                  {ouvert ? <FicheEtape activite={a} rang={i} desactive={bloque} jouer={() => jouer(a)} /> : null}
                </View>
              );
            })}
            <View style={styles.arrivee} accessible accessibilityLabel="Arrivée : le trésor">
              <Flotte amplitude={5}>
                <Decor nom="arcEnCiel" taille={64} />
              </Flotte>
            </View>
          </View>
        </LinearGradient>
      ) : null}
    </>
  );
}

/** Trois petits points entre deux étapes (le chemin). */
function Pointilles({ de, a }: { de: number; a: number }) {
  return (
    <View style={styles.pointilles} pointerEvents="none">
      {[0.25, 0.5, 0.75].map((t) => (
        <View key={t} style={[styles.point, { transform: [{ translateX: de + (a - de) * t }] }]} />
      ))}
    </View>
  );
}

function Etape({
  activite,
  rang,
  prochaine,
  choisie,
  desactive,
  onPress,
}: {
  activite: Activite;
  rang: number;
  prochaine: boolean;
  choisie: boolean;
  desactive: boolean;
  onPress: () => void;
}) {
  const prog = useProgression();
  const teinte = teinteCarte(rang);
  const expert = estActiviteExpert(activite.id);
  const niveau = prog.niveau(activite.id).difficulte;
  const medailles = expert ? niveauExpertDe(prog.stats, activite.id) : 0;
  const x = decalage(rang);
  const bulle = (
    <View style={styles.bulleZone}>
      {prochaine && !desactive ? <Onde taille={88} couleur={teinte[0]} /> : null}
      {/* Effet « bouton 3D » : un disque plus foncé dessous. */}
      <View style={[styles.socle, { backgroundColor: teinte[1] }]} />
      <LinearGradient colors={teinte} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.bulle, choisie && styles.bulleChoisie]}>
        <Texte allowFontScaling={false} style={{ fontSize: 38, lineHeight: 46 }}>
          {activite.emoji}
        </Texte>
      </LinearGradient>
    </View>
  );
  return (
    <View style={[styles.etape, { transform: [{ translateX: x }] }]}>
      <View style={styles.bulleEtGuide}>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityState={{ selected: choisie, disabled: desactive }}
          accessibilityLabel={`${activite.titre}${prochaine ? ', étape conseillée' : ''}. ${expert ? `${medailles} médailles sur ${NIVEAUX_EXPERT}` : `Niveau ${niveau} sur 3`}`}
          accessibilityHint="Ouvre la fiche du jeu"
          style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.92 : 1 }], opacity: desactive ? 0.55 : 1 })}
        >
          {prochaine && !desactive ? <Pulse echelle={1.06} duree={800}>{bulle}</Pulse> : bulle}
        </Pressable>
        {prochaine && !desactive ? (
          <Flotte amplitude={7} duree={1200} style={[styles.guide, x > 0 ? { right: 92 } : { left: 92 }]}>
            <MascotteVue mascotte={activite.mascotte} taille={50} anime={false} decorative />
            <View style={styles.bulleTexte}>
              <Texte variante="legende" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} allowFontScaling={false} numberOfLines={1}>
                À toi !
              </Texte>
            </View>
          </Flotte>
        ) : null}
      </View>
      <View style={[styles.etiquette, choisie && { backgroundColor: Couleurs.encre }]}>
        <Texte variante="legende" centre couleur={choisie ? Couleurs.blanc : Couleurs.encre} style={{ fontFamily: Polices.extraBold }} numberOfLines={2}>
          {activite.titre}
        </Texte>
      </View>
      <Texte variante="legende" centre couleur={Couleurs.encre} style={{ fontFamily: Polices.bold }} allowFontScaling={false}>
        {expert ? `🏅 ${medailles}/${NIVEAUX_EXPERT}` : `${'★'.repeat(niveau)}${'☆'.repeat(3 - niveau)}`}
      </Texte>
    </View>
  );
}

/** Fiche d'une étape, ouverte sous la bulle touchée. */
function FicheEtape({ activite, rang, desactive, jouer }: { activite: Activite; rang: number; desactive: boolean; jouer: () => void }) {
  const prog = useProgression();
  const teinte = teinteCarte(rang);
  const max = prog.reglageJeu(activite.id, activite.cycle).minutes;
  return (
    <View style={[styles.fiche, { borderColor: teinte[0] }]}>
      <View style={[styles.flecheFiche, { borderBottomColor: teinte[0], transform: [{ translateX: decalage(rang) }] }]} />
      <View style={styles.ligneFiche}>
        <MascotteVue mascotte={activite.mascotte} taille={56} />
        <View style={{ flex: 1, gap: 2 }}>
          <Texte variante="sousTitre">{activite.titre}</Texte>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            {activite.texte}
          </Texte>
          <View style={styles.infos}>
            <View style={[styles.puce, { backgroundColor: alpha(teinte[0], 0.12) }]}>
              <Texte variante="legende" couleur={teinte[1]} style={{ fontFamily: Polices.bold }}>{activite.matiere}</Texte>
            </View>
            <View style={[styles.puce, { backgroundColor: Couleurs.soleil }]}>
              <Icone nom="time" taille={14} couleur={Couleurs.temps} />
              <Texte variante="legende" couleur={Couleurs.temps} style={{ fontFamily: Polices.bold }}>jusqu'à +{texteDuree(max)}</Texte>
            </View>
          </View>
        </View>
      </View>
      <Bouton titre="Jouer" variante="orange" onPress={jouer} desactive={desactive} icone={<Icone nom="play" taille={22} couleur={Couleurs.blanc} />} />
    </View>
  );
}

const styles = StyleSheet.create({
  titre: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  carte: { borderRadius: 32, paddingTop: 36, paddingBottom: 30, paddingHorizontal: 12, overflow: 'hidden' },
  abs: { position: 'absolute' },
  soleil: { position: 'absolute', top: -14, right: -10 },
  chemin: { gap: 0 },
  pointilles: { height: 34, alignItems: 'center', justifyContent: 'space-evenly' },
  point: { width: 10, height: 10, borderRadius: 5, backgroundColor: alpha(Couleurs.encre, 0.22) },
  etape: { alignItems: 'center', gap: 4 },
  bulleZone: { width: 88, height: 92, alignItems: 'center', justifyContent: 'flex-start' },
  socle: { position: 'absolute', top: 8, width: 84, height: 84, borderRadius: 42 },
  bulle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: Couleurs.blanc,
  },
  bulleChoisie: { borderColor: '#FFD23F' },
  etiquette: {
    backgroundColor: alpha(Couleurs.blanc, 0.92),
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 3,
    maxWidth: 150,
  },
  bulleEtGuide: { width: 88 },
  guide: { position: 'absolute', top: 6, width: 72, alignItems: 'center' },
  bulleTexte: { backgroundColor: Couleurs.temps, borderRadius: 10, paddingHorizontal: 8, minWidth: 60, alignItems: 'center', paddingVertical: 2, marginTop: -6 },
  fiche: {
    marginTop: 14,
    marginBottom: 6,
    backgroundColor: Couleurs.blanc,
    borderRadius: 24,
    borderWidth: 3,
    padding: 14,
    gap: 12,
    boxShadow: `0px 10px 22px ${alpha('#3B2C86', 0.16)}`,
  },
  flecheFiche: {
    position: 'absolute',
    top: -14,
    alignSelf: 'center',
    width: 0,
    height: 0,
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderBottomWidth: 12,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  ligneFiche: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  infos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  puce: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  arrivee: { alignItems: 'center', marginTop: 18 },
});
