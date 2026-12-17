import { Pressable, StyleSheet, View } from 'react-native';
import { niveauExpertDe } from '../../core/badges';
import { Activite } from '../../core/exercices';
import { NIVEAUX_EXPERT, estActiviteExpert } from '../../core/mathsExpert';
import { texteDuree } from '../../core/texte';
import { INFO_TRANCHE } from '../../core/trancheAge';
import { CarteBlocage } from './commun';
import { activitesDuCycle } from '../../contenu';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { MascotteVue } from '../../ui/Mascottes';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices, alpha } from '../../ui/theme';

/** L'île aux jeux : un chemin d'étapes, une étape par jeu ; la prochaine étape est mise en avant. */
export function OngletIle({ jouer }: { jouer: (a: Activite) => void }) {
  const etat = useEtat();
  const prog = useProgression();
  const cycle = INFO_TRANCHE[etat.profil?.tranche ?? 'ile'].cycle;
  // Seulement les jeux laissés actifs par le parent.
  const activites = activitesDuCycle(cycle).filter((a) => prog.reglageJeu(a.id, a.cycle).actif);
  // Prochaine étape : le jeu le moins joué récemment.
  const prochaine = [...activites].sort((a, b) => prog.dejaFaits(a.id).length - prog.dejaFaits(b.id).length)[0];

  return (
    <>
      <Texte variante="titre" accessibilityRole="header">
        L'île aux jeux
      </Texte>
      <CarteBlocage compacte />
      {activites.length === 0 ? (
        <CarteGrise>
          <Texte variante="corpsFort">Aucun jeu pour l'instant.</Texte>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>Ton parent peut en activer : cadenas, puis Réglages, puis Jeux.</Texte>
        </CarteGrise>
      ) : null}
      <View style={styles.mer}>
        <Texte style={[styles.deco, { top: 10, left: 14 }]} allowFontScaling={false}>⛵</Texte>
        <Texte style={[styles.deco, { bottom: 12, right: 16 }]} allowFontScaling={false}>🐚</Texte>
        <View style={styles.ile}>
          <Texte style={[styles.deco, { top: -6, right: 10 }]} allowFontScaling={false}>🌴</Texte>
          <View style={styles.chemin} />
          {activites.map((a, i) => (
            <Etape key={a.id} activite={a} aGauche={i % 2 === 0} prochaine={a.id === prochaine?.id} desactive={!!prog.blocage} onPress={() => jouer(a)} />
          ))}
        </View>
      </View>

      {activites.map((a) => {
        const max = prog.reglageJeu(a.id, a.cycle).minutes;
        const niveau = prog.niveau(a.id).difficulte;
        const expert = estActiviteExpert(a.id);
        const medailles = expert ? niveauExpertDe(prog.stats, a.id) : 0;
        const detail = expert ? `${medailles} médaille${medailles > 1 ? 's' : ''} sur ${NIVEAUX_EXPERT}` : `niveau ${'★'.repeat(niveau)}${'☆'.repeat(3 - niveau)}`;
        return (
          <Pressable
            key={a.id}
            onPress={() => jouer(a)}
            disabled={!!prog.blocage}
            accessibilityRole="button"
            accessibilityLabel={`${a.titre}. ${a.texte}. Jusqu'à ${texteDuree(max)}. ${expert ? detail : `Niveau ${niveau} sur 3`}.`}
          >
            {({ pressed }) => (
              <CarteGrise style={{ opacity: pressed || !!prog.blocage ? 0.6 : 1 }}>
                <View style={styles.ligne}>
                  <View style={styles.pastille}>
                    <Texte allowFontScaling={false} style={{ fontSize: 30, lineHeight: 38 }}>{a.emoji}</Texte>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Texte variante="corpsFort">{a.titre}</Texte>
                    <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                      {a.matiere} · {detail}
                    </Texte>
                  </View>
                  <View style={styles.gain}>
                    <Texte variante="legende" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }}>
                      +{texteDuree(max)}
                    </Texte>
                  </View>
                </View>
              </CarteGrise>
            )}
          </Pressable>
        );
      })}
    </>
  );
}

function Etape({ activite, aGauche, prochaine, desactive, onPress }: { activite: Activite; aGauche: boolean; prochaine: boolean; desactive: boolean; onPress: () => void }) {
  return (
    <View style={[styles.etapeLigne, { justifyContent: aGauche ? 'flex-start' : 'flex-end' }]}>
      <Pressable
        onPress={onPress}
        disabled={desactive}
        accessibilityRole="button"
        accessibilityLabel={`${activite.titre}${prochaine ? ', prochaine étape' : ''}`}
        style={({ pressed }) => [styles.etape, { transform: [{ scale: pressed ? 0.95 : 1 }] }]}
      >
        <View style={[styles.rond, prochaine ? styles.rondProchain : null]}>
          <Texte allowFontScaling={false} style={{ fontSize: 34, lineHeight: 42 }}>{activite.emoji}</Texte>
        </View>
        <View style={styles.etiquette}>
          <Texte variante="legende" style={{ fontFamily: Polices.bold }} centre>
            {activite.titre}
          </Texte>
        </View>
        {prochaine ? (
          <View style={styles.prochaine}>
            <MascotteVue mascotte={activite.mascotte} taille={36} anime={false} decorative />
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  mer: { backgroundColor: Couleurs.mer, borderRadius: 32, padding: 18, overflow: 'hidden' },
  ile: { backgroundColor: Couleurs.sable, borderRadius: 120, paddingVertical: 28, paddingHorizontal: 22, gap: 6 },
  chemin: {
    position: 'absolute',
    top: 50,
    bottom: 50,
    left: '50%',
    width: 0,
    borderLeftWidth: 4,
    borderStyle: 'dashed',
    borderColor: alpha(Couleurs.encre, 0.25),
  },
  deco: { position: 'absolute', fontSize: 28, lineHeight: 34 },
  etapeLigne: { flexDirection: 'row' },
  etape: { alignItems: 'center', width: '50%', gap: 4 },
  rond: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Couleurs.blanc,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: Couleurs.blanc,
  },
  rondProchain: { borderColor: Couleurs.orange },
  etiquette: { backgroundColor: alpha(Couleurs.blanc, 0.85), borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  prochaine: { position: 'absolute', top: -10, right: 4 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pastille: { width: 56, height: 56, borderRadius: 18, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  // Petit texte blanc : fond « temps » (plus foncé que l'orange des gros boutons) pour rester lisible.
  gain: { backgroundColor: Couleurs.temps, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
