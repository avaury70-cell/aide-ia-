import { StyleSheet, View } from 'react-native';
import { badges, lumiere } from '../../core/badges';
import { nomMarmotteDuProfil } from '../../core/profil';
import { INFO_TRANCHE } from '../../core/trancheAge';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { router } from 'expo-router';
import { Bouton } from '../../ui/Bouton';
import { Icone } from '../../ui/Elements';
import { MascotteVue } from '../../ui/Mascottes';
import { CarteGrise } from '../../ui/Pate';
import { TitreSection } from '../../ui/PageVive';
import { Texte } from '../../ui/Texte';
import { Couleurs, alpha } from '../../ui/theme';

/** Le profil avec Lumi : badges, progrès, et ce que voient les parents. */
export function OngletMoi() {
  const etat = useEtat();
  const prog = useProgression();
  const liste = badges(prog.stats);
  const obtenus = liste.filter((b) => b.obtenu).length;
  return (
    <>
      <View style={styles.centre}>
        <MascotteVue mascotte="lumi" lumiere={Math.max(0.15, lumiere(prog.stats))} taille={130} />
        <Texte variante="titre" centre accessibilityRole="header">
          {etat.profil?.prenom}
        </Texte>
        <Texte centre couleur={Couleurs.texteSecondaire}>
          {etat.profil ? `${etat.profil.age} ans · ${INFO_TRANCHE[etat.profil.tranche].nomInterface} · avec ${nomMarmotteDuProfil(etat.profil)}` : ''}
        </Texte>
      </View>

      {prog.reglages.positionActive ? (
        <CarteGrise>
          <View style={styles.ligne} accessible>
            <Icone nom="location" taille={26} couleur={Couleurs.violet} />
            <Texte variante="corpsFort" style={{ flex: 1 }}>
              Tes parents voient où tu es.
            </Texte>
          </View>
        </CarteGrise>
      ) : null}

      <TitreSection titre="Pour les parents" />
      <CarteGrise>
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Ces boutons demandent le code parent.
        </Texte>
        <Bouton titre="Espace parent" variante="secondaire" onPress={() => router.push('/espace-parent')} />
        <Bouton titre="Revenir au choix parent / enfant" variante="secondaire" onPress={() => router.push('/espace-parent?action=changer')} />
      </CarteGrise>

      <TitreSection titre="Mes badges" compteur={`${obtenus} / ${liste.length}`} />
      <View style={styles.grille}>
        {liste.map((b) => (
          <View
            key={b.id}
            style={[styles.badge, { backgroundColor: b.obtenu ? Couleurs.soleil : Couleurs.carteGrise }]}
            accessible
            accessibilityLabel={`${b.titre} : ${b.texte}. ${b.obtenu ? 'Obtenu' : 'Pas encore'}`}
          >
            <Texte allowFontScaling={false} style={{ fontSize: 34, lineHeight: 42, opacity: b.obtenu ? 1 : 0.35 }}>{b.emoji}</Texte>
            <Texte variante="corpsFort" centre>{b.titre}</Texte>
            <Texte variante="legende" centre couleur={Couleurs.texteSecondaire}>{b.texte}</Texte>
          </View>
        ))}
      </View>

      <TitreSection titre="Mes progrès" />
      <CarteGrise>
        <Ligne libelle="Parties jouées" valeur={prog.stats.partiesJouees} />
        <Ligne libelle="Bonnes réponses" valeur={prog.stats.bonnesReponses} />
        <Ligne libelle="Tâches validées" valeur={prog.stats.tachesValidees} />
        <Ligne libelle="Jours joués" valeur={prog.stats.joursJoues.length} />
      </CarteGrise>
    </>
  );
}

function Ligne({ libelle, valeur }: { libelle: string; valeur: number }) {
  return (
    <View style={styles.info} accessible accessibilityLabel={`${libelle} : ${valeur}`}>
      <Texte couleur={Couleurs.texteSecondaire}>{libelle}</Texte>
      <Texte variante="corpsFort">{valeur}</Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { alignItems: 'center', gap: 6 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  badge: { flexBasis: '46%', flexGrow: 1, borderRadius: 24, padding: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: alpha(Couleurs.encre, 0.05) },
  info: { flexDirection: 'row', justifyContent: 'space-between' },
});
