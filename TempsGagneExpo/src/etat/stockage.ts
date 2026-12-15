import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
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

/**
 * Le trousseau d'iOS n'existe pas dans un navigateur (aperçu web de Snack) : là seulement,
 * l'empreinte du code parent va dans le stockage ordinaire. Sur iPhone : toujours le trousseau.
 */
const trousseauAbsent = Platform.OS === 'web';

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
  historique: 'tg.historique-ecran',
};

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

  async toutEffacer() {
    await AsyncStorage.multiRemove([CLES.configuration, CLES.verrou, CLES.journal, CLES.selection, ...Object.values(CLES_JEU)]);
    if (!trousseauAbsent) await SecureStore.deleteItemAsync(CLES_JEU.position).catch(() => {});
    if (trousseauAbsent) await AsyncStorage.removeItem(CLES.codeParent);
    else await SecureStore.deleteItemAsync(CLES.codeParent).catch(() => {});
  },
};
