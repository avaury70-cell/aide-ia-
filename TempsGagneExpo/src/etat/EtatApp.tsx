import { ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { contexteDurable } from '../ui/contexteDurable';
import { CodeParent, ResultatEssai, VerrouCode, VERROU_INITIAL, attenteRestante, essayerCode } from '../core/codeParent';
import { EvenementJournal, GenreEvenement, ajouterEvenement } from '../core/journal';
import { NomMarmotte } from '../core/nomMarmotte';
import { AGE_MAX, AGE_MIN, estAgeValide } from '../core/trancheAge';
import { CONFIGURATION_INITIALE, ConfigurationAppareil, ModeAppareil, ProfilEnfant, nouveauProfil } from '../core/profil';
import { ResumeSelection, SELECTION_VIDE } from '../core/selection';
import { TrancheAge } from '../core/trancheAge';
import * as ScreenTime from '../screentime';
import { Stockage } from './stockage';

type EtatApp = {
  pret: boolean;
  configuration: ConfigurationAppareil;
  profil: ProfilEnfant | null;
  selection: ResumeSelection;
  journal: EvenementJournal[];
  autorisation: ScreenTime.StatutAutorisation;
  /** `false` dans Expo Go : la pause est simulée. */
  screenTimeDisponible: boolean;
  codeParentExiste: boolean;

  choisirMode(mode: ModeAppareil): void;
  /** Revient à l'écran « Sur quel iPhone es-tu ? » SANS rien effacer (profil, code, réglages, temps gardés). */
  revenirAuChoix(): void;
  reinitialiser(): Promise<void>;
  enregistrerProfil(prenom: string, age: number, tranche: TrancheAge): void;
  enregistrerNomMarmotte(nom: NomMarmotte): void;
  demanderAutorisation(): Promise<ScreenTime.StatutAutorisation>;
  enregistrerCodeParent(code: CodeParent): Promise<void>;
  verifierCodeParent(saisie: string): Promise<ResultatEssai>;
  attenteCodeParent(): Promise<number>;
  enregistrerSelection(s: ResumeSelection): void;
  activerPause(active: boolean): void;
  /** Ajoute un événement au journal du parent. */
  /** Note un événement ; `minutes` : temps ajouté (+) ou retiré (−), pour l'historique du temps. */
  noter(genre: GenreEvenement, minutes?: number): void;
  terminerConfiguration(): void;
};

const Contexte = contexteDurable<EtatApp | null>('etat', null);

export function useEtat(): EtatApp {
  const etat = useContext(Contexte);
  if (!etat) throw new Error('useEtat doit être utilisé dans <FournisseurEtat>');
  return etat;
}

/** État central : mode de l'appareil, profil de l'enfant, pause, code parent, journal. */
export function FournisseurEtat({ children }: { children: ReactNode }) {
  const [pret, setPret] = useState(false);
  const [configuration, setConfiguration] = useState<ConfigurationAppareil>(CONFIGURATION_INITIALE);
  const [selection, setSelection] = useState<ResumeSelection>(SELECTION_VIDE);
  const [journal, setJournal] = useState<EvenementJournal[]>([]);
  const [autorisation, setAutorisation] = useState<ScreenTime.StatutAutorisation>('nonDemandee');
  const [codeParentExiste, setCodeParentExiste] = useState(false);
  const screenTimeDisponible = useMemo(() => ScreenTime.screenTimeDisponible(), []);

  // Toujours la dernière configuration, pour les rappels asynchrones.
  const configRef = useRef(configuration);
  configRef.current = configuration;

  // Chargement initial.
  useEffect(() => {
    (async () => {
      const [config, sel, jour, code] = await Promise.all([
        Stockage.lireConfiguration(),
        Stockage.lireSelection(),
        Stockage.lireJournal(),
        Stockage.lireCodeParent(),
      ]);
      setConfiguration(config);
      setSelection(sel);
      setJournal(jour);
      setCodeParentExiste(!!code);
      setAutorisation(screenTimeDisponible ? ScreenTime.statutAutorisation() : config.configurationTerminee ? 'accordee' : 'nonDemandee');
      setPret(true);
    })();
  }, [screenTimeDisponible]);

  const noter = useCallback((genre: GenreEvenement, minutes?: number) => {
    setJournal((j) => {
      const nouveau = ajouterEvenement(j, minutes === undefined ? { genre, date: Date.now() } : { genre, date: Date.now(), minutes });
      Stockage.ecrireJournal(nouveau);
      return nouveau;
    });
  }, []);

  // Surveillance de l'autorisation : alerte si elle disparaît (journal → alerte parent à l'étape 6).
  useEffect(() => {
    return ScreenTime.surChangementAutorisation((statut) => {
      setAutorisation(statut);
      const c = configRef.current;
      if (c.mode === 'enfant' && c.configurationTerminee) {
        noter(statut === 'accordee' ? 'autorisationRetrouvee' : 'autorisationPerdue');
      }
    });
  }, [noter]);

  const modifier = useCallback((f: (c: ConfigurationAppareil) => ConfigurationAppareil) => {
    setConfiguration((c) => {
      const nouvelle = f(c);
      Stockage.ecrireConfiguration(nouvelle);
      return nouvelle;
    });
  }, []);

  const activerPause = useCallback(
    (active: boolean) => {
      if (active) ScreenTime.mettreEnPause();
      else ScreenTime.leverPause();
      modifier((c) => ({ ...c, pauseActive: active }));
      noter(active ? 'pauseActivee' : 'pauseSuspendue');
    },
    [modifier, noter],
  );

  const valeur: EtatApp = {
    pret,
    configuration,
    profil: configuration.enfant,
    selection,
    journal,
    autorisation,
    screenTimeDisponible,
    codeParentExiste,

    choisirMode: (mode) => modifier((c) => ({ ...c, mode })),

    revenirAuChoix: () => modifier((c) => ({ ...c, mode: null })),

    async reinitialiser() {
      ScreenTime.leverPause();
      await Stockage.toutEffacer();
      setConfiguration(CONFIGURATION_INITIALE);
      setSelection(SELECTION_VIDE);
      setJournal([]);
      setCodeParentExiste(false);
    },

    enregistrerProfil: (prenom, age, tranche) => {
      // L'écran ne propose que 3 à 14 ans ; on refuse tout autre âge par sécurité.
      if (!estAgeValide(age)) throw new Error(`Âge impossible : ${age} (de ${AGE_MIN} à ${AGE_MAX} ans).`);
      return modifier((c) => ({
        ...c,
        enfant: c.enfant ? { ...c.enfant, prenom, age, tranche } : nouveauProfil(prenom, age, tranche),
      }));
    },

    enregistrerNomMarmotte: (nom) => modifier((c) => (c.enfant ? { ...c, enfant: { ...c.enfant, nomMarmotte: nom } } : c)),

    async demanderAutorisation() {
      const statut = await ScreenTime.demanderAutorisation();
      setAutorisation(statut);
      return statut;
    },

    async enregistrerCodeParent(code) {
      await Stockage.ecrireCodeParent(code);
      await Stockage.ecrireVerrou(VERROU_INITIAL);
      setCodeParentExiste(true);
    },

    async verifierCodeParent(saisie) {
      const code = await Stockage.lireCodeParent();
      if (!code) return { type: 'bon' };
      const verrou: VerrouCode = await Stockage.lireVerrou();
      const essai = essayerCode(verrou, saisie, code);
      await Stockage.ecrireVerrou(essai.verrou);
      if (essai.resultat.type === 'bloque' && verrou.debloqueA !== essai.verrou.debloqueA) noter('codeParentBloque');
      return essai.resultat;
    },

    async attenteCodeParent() {
      return attenteRestante(await Stockage.lireVerrou());
    },

    enregistrerSelection(s) {
      setSelection(s);
      Stockage.ecrireSelection(s);
      if (configRef.current.pauseActive) {
        ScreenTime.mettreEnPause();
        noter('pauseActivee');
      }
    },

    activerPause,
    noter,

    terminerConfiguration() {
      modifier((c) => ({ ...c, configurationTerminee: true }));
      activerPause(true);
    },
  };

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}
