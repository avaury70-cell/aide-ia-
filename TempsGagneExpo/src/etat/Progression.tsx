import { ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { contexteDurable } from '../ui/contexteDurable';
import { InfosPartie, Statistiques, STATS_VIDES, noterPartie } from '../core/badges';
import { Niveau, NIVEAU_INITIAL, apresReponse } from '../core/exercices';
import { HORAIRES_PAR_DEFAUT, Horaires, estNuit } from '../core/horaires';
import { EvenementJournal } from '../core/journal';
import {
  BilanJour, arreterSession, bilanDuJour, cleJour, crediterTempsFixe, maximumDuJour, demarrerSession, gagner, resteMs, retirer, utiliseMs,
} from '../core/minutes';
import { nomMarmotteDuProfil } from '../core/profil';
import {
  Blocage, ECOLE_PAR_DEFAUT, Historique, PAUSE_PAR_DEFAUT, PauseObligatoire, PlageHoraire, Protections,
  appliquerPause, avantSession, blocageActuel, finPrevue, limiteDuJour, noterJour,
} from '../core/protection';
import { DernierePosition, PointTrajet, ajouterAuTrajet, doitEnregistrer, estPerimee, trajetRecent } from '../core/position';
import { ReglageJeu, reglageDuJeu } from '../core/reglagesJeux';
import {
  Tache, ajouterTache, annulerTache, changerMinutesTache, refuserTache, remettreAZero, supprimerTache, tachesParDefaut, terminerTache, validerTache,
} from '../core/taches';
import { INFO_TRANCHE, TrancheAge } from '../core/trancheAge';
import * as ScreenTime from '../screentime';
import { useEtat } from './EtatApp';
import { annulerAlerteFin, programmerAlerteFin } from './alertes';
import { demanderPermission, suivreDeplacements } from './localisation';
import { CLES_JEU, Stockage } from './stockage';

/** Réglages du parent pour le jeu. */
export type ReglagesJeu = {
  /** Temps d'écran maximum par jour (lundi–vendredi) ; null = celui de la tranche d'âge. */
  plafond: number | null;
  /** Temps d'écran maximum le samedi et le dimanche ; null = le même que la semaine. */
  plafondWeekend: number | null;
  /** Pause obligatoire après trop d'écran d'affilée. */
  pause: PauseObligatoire;
  /** Heures d'école : tout reste en pause. */
  ecole: PlageHoraire;
  /** Écran bloqué par le parent jusqu'à cette heure (horodatage), ou null. */
  bloqueJusqua: number | null;
  horaires: Horaires;
  positionActive: boolean;
  /** Réglage de chaque jeu (par identifiant d'activité) : actif, minutes par partie. */
  jeux: Record<string, ReglageJeu>;
  /** Difficulté imposée (1, 2 ou 3) ; null = automatique (elle s'adapte aux réponses). */
  difficulte: number | null;
  /** Bonnes réponses exigées sur 5 pour gagner le temps ; 0 = au prorata des bonnes réponses. */
  seuil: number;
  /**
   * « Temps à gagner » (option du parent, 17/12/2026) : true = l'enfant gagne son temps avec les jeux et les
   * tâches ; false (par défaut) = contrôle parental simple, le temps du jour est le maximum fixé par le parent.
   */
  tempsAGagner: boolean;
  /**
   * Temps en plus que l'enfant peut gagner en jouant, chaque jour (18/12/2026), en minutes ; ne compte que si
   * `tempsAGagner` est activé. `plafond` / `plafondWeekend` sont le **temps de base**, donné sans rien faire.
   */
  bonusJeux: number;
  /** Sites pour adultes bloqués dans Safari (filtre automatique d'Apple) ; actif par défaut. */
  filtreWeb: boolean;
};

export const REGLAGES_INITIAUX: ReglagesJeu = {
  plafond: null,
  plafondWeekend: null,
  pause: PAUSE_PAR_DEFAUT,
  ecole: ECOLE_PAR_DEFAUT,
  bloqueJusqua: null,
  horaires: HORAIRES_PAR_DEFAUT,
  positionActive: false,
  jeux: {},
  difficulte: null,
  seuil: 0,
  tempsAGagner: false,
  bonusJeux: 30,
  filtreWeb: true,
};

/** Réglages lus (stockage, serveur) : on complète ce qui manque avec les valeurs par défaut. */
export function completerReglages(r: Partial<ReglagesJeu> | null | undefined): ReglagesJeu {
  const x = r ?? {};
  return {
    ...REGLAGES_INITIAUX,
    ...x,
    horaires: { ...HORAIRES_PAR_DEFAUT, ...(x.horaires ?? {}) },
    pause: { ...PAUSE_PAR_DEFAUT, ...(x.pause ?? {}) },
    ecole: { ...ECOLE_PAR_DEFAUT, ...(x.ecole ?? {}) },
    jeux: { ...(x.jeux ?? {}) },
  };
}

export function protectionsDe(r: ReglagesJeu): Protections {
  return { horaires: r.horaires, ecole: r.ecole, pause: r.pause, bloqueJusqua: r.bloqueJusqua };
}

/** Ce qui se calcule à partir des réglages et du temps du jour (identique sur les deux iPhones). */
export function calculerEcran(reglages: ReglagesJeu, bilan: BilanJour, maintenant: number, tranche: TrancheAge | null) {
  const limiteSemaine = reglages.plafond ?? (tranche ? INFO_TRANCHE[tranche].plafondParDefautMinutes : 60);
  const p = protectionsDe(reglages);
  // Temps de base du jour (semaine ou week-end), donné sans rien faire ; le maximum y ajoute le bonus des jeux (option).
  const base = limiteDuJour(maintenant, limiteSemaine, reglages.plafondWeekend);
  return {
    limiteSemaine,
    plafond: maximumDuJour(base, reglages.bonusJeux, reglages.tempsAGagner),
    base,
    nuit: estNuit(maintenant, reglages.horaires),
    blocage: blocageActuel(maintenant, bilan, p),
    finPrevue: finPrevue(maintenant, bilan, p),
  };
}

type TachesEnregistrees = { tranche: TrancheAge | null; jour: string; liste: Tache[] };

/** L'enfant dont on parle (sur son iPhone : son profil ; chez le parent : ce qu'envoie son iPhone). */
export type EnfantVu = { prenom: string; age: number; tranche: TrancheAge; nomMarmotte: string | null };

/** Chez le parent seulement : l'enfant est suivi à distance. */
export type InfoDistante = {
  /** Dernière fois que l'iPhone de l'enfant a donné des nouvelles (horodatage), ou null. */
  vuLe: number | null;
  /** Commandes envoyées que l'iPhone de l'enfant n'a pas encore faites. */
  enAttente: number;
  journal: EvenementJournal[];
  pauseApps: boolean;
  demo: boolean;
  erreur: string | null;
};

export type Progression = {
  pret: boolean;
  enfant: EnfantVu | null;
  /** null sur l'iPhone de l'enfant. */
  distant: InfoDistante | null;
  maintenant: number;
  bilan: BilanJour;
  plafond: number;
  reglages: ReglagesJeu;
  /** Temps de base par jour en semaine, donné sans rien faire (celui du jour peut être celui du week-end : `base`). */
  limiteSemaine: number;
  /** Temps d'écran de base du jour, donné sans rien faire (jamais au-delà du maximum du jour). */
  base: number;
  nuit: boolean;
  /** Ce qui bloque l'écran maintenant (parent, nuit, école, pause obligatoire), ou null. */
  blocage: Blocage | null;
  /** Heure prévue de fin de la session en cours, ou null. */
  finPrevue: number | null;
  /** Minutes d'écran utilisées par jour (14 derniers jours). */
  historique: Historique;
  taches: Tache[];
  stats: Statistiques;
  position: DernierePosition | null;
  /** Trajets des dernières 24 h (si le parent a activé la position). */
  trajet: PointTrajet[];

  /** Niveau de l'activité ; la difficulté est celle imposée par le parent s'il l'a choisie. */
  niveau(activite: string): Niveau;
  /** Réglage du parent pour un jeu (actif, minutes par partie). */
  reglageJeu(activite: string, cycle: number): ReglageJeu;
  dejaFaits(activite: string): string[];
  /** Après chaque réponse : la difficulté de l'activité s'adapte. */
  repondre(activite: string, exerciceId: string, juste: boolean): void;
  /** Fin d'une partie : ajoute les minutes (sans dépasser le plafond) et renvoie celles vraiment ajoutées. */
  finirPartie(minutes: number, bonnes: number, infos?: InfosPartie): number;
  ouvrirTemps(): void;
  remettrePause(): void;
  terminerTache(id: string): void;
  /** L'enfant annule son « J'ai fini » (tant que le parent n'a pas vérifié). */
  annulerTache(id: string): void;
  validerTache(id: string): void;
  refuserTache(id: string): void;
  ajouterTache(titre: string, minutes: number, emoji: string): void;
  supprimerTache(id: string): void;
  changerMinutesTache(id: string, minutes: number): void;
  modifierReglages(f: (r: ReglagesJeu) => ReglagesJeu): void;
  /** Le parent bloque l'écran (apps et jeux) jusqu'à cette heure. */
  bloquerEcran(jusqua: number): void;
  debloquerEcran(): void;
  /** Le parent donne du temps, sans dépasser le maximum du jour (pour le dépasser, il change le maximum). */
  donnerTemps(minutes: number): void;
  /** Le parent retire du temps gagné (jamais moins que le temps déjà utilisé). */
  retirerTemps(minutes: number): void;
  /** Réglages reçus de l'iPhone du parent : ils remplacent ceux-ci. */
  recevoirReglages(r: ReglagesJeu): void;
  /** Le parent arrête le temps en cours : les apps repassent en pause. */
  arreterTemps(): void;
  activerPosition(active: boolean): Promise<boolean>;
};

export const ContexteProgression = contexteDurable<Progression | null>('progression', null);
const Contexte = ContexteProgression;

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
  const [trajet, setTrajet] = useState<PointTrajet[]>([]);
  const trajetRef = useRef(trajet);
  trajetRef.current = trajet;
  const changerTrajet = useCallback((t: PointTrajet[]) => {
    setTrajet(t);
    Stockage.ecrireTrajet(t.length ? JSON.stringify(t) : null);
  }, []);
  const [historique, setHistorique] = useState<Historique>({});

  const calcul = calculerEcran(reglages, bilan, maintenant, tranche);
  const { limiteSemaine, plafond, base, nuit, blocage } = calcul;
  const protections = protectionsDe;

  const bilanRef = useRef(bilan);
  bilanRef.current = bilan;
  const positionRef = useRef(position);
  positionRef.current = position;
  const reglagesRef = useRef(reglages);
  reglagesRef.current = reglages;

  // Chargement.
  useEffect(() => {
    (async () => {
      const [b, r, t, s, n, f, p, h] = await Promise.all([
        Stockage.lireJeu<BilanJour | null>(CLES_JEU.bilan, null),
        Stockage.lireJeu<ReglagesJeu>(CLES_JEU.reglages, REGLAGES_INITIAUX),
        Stockage.lireJeu<TachesEnregistrees>(CLES_JEU.taches, { tranche: null, jour: '', liste: [] }),
        Stockage.lireJeu<Statistiques>(CLES_JEU.stats, STATS_VIDES),
        Stockage.lireJeu<Record<string, Niveau>>(CLES_JEU.niveaux, {}),
        Stockage.lireJeu<Record<string, string[]>>(CLES_JEU.dejaFaits, {}),
        Stockage.lirePosition(),
        Stockage.lireJeu<Historique>(CLES_JEU.historique, {}),
      ]);
      try {
        const tr = await Stockage.lireTrajet();
        if (tr) setTrajet(trajetRecent(JSON.parse(tr) as PointTrajet[], Date.now()));
      } catch {
        Stockage.ecrireTrajet(null);
      }
      setHistorique(h);
      // Le jour enregistré n'est plus aujourd'hui : on garde son temps d'écran dans l'historique.
      if (b && b.jour !== cleJour(Date.now())) {
        const hh = noterJour(h, b.jour, utiliseMs(arreterSession(b, Date.now()), Date.now()) / 60000);
        setHistorique(hh);
        Stockage.ecrireJeu(CLES_JEU.historique, hh);
      }
      setBilan(bilanDuJour(b, Date.now()));
      setReglages(completerReglages(r));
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
  // Seulement après « Tout effacer » (plus de profil) : revenir au choix parent / enfant ne vide rien.
  const reinitialise = etat.configuration.mode === null && !etat.profil;
  useEffect(() => {
    if (!pret || !reinitialise) return;
    setBilan(bilanDuJour(null, Date.now()));
    setReglages(REGLAGES_INITIAUX);
    setTachesEnr({ tranche: null, jour: '', liste: [] });
    setStats(STATS_VIDES);
    setNiveaux({});
    setFaits({});
    setPosition(null);
    setTrajet([]);
    setHistorique({});
  }, [pret, reinitialise]);

  const changerBilan = useCallback((b: BilanJour) => {
    setBilan(b);
    Stockage.ecrireJeu(CLES_JEU.bilan, b);
  }, []);

  /** Note le temps d'écran du jour du bilan dans l'historique. */
  const noterHistorique = useCallback((b: BilanJour, t: number) => {
    setHistorique((h) => {
      const n = noterJour(h, b.jour, utiliseMs(b, t) / 60000);
      Stockage.ecrireJeu(CLES_JEU.historique, n);
      return n;
    });
  }, []);

  const pauseVoulue = etat.configuration.pauseActive;

  // Horloge : toutes les 5 secondes, nouveau jour, fin de session, mode nuit, position trop ancienne.
  useEffect(() => {
    const tic = () => {
      const t = Date.now();
      setMaintenant(t);
      let b = bilanRef.current;
      const r = reglagesRef.current;
      if (b.jour !== cleJour(t)) {
        const enCours = b.sessionDebut !== null;
        b = arreterSession(b, t);
        noterHistorique(b, t);
        changerBilan(bilanDuJour(b, t));
        if (enCours) annulerAlerteFin();
        if (pauseVoulue) ScreenTime.mettreEnPause();
        return;
      }
      if (b.sessionDebut !== null) {
        // Fin du temps, blocage (parent, nuit, école) ou trop d'écran d'affilée : les apps repassent en pause.
        const bloque = blocageActuel(t, b, protections(r));
        const apresPause = appliquerPause(b, t, r.pause);
        if (resteMs(b, t) <= 0 || bloque !== null || apresPause.sessionDebut === null) {
          const fini = apresPause.sessionDebut === null ? apresPause : arreterSession(b, t);
          changerBilan(fini);
          noterHistorique(fini, t);
          annulerAlerteFin();
          if (pauseVoulue) ScreenTime.mettreEnPause();
          etat.noter(apresPause.sessionDebut === null && bloque === null && resteMs(b, t) > 0 ? 'pauseObligatoire' : 'tempsTermine');
        }
      }
      const p = positionRef.current;
      if (p && estPerimee(p, t)) {
        setPosition(null);
        Stockage.ecrirePosition(null);
      }
      const tr = trajetRef.current;
      if (tr.length && trajetRecent(tr, t).length !== tr.length) changerTrajet(trajetRecent(tr, t));
    };
    const id = setInterval(tic, 5000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pauseVoulue, changerBilan, noterHistorique]);

  // Sur l'iPhone de l'enfant : blocage total décidé par le parent, et filtre des sites pour adultes.
  const surIPhoneEnfant = etat.configuration.mode === 'enfant';
  const bloqueParParent = blocage?.raison === 'parent';
  useEffect(() => {
    if (!pret || !surIPhoneEnfant) return;
    ScreenTime.toutBloquer(bloqueParParent);
  }, [pret, surIPhoneEnfant, bloqueParParent]);
  useEffect(() => {
    if (!pret || !surIPhoneEnfant) return;
    ScreenTime.filtrerSitesAdultes(reglages.filtreWeb);
  }, [pret, surIPhoneEnfant, reglages.filtreWeb]);

  // Temps de base : donné chaque jour sans rien faire (choisi par le parent ; par défaut tout le maximum).
  useEffect(() => {
    if (!pret) return;
    const t = Date.now();
    if (bilan.jour !== cleJour(t)) return; // le nouveau jour est préparé par l'horloge
    const n = crediterTempsFixe(bilan, base, t, plafond);
    if (n !== bilan) changerBilan(n);
  }, [pret, base, plafond, bilan, changerBilan]);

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
    // Activée depuis l'iPhone du parent : l'iPhone de l'enfant demande l'accès à la position ici.
    demanderPermission().then((ok) => (ok && !fini ? suivreDeplacements((p) => {
      if (!doitEnregistrer(positionRef.current, p)) return;
      setPosition(p);
      Stockage.ecrirePosition(JSON.stringify(p));
      changerTrajet(ajouterAuTrajet(trajetRef.current, p));
    }) : Promise.resolve(() => {}))).then((a) => {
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

  const profil = etat.profil;
  const valeur: Progression = {
    pret,
    enfant: profil ? { prenom: profil.prenom, age: profil.age, tranche: profil.tranche, nomMarmotte: nomMarmotteDuProfil(profil) } : null,
    distant: null,
    maintenant,
    bilan,
    plafond,
    reglages,
    limiteSemaine,
    base,
    nuit,
    blocage,
    finPrevue: calcul.finPrevue,
    historique,
    taches: tachesEnr.liste,
    stats,
    position,
    trajet,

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

    finirPartie(minutes, bonnes, infos) {
      const t = Date.now();
      const r = gagner(bilanDuJour(bilanRef.current, t), reglages.tempsAGagner ? minutes : 0, plafond);
      changerBilan(r.bilan);
      const s = noterPartie(stats, bonnes, cleJour(t), { ...(infos ?? {}), minutes: r.ajoutees });
      setStats(s);
      Stockage.ecrireJeu(CLES_JEU.stats, s);
      etat.noter('partieTerminee', r.ajoutees);
      return r.ajoutees;
    },

    ouvrirTemps() {
      const t = Date.now();
      const avant = bilanDuJour(bilanRef.current, t);
      if (blocageActuel(t, avant, protections(reglages)) !== null) return;
      const b = demarrerSession(avantSession(avant, t, reglages.pause), t);
      if (b.sessionDebut === null) return;
      changerBilan(b);
      ScreenTime.leverPause();
      programmerAlerteFin(finPrevue(t, b, protections(reglages)), t);
      etat.noter('tempsOuvert');
      setMaintenant(t);
    },

    remettrePause() {
      const t = Date.now();
      const b = arreterSession(bilanRef.current, t);
      changerBilan(b);
      noterHistorique(b, t);
      annulerAlerteFin();
      if (pauseVoulue) ScreenTime.mettreEnPause();
      setMaintenant(t);
    },

    bloquerEcran(jusqua) {
      const t = Date.now();
      modifierReglages((x) => ({ ...x, bloqueJusqua: jusqua }));
      if (bilanRef.current.sessionDebut !== null) {
        const b = arreterSession(bilanRef.current, t);
        changerBilan(b);
        noterHistorique(b, t);
        annulerAlerteFin();
      }
      ScreenTime.mettreEnPause();
      etat.noter('ecranBloque');
      setMaintenant(t);
    },

    debloquerEcran() {
      modifierReglages((x) => ({ ...x, bloqueJusqua: null }));
      if (!pauseVoulue) ScreenTime.leverPause();
      etat.noter('ecranDebloque');
      setMaintenant(Date.now());
    },

    donnerTemps(minutes) {
      const t = Date.now();
      const r = gagner(bilanDuJour(bilanRef.current, t), minutes, plafond);
      if (r.ajoutees <= 0) return;
      changerBilan(r.bilan);
      etat.noter('tempsDonne', r.ajoutees);
      setMaintenant(t);
    },

    retirerTemps(minutes) {
      const t = Date.now();
      const r = retirer(bilanDuJour(bilanRef.current, t), minutes, t);
      if (r.retirees <= 0) return;
      changerBilan(r.bilan);
      etat.noter('tempsRetire', -r.retirees);
      // Session en cours : l'alerte « Plus que 5 minutes » est reprogrammée sur la nouvelle fin.
      if (r.bilan.sessionDebut !== null) programmerAlerteFin(finPrevue(t, r.bilan, protections(reglagesRef.current)), t);
      setMaintenant(t);
    },

    recevoirReglages(r) {
      const avant = reglagesRef.current;
      setReglages(r);
      Stockage.ecrireJeu(CLES_JEU.reglages, r);
      if (avant.bloqueJusqua !== r.bloqueJusqua) etat.noter(r.bloqueJusqua !== null ? 'ecranBloque' : 'ecranDebloque');
      else etat.noter('reglagesRecus');
      if (avant.positionActive && !r.positionActive) {
        setPosition(null);
        Stockage.ecrirePosition(null);
        changerTrajet([]);
      }
      setMaintenant(Date.now());
    },

    arreterTemps() {
      const t = Date.now();
      if (bilanRef.current.sessionDebut === null) return;
      const b = arreterSession(bilanRef.current, t);
      changerBilan(b);
      noterHistorique(b, t);
      annulerAlerteFin();
      if (pauseVoulue) ScreenTime.mettreEnPause();
      etat.noter('tempsArrete');
      setMaintenant(t);
    },

    terminerTache(id) {
      changerTaches(terminerTache(tachesEnr.liste, id));
      etat.noter('tacheTerminee');
    },

    validerTache(id) {
      const r = validerTache(tachesEnr.liste, id);
      changerTaches(r.taches);
      if (r.minutes > 0 || !reglages.tempsAGagner) {
        const g = gagner(bilanDuJour(bilanRef.current, Date.now()), reglages.tempsAGagner ? r.minutes : 0, plafond);
        changerBilan(g.bilan);
        const s = { ...stats, tachesValidees: stats.tachesValidees + 1 };
        setStats(s);
        Stockage.ecrireJeu(CLES_JEU.stats, s);
        etat.noter('tacheValidee', g.ajoutees);
      }
    },

    annulerTache(id) {
      changerTaches(annulerTache(tachesEnr.liste, id));
      etat.noter('tacheAnnulee');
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
        changerTrajet([]);
      }
      etat.noter(active ? 'positionActivee' : 'positionDesactivee');
      return true;
    },
  };

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}
