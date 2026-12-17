import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { niveauExpertDe } from '../../core/badges';
import {
  ETAPES_PAR_ZONE, etapeActuelle, etapeJouee, etapesAvantZoneSuivante, etapesVisibles, indexJeuDeEtape, totalEtoiles, zoneDe,
} from '../../core/chemin';
import { Activite } from '../../core/exercices';
import { Paysage, decorsDuCote } from './Paysages';
import { NIVEAUX_EXPERT, estActiviteExpert } from '../../core/mathsExpert';
import { texteDuree } from '../../core/texte';
import { INFO_TRANCHE } from '../../core/trancheAge';
import { CarteBlocage } from './commun';
import { activitesDuCycle } from '../../contenu';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { Balance, Decor, Flotte, Onde, Pulse, Tourne } from '../../ui/Anime';
import { Bouton } from '../../ui/Bouton';
import { teinteCarte } from '../../ui/CarteJeu';
import { Icone } from '../../ui/Elements';
import { MascotteVue } from '../../ui/Mascottes';
import { CarteGrise } from '../../ui/Pate';
import { BarreProgression } from '../../ui/Pastille';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices, alpha } from '../../ui/theme';

/** Hauteur d'une étape sur la carte. */
const PAS = 116;
const HAUT = 110;
const OR: [string, string] = ['#FFD45C', '#F0A11F'];

/**
 * L'île aux jeux (refaite le 17/12/2026) : une carte d'aventure, une longue route qui serpente à travers
 * des zones (plage, jungle, montagnes, ciel). Chaque étape est une partie ; les étoiles gagnées restent
 * affichées et la route déjà parcourue se colore en or. Rien n'est fermé : toute étape peut se jouer.
 * Toucher une étape ouvre sa fiche en bas de l'écran.
 */
