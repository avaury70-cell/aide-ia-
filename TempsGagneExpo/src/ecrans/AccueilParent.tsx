import { router } from 'expo-router';
import { useEtat } from '../etat/EtatApp';
import { Bouton } from '../ui/Bouton';
import { useConfirmation } from '../ui/Confirmation';
import { BarreOnglets, CarteVive, EnteteProfil, LigneReglage, PageVive, TitreSection } from '../ui/PageVive';
import { CarteGrise } from '../ui/Pate';
import { Texte } from '../ui/Texte';
import { Couleurs } from '../ui/theme';

/**
 * Espace parent sur l'iPhone du parent (provisoire).
 * Inscription complète, liaison avec l'iPhone de l'enfant et suivi : étapes 3, 6 et 8.
 */
export function AccueilParent() {
  const etat = useEtat();
  const [confirmation, demander] = useConfirmation();
  const bientot = (titre: string) =>
    demander({ titre, texte: "Cette partie arrive à l'étape 6 (espace parent et synchronisation).", confirmer: "D'accord", annuler: null, onConfirmer: () => {} });

  return (
    <PageVive
      entete={
        <>
          <EnteteProfil mascotte="lumi" titre="Bienvenue !" sousTitre="Espace parent" />
          <CarteVive>
            <Texte variante="sousTitre" couleur={Couleurs.blanc}>
              Aucun enfant relié pour l'instant
            </Texte>
            <Texte couleur={Couleurs.blanc}>Commence par configurer l'iPhone de ton enfant : c'est l'affaire de 5 minutes.</Texte>
          </CarteVive>
        </>
      }
      pied={
        <BarreOnglets
          actif={0}
          onglets={[
            { icone: 'home', libelle: 'Accueil' },
            { icone: 'calendar', libelle: 'Horaires', onPress: () => bientot('Les horaires arrivent bientôt') },
            { icone: 'location', libelle: 'Position', onPress: () => bientot('La position arrive bientôt') },
            { icone: 'ellipsis-horizontal', libelle: 'Plus', onPress: () => router.push('/charte') },
          ]}
        />
      }
    >
      <TitreSection titre="Configurer l'iPhone de ton enfant" />
      <CarteGrise>
        <LigneReglage icone="people" titre="Partage familial" texte="Ton enfant doit en faire partie (Réglages > ton nom > Famille)." />
        <LigneReglage icone="phone-portrait" titre="Sur son iPhone" texte="Installe Temps Gagné et choisis « C'est le téléphone de mon enfant »." />
        <LigneReglage icone="shield-checkmark" titre="Laisse-toi guider" texte="Autorisation, code parent, choix des apps à mettre en pause." />
      </CarteGrise>

      <TitreSection titre="Bientôt ici" compteur="Étape 6" />
      <CarteGrise>
        <LigneReglage icone="time" titre="Temps gagné" texte="Le temps gagné par chaque enfant, jour par jour." />
        <LigneReglage icone="checkbox" titre="Tâches à valider" texte="Tu vérifies en personne, puis tu valides." />
        <LigneReglage icone="moon" titre="Horaires et mode nuit" texte="Les moments où tout reste en pause." />
      </CarteGrise>

      <Bouton titre="Voir la charte et la bande" variante="secondaire" onPress={() => router.push('/charte')} />
      <Bouton
        titre="Ce n'est pas mon iPhone"
        variante="secondaire"
        onPress={() =>
          demander({ titre: 'Revenir au choix de l’iPhone ?', confirmer: 'Revenir au choix', onConfirmer: () => etat.reinitialiser() })
        }
      />
      {confirmation}
    </PageVive>
  );
}
