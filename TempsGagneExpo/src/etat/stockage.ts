import AsyncStorage from '@react-native-async-storage/async-storage';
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
} as const;

async function lire<T>(cle: string, defaut: T): Promise<T> {
  try {
    const brut = await AsyncStorage.getItem(cle);
    return brut ? { ...(defaut as object), ...JSON.parse(brut) } : defaut;
  } catch {
    return defaut;
  }
}

async function lireListe<T>(cle: string): Promise<T[]> {
  try {
    const brut = await AsyncStorage.getItem(cle);
    return brut ? (JSON.parse(brut) as T[]) : [];
  } catch {
    return [];
  }
}

export const Stockage = {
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
      const brut = await SecureStore.getItemAsync(CLES.codeParent);
      return brut ? (JSON.parse(brut) as CodeParent) : null;
    } catch {
      return null;
    }
  },
  ecrireCodeParent: (c: CodeParent) =>
    SecureStore.setItemAsync(CLES.codeParent, JSON.stringify(c), { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }),

  async toutEffacer() {
    await AsyncStorage.multiRemove([CLES.configuration, CLES.verrou, CLES.journal, CLES.selection]);
    await SecureStore.deleteItemAsync(CLES.codeParent).catch(() => {});
  },
};
