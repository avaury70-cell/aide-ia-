import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { PointTrajet, distanceMetres, lienPlansPoint, resumeTrajet, texteDistance } from '../../core/position';
import { texteHorloge } from '../../core/protection';
import { Onde } from '../../ui/Anime';
import { Icone } from '../../ui/Elements';
import { TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices, alpha } from '../../ui/theme';

const HAUTEUR = 230;
const MARGE = 34;
const BLEU = '#2F7BF0';

type Point = { x: number; y: number };

/** Place les points du trajet dans le cadre (même échelle en largeur et en hauteur). */
function placer(trajet: PointTrajet[], largeur: number): Point[] {
  const lat0 = trajet.reduce((n, p) => n + p.latitude, 0) / trajet.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const xs = trajet.map((p) => p.longitude * k);
  const ys = trajet.map((p) => p.latitude);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const etendue = Math.max(maxX - minX, maxY - minY, 0.0005);
  const cote = Math.min(largeur, HAUTEUR) - MARGE * 2;
  const dx = (largeur - (((maxX - minX) / etendue) * cote)) / 2;
  const dy = (HAUTEUR - (((maxY - minY) / etendue) * cote)) / 2;
  return trajet.map((_, i) => ({ x: dx + ((xs[i] - minX) / etendue) * cote, y: dy + ((maxY - ys[i]) / etendue) * cote }));
}

function Segment({ a, b }: { a: Point; b: Point }) {
  const longueur = Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
  return (
    <View
      style={{
        position: 'absolute',
        left: (a.x + b.x) / 2 - longueur / 2,
        top: (a.y + b.y) / 2 - 3,
        width: longueur,
        height: 6,
        borderRadius: 3,
        backgroundColor: BLEU,
        transform: [{ rotate: `${Math.atan2(b.y - a.y, b.x - a.x)}rad` }],
      }}
    />
  );
}

/**
 * Trajets des dernières 24 h (demande du 17/12/2026, d'après une capture d'app de contrôle parental : idée
 * seulement). Plan dessiné à la main (aucun service de carte dans l'app) ; chaque point s'ouvre dans Plans.
 */
