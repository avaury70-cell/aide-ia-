import { StyleSheet, View } from 'react-native';
import { Tache } from '../../core/taches';
import { texteDuree } from '../../core/texte';
import { useProgression } from '../../etat/Progression';
import { Bouton } from '../../ui/Bouton';
import { MascotteVue } from '../../ui/Mascottes';
import { CarteGrise } from '../../ui/Pate';
import { Pastille, Validation } from '../../ui/Pastille';
import { Texte } from '../../ui/Texte';
import { Couleurs } from '../../ui/theme';

/** Les tâches de la maison avec Tic : l'enfant dit « J'ai fini », le parent vient vérifier en personne. */
export function OngletTaches() {
  const prog = useProgression();
  return (
    <>
      <View style={styles.entete}>
        <MascotteVue mascotte="tic" taille={84} />
        <View style={{ flex: 1, gap: 4 }}>
          <Texte variante="titre" accessibilityRole="header">
            Mes tâches
          </Texte>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Quand tu as fini, appuie sur « J'ai fini ». Ton parent vient vérifier avec toi, puis il valide.
          </Texte>
        </View>
      </View>
      {prog.taches.map((t) => (
        <LigneTache key={t.id} tache={t} surFini={() => prog.terminerTache(t.id)} />
      ))}
    </>
  );
}

function LigneTache({ tache, surFini }: { tache: Tache; surFini: () => void }) {
  return (
    <CarteGrise>
      <View style={styles.ligne} accessible accessibilityLabel={`${tache.titre}, ${texteDuree(tache.minutes)} à gagner`}>
        <View style={styles.bulle}>
          <Texte allowFontScaling={false} style={{ fontSize: 30, lineHeight: 38 }}>{tache.emoji}</Texte>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Texte variante="corpsFort">{tache.titre}</Texte>
          <Pastille texte={`+ ${texteDuree(tache.minutes)}`} couleur={Couleurs.soleil} />
        </View>
      </View>
      {tache.etat === 'aFaire' ? <Bouton titre="J'ai fini !" variante="orange" onPress={surFini} /> : null}
      {tache.etat === 'aValider' ? <Pastille texte="⏳ Ton parent va vérifier" couleur={Couleurs.violetClair} /> : null}
      {tache.etat === 'validee' ? <Validation texte="Validée, bravo !" /> : null}
    </CarteGrise>
  );
}

const styles = StyleSheet.create({
  entete: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bulle: { width: 56, height: 56, borderRadius: 18, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
});
