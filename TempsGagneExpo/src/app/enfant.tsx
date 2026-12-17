import { router, useLocalSearchParams } from 'expo-router';
import { PanneauParent } from '../ecrans/EspaceParentEnfant';
import { useFamille } from '../etat/synchro/Famille';
import { FournisseurProgressionDistante } from '../etat/synchro/ProgressionDistante';
import { Bouton } from '../ui/Bouton';
import { Fond } from '../ui/Fond';
import { Texte } from '../ui/Texte';

/** Sur l'iPhone du parent : la fiche d'un enfant de la famille (« /enfant?id=… »). */
export default function FicheEnfant() {
  const famille = useFamille();
  const { id } = useLocalSearchParams();
  const enfant = famille.enfants.find((e) => e.id === id);
  if (!enfant) {
    return (
      <Fond parent>
        <Texte variante="titre">Enfant introuvable</Texte>
        <Texte>Il a peut-être été retiré de la famille.</Texte>
        <Bouton titre="Fermer" onPress={() => router.back()} />
      </Fond>
    );
  }
  return (
    <FournisseurProgressionDistante enfant={enfant}>
      <PanneauParent
        fermer={() => router.back()}
        retirerEnfant={async () => {
          await famille.retirerEnfant(enfant.id);
          router.back();
        }}
      />
    </FournisseurProgressionDistante>
  );
}
