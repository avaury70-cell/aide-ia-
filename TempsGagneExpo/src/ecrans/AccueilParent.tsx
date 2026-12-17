import { router } from 'expo-router';
import { useEtat } from '../etat/EtatApp';
import { Bouton } from '../ui/Bouton';
import { useConfirmation } from '../ui/Confirmation';
import { BarreOnglets, BoutonRond, CarteVive, EnteteProfil, LigneReglage, PageVive, TitreSection } from '../ui/PageVive';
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
  const revenirAuChoix = () =>
    demander({
      titre: 'Revenir au choix parent / enfant ?',
      texte: "Rien n'est effacé. Tu pourras choisir à nouveau si cet iPhone est le tien ou celui de ton enfant.",
      confirmer: 'Revenir au choix',
      onConfirmer: () => etat.revenirAuChoix(),
    });
  const surIPhoneEnfant = (titre: string, texte: string) => demander({ titre, texte, confirmer: "D'accord", annuler: null, onConfirmer: () => {} });

  return (
    <PageVive
      entete={
        <>
          <EnteteProfil
            mascotte="lumi"
            titre="Bienvenue !"
            sousTitre="Espace parent"
            droite={<BoutonRond icone="arrow-back" libelle="Revenir au choix parent / enfant" onPress={revenirAuChoix} />}
          />
          {etat.profil && etat.configuration.configurationTerminee ? (
            <CarteVive>
              <Texte variante="sousTitre" couleur={Couleurs.blanc}>
                Cet iPhone est configuré pour {etat.profil.prenom}
              </Texte>
              <Texte couleur={Couleurs.blanc}>Temps d'écran, protections, tâches, position : tout se règle dans son espace parent.</Texte>
              <Bouton titre={`Espace parent de ${etat.profil.prenom}`} variante="blanc" onPress={() => router.push('/espace-parent')} />
              <Bouton titre={`Revenir à l'écran de ${etat.profil.prenom}`} variante="blanc" onPress={() => etat.choisirMode('enfant')} />
            </CarteVive>
          ) : (
            <CarteVive>
              <Texte variante="sousTitre" couleur={Couleurs.blanc}>
                Aucun enfant relié pour l'instant
              </Texte>
              <Texte couleur={Couleurs.blanc}>Commence par configurer l'iPhone de ton enfant : c'est l'affaire de 5 minutes.</Texte>
            </CarteVive>
          )}
        </>
      }
      pied={
        <BarreOnglets
          actif={0}
          onglets={[
            { icone: 'home', libelle: 'Accueil' },
            {
              icone: 'moon',
              libelle: 'Horaires',
              onPress: () => surIPhoneEnfant('Horaires et mode nuit', "Pour l'instant, règle le mode nuit dans l'espace parent de l'iPhone de ton enfant (cadenas, puis Réglages)."),
            },
            {
              icone: 'location',
              libelle: 'Position',
              onPress: () =>
                surIPhoneEnfant(
                  'Position de ton enfant',
                  "Pour l'instant, active-la et consulte-la dans l'espace parent de l'iPhone de ton enfant (cadenas, puis Position). La voir depuis ton iPhone viendra avec la liaison des deux iPhones.",
                ),
            },
            { icone: 'ellipsis-horizontal', libelle: 'Plus', onPress: () => router.push('/charte') },
          ]}
        />
      }
    >
      <TitreSection titre="Configurer l'iPhone de ton enfant" />
      <CarteGrise>
        <LigneReglage icone="people" titre="Partage familial" texte="Ton enfant doit en faire partie (Réglages > ton nom > Famille)." />
        <LigneReglage icone="phone-portrait" titre="Sur son iPhone" texte="Installe Temps Gagné et choisis « C'est le téléphone de mon enfant »." />
        <LigneReglage icone="shield-checkmark" titre="Laisse-toi guider" texte="Autorisation, code parent, choix des apps à mettre en pause." />
      </CarteGrise>

      <TitreSection titre="Déjà sur l'iPhone de ton enfant" />
      <CarteGrise>
        <LigneReglage icone="time" titre="Temps gagné" texte="Cadenas, puis Résumé : le temps gagné aujourd'hui et le journal." />
        <LigneReglage icone="checkbox" titre="Tâches à valider" texte="Tu vérifies en personne, puis tu valides avec ton code." />
        <LigneReglage icone="moon" titre="Mode nuit et position" texte="Cadenas, puis Réglages ou Position." />
      </CarteGrise>
      <TitreSection titre="Bientôt sur ton iPhone" compteur="Étape 6" />
      <CarteGrise>
        <LigneReglage icone="link" titre="Liaison des deux iPhones" texte="Tout suivre d'ici, sans prendre l'iPhone de ton enfant." />
      </CarteGrise>

      <Bouton titre="Voir la charte et la bande" variante="secondaire" onPress={() => router.push('/charte')} />
      <Bouton titre="Revenir au choix parent / enfant" variante="secondaire" onPress={revenirAuChoix} />
      {confirmation}
    </PageVive>
  );
}
