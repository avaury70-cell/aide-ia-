import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Activite } from '../../core/exercices';
import { cleJour } from '../../core/minutes';
import { INFO_TRANCHE } from '../../core/trancheAge';
import { activitesDuCycle } from '../../contenu';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { Bouton } from '../../ui/Bouton';
import { MascotteVue } from '../../ui/Mascottes';
import { CarteDefi, TitreSection } from '../../ui/PageVive';
import { Carte, CarteGrise } from '../../ui/Pate';
import { Pastille } from '../../ui/Pastille';
import { Texte } from '../../ui/Texte';
import { Couleurs } from '../../ui/theme';

const COULEURS_DEFIS = [Couleurs.violet, Couleurs.bleuDefi, Couleurs.vertDefi];

/** Accueil : les 3 défis du jour (ils changent chaque jour), l'état de la pause et des tâches. */
export function OngletAccueil({ jouer, allerAuxTaches }: { jouer: (a: Activite) => void; allerAuxTaches: () => void }) {
  const etat = useEtat();
  const prog = useProgression();
  const cycle = INFO_TRANCHE[etat.profil?.tranche ?? 'ile'].cycle;
  // Seulement les jeux laissés actifs par le parent.
  const activites = activitesDuCycle(cycle).filter((a) => prog.reglageJeu(a.id, a.cycle).actif);
  // Défis du jour : on décale la liste d'un cran chaque jour.
  const nombreJour = Number(cleJour(prog.maintenant).replace(/-/g, ''));
  const jour = Number.isFinite(nombreJour) ? nombreJour : 0;
  const defis = activites.length > 0 ? activites.map((_, i) => activites[(i + jour) % activites.length]).slice(0, 3) : [];
  const aFaire = prog.taches.filter((t) => t.etat === 'aFaire').length;
  const aValider = prog.taches.filter((t) => t.etat === 'aValider').length;

  return (
    <>
      {etat.autorisation !== 'accordee' ? (
        <Carte couleur={Couleurs.peche}>
          <Texte variante="corpsFort">La pause ne fonctionne plus</Texte>
          <Texte>L'autorisation Temps d'écran a été retirée. Demande à ton parent.</Texte>
        </Carte>
      ) : null}

      {prog.nuit ? (
        <CarteGrise>
          <View style={styles.ligne}>
            <MascotteVue mascotte="lenti" pose="dodo" taille={64} anime={false} decorative />
            <View style={{ flex: 1, gap: 4 }}>
              <Texte variante="corpsFort">Bonne nuit !</Texte>
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                Les défis reviennent demain matin. Ton parent peut changer les heures : cadenas, puis Réglages.
              </Texte>
            </View>
          </View>
          <Bouton titre="Parent : changer le mode nuit" variante="secondaire" onPress={() => router.push('/espace-parent?onglet=reglages')} />
        </CarteGrise>
      ) : (
        <>
          <TitreSection titre="Défis du jour" />
          {defis.map((a, i) => (
            <CarteDefi
              key={a.id}
              couleur={COULEURS_DEFIS[i % COULEURS_DEFIS.length]}
              mascotte={a.mascotte}
              titre={a.titre}
              texte={a.texte}
              minutes={prog.reglageJeu(a.id, a.cycle).minutes}
              onPress={() => jouer(a)}
            />
          ))}
        </>
      )}

      <TitreSection titre="Mes tâches" />
      <CarteGrise>
        <View style={styles.ligne}>
          <MascotteVue mascotte="tic" taille={56} anime={false} decorative />
          <View style={{ flex: 1, gap: 6 }}>
            <Texte variante="corpsFort">
              {aFaire > 0 ? `${aFaire} tâche${aFaire > 1 ? 's' : ''} à faire` : 'Toutes tes tâches sont faites !'}
            </Texte>
            {aValider > 0 ? <Pastille texte={`${aValider} à vérifier par ton parent`} /> : null}
          </View>
        </View>
        <Bouton titre="Voir mes tâches" variante="secondaire" onPress={allerAuxTaches} />
      </CarteGrise>
    </>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