export function OngletIle({ jouer }: { jouer: (a: Activite, etape?: number) => void }) {
  const etat = useEtat();
  const prog = useProgression();
  const cycle = INFO_TRANCHE[etat.profil?.tranche ?? 'ile'].cycle;
  // Seulement les jeux laissés actifs par le parent.
  const activites = activitesDuCycle(cycle).filter((a) => prog.reglageJeu(a.id, a.cycle).actif);
  const chemin = prog.stats.chemin;
  const actuelle = etapeActuelle(chemin);
  const [largeur, setLargeur] = useState(0);
  const [ouverte, setOuverte] = useState<number | null>(null);
  const bloque = !!prog.blocage;

  const jeuDe = (etape: number): Activite | null => {
    const i = indexJeuDeEtape(etape, activites.length);
    return i >= 0 ? activites[i] : null;
  };
  const zone = zoneDe(actuelle);
  const reste = etapesAvantZoneSuivante(actuelle);
  const zoneSuivante = zoneDe(actuelle + reste);
  const jeuActuel = jeuDe(actuelle);

  const ouvrir = (etape: number) => {
    Haptics.selectionAsync().catch(() => {});
    setOuverte(etape);
  };

  if (activites.length === 0) {
    return (
      <>
        <Texte variante="titre" accessibilityRole="header">L'île aux jeux</Texte>
        <CarteGrise>
          <Texte variante="corpsFort">Aucun jeu pour l'instant.</Texte>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>Ton parent peut en activer : cadenas, puis Réglages, puis Jeux.</Texte>
        </CarteGrise>
      </>
    );
  }

  const etapes = etapesVisibles(actuelle);
  const amplitude = Math.min(largeur * 0.27, 110);
  const pos = (etape: number, k: number) => ({
    x: largeur / 2 + amplitude * Math.sin(etape * 0.85),
    y: HAUT + k * PAS,
  });
  const hauteur = HAUT * 2 + (etapes.length - 1) * PAS;

  return (
    <>
      <CarteBlocage compacte />

      {/* Où j'en suis : étape, zone, étoiles, et un gros bouton pour jouer tout de suite. */}
      <LinearGradient colors={['#7656EE', '#5333CF']} style={styles.avancee}>
        <View style={styles.ligneAvancee}>
          <Flotte amplitude={4}>
            <MascotteVue mascotte="marmotte" taille={58} anime={false} decorative />
          </Flotte>
          <View style={{ flex: 1, gap: 2 }}>
            <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} accessibilityRole="header">
              Étape {actuelle} · {zone.nom}
            </Texte>
            <Texte variante="legende" couleur={Couleurs.blanc}>
              {reste === 1 ? `Dernière étape avant ${zoneSuivante.nom.toLowerCase()} !` : `Encore ${reste} étapes avant ${zoneSuivante.nom.toLowerCase()}`}
            </Texte>
          </View>
          <View style={styles.etoilesTotal} accessible accessibilityLabel={`${totalEtoiles(chemin)} étoiles gagnées`}>
            <Texte allowFontScaling={false} style={{ fontSize: 18, lineHeight: 22 }}>⭐</Texte>
            <Texte variante="corpsFort" couleur={Couleurs.encre}>{totalEtoiles(chemin)}</Texte>
          </View>
        </View>
        <BarreProgression valeur={(ETAPES_PAR_ZONE - reste) / ETAPES_PAR_ZONE} couleur="#FFD45C" libelle={`Zone ${zone.nom} : ${ETAPES_PAR_ZONE - reste} étapes sur ${ETAPES_PAR_ZONE}`} />
        {jeuActuel ? (
          <Pulse echelle={1.03} duree={1000}>
            <Pressable
              onPress={() => jouer(jeuActuel, actuelle)}
              disabled={bloque}
              accessibilityRole="button"
              accessibilityLabel={`Jouer l'étape ${actuelle} : ${jeuActuel.titre}`}
              style={({ pressed }) => [styles.jouerVite, { opacity: bloque ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
            >
              <Texte allowFontScaling={false} style={{ fontSize: 22, lineHeight: 28 }}>{jeuActuel.emoji}</Texte>
              <Texte variante="sousTitre" couleur="#5333CF" style={{ fontFamily: Polices.extraBold }}>
                Jouer : {jeuActuel.titre}
              </Texte>
              <Icone nom="play" taille={20} couleur="#5333CF" />
            </Pressable>
          </Pulse>
        ) : null}
      </LinearGradient>

      <Texte variante="legende" couleur={Couleurs.texteSecondaire} centre>
        Touche une étape pour la voir. Tu peux jouer celle que tu veux !
      </Texte>

      {/* La carte */}
      <View style={[styles.carte, { height: hauteur }]} onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}>
        {largeur > 0 ? (
          <>
            <FondsDesZones etapes={etapes} pos={pos} largeur={largeur} />
            <DecorsDuChemin etapes={etapes} pos={pos} largeur={largeur} />
            {/* La route : bord, puis chaussée (en or quand les deux étapes sont jouées). */}
            {etapes.slice(1).map((e, k) => (
              <Troncon key={`t${e}`} a={pos(e - 1, k)} b={pos(e, k + 1)} fait={etapeJouee(chemin, e - 1) && etapeJouee(chemin, e)} />
            ))}
            {etapes.map((e, k) => {
              const jeu = jeuDe(e);
              if (!jeu) return null;
              return (
                <Etape
                  key={e}
                  numero={e}
                  jeu={jeu}
                  centre={pos(e, k)}
                  etoiles={(chemin ?? {})[String(e)]}
                  actuelle={e === actuelle}
                  onPress={() => ouvrir(e)}
                />
              );
            })}
          </>
        ) : null}
      </View>

      <FicheEtape
        etape={ouverte}
        jeu={ouverte !== null ? jeuDe(ouverte) : null}
        etoiles={ouverte !== null ? (chemin ?? {})[String(ouverte)] : undefined}
        desactive={bloque}
        fermer={() => setOuverte(null)}
        jouer={(a, n) => {
          setOuverte(null);
          jouer(a, n);
        }}
      />
    </>
  );
}

type Point = { x: number; y: number };

/** Un morceau de route entre deux étapes (un rectangle arrondi tourné). */
function Troncon({ a, b, fait }: { a: Point; b: Point; fait: boolean }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const longueur = Math.sqrt(dx * dx + dy * dy);
  const angle = `${Math.atan2(dy, dx)}rad`;
  const piece = (epaisseur: number, couleur: string, decalage = 0) => (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: (a.x + b.x) / 2 - (longueur + epaisseur) / 2,
        top: (a.y + b.y) / 2 - epaisseur / 2 + decalage,
        width: longueur + epaisseur,
        height: epaisseur,
        borderRadius: epaisseur / 2,
        backgroundColor: couleur,
        transform: [{ rotate: angle }],
      }}
    />
  );
  return (
    <>
      {piece(38, 'rgba(40, 25, 10, 0.28)', 7)}
      {piece(38, fait ? '#C98A22' : '#B89766', 4)}
      {piece(38, fait ? '#E7A93A' : '#E2CFA5')}
      {piece(26, fait ? '#FFD966' : '#FFF6DF')}
    </>
  );
}

