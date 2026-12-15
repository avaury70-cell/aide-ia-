import { useState } from 'react';
import { Modal, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { LIBELLE_EVENEMENT } from '../core/journal';
import { nomMarmotteDuProfil } from '../core/profil';
import { texteSelection } from '../core/selection';
import { INFO_TRANCHE } from '../core/trancheAge';
import { useEtat } from '../etat/EtatApp';
import { Bouton } from '../ui/Bouton';
import { VerificationCode } from '../ui/ClavierCode';
import { useConfirmation } from '../ui/Confirmation';
import { Fond } from '../ui/Fond';
import { BarreTemps, BoutonRond, CarteVive, EnteteProfil, LigneReglage, PageVive, TitreSection } from '../ui/PageVive';
import { CarteGrise } from '../ui/Pate';
import { Texte } from '../ui/Texte';
import { Couleurs } from '../ui/theme';
import { EtapeChoixApps } from './configuration/ConfigurationEnfant';
import { NommerMascotte } from './NommerMascotte';

/** Espace parent sur l'iPhone de l'enfant, protégé par le code parent. */
export function EspaceParentEnfant() {
  const [deverrouille, setDeverrouille] = useState(false);
  if (!deverrouille) {
    return (
      <Fond parent>
        <VerificationCode surSucces={() => setDeverrouille(true)} />
        <Bouton titre="Fermer" variante="secondaire" onPress={() => router.back()} />
      </Fond>
    );
  }
  return <Reglages />;
}

function Reglages() {
  const etat = useEtat();
  const profil = etat.profil;
  const [fenetre, setFenetre] = useState<'apps' | 'nom' | null>(null);

  const [confirmation, demander] = useConfirmation();

  const reinitialiser = () =>
    demander({
      titre: 'Réinitialiser cet iPhone ?',
      texte: 'Les apps ne seront plus en pause. Il faudra tout reconfigurer.',
      confirmer: 'Réinitialiser',
      onConfirmer: async () => {
        await etat.reinitialiser();
        router.back();
      },
    });

  const pause = etat.configuration.pauseActive;
  const plafond = profil ? INFO_TRANCHE[profil.tranche].plafondParDefautMinutes : 60;

  return (
    <PageVive
      entete={
        <>
          <EnteteProfil
            mascotte="marmotte"
            nomMarmotte={profil ? nomMarmotteDuProfil(profil) : undefined}
            titre={profil?.prenom ?? 'Espace parent'}
            sousTitre={profil ? `Espace parent · ${profil.age} ans` : 'Espace parent'}
            droite={<BoutonRond icone="close" libelle="Fermer l'espace parent" onPress={() => router.back()} />}
          />
          <CarteVive>
            <Texte variante="corpsFort" couleur={Couleurs.blanc}>
              Temps gagné aujourd'hui
            </Texte>
            {/* Le moteur des minutes arrive à l'étape 3. */}
            <BarreTemps minutes={0} plafond={plafond} />
            <Bouton
              titre={pause ? 'Ouvrir les apps' : 'Remettre la pause'}
              variante="blanc"
              onPress={() => etat.activerPause(!pause)}
            />
            <Texte variante="legende" couleur={Couleurs.blanc} centre>
              {pause ? 'Les apps choisies sont en pause.' : "Toutes les apps sont ouvertes jusqu'à ce que tu remettes la pause."}
            </Texte>
          </CarteVive>
        </>
      }
    >
      <TitreSection titre="Enfant" />
      <CarteGrise>
        <Info libelle="Prénom" valeur={profil?.prenom ?? '—'} />
        <Info libelle="Âge" valeur={profil ? `${profil.age} ans` : '—'} />
        <Info libelle="Interface" valeur={profil ? INFO_TRANCHE[profil.tranche].nomInterface : '—'} />
        <LigneReglage
          icone="happy"
          titre="Mascotte"
          texte={profil ? nomMarmotteDuProfil(profil) : '—'}
          onPress={() => setFenetre('nom')}
        />
      </CarteGrise>

      <TitreSection titre="Pause" />
      <CarteGrise>
        <LigneReglage
          icone="pause-circle"
          titre="Apps en pause"
          droite={
            <Switch
              value={pause}
              onValueChange={etat.activerPause}
              trackColor={{ true: Couleurs.violet, false: Couleurs.bordure }}
              thumbColor={Couleurs.blanc}
              ios_backgroundColor={Couleurs.bordure}
              accessibilityLabel="Apps en pause"
            />
          }
        />
        <LigneReglage icone="apps" titre="Apps choisies" texte={texteSelection(etat.selection)} onPress={() => setFenetre('apps')} />
      </CarteGrise>

      <TitreSection titre="Protections" />
      <CarteGrise>
        <LigneReglage
          icone="shield-checkmark"
          titre="Autorisation Temps d'écran"
          texte={etat.autorisation === 'accordee' ? 'Accordée' : 'Retirée'}
        />
        {!etat.screenTimeDisponible ? (
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Mode démo (Expo Go) : la pause est simulée.
          </Texte>
        ) : null}
      </CarteGrise>

      <TitreSection titre="Journal" compteur={etat.journal.length > 0 ? String(etat.journal.length) : undefined} />
      <CarteGrise>
        {etat.journal.length === 0 ? <Texte couleur={Couleurs.texteSecondaire}>Rien pour le moment.</Texte> : null}
        {[...etat.journal]
          .reverse()
          .slice(0, 20)
          .map((e, i) => (
            <View key={`${e.date}-${i}`} accessible style={{ gap: 2 }}>
              <Texte>{LIBELLE_EVENEMENT[e.genre]}</Texte>
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                {new Date(e.date).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
              </Texte>
            </View>
          ))}
      </CarteGrise>

      <Bouton titre="Réinitialiser cet iPhone" variante="secondaire" onPress={reinitialiser} />
      <Bouton titre="Fermer" onPress={() => router.back()} />
      {confirmation}

      <Modal visible={fenetre !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setFenetre(null)}>
        {fenetre === 'apps' ? (
          <Fond parent>
            <EtapeChoixApps suivant={() => setFenetre(null)} titreBouton="Terminé" />
          </Fond>
        ) : fenetre === 'nom' ? (
          <Fond tranche={profil?.tranche === 'discussion' ? null : profil?.tranche} trancheBoutons={profil?.tranche ?? null}>
            <NommerMascotte surTermine={() => setFenetre(null)} />
          </Fond>
        ) : null}
      </Modal>
    </PageVive>
  );
}

function Info({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View style={styles.info} accessible accessibilityLabel={`${libelle} : ${valeur}`}>
      <Texte couleur={Couleurs.texteSecondaire}>{libelle}</Texte>
      <Texte variante="corpsFort" style={{ flexShrink: 1, textAlign: 'right' }}>
        {valeur}
      </Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  info: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
});
