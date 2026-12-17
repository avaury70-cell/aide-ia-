import { Activite } from '../../core/exercices';
import { cleJour } from '../../core/minutes';
import { INFO_TRANCHE } from '../../core/trancheAge';
import { CarteBlocage } from './commun';
import { activitesDuCycle } from '../../contenu';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { texteDuree } from '../../core/texte';
import { Apparait } from '../../ui/Anime';
import { CarteJeu, teinteCarte } from '../../ui/CarteJeu';
import { TitreSection } from '../../ui/PageVive';
import { Carte } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs } from '../../ui/theme';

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

      {prog.blocage ? (
        <CarteBlocage />
      ) : (
        <>
          <TitreSection titre="Défis du jour" />
          {defis.map((a, i) => {
            const minutes = prog.reglageJeu(a.id, a.cycle).minutes;
            return (
              <Apparait key={a.id} delai={i * 90}>
                <CarteJeu
                  teinte={teinteCarte(i)}
                  mascotte={a.mascotte}
                  emoji={a.emoji}
                  titre={a.titre}
                  texte={a.texte}
                  bouton={prog.reglages.tempsAGagner ? `+ ${texteDuree(minutes)}` : 'Jouer'}
                  libelle={prog.reglages.tempsAGagner ? `${a.titre}. ${a.texte}. Gagner jusqu'à ${texteDuree(minutes)}` : `${a.titre}. ${a.texte}.`}
                  onPress={() => jouer(a)}
                />
              </Apparait>
            );
          })}
        </>
      )}

      <TitreSection titre="Mes tâches" />
      <CarteJeu
        teinte={teinteCarte(3)}
        mascotte="tic"
        emoji="🧹"
        titre={aFaire > 0 ? `${aFaire} tâche${aFaire > 1 ? 's' : ''} à faire` : 'Tout est fait, bravo !'}
        texte={aValider > 0 ? `${aValider} à vérifier par ton parent` : prog.reglages.tempsAGagner ? 'Aide à la maison et gagne du temps' : 'Aide à la maison'}
        bouton="Voir"
        iconeBouton="checkbox"
        onPress={allerAuxTaches}
      />
    </>
  );
}