/** Une bande de couleur par zone, avec son nom en bannière. */
function FondsDesZones({ etapes, pos, largeur }: { etapes: number[]; pos: (e: number, k: number) => Point; largeur: number }) {
  const blocs: { debut: number; fin: number; numero: number }[] = [];
  etapes.forEach((e, k) => {
    const z = Math.floor((e - 1) / ETAPES_PAR_ZONE);
    const dernier = blocs[blocs.length - 1];
    if (dernier && dernier.numero === z) dernier.fin = k;
    else blocs.push({ debut: k, fin: k, numero: z });
  });
  return (
    <>
      {blocs.map((b, i) => {
        const zone = zoneDe(etapes[b.debut]);
        const top = i === 0 ? 0 : HAUT + b.debut * PAS - PAS / 2;
        const bas = i === blocs.length - 1 ? HAUT * 2 + (etapes.length - 1) * PAS : HAUT + b.fin * PAS + PAS / 2;
        const premiereDeZone = (etapes[b.debut] - 1) % ETAPES_PAR_ZONE === 0;
        // Bannière du côté libre (à l'opposé de la première étape de la zone) pour ne rien cacher.
        const aDroite = pos(etapes[b.debut], b.debut).x < largeur / 2;
        return (
          <View key={b.numero} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top, height: bas - top, overflow: 'hidden' }}>
            <LinearGradient colors={zone.fond} style={StyleSheet.absoluteFill} />
            <Paysage zone={zone.numero} largeur={largeur} hauteur={bas - top} graine={b.numero * 100 + 7} />
            {premiereDeZone ? (
              <View style={[styles.banniere, aDroite ? { right: 12 } : { left: 12 }]}>
                <Texte variante="legende" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} allowFontScaling={false}>
                  {zone.nom}
                </Texte>
              </View>
            ) : null}
          </View>
        );
      })}
    </>
  );
}

/** Décors animés le long de la route, du côté libre. */
function DecorsDuChemin({ etapes, pos, largeur }: { etapes: number[]; pos: (e: number, k: number) => Point; largeur: number }) {
  return (
    <>
      {etapes.map((e, k) => {
        const p = pos(e, k);
        const zone = zoneDe(e);
        // Pas de décor à côté de la bannière d'une nouvelle zone.
        if ((e - 1) % ETAPES_PAR_ZONE === 0) return null;
        const aGauche = p.x > largeur / 2;
        const liste = decorsDuCote(zone.numero, aGauche);
        const nom = liste[e % liste.length];
        const taille = 52 + (e % 3) * 10;
        const style: ViewStyle = { position: 'absolute', top: p.y - taille / 2 - 10, left: aGauche ? 10 + (e % 2) * 12 : largeur - taille - 10 - (e % 2) * 12 };
        const image = <Decor nom={nom} taille={taille} />;
        if (nom === 'soleil' || nom === 'etincelles') return <Tourne key={`d${e}`} duree={18000} style={style}>{image}</Tourne>;
        if (nom === 'palmier' || nom === 'bateau' || nom === 'cerfVolant' || nom === 'parachute' || nom === 'arbre') return <Balance key={`d${e}`} angle={5} duree={2000 + (e % 4) * 300} style={style}>{image}</Balance>;
        return <Flotte key={`d${e}`} amplitude={6} duree={1700 + (e % 5) * 250} delai={(e % 3) * 300} style={style}>{image}</Flotte>;
      })}
    </>
  );
}

function Etoiles({ nombre, taille = 14 }: { nombre: number; taille?: number }) {
  return (
    <View style={styles.etoiles} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[1, 2, 3].map((i) => (
        <Texte key={i} allowFontScaling={false} style={{ fontSize: taille, lineHeight: taille + 4, opacity: i <= nombre ? 1 : 0.25, marginTop: i === 2 ? -4 : 0 }}>
          ⭐
        </Texte>
      ))}
    </View>
  );
}

