import { StyleSheet, View } from 'react-native';
import { badges, lumiere, niveauExpertDe } from '../../core/badges';
import { NIVEAUX_EXPERT } from '../../core/mathsExpert';
import { RANGS, medailleDuNiveau, rangDe } from '../../core/rangs';
import { activitesDuCycle } from '../../contenu';
import { MedailleVue } from '../../ui/Medaille';
import { BarreProgression } from '../../ui/Pastille';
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

      <MesMedailles />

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

/** Rangs par matière (Apprenti → Légende) et médailles de Maths Expert. */
function MesMedailles() {
  const etat = useEtat();
  const prog = useProgression();
  const cycle = INFO_TRANCHE[etat.profil?.tranche ?? 'ile'].cycle;
  const activites = activitesDuCycle(cycle);
  const matieres = activites.map((a) => a.matiere).filter((m, i, l) => l.indexOf(m) === i);
  const parMatiere = prog.stats.parMatiere ?? {};
  const idExpert = `c${cycle}-expert`;
  const meilleurExpert = niveauExpertDe(prog.stats, idExpert);
  const niveaux = [1, 2, 3, 4, 5].slice(0, NIVEAUX_EXPERT);
  return (
    <>
      <TitreSection titre="Mes médailles" />
      <CarteGrise>
        <Texte variante="corpsFort">🏆 Maths Expert</Texte>
        <View style={styles.rangeeMedailles}>
          {niveaux.map((n) => (
            <View key={n} style={{ alignItems: 'center', gap: 2 }}>
              <MedailleVue medaille={medailleDuNiveau(n)} taille={44} gagnee={n <= meilleurExpert} />
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>Niv. {n}</Texte>
            </View>
          ))}
        </View>
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          {meilleurExpert >= NIVEAUX_EXPERT
            ? 'Toutes les médailles ! Tu es une légende des maths.'
            : `Réussis le niveau ${meilleurExpert + 1} dans l'île aux jeux pour gagner la suivante.`}
        </Texte>
      </CarteGrise>
      {matieres.map((m) => {
        const bonnes = parMatiere[m] ?? 0;
        const r = rangDe(bonnes);
        return (
          <CarteGrise key={m}>
            <View
              style={styles.ligne}
              accessible
              accessibilityLabel={`${m} : ${r.rang ? r.rang.nom : 'pas encore de rang'}. ${bonnes} bonnes réponses.${r.prochain ? ` Encore ${r.restant} pour devenir ${r.prochain.nom}.` : ''}`}
            >
              <MedailleVue medaille={(r.rang ?? RANGS[0]).medaille} taille={52} gagnee={!!r.rang} />
              <View style={{ flex: 1, gap: 4 }}>
                <Texte variante="corpsFort">{m}</Texte>
                <Texte variante="legende" couleur={Couleurs.violet} style={{ fontWeight: '800' }}>
                  {r.rang ? `${r.rang.nom} · rang ${r.rang.niveau} sur ${RANGS.length}` : 'Pas encore de rang'}
                </Texte>
                <BarreProgression valeur={r.part} couleur={Couleurs.orange} />
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  {r.prochain ? `Encore ${r.restant} bonne${r.restant > 1 ? 's' : ''} réponse${r.restant > 1 ? 's' : ''} pour devenir ${r.prochain.nom} !` : 'Rang maximum : Légende !'}
                </Texte>
              </View>
            </View>
          </CarteGrise>
        );
      })}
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
  rangeeMedailles: { flexDirection: 'row', justifyContent: 'space-between' },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  badge: { flexBasis: '46%', flexGrow: 1, borderRadius: 24, padding: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: alpha(Couleurs.encre, 0.05) },
  info: { flexDirection: 'row', justifyContent: 'space-between' },
});
