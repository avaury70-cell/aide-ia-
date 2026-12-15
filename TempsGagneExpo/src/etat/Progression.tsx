import { ReactNode, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Statistiques, STATS_VIDES, noterPartie } from '../core/badges';
import { Niveau, NIVEAU_INITIAL, apresReponse } from '../core/exercices';
import { HORAIRES_PAR_DEFAUT, Horaires, estNuit } from '../core/horaires';
import {
  BilanJour, arreterSession, bilanDuJour, cleJour, demarrerSession, gagner, resteMs,
} from '../core/minutes';
import { DernierePosition, doitEnregistrer, estPerimee } from '../core/position';
import { ReglageJeu, reglageDuJeu } from '../core/reglagesJeux';
import {
  Tache, ajouterTache, changerMinutesTache, refuserTache, remettreAZero, supprimerTache, tachesParDefaut, terminerTache, validerTache,
} from '../core/taches';
import { INFO_TRANCHE, TrancheAge } from '../core/trancheAge';
import * as ScreenTime from '../screentime';
import { useEtat } from './EtatApp';
import { demanderPermission, suivreDeplacements } from './localisation';
import { CLES_JEU, Stockage } from './stockage';

/** Réglages du parent pour le jeu. */
export type ReglagesJeu = {
  /** Plafond de minutes gagnables par jour ; null = celui de la tranche d'âge. */
  plafond: number | null;
  horaires: Horaires;
  positionActive: boolean;
  /** Réglage de chaque jeu (par identifiant d'activité) : actif, minutes par partie. */
  jeux: Record<string, ReglageJeu>;
  /** Difficulté imposée (1, 2 ou 3) ; null = automatique (elle s'adapte aux réponses). */
  difficulte: number | null;
  /** Bonnes réponses exigées sur 5 pour gagner le temps ; 0 = au prorata des bonnes réponses. */
  seuil: number;
};

const REGLAGES_INITIAUX: ReglagesJeu = {
  plafond: null,
  horaires: HORAIRES_PAR_DEFAUT,
  positionActive: false,
  jeux: {},
  difficulte: null,
  seuil: 0,
};

type TachesEnregistrees = { tranche: TrancheAge | null; jour: string; liste: Tache[] };

type Progression = {
  pret: boolean;
  maintenant: number;
  bilan: BilanJour;
  plafond: number;
  reglages: ReglagesJeu;
  nuit: boolean;
  taches: Tache[];
  stats: Statistiques;
  position: DernierePosition | null;

  /** Niveau de l'activité ; la difficulté est celle imposée par le parent s'il l'a choisie. */
  niveau(activite: string): Niveau;
  /** Réglage du parent pour un jeu (actif, minutes par partie). */
  reglageJeu(activite: string, cycle: number): ReglageJeu;
  dejaFaits(activite: string): string[];
  /** Après chaque réponse : la difficulté de l'activité s'adapte. */
  repondre(activite: string, exerciceId: string, juste: boolean): void;
  /** Fin d'une partie : ajoute les minutes (sans dépasser le plafond) et renvoie celles vraiment ajoutées. */
  finirPartie(minutes: number, bonnes: number): number;
  ouvrirTemps(): void;
  remettrePause(): void;
  terminerTache(id: string): void;
  validerTache(id: string): void;
  refuserTache(id: string): void;
  ajouterTache(titre: string, minutes: number, emoji: string): void;
  supprimerTache(id: string): void;
  changerMinutesTache(id: string, minutes: number): void;
  modifierReglages(f: (r: ReglagesJeu) => ReglagesJeu): void;
  activerPosition(active: boolean): Promise<boolean>;
};

const Contexte = createContext<Progression | null>(null);

export function useProgression(): Progression {
  const p = useContext(Contexte);
  if (!p) throw new Error('useProgression doit être utilisé dans <FournisseurProgression>');
  return p;
}