export function Trajets({ trajet, prenom, maintenant }: { trajet: PointTrajet[]; prenom: string; maintenant: number }) {
  const [largeur, setLargeur] = useState(0);
  const r = resumeTrajet(trajet);
  if (trajet.length < 2) {
    return (
      <>
        <TitreSection titre="Ses trajets (24 h)" />
        <CarteGrise>
          <Texte couleur={Couleurs.texteSecondaire}>
            Pas encore de trajet : {prenom} n'a pas bougé de plus de 200 m depuis que la position est activée (ou depuis 24 h).
          </Texte>
        </CarteGrise>
      </>
    );
  }
  const points = largeur > 0 ? placer(trajet, largeur) : [];
  const dernier = trajet.length - 1;
  return (
    <>
      <TitreSection titre="Ses trajets (24 h)" compteur={`${trajet.length} lieux`} />
      <CarteGrise>
        <View
          style={styles.plan}
          onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
          accessible
          accessibilityLabel={`Plan du trajet : ${texteDistance(r.distance)} parcourus entre ${texteHorloge(r.debut ?? maintenant)} et ${texteHorloge(r.fin ?? maintenant)}`}
        >
          {/* Rues décoratives (ce n'est pas une vraie carte). */}
          <View style={[styles.rue, { top: '22%', left: 0, right: 0, height: 12, transform: [{ rotate: '-8deg' }] }]} />
          <View style={[styles.rue, { top: '64%', left: 0, right: 0, height: 9, transform: [{ rotate: '5deg' }] }]} />
          <View style={[styles.rue, { left: '30%', top: 0, bottom: 0, width: 10, transform: [{ rotate: '10deg' }] }]} />
          <View style={[styles.rue, { left: '68%', top: 0, bottom: 0, width: 14, transform: [{ rotate: '-6deg' }] }]} />
          <View style={[styles.parc, { top: '34%', left: '40%' }]} />
          {points.slice(1).map((p, i) => <Segment key={`s${i}`} a={points[i]} b={p} />)}
          {points.map((p, i) => (
            <View key={`p${i}`} style={[i === 0 ? styles.depart : i === dernier ? styles.arrivee : styles.point, { left: p.x - (i === 0 || i === dernier ? 15 : 7), top: p.y - (i === 0 || i === dernier ? 15 : 7) }]}>
              {i === dernier ? (
                <>
                  <View style={styles.onde}><Onde taille={44} couleur={BLEU} /></View>
                  <Icone nom="navigate" taille={16} couleur={Couleurs.blanc} />
                </>
              ) : i === 0 ? (
                <Icone nom="flag" taille={15} couleur={Couleurs.blanc} />
              ) : null}
            </View>
          ))}
          {points.length ? (
            <>
              <Etiquette p={points[0]} largeur={largeur} titre="Départ" heure={texteHorloge(trajet[0].date)} />
              <Etiquette p={points[dernier]} largeur={largeur} titre="Maintenant" heure={texteHorloge(trajet[dernier].date)} />
            </>
          ) : null}
        </View>
        <View style={styles.chiffres}>
          <View style={[styles.chiffre, { backgroundColor: alpha(BLEU, 0.1) }]}>
            <Texte variante="legende" couleur={BLEU} style={{ fontFamily: Polices.bold }}>Horaires</Texte>
            <Texte variante="corpsFort" centre>
              {texteHorloge(r.debut ?? maintenant)}
              {'\n'}→ {texteHorloge(r.fin ?? maintenant)}
            </Texte>
          </View>
          <View style={[styles.chiffre, { backgroundColor: alpha('#E0457B', 0.1) }]}>
            <Texte variante="legende" couleur="#C2325F" style={{ fontFamily: Polices.bold }}>Distance</Texte>
            <Texte variante="corpsFort">{texteDistance(r.distance)}</Texte>
          </View>
        </View>
      </CarteGrise>

      <CarteGrise>
        {[...trajet].reverse().map((p, i) => {
          const index = dernier - i;
          const avant = index > 0 ? distanceMetres(trajet[index - 1], p) : 0;
          return (
            <Pressable
              key={`${p.date}-${i}`}
              onPress={() => Linking.openURL(lienPlansPoint(p)).catch(() => {})}
              accessibilityRole="link"
              accessibilityLabel={`${texteHorloge(p.date)} : ${p.adresse ?? 'adresse inconnue'}. Ouvrir dans Plans`}
              style={({ pressed }) => [styles.etape, { opacity: pressed ? 0.6 : 1 }]}
            >
              <View style={styles.frise}>
                <View style={[styles.rond, { backgroundColor: i === 0 ? BLEU : Couleurs.blanc, borderColor: BLEU }]} />
                {index > 0 ? <View style={styles.pointilles} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: 10 }}>
                <Texte variante="corpsFort" numberOfLines={1}>{p.adresse ?? `${p.latitude.toFixed(4)}, ${p.longitude.toFixed(4)}`}</Texte>
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  {texteHorloge(p.date)}{index > 0 ? ` · ${texteDistance(avant)} depuis le lieu d'avant` : ' · départ'}
                </Texte>
              </View>
              <Icone nom="map" taille={18} couleur={Couleurs.violet} />
            </Pressable>
          );
        })}
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Touche un lieu pour le voir dans Plans. Tout est effacé après 24 h.
        </Texte>
      </CarteGrise>
    </>
  );
}

function Etiquette({ p, largeur, titre, heure }: { p: Point; largeur: number; titre: string; heure: string }) {
  // À côté du point (jamais sur la route) : à gauche s'il est à droite du plan, sinon à droite.
  const aGauche = p.x > largeur / 2;
  return (
    <View style={[styles.etiquette, { top: Math.max(4, Math.min(HAUTEUR - 48, p.y - 22)) }, aGauche ? { right: largeur - p.x + 24 } : { left: p.x + 24 }]}>
      <Texte variante="legende" style={{ fontFamily: Polices.extraBold }} allowFontScaling={false}>{titre}</Texte>
      <Texte variante="legende" couleur={Couleurs.texteSecondaire} allowFontScaling={false}>{heure}</Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  plan: { height: HAUTEUR, borderRadius: 22, backgroundColor: '#EEF1F5', overflow: 'hidden' },
  rue: { position: 'absolute', backgroundColor: Couleurs.blanc },
  parc: { position: 'absolute', width: 80, height: 46, borderRadius: 14, backgroundColor: '#D7ECCF' },
  point: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: Couleurs.blanc, borderWidth: 3, borderColor: BLEU },
  depart: { position: 'absolute', width: 30, height: 30, borderRadius: 15, backgroundColor: '#E0457B', borderWidth: 3, borderColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  arrivee: { position: 'absolute', width: 30, height: 30, borderRadius: 15, backgroundColor: BLEU, borderWidth: 3, borderColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  onde: { position: 'absolute', width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  etiquette: { position: 'absolute', backgroundColor: Couleurs.blanc, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, shadowColor: '#1B2440', shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  chiffres: { flexDirection: 'row', gap: 8 },
  chiffre: { flex: 1, borderRadius: 16, padding: 10, alignItems: 'center', gap: 2 },
  etape: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  frise: { width: 16, alignItems: 'center', alignSelf: 'stretch' },
  rond: { width: 14, height: 14, borderRadius: 7, borderWidth: 3, marginTop: 4 },
  pointilles: { flex: 1, width: 0, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: alpha(BLEU, 0.5), marginTop: 2 },
});
