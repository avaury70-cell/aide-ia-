import { ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { contexteDurable } from '../../ui/contexteDurable';
import { AppState } from 'react-native';
import {
  Commande, EtatPartage, TAILLE_JOURNAL_PARTAGE, commandesAFaire, doitPrendreReglages, noterCommandesFaites, texteErreurServeur,
} from '../../core/synchro';
import { EvenementJournal } from '../../core/journal';
import { useEtat } from '../EtatApp';
import { Progression, completerReglages, useProgression } from '../Progression';
import { CLES_JEU, Stockage } from '../stockage';
import { liaisonConfiguree } from './config';
import { ErreurServeur, Serveur } from './serveur';

/** Liaison de l'iPhone de l'enfant avec la famille (enregistrée sur cet iPhone). */
export type LiaisonEnfant = {
  enfantId: string;
  familleId: string;
  /** Version des réglages du serveur que cet iPhone a déjà. */
  versionConnue: number;
  /** Réglages tels qu'ils étaient à la dernière synchronisation (pour savoir s'ils ont changé ici). */
  reglagesConnus: string;
  /** Commandes déjà faites (pour ne jamais en refaire une). */
  faites: number[];
};

type SynchroEnfant = {
  configuree: boolean;
  liaison: LiaisonEnfant | null;
  /** Dernière synchronisation réussie (horodatage), ou null. */
  derniereSynchro: number | null;
  erreur: string | null;
  /** Relie cet iPhone à la famille avec le code donné par le parent ; renvoie un message d'erreur ou null. */
  relier(code: string): Promise<string | null>;
  delier(): Promise<void>;
};

const Contexte = contexteDurable<SynchroEnfant | null>('synchroEnfant', null);

export function useSynchroEnfant(): SynchroEnfant {
  const s = useContext(Contexte);
  if (!s) throw new Error('useSynchroEnfant doit être utilisé dans <FournisseurSynchroEnfant>');
  return s;
}

const INTERVALLE_MS = 15000;

/** Photo de l'état de l'enfant envoyée au parent. */
function etatPartage(prog: Progression, pauseApps: boolean, demo: boolean, journal: EvenementJournal[]): EtatPartage | null {
  if (!prog.enfant) return null;
  return {
    prenom: prog.enfant.prenom,
    age: prog.enfant.age,
    tranche: prog.enfant.tranche,
    nomMarmotte: prog.enfant.nomMarmotte,
    bilan: prog.bilan,
    historique: prog.historique,
    taches: prog.taches,
    stats: prog.stats,
    journal: journal.slice(-TAILLE_JOURNAL_PARTAGE),
    position: prog.reglages.positionActive ? prog.position : null,
    trajet: prog.reglages.positionActive ? prog.trajet : [],
    pauseApps,
    demo,
    envoyeLe: Date.now(),
  };
}

/** Fait une commande du parent avec les gestes habituels (journal, alerte, plafond compris). */
function faire(prog: Progression, c: Commande) {
  const v = c.valeur;
  switch (c.genre) {
    case 'donner':
      return prog.donnerTemps(v.minutes ?? 0);
    case 'retirer':
      return prog.retirerTemps(v.minutes ?? 0);
    case 'arreter':
      return prog.arreterTemps();
    case 'validerTache':
      return prog.validerTache(v.id ?? '');
    case 'refuserTache':
      return prog.refuserTache(v.id ?? '');
    case 'ajouterTache':
      return prog.ajouterTache(v.titre ?? '', v.minutes ?? 5, v.emoji ?? '⭐');
    case 'supprimerTache':
      return prog.supprimerTache(v.id ?? '');
    case 'minutesTache':
      return prog.changerMinutesTache(v.id ?? '', v.minutes ?? 5);
  }
}

/** Sur l'iPhone de l'enfant : toutes les 15 s (app ouverte), échange avec le serveur de la famille. */
export function FournisseurSynchroEnfant({ children }: { children: ReactNode }) {
  const etat = useEtat();
  const prog = useProgression();
  const configuree = liaisonConfiguree();
  const [liaison, setLiaison] = useState<LiaisonEnfant | null>(null);
  const [derniereSynchro, setDerniereSynchro] = useState<number | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [file, setFile] = useState<Commande[]>([]);

  const progRef = useRef(prog);
  progRef.current = prog;
  const etatRef = useRef(etat);
  etatRef.current = etat;
  const liaisonRef = useRef(liaison);
  liaisonRef.current = liaison;
  const fileRef = useRef(file);
  fileRef.current = file;
  const occupe = useRef(false);

  const changerLiaison = useCallback((l: LiaisonEnfant | null) => {
    liaisonRef.current = l;
    setLiaison(l);
    Stockage.ecrireJeu(CLES_JEU.liaisonEnfant, l);
  }, []);

  useEffect(() => {
    Stockage.lireJeu<LiaisonEnfant | null>(CLES_JEU.liaisonEnfant, null).then((l) => {
      liaisonRef.current = l;
      setLiaison(l);
    });
  }, []);

  // « Tout effacer sur cet iPhone » : plus de profil, plus de liaison.
  const efface = etat.configuration.mode === null && !etat.profil;
  useEffect(() => {
    if (efface && liaisonRef.current) {
      liaisonRef.current = null;
      setLiaison(null);
    }
  }, [efface]);

  const actif = configuree && liaison !== null && etat.configuration.mode === 'enfant' && etat.configuration.configurationTerminee && prog.pret;

  const synchroniser = useCallback(async () => {
    const l = liaisonRef.current;
    const p = progRef.current;
    const e = etatRef.current;
    // Pas pendant qu'une commande se fait : l'état envoyé doit en tenir compte.
    if (!l || occupe.current || fileRef.current.length > 0) return;
    const photo = etatPartage(p, e.configuration.pauseActive, !e.screenTimeDisponible, e.journal);
    if (!photo) return;
    occupe.current = true;
    try {
      const reglages = JSON.stringify(p.reglages);
      const changes = reglages !== l.reglagesConnus;
      const r = await Serveur.synchroEnfant(photo, l.faites, changes ? p.reglages : null, l.versionConnue);
      let connus = reglages;
      if (doitPrendreReglages(r.version, l.versionConnue)) {
        const recus = completerReglages(r.reglages);
        connus = JSON.stringify(recus);
        // Nos réglages ont été gardés tels quels : rien à changer ici ; sinon ceux du parent remplacent les nôtres.
        if (connus !== reglages) progRef.current.recevoirReglages(recus);
      }
      const n = { ...l, versionConnue: r.version, reglagesConnus: connus };
      changerLiaison(n);
      const aFaire = commandesAFaire(r.commandes, n.faites);
      if (aFaire.length > 0) setFile(aFaire);
      setDerniereSynchro(Date.now());
      setErreur(null);
    } catch (x) {
      const message = x instanceof Error ? x.message : '';
      // Le parent a retiré cet enfant de la famille : la liaison est terminée.
      if (message.indexOf('pas_relie') >= 0) changerLiaison(null);
      setErreur(texteErreurServeur(message));
    } finally {
      occupe.current = false;
    }
  }, [changerLiaison]);

  // Les commandes se font une par une (chacune voit le résultat de la précédente), puis on synchronise.
  useEffect(() => {
    if (file.length === 0) return;
    const [c, ...reste] = file;
    const l = liaisonRef.current;
    if (l && l.faites.indexOf(c.id) < 0) {
      faire(progRef.current, c);
      changerLiaison({ ...l, faites: noterCommandesFaites(l.faites, [c.id]) });
    }
    setFile(reste);
    if (reste.length === 0) setTimeout(() => synchroniser(), 300);
  }, [file, changerLiaison, synchroniser]);

  useEffect(() => {
    if (!actif) return;
    synchroniser();
    const id = setInterval(synchroniser, INTERVALLE_MS);
    const abonnement = AppState.addEventListener('change', (s) => {
      if (s === 'active') synchroniser();
    });
    return () => {
      clearInterval(id);
      abonnement.remove();
    };
  }, [actif, synchroniser]);

  const valeur: SynchroEnfant = {
    configuree,
    liaison,
    derniereSynchro,
    erreur,
    async relier(code) {
      const p = progRef.current;
      const e = etatRef.current;
      const photo = etatPartage(p, e.configuration.pauseActive, !e.screenTimeDisponible, e.journal);
      if (!photo) return "Le profil de l'enfant n'est pas encore créé.";
      try {
        const r = await Serveur.rejoindreFamille(code, photo.prenom, photo.age, photo.tranche, photo, p.reglages);
        changerLiaison({ enfantId: r.enfant, familleId: r.famille, versionConnue: r.version, reglagesConnus: JSON.stringify(p.reglages), faites: [] });
        e.noter('telephoneRelie');
        setErreur(null);
        setDerniereSynchro(Date.now());
        return null;
      } catch (x) {
        return texteErreurServeur(x instanceof ErreurServeur || x instanceof Error ? x.message : '');
      }
    },
    async delier() {
      try {
        await Serveur.quitterFamille();
      } catch {
        // Hors ligne : le parent pourra retirer l'enfant de son côté.
      }
      changerLiaison(null);
      setDerniereSynchro(null);
    },
  };

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}
