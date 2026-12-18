import { ReactNode, useEffect, useState } from 'react';
import { STATS_VIDES, Statistiques } from '../../core/badges';
import { NIVEAU_INITIAL } from '../../core/exercices';
import { EvenementJournal } from '../../core/journal';
import { BilanJour, bilanDuJour } from '../../core/minutes';
import { DernierePosition, PointTrajet, estPerimee, trajetRecent } from '../../core/position';
import { Historique } from '../../core/protection';
import { reglageDuJeu } from '../../core/reglagesJeux';
import { Commande, GenreCommande, ValeurCommande, appliquerCommande } from '../../core/synchro';
import { Tache } from '../../core/taches';
import { TrancheAge, estTrancheValide } from '../../core/trancheAge';
import { TrancheDesMascottes } from '../../ui/Mascottes';
import { ContexteProgression, Progression, ReglagesJeu, calculerEcran, completerReglages } from '../Progression';
import { useFamille } from './Famille';
import { EnfantServeur } from './serveur';

/** Ce que l'iPhone de l'enfant a envoyé (tout peut manquer s'il n'a encore rien envoyé). */
type EtatRecu = {
  nomMarmotte?: string | null;
  bilan?: BilanJour;
  historique?: Historique;
  taches?: Tache[];
  stats?: Statistiques;
  journal?: EvenementJournal[];
  position?: DernierePosition | null;
  trajet?: PointTrajet[];
  pauseApps?: boolean;
  demo?: boolean;
};

/**
 * Sur l'iPhone du parent : l'enfant vu à distance, avec la même forme que sur son iPhone.
 * Les écrans du parent (temps d'écran, tâches, réglages) servent donc tels quels.
 * Chaque geste part en commande ou en réglages ; il est montré tout de suite, puis confirmé
 * quand l'iPhone de l'enfant donne des nouvelles.
 */
export function FournisseurProgressionDistante({ enfant, children }: { enfant: EnfantServeur; children: ReactNode }) {
  const famille = useFamille();
  const [maintenant, setMaintenant] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setMaintenant(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  const recu = enfant.etat as EtatRecu;
  const tranche: TrancheAge = estTrancheValide(enfant.tranche) ? (enfant.tranche as TrancheAge) : 'ile';
  const reglages = completerReglages(enfant.reglages as Partial<ReglagesJeu>);
  const enAttente: Commande[] = [...enfant.commandes, ...(famille.envois[enfant.id] ?? [])];

  // Temps et tâches : ce qu'a envoyé l'iPhone de l'enfant, plus les commandes qu'il n'a pas encore faites.
  let vue = { bilan: bilanDuJour(recu.bilan ?? null, maintenant), taches: recu.taches ?? [] };
  for (const c of enAttente) vue = appliquerCommande(vue, c, calculerEcran(reglages, vue.bilan, maintenant, tranche).plafond, maintenant);
  const calcul = calculerEcran(reglages, vue.bilan, maintenant, tranche);
  const position = reglages.positionActive && recu.position && !estPerimee(recu.position, maintenant) ? recu.position : null;
  const trajet = reglages.positionActive ? trajetRecent(recu.trajet ?? [], maintenant) : [];

  const changer = (r: ReglagesJeu) => famille.changerReglages(enfant.id, r);
  const commande = (genre: GenreCommande, valeur: ValeurCommande) => famille.envoyer(enfant.id, genre, valeur);

  const valeur: Progression = {
    pret: true,
    enfant: { prenom: enfant.prenom, age: enfant.age, tranche, nomMarmotte: recu.nomMarmotte ?? null },
    distant: {
      vuLe: enfant.vu_le || null,
      enAttente: enAttente.length,
      journal: recu.journal ?? [],
      pauseApps: recu.pauseApps ?? true,
      demo: recu.demo ?? true,
      erreur: famille.erreur,
    },
    maintenant,
    bilan: vue.bilan,
    plafond: calcul.plafond,
    reglages,
    limiteSemaine: calcul.limiteSemaine,
    base: calcul.base,
    nuit: calcul.nuit,
    blocage: calcul.blocage,
    finPrevue: calcul.finPrevue,
    historique: recu.historique ?? {},
    taches: vue.taches,
    stats: { ...STATS_VIDES, ...(recu.stats ?? {}) },
    position,
    trajet,

    niveau: () => NIVEAU_INITIAL,
    reglageJeu: (a, cycle) => reglageDuJeu(reglages.jeux, a, cycle),
    dejaFaits: () => [],
    // Jouer, ouvrir son temps, finir une tâche : seulement sur l'iPhone de l'enfant.
    repondre: () => {},
    finirPartie: () => 0,
    ouvrirTemps: () => {},
    remettrePause: () => {},
    terminerTache: () => {},
    annulerTache: () => {},

    validerTache: (id) => commande('validerTache', { id }),
    refuserTache: (id) => commande('refuserTache', { id }),
    ajouterTache: (titre, minutes, emoji) => commande('ajouterTache', { titre, minutes, emoji }),
    supprimerTache: (id) => commande('supprimerTache', { id }),
    changerMinutesTache: (id, minutes) => commande('minutesTache', { id, minutes }),
    modifierReglages: (f) => changer(f(reglages)),
    bloquerEcran: (jusqua) => changer({ ...reglages, bloqueJusqua: jusqua }),
    debloquerEcran: () => changer({ ...reglages, bloqueJusqua: null }),
    donnerTemps: (minutes) => commande('donner', { minutes }),
    retirerTemps: (minutes) => commande('retirer', { minutes }),
    arreterTemps: () => commande('arreter', {}),
    recevoirReglages: () => {},
    async activerPosition(active) {
      // L'iPhone de l'enfant demandera l'accès à la position à la prochaine ouverture de l'app.
      changer({ ...reglages, positionActive: active });
      return true;
    },
  };

  // Mascottes à l'âge de cet enfant (et non de l'iPhone du parent).
  return (
    <TrancheDesMascottes.Provider value={tranche}>
      <ContexteProgression.Provider value={valeur}>{children}</ContexteProgression.Provider>
    </TrancheDesMascottes.Provider>
  );
}
