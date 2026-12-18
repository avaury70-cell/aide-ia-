import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { CodeParent, VERROU_INITIAL, VerrouCode } from '../core/codeParent';
import { EvenementJournal } from '../core/journal';
import { CONFIGURATION_INITIALE, ConfigurationAppareil } from '../core/profil';
import { ResumeSelection, SELECTION_VIDE } from '../core/selection';

const CLES = {
  configuration: 'tg.configuration',
  verrou: 'tg.verrou-code',
  journal: 'tg.journal',
  selection: 'tg.selection',
  codeParent: 'tg.code-parent',
};

async function lire<T>(cle: string, defaut: T): Promise<T> {
  try {
    const brut = await AsyncStorage.getItem(cle);
    return brut ? { ...(defaut as object), ...JSON.parse(brut) } : defaut;
  } catch {
    return defaut;
  }
}

/** Ce qu'on utilise de `expo-secure-store` (le trousseau d'iOS), écrit à la main (TypeScript simple pour Snack). */
type Trousseau = {
  getItemAsync(cle: string): Promise<string | null>;
  setItemAsync(cle: string, valeur: string, options?: { keychainAccessible?: number }): Promise<void>;
  deleteItemAsync(cle: string): Promise<void>;
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: number;
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: number;
};

/**
 * Le trousseau est chargé à part (18/12/2026) : dans Expo Snack sur iPhone, le téléchargement du paquet
 * `expo-secure-store` échouait parfois (« Unable to fetch module expo-secure-store ») et toute l'app
 * plantait. Désormais l'app s'ouvre quand même. Dans une vraie app (development build, App Store),
 * le paquet est toujours dans l'app : le trousseau est toujours utilisé.
 */
function chargerTrousseau(): Trousseau | null {
  if (Platform.OS === 'web') return null; // pas de trousseau dans un navigateur (aperçu web de Snack)
  try {
    const t = require('expo-secure-store') as Trousseau;
    return t && typeof t.getItemAsync === 'function' ? t : null;
  } catch {
    return null;
  }
}

const trousseau = chargerTrousseau();

/** Sans trousseau (navigateur, ou paquet pas téléchargé dans Snack) : le stockage ordinaire, là seulement. */
const trousseauAbsent = trousseau === null;

const SecureStore: Trousseau = trousseau ?? {
  getItemAsync: async () => null,
  setItemAsync: async () => {},
  deleteItemAsync: async () => {},
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 0,
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
};

async function lireListe<T>(cle: string): Promise<T[]> {
  try {
    const brut = await AsyncStorage.getItem(cle);
    return brut ? (JSON.parse(brut) as T[]) : [];
  } catch {
    return [];
  }
}

/** Clés des données de jeu (minutes, tâches, badges, horaires…). */
export const CLES_JEU = {
  bilan: 'tg.bilan-jour',
  taches: 'tg.taches',
  stats: 'tg.statistiques',
  niveaux: 'tg.niveaux',
  dejaFaits: 'tg.deja-faits',
  reglages: 'tg.reglages-jeu',
  position: 'tg.derniere-position',
  trajet: 'tg.trajet-24h',
  historique: 'tg.historique-ecran',
  liaisonEnfant: 'tg.liaison-enfant',
  liaisonParent: 'tg.liaison-parent',
};

/** Session du compte anonyme de cet iPhone sur le serveur de liaison (dans le trousseau). */
const CLE_SESSION_SERVEUR = 'tg.session-serveur';