function Etape({ numero, jeu, centre, etoiles, actuelle, onPress }: { numero: number; jeu: Activite; centre: Point; etoiles?: number; actuelle: boolean; onPress: () => void }) {
  const fait = etoiles !== undefined;
  const taille = actuelle ? 78 : 62;
  const teinte = fait ? OR : teinteCarte(numero % 6);
  const bulle = (
    <View style={{ width: taille, height: taille + 6 }}>
      {/* Effet « bouton 3D » : un disque plus foncé dessous. */}
      <View style={[styles.socle, { width: taille, height: taille, borderRadius: taille / 2, backgroundColor: teinte[1] }]} />
      <LinearGradient colors={teinte} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.bulle, { width: taille, height: taille, borderRadius: taille / 2 }]}>
        {fait ? (
          <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold, fontSize: 22 }} allowFontScaling={false}>
            {numero}
          </Texte>
        ) : (
          <Texte allowFontScaling={false} style={{ fontSize: actuelle ? 34 : 28, lineHeight: actuelle ? 42 : 34 }}>{jeu.emoji}</Texte>
        )}
      </LinearGradient>
      {fait ? (
        <View style={styles.pastilleJeu}>
          <Texte allowFontScaling={false} style={{ fontSize: 13, lineHeight: 17 }}>{jeu.emoji}</Texte>
        </View>
      ) : (
        <View style={[styles.numero, { backgroundColor: teinte[1] }]}>
          <Texte allowFontScaling={false} couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold, fontSize: 12, lineHeight: 15 }}>{numero}</Texte>
        </View>
      )}
    </View>
  );
  return (
    <View style={{ position: 'absolute', left: centre.x - 60, top: centre.y - taille / 2 - 6, width: 120, alignItems: 'center' }}>
      {/* Socle en bois en relief sous chaque étape. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: taille / 2 + 3 - (taille + 26) / 2 + 8, width: taille + 26, height: taille + 40 }}>
        <View style={[styles.ombreSocle, { top: taille + 22, left: 4, width: taille + 18 }]} />
        <View style={[styles.epaisseur, { width: taille + 26, height: taille + 26, borderRadius: 24 }]} />
        <LinearGradient colors={fait ? ['#FFE08A', '#D99A1E'] : ['#DDA866', '#A8692C']} style={[styles.dalle, { width: taille + 26, height: taille + 26, borderColor: fait ? '#FFF0B8' : '#EBC388' }]}>
          <View style={styles.dalleInterieur} />
        </LinearGradient>
      </View>
      {fait ? <View style={styles.etoilesHaut}><Etoiles nombre={etoiles ?? 0} /></View> : null}
      {actuelle ? (
        <View style={{ position: 'absolute', top: -6, width: taille + 20, height: taille + 20, alignItems: 'center', justifyContent: 'center' }}>
          <Onde taille={taille + 10} couleur={teinte[0]} />
        </View>
      ) : null}
      <Pressable
        onPress={onPress}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Étape ${numero} : ${jeu.titre}. ${fait ? `Jouée, ${etoiles} étoile${(etoiles ?? 0) > 1 ? 's' : ''}.` : actuelle ? "C'est ici que tu en es." : 'Pas encore jouée.'}`}
        accessibilityHint="Ouvre la fiche de l'étape"
        style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.9 : 1 }] })}
      >
        {actuelle ? <Pulse echelle={1.07} duree={800}>{bulle}</Pulse> : bulle}
      </Pressable>
      {actuelle ? (
        <Flotte amplitude={7} duree={1100} style={styles.avatar}>
          <MascotteVue mascotte="marmotte" taille={54} anime={false} decorative />
          <View style={styles.aToi}>
            <Texte variante="legende" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} allowFontScaling={false} numberOfLines={1}>
              À toi !
            </Texte>
          </View>
        </Flotte>
      ) : null}
    </View>
  );
}

/** Fiche d'une étape, en bas de l'écran : le jeu, les étoiles déjà gagnées, « Jouer ». */
function FicheEtape({
  etape,
  jeu,
  etoiles,
  desactive,
  fermer,
  jouer,
}: {
  etape: number | null;
  jeu: Activite | null;
  etoiles?: number;
  desactive: boolean;
  fermer: () => void;
  jouer: (a: Activite, etape: number) => void;
}) {
  const prog = useProgression();
  const visible = etape !== null && jeu !== null;
  const max = jeu ? prog.reglageJeu(jeu.id, jeu.cycle).minutes : 0;
  const expert = jeu ? estActiviteExpert(jeu.id) : false;
  const medailles = jeu && expert ? niveauExpertDe(prog.stats, jeu.id) : 0;
  const teinte = teinteCarte((etape ?? 0) % 6);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={fermer}>
      <Pressable style={styles.voile} onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer la fiche">
        {visible && jeu && etape !== null ? (
          <Pressable style={styles.fiche} onPress={() => {}} accessible={false}>
            <LinearGradient colors={teinte} style={styles.ficheHaut}>
              <View pointerEvents="none" style={[styles.rond, { width: 130, height: 130, right: -30, top: -50 }]} />
              <Flotte amplitude={5}>
                <View style={styles.ficheBulle}>
                  <MascotteVue mascotte={jeu.mascotte} taille={70} anime={false} decorative />
                </View>
              </Flotte>
              <View style={{ flex: 1, gap: 2 }}>
                <Texte variante="legende" couleur={Couleurs.blanc} style={{ fontFamily: Polices.bold }}>
                  Étape {etape} · {zoneDe(etape).nom}
                </Texte>
                <Texte variante="titre" couleur={Couleurs.blanc} accessibilityRole="header">
                  {jeu.emoji} {jeu.titre}
                </Texte>
                <Texte variante="legende" couleur={Couleurs.blanc}>{jeu.texte}</Texte>
              </View>
            </LinearGradient>
            <View style={styles.ficheCorps}>
              <View style={styles.infos}>
                <View style={styles.puce}>
                  <Texte variante="legende" style={{ fontFamily: Polices.bold }}>{jeu.matiere}</Texte>
                </View>
                <View style={[styles.puce, { backgroundColor: Couleurs.soleil }]}>
                  <Icone nom="time" taille={14} couleur={Couleurs.temps} />
                  <Texte variante="legende" couleur={Couleurs.temps} style={{ fontFamily: Polices.bold }}>jusqu'à +{texteDuree(max)}</Texte>
                </View>
                {expert ? (
                  <View style={styles.puce}>
                    <Texte variante="legende" style={{ fontFamily: Polices.bold }}>🏅 {medailles}/{NIVEAUX_EXPERT} médailles</Texte>
                  </View>
                ) : null}
              </View>
              <View style={styles.ligneEtoiles} accessible accessibilityLabel={etoiles === undefined ? 'Pas encore jouée' : `Ton record : ${etoiles} étoile${etoiles > 1 ? 's' : ''} sur 3`}>
                <Etoiles nombre={etoiles ?? 0} taille={26} />
                <Texte variante="corpsFort" style={{ flex: 1 }}>
                  {etoiles === undefined ? 'Pas encore jouée' : etoiles === 3 ? 'Parfait !' : 'Tu peux faire encore mieux !'}
                </Texte>
              </View>
              <Bouton
                titre={etoiles === undefined ? 'Jouer' : 'Rejouer'}
                variante="orange"
                desactive={desactive}
                onPress={() => jouer(jeu, etape)}
                icone={<Icone nom="play" taille={22} couleur={Couleurs.blanc} />}
              />
              <Bouton titre="Fermer" variante="secondaire" onPress={fermer} />
            </View>
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  avancee: { borderRadius: 28, padding: 16, gap: 12 },
  ligneAvancee: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  etoilesTotal: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Couleurs.blanc, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  jouerVite: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: Couleurs.blanc,
    paddingHorizontal: 16,
  },
  carte: { borderRadius: 32, overflow: 'hidden', backgroundColor: '#FFF2D2' },
  banniere: {
    position: 'absolute',
    top: 10,
    backgroundColor: alpha('#2D3157', 0.78),
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  socle: { position: 'absolute', top: 6 },
  epaisseur: { position: 'absolute', top: 10, backgroundColor: '#6E4318' },
  dalle: { borderRadius: 24, borderWidth: 3, padding: 7 },
  dalleInterieur: { flex: 1, borderRadius: 16, borderWidth: 2, borderColor: 'rgba(60, 30, 5, 0.18)' },
  ombreSocle: { position: 'absolute', height: 14, borderRadius: 10, backgroundColor: 'rgba(20, 10, 0, 0.25)' },
  bulle: { alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: Couleurs.blanc },
  numero: {
    position: 'absolute',
    bottom: -2,
    alignSelf: 'center',
    minWidth: 26,
    borderRadius: 999,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Couleurs.blanc,
  },
  pastilleJeu: {
    position: 'absolute',
    right: -4,
    bottom: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Couleurs.blanc,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etoiles: { flexDirection: 'row', gap: 1 },
  etoilesHaut: { position: 'absolute', top: -20, zIndex: 2 },
  avatar: { position: 'absolute', top: -62, alignItems: 'center', width: 80 },
  aToi: { backgroundColor: Couleurs.temps, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 1, marginTop: -6, minWidth: 60, alignItems: 'center' },
  voile: { flex: 1, backgroundColor: alpha('#1B1640', 0.45), justifyContent: 'flex-end', padding: 12 },
  fiche: { backgroundColor: Couleurs.blanc, borderRadius: 32, overflow: 'hidden', marginBottom: 12 },
  ficheHaut: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, overflow: 'hidden' },
  ficheBulle: { width: 86, height: 86, borderRadius: 43, backgroundColor: alpha('#FFFFFF', 0.92), alignItems: 'center', justifyContent: 'center' },
  rond: { position: 'absolute', borderRadius: 999, backgroundColor: alpha('#FFFFFF', 0.1) },
  ficheCorps: { padding: 18, gap: 12 },
  infos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  puce: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: Couleurs.violetClair },
  ligneEtoiles: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
