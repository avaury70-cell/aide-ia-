import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { rendreGabarit } from '../core/gabarit';
import { nomMarmotteDuProfil } from '../core/profil';
import { INFO_TRANCHE } from '../core/trancheAge';
import { useEtat } from '../etat/EtatApp';
import { Bouton } from '../ui/Bouton';
import { useConfirmation } from '../ui/Confirmation';
import { MascotteVue } from '../ui/Mascottes';
import { BarreTemps, BoutonRond, CarteDefi, CarteVive, EnteteProfil, PageVive, TitreSection } from '../ui/PageVive';
import { CarteGrise, Carte } from '../ui/Pate';
import { Pastille } from '../ui/Pastille';
import { Texte } from '../ui/Texte';
import { Couleurs } from '../ui/theme';

/**
 * Accueil de l'enfant (provisoire) : en-tête violet avec son temps gagné, puis les défis du jour.
 * Le moteur des minutes arrive à l'étape 3, les vrais défis à l'étape 4, les 4 interfaces par âge à l'étape 5.
 */
export function AccueilEnfant() {
  const etat = useEtat();
  const profil = etat.profil;
  const tranche = profil?.tranche ?? 'ile';
  const nom = profil ? nomMarmotteDuProfil(profil) : 'Nino';
  const pause = etat.configuration.pauseActive;
  const plafond = INFO_TRANCHE[tranche].plafondParDefautMinutes;
  // Le moteur des minutes arrive à l'étape 3 : pour l'instant, rien n'est encore gagné.
  const minutesGagnees = 0;
  const [confirmation, demander] = useConfirmation();

  const bientot = (titre: string, texte: string) => demander({ titre, texte, confirmer: "D'accord", annuler: null, onConfirmer: () => {} });

  return (
    <PageVive
      tranche={tranche}
      entete={
        <>
          <EnteteProfil
            mascotte="marmotte"
            nomMarmotte={nom}
            titre={profil?.prenom ?? ''}
            sousTitre={rendreGabarit('Avec {marmotte}', nom)}
            droite={<BoutonRond icone="lock-closed" libelle="Espace parent" onPress={() => router.push('/espace-parent')} />}
          />
          <CarteVive>
            <Texte variante="corpsFort" couleur={Couleurs.blanc}>
              Temps gagné aujourd'hui
            </Texte>
            <BarreTemps minutes={minutesGagnees} plafond={plafond} />
            <Bouton
              titre="Gagner du temps"
              variante="blanc"
              onPress={() => bientot('Les défis arrivent bientôt', 'Tu pourras gagner des minutes en réussissant les défis ci-dessous.')}
            />
            <Texte variante="legende" couleur={Couleurs.blanc} centre>
              {pause ? 'Tes jeux et tes réseaux sont en pause.' : 'Ton parent a ouvert tes apps pour le moment.'}
            </Texte>
          </CarteVive>
        </>
      }
    >
      {etat.autorisation !== 'accordee' ? (
        <Carte couleur={Couleurs.peche}>
          <Texte variante="corpsFort">La pause ne fonctionne plus</Texte>
          <Texte>L'autorisation Temps d'écran a été retirée. Demande à ton parent.</Texte>
        </Carte>
      ) : null}

      <CarteGrise>
        <View style={styles.ligne} accessible>
          <View style={styles.bulle}>
            <MascotteVue mascotte="lenti" pose={pause ? 'dodo' : 'repos'} taille={48} anime={false} decorative />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Texte variante="corpsFort">{pause ? 'Tes apps font une pause' : 'Tes apps sont ouvertes'}</Texte>
            <Pastille
              texte={pause ? 'En pause' : 'Ouvertes'}
              couleur={pause ? Couleurs.peche : Couleurs.menthe}
              couleurTexte={pause ? Couleurs.encre : Couleurs.succes}
            />
          </View>
        </View>
      </CarteGrise>

      <TitreSection titre="Défis du jour" compteur="Bientôt" />
      <CarteDefi
        couleur={Couleurs.violet}
        mascotte="pixel"
        titre="Logique"
        texte="Des énigmes avec Pixel"
        minutes={15}
        onPress={() => bientot('Bientôt !', 'Les défis de logique arrivent très vite avec Pixel.')}
      />
      <CarteDefi
        couleur={Couleurs.bleuDefi}
        mascotte="lumi"
        titre="Lecture"
        texte="Lis et réponds aux questions"
        minutes={10}
        onPress={() => bientot('Bientôt !', 'Les défis de lecture arrivent très vite avec Lumi.')}
      />
      <CarteDefi
        couleur={Couleurs.vertDefi}
        mascotte="tic"
        titre="Tâche de la maison"
        texte="Ton parent vérifie avec toi"
        minutes={20}
        onPress={() => bientot('Bientôt !', 'Les tâches de la maison arrivent avec Tic. Ton parent viendra vérifier avec toi.')}
      />
      {confirmation}
    </PageVive>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bulle: { width: 64, height: 64, borderRadius: 32, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
});