export const Stockage = {
  /** Lit une donnée de jeu (valeur par défaut si absente ou illisible). */
  async lireJeu<T>(cle: string, defaut: T): Promise<T> {
    try {
      const brut = await AsyncStorage.getItem(cle);
      return brut ? (JSON.parse(brut) as T) : defaut;
    } catch {
      return defaut;
    }
  },
  ecrireJeu: (cle: string, valeur: unknown) => AsyncStorage.setItem(cle, JSON.stringify(valeur)).catch(() => {}),

  /** Dernière position de l'enfant : chiffrée dans le trousseau d'iOS (stockage ordinaire dans l'aperçu web). */
  async lirePosition(): Promise<string | null> {
    try {
      return trousseauAbsent ? await AsyncStorage.getItem(CLES_JEU.position) : await SecureStore.getItemAsync(CLES_JEU.position);
    } catch {
      return null;
    }
  },
  /** Trajets des dernières 24 h : eux aussi dans le trousseau. */
  async lireTrajet(): Promise<string | null> {
    try {
      return trousseauAbsent ? await AsyncStorage.getItem(CLES_JEU.trajet) : await SecureStore.getItemAsync(CLES_JEU.trajet);
    } catch {
      return null;
    }
  },
  async ecrireTrajet(valeur: string | null) {
    try {
      if (valeur === null) {
        if (trousseauAbsent) await AsyncStorage.removeItem(CLES_JEU.trajet);
        else await SecureStore.deleteItemAsync(CLES_JEU.trajet);
      } else if (trousseauAbsent) await AsyncStorage.setItem(CLES_JEU.trajet, valeur);
      else await SecureStore.setItemAsync(CLES_JEU.trajet, valeur, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
    } catch {
      // Rien : le trajet n'est qu'une aide.
    }
  },
  async ecrirePosition(valeur: string | null) {
    try {
      if (valeur === null) {
        if (trousseauAbsent) await AsyncStorage.removeItem(CLES_JEU.position);
        else await SecureStore.deleteItemAsync(CLES_JEU.position);
      } else if (trousseauAbsent) await AsyncStorage.setItem(CLES_JEU.position, valeur);
      else await SecureStore.setItemAsync(CLES_JEU.position, valeur, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
    } catch {
      // Rien de grave : la position sera reprise au prochain déplacement.
    }
  },

  lireConfiguration: () => lire<ConfigurationAppareil>(CLES.configuration, CONFIGURATION_INITIALE),
  ecrireConfiguration: (c: ConfigurationAppareil) => AsyncStorage.setItem(CLES.configuration, JSON.stringify(c)),

  lireVerrou: () => lire<VerrouCode>(CLES.verrou, VERROU_INITIAL),
  ecrireVerrou: (v: VerrouCode) => AsyncStorage.setItem(CLES.verrou, JSON.stringify(v)),

  lireJournal: () => lireListe<EvenementJournal>(CLES.journal),
  ecrireJournal: (j: EvenementJournal[]) => AsyncStorage.setItem(CLES.journal, JSON.stringify(j)),

  lireSelection: () => lire<ResumeSelection>(CLES.selection, SELECTION_VIDE),
  ecrireSelection: (s: ResumeSelection) => AsyncStorage.setItem(CLES.selection, JSON.stringify(s)),

  /** Empreinte du code parent dans le trousseau d'iOS (jamais le code lui-même), sur cet appareil seulement. */
  async lireCodeParent(): Promise<CodeParent | null> {
    try {
      const brut = trousseauAbsent ? await AsyncStorage.getItem(CLES.codeParent) : await SecureStore.getItemAsync(CLES.codeParent);
      return brut ? (JSON.parse(brut) as CodeParent) : null;
    } catch {
      return null;
    }
  },
  ecrireCodeParent: (c: CodeParent) =>
    trousseauAbsent
      ? AsyncStorage.setItem(CLES.codeParent, JSON.stringify(c))
      : SecureStore.setItemAsync(CLES.codeParent, JSON.stringify(c), { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }),

  async lireSessionServeur(): Promise<string | null> {
    try {
      return trousseauAbsent ? await AsyncStorage.getItem(CLE_SESSION_SERVEUR) : await SecureStore.getItemAsync(CLE_SESSION_SERVEUR);
    } catch {
      return null;
    }
  },
  async ecrireSessionServeur(valeur: string | null) {
    try {
      if (valeur === null) {
        if (trousseauAbsent) await AsyncStorage.removeItem(CLE_SESSION_SERVEUR);
        else await SecureStore.deleteItemAsync(CLE_SESSION_SERVEUR);
      } else if (trousseauAbsent) await AsyncStorage.setItem(CLE_SESSION_SERVEUR, valeur);
      else await SecureStore.setItemAsync(CLE_SESSION_SERVEUR, valeur, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY });
    } catch {
      // Sans session enregistrée, l'iPhone devra être relié à nouveau.
    }
  },

  async toutEffacer() {
    await Stockage.ecrireSessionServeur(null);
    await AsyncStorage.multiRemove([CLES.configuration, CLES.verrou, CLES.journal, CLES.selection, ...Object.values(CLES_JEU)]);
    if (!trousseauAbsent) await SecureStore.deleteItemAsync(CLES_JEU.position).catch(() => {});
    if (trousseauAbsent) await AsyncStorage.removeItem(CLES.codeParent);
    else await SecureStore.deleteItemAsync(CLES.codeParent).catch(() => {});
  },
};
