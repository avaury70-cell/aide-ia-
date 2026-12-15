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
import { Carte } from '../ui/Pate';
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

  return (
    <Fond parent>
      <Texte variante="titre" accessibilityRole="header">
        Espace parent
      </Texte>

      <Carte>
        <Texte variante="sousTitre">Enfant</Texte>
        <Info libelle="Prénom" valeur={profil?.prenom ?? '—'} />
        <Info libelle="Âge" valeur={profil ? `${profil.age} ans` : '—'} />
        <Info libelle="Interface" valeur={profil ? INFO_TRANCHE[profil.tranche].nomInterface : '—'} />
        <Info libelle="Mascotte" valeur={profil ? nomMarmotteDuProfil(profil) : '—'} />
        <Bouton titre="Changer le nom de la mascotte" variante="secondaire" onPress={() => setFenetre('nom')} />
      </Carte>

      <Carte>
        <Texte variante="sousTitre">Pause</Texte>
        <View style={styles.interrupteur}>
          <Texte variante="corpsFort" style={{ flex: 1 }}>
            Apps en pause
          </Texte>
          <Switch
            value={etat.configuration.pauseActive}
            onValueChange={etat.activerPause}
            trackColor={{ true: Couleurs.violet }}
            accessibilityLabel="Apps en pause"
          />
        </View>
        <Info libelle="Apps choisies" valeur={texteSelection(etat.selection)} />
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Suspendre la pause ouvre toutes les apps jusqu'à ce que tu la remettes.
        </Texte>
        <Bouton titre="Modifier les apps en pause" variante="secondaire" onPress={() => setFenetre('apps')} />
      </Carte>

      <Carte>
        <Texte variante="sousTitre">Protections</Texte>
        <Info libelle="Autorisation Temps d'écran" valeur={etat.autorisation === 'accordee' ? 'Accordée' : 'Retirée'} />
        {!etat.screenTimeDisponible ? (
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Mode démo (Expo Go) : la pause est simulée.
          </Texte>
        ) : null}
      </Carte>

      <Carte>
        <Texte variante="sousTitre">Journal</Texte>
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
      </Carte>

      <Bouton titre="Réinitialiser cet iPhone" variante="secondaire" onPress={reinitialiser} />
      {confirmation}
      <Bouton titre="Fermer" onPress={() => router.back()} />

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
    </Fond>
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
  interrupteur: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  info: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
});
