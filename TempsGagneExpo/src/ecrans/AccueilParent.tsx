import { Alert } from 'react-native';
import { router } from 'expo-router';
import { useEtat } from '../etat/EtatApp';
import { Bouton } from '../ui/Bouton';
import { EnTete, LigneInfo } from '../ui/Elements';
import { Fond } from '../ui/Fond';
import { Carte } from '../ui/Pate';
import { Pastille } from '../ui/Pastille';
import { Texte } from '../ui/Texte';
import { Couleurs } from '../ui/theme';

/**
 * Espace parent sur l'iPhone du parent (provisoire).
 * Inscription complète, liaison avec l'iPhone de l'enfant (CloudKit) et suivi : étapes 3, 6 et 8.
 */
export function AccueilParent() {
  const etat = useEtat();
  return (
    <Fond parent>
      <EnTete mascotte="lumi" titre="Bienvenue !" texte="Pour commencer, configure l'iPhone de ton enfant." />
      <Carte>
        <Texte variante="sousTitre">Configurer l'iPhone de ton enfant</Texte>
        <LigneInfo icone="people">Vérifie que ton enfant fait partie de ton Partage familial (Réglages {'>'} ton nom {'>'} Famille).</LigneInfo>
        <LigneInfo icone="phone-portrait">Sur son iPhone, installe Temps Gagné et choisis « C'est le téléphone de mon enfant ».</LigneInfo>
        <LigneInfo icone="shield-checkmark">Laisse-toi guider : autorisation, code parent, choix des apps à mettre en pause.</LigneInfo>
      </Carte>
      <Carte couleur={Couleurs.soleil}>
        <Pastille texte="Bientôt" couleur={Couleurs.blanc} />
        <Texte>Ici, tu suivras le temps gagné, valideras les tâches et régleras les horaires de tes enfants.</Texte>
      </Carte>
      <Bouton titre="Voir la charte et la bande" variante="secondaire" onPress={() => router.push('/charte')} />
      <Bouton
        titre="Ce n'est pas mon iPhone"
        variante="secondaire"
        onPress={() =>
          Alert.alert('Revenir au choix de l’iPhone ?', undefined, [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Revenir au choix', style: 'destructive', onPress: () => etat.reinitialiser() },
          ])
        }
      />
    </Fond>
  );
}