/** Données de jeu de l'iPhone de l'enfant : minutes du jour, tâches, badges, horaires, position. */
export function FournisseurProgression({ children }: { children: ReactNode }) {
  const etat = useEtat();
  const tranche = etat.profil?.tranche ?? null;
  const [pret, setPret] = useState(false);
  const [maintenant, setMaintenant] = useState(Date.now());
  const [bilan, setBilan] = useState<BilanJour>(bilanDuJour(null, Date.now()));
  const [reglages, setReglages] = useState<ReglagesJeu>(REGLAGES_INITIAUX);
  const [tachesEnr, setTachesEnr] = useState<TachesEnregistrees>({ tranche: null, jour: '', liste: [] });
  const [stats, setStats] = useState<Statistiques>(STATS_VIDES);
  const [niveaux, setNiveaux] = useState<Record<string, Niveau>>({});
  const [faits, setFaits] = useState<Record<string, string[]>>({});
  const [position, setPosition] = useState<DernierePosition | null>(null);

  const plafond = reglages.plafond ?? (tranche ? INFO_TRANCHE[tranche].plafondParDefautMinutes : 60);
  const nuit = estNuit(maintenant, reglages.horaires);

  const bilanRef = useRef(bilan);
  bilanRef.current = bilan;
  const positionRef = useRef(position);
  positionRef.current = position;
  const reglagesRef = useRef(reglages);
  reglagesRef.current = reglages;

  // Chargement.
  useEffect(() => {
    (async () => {
      const [b, r, t, s, n, f, p] = await Promise.all([
        Stockage.lireJeu<BilanJour | null>(CLES_JEU.bilan, null),
        Stockage.lireJeu<ReglagesJeu>(CLES_JEU.reglages, REGLAGES_INITIAUX),
        Stockage.lireJeu<TachesEnregistrees>(CLES_JEU.taches, { tranche: null, jour: '', liste: [] }),
        Stockage.lireJeu<Statistiques>(CLES_JEU.stats, STATS_VIDES),
        Stockage.lireJeu<Record<string, Niveau>>(CLES_JEU.niveaux, {}),
        Stockage.lireJeu<Record<string, string[]>>(CLES_JEU.dejaFaits, {}),
        Stockage.lirePosition(),
      ]);
      setBilan(bilanDuJour(b, Date.now()));
      setReglages({ ...REGLAGES_INITIAUX, ...r, horaires: { ...HORAIRES_PAR_DEFAUT, ...r.horaires }, jeux: { ...r.jeux } });
      setTachesEnr(t);
      setStats({ ...STATS_VIDES, ...s });
      setNiveaux(n);
      setFaits(f);
      if (p) {
        try {
          const pos = JSON.parse(p) as DernierePosition;
          if (estPerimee(pos, Date.now())) Stockage.ecrirePosition(null);
          else setPosition(pos);
        } catch {
          Stockage.ecrirePosition(null);
        }
      }
      setPret(true);
    })();
  }, []);

  // Après « Réinitialiser cet iPhone » (tout est effacé du stockage), on repart de zéro ici aussi.
  const reinitialise = etat.configuration.mode === null;
  useEffect(() => {
    if (!pret || !reinitialise) return;
    setBilan(bilanDuJour(null, Date.now()));
    setReglages(REGLAGES_INITIAUX);
    setTachesEnr({ tranche: null, jour: '', liste: [] });
    setStats(STATS_VIDES);
    setNiveaux({});
    setFaits({});
    setPosition(null);
  }, [pret, reinitialise]);

  const changerBilan = useCallback((b: BilanJour) => {
    setBilan(b);
    Stockage.ecrireJeu(CLES_JEU.bilan, b);
  }, []);

  const pauseVoulue = etat.configuration.pauseActive;

  // Horloge : toutes les 5 secondes, nouveau jour, fin de session, mode nuit, position trop ancienne.
  useEffect(() => {
    const tic = () => {
      const t = Date.now();
      setMaintenant(t);
      let b = bilanRef.current;
      if (b.jour !== cleJour(t)) {
        b = arreterSession(b, t);
        changerBilan(bilanDuJour(b, t));
        if (b.sessionDebut === null && pauseVoulue) ScreenTime.mettreEnPause();
        return;
      }
      if (b.sessionDebut !== null && (resteMs(b, t) <= 0 || estNuit(t, reglagesRef.current.horaires))) {
        changerBilan(arreterSession(b, t));
        if (pauseVoulue) ScreenTime.mettreEnPause();
        etat.noter('tempsTermine');
      }
      const p = positionRef.current;
      if (p && estPerimee(p, t)) {
        setPosition(null);
        Stockage.ecrirePosition(null);
      }
    };
    const id = setInterval(tic, 5000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pauseVoulue, changerBilan]);

  // Tâches du jour : remises à faire chaque jour, et adaptées à l'âge.
  const jour = cleJour(maintenant);
  useEffect(() => {
    if (!pret || !tranche) return;
    // Liste par défaut au premier lancement ou si l'âge change ; ensuite, c'est la liste du parent (même vide).
    if (tachesEnr.tranche !== tranche) {
      const t = { tranche, jour, liste: tachesParDefaut(tranche) };
      setTachesEnr(t);
      Stockage.ecrireJeu(CLES_JEU.taches, t);
    } else if (tachesEnr.jour !== jour) {
      const t = { tranche, jour, liste: remettreAZero(tachesEnr.liste) };
      setTachesEnr(t);
      Stockage.ecrireJeu(CLES_JEU.taches, t);
    }
  }, [pret, tranche, jour, tachesEnr]);

  const changerTaches = (liste: Tache[]) => {
    const t = { ...tachesEnr, liste };
    setTachesEnr(t);
    Stockage.ecrireJeu(CLES_JEU.taches, t);
  };

  // Position : suivie seulement si le parent l'a activée, et seulement en cas de déplacement.
  const enfantConfigure = etat.configuration.mode === 'enfant' && etat.configuration.configurationTerminee;
  useEffect(() => {
    if (!pret || !reglages.positionActive || !enfantConfigure) return;
    let arreter: () => void = () => {};
    let fini = false;
    suivreDeplacements((p) => {
      if (!doitEnregistrer(positionRef.current, p)) return;
      setPosition(p);
      Stockage.ecrirePosition(JSON.stringify(p));
    }).then((a) => {
      if (fini) a();
      else arreter = a;
    });
    return () => {
      fini = true;
      arreter();
    };
  }, [pret, reglages.positionActive, enfantConfigure]);

  const modifierReglages = useCallback((f: (r: ReglagesJeu) => ReglagesJeu) => {
    setReglages((r) => {
      const n = f(r);
      Stockage.ecrireJeu(CLES_JEU.reglages, n);
      return n;
    });
  }, []);

  const valeur: Progression = {
    pret,
    maintenant,
    bilan,
    plafond,
    reglages,
    nuit,
    taches: tachesEnr.liste,
    stats,
    position,

    niveau: (a) => {
      const n = niveaux[a] ?? NIVEAU_INITIAL;
      return reglages.difficulte === null ? n : { ...n, difficulte: reglages.difficulte };
    },
    reglageJeu: (a, cycle) => reglageDuJeu(reglages.jeux, a, cycle),
    dejaFaits: (a) => faits[a] ?? [],

    repondre(activite, exerciceId, juste) {
      setNiveaux((n) => {
        const nouveau = { ...n, [activite]: apresReponse(n[activite] ?? NIVEAU_INITIAL, juste) };
        Stockage.ecrireJeu(CLES_JEU.niveaux, nouveau);
        return nouveau;
      });
      setFaits((f) => {
        const liste = [...(f[activite] ?? []).filter((id) => id !== exerciceId), exerciceId].slice(-12);
        const nouveau = { ...f, [activite]: liste };
        Stockage.ecrireJeu(CLES_JEU.dejaFaits, nouveau);
        return nouveau;
      });
    },

    finirPartie(minutes, bonnes) {
      const t = Date.now();
      const r = gagner(bilanDuJour(bilanRef.current, t), minutes, plafond);
      changerBilan(r.bilan);
      const s = noterPartie(stats, bonnes, cleJour(t));
      setStats(s);
      Stockage.ecrireJeu(CLES_JEU.stats, s);
      etat.noter('partieTerminee');
      return r.ajoutees;
    },

    ouvrirTemps() {
      const t = Date.now();
      if (estNuit(t, reglages.horaires)) return;
      const b = demarrerSession(bilanDuJour(bilanRef.current, t), t);
      if (b.sessionDebut === null) return;
      changerBilan(b);
      ScreenTime.leverPause();
      etat.noter('tempsOuvert');
      setMaintenant(t);
    },

    remettrePause() {
      const t = Date.now();
      changerBilan(arreterSession(bilanRef.current, t));
      if (pauseVoulue) ScreenTime.mettreEnPause();
      setMaintenant(t);
    },

    terminerTache(id) {
      changerTaches(terminerTache(tachesEnr.liste, id));
      etat.noter('tacheTerminee');
    },

    validerTache(id) {
      const r = validerTache(tachesEnr.liste, id);
      changerTaches(r.taches);
      if (r.minutes > 0) {
        changerBilan(gagner(bilanDuJour(bilanRef.current, Date.now()), r.minutes, plafond).bilan);
        const s = { ...stats, tachesValidees: stats.tachesValidees + 1 };
        setStats(s);
        Stockage.ecrireJeu(CLES_JEU.stats, s);
        etat.noter('tacheValidee');
      }
    },

    refuserTache(id) {
      changerTaches(refuserTache(tachesEnr.liste, id));
    },

    ajouterTache(titre, minutes, emoji) {
      changerTaches(ajouterTache(tachesEnr.liste, titre, minutes, emoji, `perso-${Date.now()}`));
    },

    supprimerTache(id) {
      changerTaches(supprimerTache(tachesEnr.liste, id));
    },

    changerMinutesTache(id, minutes) {
      changerTaches(changerMinutesTache(tachesEnr.liste, id, minutes));
    },

    modifierReglages,

    async activerPosition(active) {
      if (active && !(await demanderPermission())) return false;
      modifierReglages((r) => ({ ...r, positionActive: active }));
      if (!active) {
        setPosition(null);
        Stockage.ecrirePosition(null);
      }
      etat.noter(active ? 'positionActivee' : 'positionDesactivee');
      return true;
    },
  };

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}
