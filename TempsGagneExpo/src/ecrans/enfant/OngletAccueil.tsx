import { Activite } from '../../core/exercices';
import { cleJour } from '../../core/minutes';
import { INFO_TRANCHE } from '../../core/trancheAge';
import { CarteBlocage } from './commun';
import { activitesDuCycle } from '../../contenu';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { texteDuree } from '../../core/texte';
import { texteHeure } from '../../core/horaires';
import { CarteJeu, teinteCarte } from '../../ui/CarteJeu';
import { LigneReglage, TitreSection } from '../../ui/PageVive';
import { Carte, CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs } from '../../ui/theme';

/**
 * Accueil de l'enfant (17/12/2026 : « les jeux passent en second ») : d'abord les règles du jour fixées par le parent
 * (temps maximum, pause des yeux, nuit, école), puis les tâches, et en dernier une seule petite carte « Apprendre en jouant ».
 */
export function OngletAccueil({
  jouer,
  allerAuxTaches,
  allerAuxJeux,
}: {
  jouer: (a: Activite) => void;
  allerAuxTaches: () => void;
  allerAuxJeux: () => void;
}) {
  const etat = useEtat();
  const prog = useProgression();
  const r = prog.reglages;
  const cycle = INFO_TRANCHE[etat.profil?.tranche ?? 'ile'].cycle;
  // Seulement les jeux laissés actifs par le parent.
  const activites = activitesDuCycle(cycle).filter((a) => prog.reglageJeu(a.id, a.cycle).actif);
  // Jeu du jour : on décale la liste d'un cran chaque jour.
  const nombreJour = Number(cleJour(prog.maintenant).replace(/-/g, ''));
  const jour = Number.isFinite(nombreJour) ? nombreJour : 0;
  const jeuDuJour = activites.length > 0 ? activites[jour % activites.length] : null;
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

      {prog.blocage ? <CarteBlocage /> : null}

      <TitreSection titre="Mes règles du jour" />
      <CarteGrise>
        <LigneReglage icone="gift" titre={`${texteDuree(prog.base)} d'écran offertes`} texte="Ton temps de base, chaque jour, sans rien faire" />
        {prog.base < prog.plafond ? (
          <LigneReglage
            icone="hourglass"
            titre={`${texteDuree(prog.plafond)} au maximum`}
            texte={r.tempsAGagner ? 'Le reste se gagne avec les jeux et les tâches' : 'Ton parent peut te donner du temps en plus'}
          />
        ) : null}
        {r.pause.active ? (
          <LigneReglage icone="eye" titre="Pause des yeux" texte={`${texteDuree(r.pause.duree)} de pause après ${texteDuree(r.pause.ecranMax)} d'écran`} />
        ) : null}
        {r.horaires.modeNuitActif ? (
          <LigneReglage icone="moon" titre="Mode nuit" texte={`De ${texteHeure(r.horaires.coucher)} à ${texteHeure(r.horaires.lever)}, tout dort`} />
        ) : null}
        {r.ecole.active ? (
          <LigneReglage icone="school" titre="Heures d'école" texte={`De ${texteHeure(r.ecole.debut)} à ${texteHeure(r.ecole.fin)}, les apps attendent`} />
        ) : null}
      </CarteGrise>

      <TitreSection titre="Mes tâches" />
      <CarteJeu
        teinte={teinteCarte(3)}
        mascotte="tic"
        emoji="🧹"
        titre={aFaire > 0 ? `${aFaire} tâche${aFaire > 1 ? 's' : ''} à faire` : 'Tout est fait, bravo !'}
        texte={aValider > 0 ? `${aValider} à vérifier par ton parent` : r.tempsAGagner ? 'Aide à la maison et gagne du temps' : 'Aide à la maison'}
        bouton="Voir"
        iconeBouton="checkbox"
        onPress={allerAuxTaches}
      />

      {jeuDuJour && !prog.blocage ? (
        <>
          <TitreSection titre="Apprendre en jouant" />
          <CarteGrise>
            <LigneReglage
              icone="school"
              titre={`${jeuDuJour.emoji} ${jeuDuJour.titre}`}
              texte={r.tempsAGagner ? `Jeu du jour · jusqu'à + ${texteDuree(prog.reglageJeu(jeuDuJour.id, jeuDuJour.cycle).minutes)}` : 'Jeu du jour'}
              onPress={() => jouer(jeuDuJour)}
            />
            <LigneReglage icone="boat" titre="Tous les jeux" texte="Sur l'île aux jeux" onPress={allerAuxJeux} />
          </CarteGrise>
        </>
      ) : null}
    </>
  );
}
