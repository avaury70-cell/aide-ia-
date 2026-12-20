import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { bilanSemaine } from '../../core/bilanSemaine';
import { comptesRendusGardes } from '../../core/compteRendu';
import { EvenementJournal } from '../../core/journal';
import { utiliseMs } from '../../core/minutes';
import { JOURS_SEMAINE } from '../../core/protection';
import { texteDuree } from '../../core/texte';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { Icone } from '../../ui/Elements';
import { TitreSection } from '../../ui/PageVive';
import { CibleVisite } from '../../ui/VisiteGuidee';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices, alpha } from '../../ui/theme';

/** Bilan de la semaine (18/12/2026) : ce que le parent doit retenir des 7 derniers jours, en un coup d'œil. */
export function BilanDeLaSemaine() {
  const etat = useEtat();
  const prog = useProgression();
  const journal: EvenementJournal[] = prog.distant ? prog.distant.journal : etat.journal;
  const b = bilanSemaine({
    historique: prog.historique,
    maintenant: prog.maintenant,
    aujourdhui: Math.round(utiliseMs(prog.bilan, prog.maintenant) / 60000),
    journal,
    comptesRendus: comptesRendusGardes(prog.stats),
    semaine: prog.limiteSemaine,
    weekend: prog.reglages.plafondWeekend,
  });
  const prenom = prog.enfant?.prenom ?? 'Ton enfant';
  const baisse = b.evolution !== null && b.evolution <= -5;
  const hausse = b.evolution !== null && b.evolution >= 5;
  const nomJour = (cle: string) => {
    const d = new Date(`${cle}T12:00:00`);
    return `${JOURS_SEMAINE.find((j) => j.numero === d.getDay())?.long ?? ''} ${d.getDate()}`;
  };
  const reussite = b.questions > 0 ? Math.round((b.bonnes / b.questions) * 100) : null;

  return (
    <CibleVisite id="bilan" style={{ gap: 16 }}>
      <TitreSection titre="Bilan de la semaine" compteur="7 jours" />
      <LinearGradient colors={['#4F7BFF', '#3A4FD6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.carte}>
        <View pointerEvents="none" style={styles.rond} />
        <View
          accessible
          accessibilityLabel={`${prenom} : ${texteDuree(b.minutes)} d'écran sur 7 jours, ${texteDuree(b.moyenne)} par jour en moyenne. ${b.phrase}`}
          style={{ gap: 4 }}
        >
          <Texte variante="legende" couleur={Couleurs.blanc}>
            Temps d'écran de {prenom}
          </Texte>
          <Texte variante="titre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }}>
            {texteDuree(b.minutes)}
          </Texte>
          <Texte variante="legende" couleur={Couleurs.blanc}>
            soit {texteDuree(b.moyenne)} par jour en moyenne
          </Texte>
        </View>
        <View style={styles.evolution}>
          <Icone nom={baisse ? 'trending-down' : hausse ? 'trending-up' : 'remove'} taille={18} couleur={baisse ? Couleurs.succes : hausse ? Couleurs.temps : Couleurs.encre} />
          <Texte variante="legende" style={{ flex: 1, fontFamily: Polices.bold }} couleur={baisse ? Couleurs.succes : hausse ? Couleurs.temps : Couleurs.encre}>
            {b.phrase}
          </Texte>
        </View>
        <View style={styles.grille}>
          <Chiffre icone="flag" valeur={`${b.joursAuMax} / 7`} texte="jours au maximum" />
          <Chiffre icone="lock-closed" valeur={String(b.blocages)} texte={b.blocages > 1 ? 'blocages' : 'blocage'} />
          <Chiffre icone="checkmark-done" valeur={String(b.tachesValidees)} texte={b.tachesValidees > 1 ? 'tâches validées' : 'tâche validée'} />
          <Chiffre icone="ribbon" valeur={reussite !== null ? `${reussite} %` : '—'} texte={b.parties > 0 ? `réussite, ${b.parties} partie${b.parties > 1 ? 's' : ''}` : 'pas de jeu'} />
        </View>
        {b.jourLePlus || b.donne > 0 || b.retire > 0 ? (
          <Texte variante="legende" couleur={Couleurs.blanc}>
            {b.jourLePlus ? `Jour le plus chargé : ${nomJour(b.jourLePlus.jour)} (${texteDuree(b.jourLePlus.minutes)}).` : ''}
            {b.donne > 0 ? ` Temps donné : + ${texteDuree(b.donne)}.` : ''}
            {b.retire > 0 ? ` Temps retiré : − ${texteDuree(b.retire)}.` : ''}
          </Texte>
        ) : null}
      </LinearGradient>
    </CibleVisite>
  );
}

function Chiffre({ icone, valeur, texte }: { icone: string; valeur: string; texte: string }) {
  return (
    <View style={styles.chiffre} accessible accessibilityLabel={`${valeur} ${texte}`}>
      <Icone nom={icone} taille={18} couleur="#3A4FD6" />
      <Texte variante="corpsFort" style={{ fontFamily: Polices.extraBold }}>
        {valeur}
      </Texte>
      <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
        {texte}
      </Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { borderRadius: 28, padding: 18, gap: 12, overflow: 'hidden' },
  rond: { position: 'absolute', width: 160, height: 160, borderRadius: 80, right: -50, top: -60, backgroundColor: alpha(Couleurs.blanc, 0.12) },
  evolution: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Couleurs.blanc, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chiffre: { flexGrow: 1, flexBasis: '45%', backgroundColor: Couleurs.blanc, borderRadius: 18, padding: 12, gap: 2 },
});
