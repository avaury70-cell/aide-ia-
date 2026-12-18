import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Tache } from '../../core/taches';
import { texteDuree } from '../../core/texte';
import { useProgression } from '../../etat/Progression';
import { Apparait, Decor, Flotte, Pulse, Tourne } from '../../ui/Anime';
import { teinteCarte } from '../../ui/CarteJeu';
import { Icone } from '../../ui/Elements';
import { MascotteVue } from '../../ui/Mascottes';
import { BarreProgression } from '../../ui/Pastille';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices, alpha } from '../../ui/theme';

/**
 * Les tâches de la maison avec Tic (refait le 17/12/2026) : une carte colorée par tâche avec un gros
 * bouton « J'ai fini ! » ; ensuite le sablier tourne jusqu'à ce que le parent vienne vérifier en personne.
 */
export function OngletTaches() {
  const prog = useProgression();
  const faites = prog.taches.filter((t) => t.etat !== 'aFaire').length;
  const total = prog.taches.length;
  return (
    <>
      <View style={styles.entete}>
        <Flotte amplitude={5}>
          <MascotteVue mascotte="tic" taille={84} />
        </Flotte>
        <View style={{ flex: 1, gap: 6 }}>
          <Texte variante="titre" accessibilityRole="header">
            Mes tâches
          </Texte>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Fais la tâche, puis appuie sur « J'ai fini ». Ton parent vient vérifier avec toi.
          </Texte>
          {total > 0 ? (
            <View style={{ gap: 4 }}>
              <BarreProgression valeur={faites / total} couleur={Couleurs.succes} libelle={`${faites} tâches faites sur ${total}`} />
              <Texte variante="legende" style={{ fontFamily: Polices.bold }}>
                {faites} sur {total} faite{faites > 1 ? 's' : ''}
              </Texte>
            </View>
          ) : null}
        </View>
      </View>
      {prog.taches.map((t, i) => (
        <Apparait key={t.id} delai={i * 70}>
          <CarteTache tache={t} rang={i} surFini={() => prog.terminerTache(t.id)} surAnnuler={() => prog.annulerTache(t.id)} />
        </Apparait>
      ))}
    </>
  );
}

function CarteTache({ tache, rang, surFini, surAnnuler }: { tache: Tache; rang: number; surFini: () => void; surAnnuler: () => void }) {
  // Sans « temps à gagner » (choix du parent), les tâches ne rapportent pas de minutes.
  const gagne = useProgression().reglages.tempsAGagner;
  if (tache.etat === 'aValider') {
    return (
      <View style={[styles.carte, styles.attente, { flexDirection: 'column', alignItems: 'stretch', gap: 10 }]}>
        <View style={styles.ligne} accessible accessibilityLabel={`${tache.titre} : ton parent va vérifier avec toi.`}>
          <View style={[styles.bulle, { backgroundColor: Couleurs.blanc }]}>
            <Texte allowFontScaling={false} style={styles.emoji}>{tache.emoji}</Texte>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Texte variante="corpsFort">{tache.titre}</Texte>
            <Texte variante="legende" couleur={Couleurs.violetPresse} style={{ fontFamily: Polices.bold }}>
              Ton parent va vérifier avec toi
            </Texte>
          </View>
          <Tourne duree={3000}>
            <Decor nom="sablier" taille={40} />
          </Tourne>
        </View>
        {/* L'enfant peut se raviser tant que le parent n'a pas vérifié (18/12/2026). */}
        <Pressable
          onPress={surAnnuler}
          accessibilityRole="button"
          accessibilityLabel={`Annuler : ${tache.titre}, pas encore fini`}
          style={({ pressed }) => [styles.annuler, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Icone nom="arrow-undo" taille={18} couleur={Couleurs.violetPresse} />
          <Texte variante="corpsFort" couleur={Couleurs.violetPresse}>
            Oups, pas encore fini
          </Texte>
        </Pressable>
      </View>
    );
  }
  if (tache.etat === 'validee') {
    return (
      <View style={[styles.carte, styles.validee]} accessible accessibilityLabel={gagne ? `${tache.titre} : validée, ${texteDuree(tache.minutes)} gagnées.` : `${tache.titre} : validée.`}>
        <View style={[styles.bulle, { backgroundColor: Couleurs.blanc }]}>
          <Texte allowFontScaling={false} style={styles.emoji}>{tache.emoji}</Texte>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Texte variante="corpsFort">{tache.titre}</Texte>
          <Texte variante="legende" couleur={Couleurs.succes} style={{ fontFamily: Polices.extraBold }}>
            {gagne ? `Validée ! + ${texteDuree(tache.minutes)}` : 'Validée ! Bravo !'}
          </Texte>
        </View>
        <Pulse echelle={1.12} duree={1000}>
          <Decor nom="coche" taille={40} />
        </Pulse>
      </View>
    );
  }
  const teinte = teinteCarte(rang);
  return (
    <LinearGradient colors={teinte} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.carte, styles.aFaire]}>
      <View pointerEvents="none" style={[styles.rond, { width: 110, height: 110, right: -30, top: -40 }]} />
      <View style={styles.ligne}>
        <Flotte amplitude={4} duree={1500} delai={rang * 200}>
          <View style={styles.bulle}>
            <Texte allowFontScaling={false} style={styles.emoji}>{tache.emoji}</Texte>
          </View>
        </Flotte>
        <View style={{ flex: 1, gap: 6 }}>
          <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }}>
            {tache.titre}
          </Texte>
          {gagne ? (
            <View style={styles.gain}>
              <Icone nom="time" taille={14} couleur={teinte[1]} />
              <Texte variante="legende" couleur={teinte[1]} style={{ fontFamily: Polices.extraBold }}>
                + {texteDuree(tache.minutes)}
              </Texte>
            </View>
          ) : null}
        </View>
      </View>
      <Pressable
        onPress={() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          surFini();
        }}
        accessibilityRole="button"
        accessibilityLabel={`J'ai fini : ${tache.titre}`}
        accessibilityHint={gagne ? `Ton parent vient vérifier, puis tu gagnes ${texteDuree(tache.minutes)}` : 'Ton parent vient vérifier'}
        style={({ pressed }) => [styles.bouton, { transform: [{ scale: pressed ? 0.96 : 1 }] }]}
      >
        <Icone nom="checkmark-circle" taille={24} couleur={teinte[1]} />
        <Texte variante="sousTitre" couleur={teinte[1]} style={{ fontFamily: Polices.extraBold }}>
          J'ai fini !
        </Texte>
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  annuler: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: 999, backgroundColor: Couleurs.blanc },
  entete: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  carte: { borderRadius: 26, padding: 14, overflow: 'hidden' },
  aFaire: { gap: 14, boxShadow: `0px 8px 18px ${alpha('#3B2C86', 0.18)}` },
  attente: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Couleurs.violetClair, borderWidth: 2, borderColor: Couleurs.bordure, borderStyle: 'dashed' },
  validee: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Couleurs.menthe },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rond: { position: 'absolute', borderRadius: 999, backgroundColor: alpha('#FFFFFF', 0.1) },
  bulle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: alpha('#FFFFFF', 0.92),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 32, lineHeight: 40 },
  gain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: Couleurs.blanc,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  bouton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 60,
    borderRadius: 30,
    backgroundColor: Couleurs.blanc,
  },
});
