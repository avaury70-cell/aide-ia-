/**
 * Accès à Screen Time (FamilyControls, ManagedSettings, DeviceActivity) via react-native-device-activity.
 *
 * Dans Expo Go, le module natif n'existe pas : l'app passe en « mode démo » (la pause est simulée)
 * pour qu'on puisse voir et essayer tous les écrans. La vraie pause demande un development build
 * (EAS) et l'entitlement Family Controls d'Apple.
 */
import { requireOptionalNativeModule } from 'expo';
import type * as RNDA from 'react-native-device-activity';
import { Couleurs, rvb } from '../core/charte';

export type StatutAutorisation = 'nonDemandee' | 'refusee' | 'accordee';

/** Identifiant de la sélection d'apps enregistrée côté natif (App Group). */
export const ID_SELECTION = 'apps-en-pause';
const ID_ECRAN_PAUSE = 'pause';

let bibliotheque: typeof RNDA | null | undefined;

/** Charge la bibliothèque seulement si le module natif est présent (pas dans Expo Go). */
function rnda(): typeof RNDA | null {
  if (bibliotheque !== undefined) return bibliotheque;
  try {
    bibliotheque = requireOptionalNativeModule('ReactNativeDeviceActivity') ? (require('react-native-device-activity') as typeof RNDA) : null;
  } catch {
    bibliotheque = null;
  }
  return bibliotheque;
}

/** `false` dans Expo Go et hors iPhone : l'app est alors en mode démo. */
export function screenTimeDisponible(): boolean {
  const lib = rnda();
  return !!lib && lib.isAvailable();
}

export function selecteurApps(): typeof RNDA.DeviceActivitySelectionSheetViewPersisted | null {
  return rnda()?.DeviceActivitySelectionSheetViewPersisted ?? null;
}

// ——— Autorisation ———

function convertir(statut: number): StatutAutorisation {
  return statut === 2 ? 'accordee' : statut === 1 ? 'refusee' : 'nonDemandee';
}

export function statutAutorisation(): StatutAutorisation {
  const lib = rnda();
  return lib ? convertir(lib.getAuthorizationStatus()) : 'nonDemandee';
}

/** Observe les changements d'autorisation (retrait par le parent dans Réglages, etc.). */
export function surChangementAutorisation(rappel: (s: StatutAutorisation) => void): () => void {
  const lib = rnda();
  if (!lib) return () => {};
  const abonnement = lib.onAuthorizationStatusChange((e) => rappel(convertir(e.authorizationStatus)));
  return () => abonnement.remove();
}

export type ErreurAutorisation = 'annulee' | 'pasUnCompteEnfant' | 'autreAppAutorisee' | 'restreinte' | 'indisponible' | 'inconnue';

export const MESSAGE_AUTORISATION: Record<ErreurAutorisation, { titre: string; message: string }> = {
  annulee: { titre: 'Autorisation annulée', message: "L'autorisation n'a pas été donnée. Tu peux réessayer quand tu veux." },
  pasUnCompteEnfant: {
    titre: "Ce n'est pas un compte enfant",
    message: "Cet iPhone doit être connecté au compte Apple de l'enfant, et l'enfant doit faire partie de ton Partage familial (Réglages > ton nom > Famille).",
  },
  autreAppAutorisee: {
    titre: 'Une autre app est déjà autorisée',
    message: "Une autre app de contrôle parental gère déjà cet iPhone. Retire-lui l'autorisation dans Réglages > Temps d'écran, puis réessaie.",
  },
  restreinte: { titre: 'Autorisation impossible', message: "Les restrictions de cet iPhone empêchent de donner l'autorisation. Vérifie les réglages de Temps d'écran." },
  indisponible: { titre: 'Service indisponible', message: "Le service d'Apple ne répond pas. Vérifie la connexion Internet et réessaie." },
  inconnue: { titre: 'Autorisation impossible', message: 'Une erreur inattendue est survenue. Réessaie dans un instant.' },
};

/** Interprète le message d'erreur natif de FamilyControls. */
export function erreurDepuis(e: unknown): ErreurAutorisation {
  const texte = String((e as { message?: string })?.message ?? e).toLowerCase();
  if (texte.includes('cancel')) return 'annulee';
  if (texte.includes('invalidaccounttype') || texte.includes('account')) return 'pasUnCompteEnfant';
  if (texte.includes('conflict')) return 'autreAppAutorisee';
  if (texte.includes('restricted')) return 'restreinte';
  if (texte.includes('network') || texte.includes('unavailable')) return 'indisponible';
  return 'inconnue';
}

/** Demande l'autorisation en mode enfant : iOS demande l'identifiant Apple du parent. */
export async function demanderAutorisation(): Promise<StatutAutorisation> {
  const lib = rnda();
  if (!lib) return 'accordee'; // mode démo
  await lib.requestAuthorization('child');
  return statutAutorisation();
}

// ——— Pause ———

function couleur(hex: string) {
  const [red, green, blue] = rvb(hex);
  return { red, green, blue };
}

/** Écran de pause aux couleurs de l'app, avec Lenti ; « Gagner du temps » ouvre l'app. */
function configurerEcranPause(lib: typeof RNDA) {
  lib.updateShieldWithId(
    {
      title: "C'est la pause",
      subtitle: 'Lenti fait une sieste. Réussis un défi pour gagner du temps d’écran !',
      titleColor: couleur(Couleurs.encre),
      subtitleColor: couleur(Couleurs.texteSecondaire),
      backgroundColor: couleur(Couleurs.fond),
      iconSystemName: 'moon.zzz.fill',
      iconTint: couleur(Couleurs.violet),
      primaryButtonLabel: 'Gagner du temps',
      primaryButtonLabelColor: couleur(Couleurs.blanc),
      primaryButtonBackgroundColor: couleur(Couleurs.violet),
      secondaryButtonLabel: 'Plus tard',
      secondaryButtonLabelColor: couleur(Couleurs.violet),
    },
    {
      primary: { behavior: 'close', actions: [{ type: 'openApp' }] },
      secondary: { behavior: 'close', actions: [] },
    },
    ID_ECRAN_PAUSE,
  );
  lib.useShieldWithId(ID_ECRAN_PAUSE);
}

export function mettreEnPause(): void {
  const lib = rnda();
  if (!lib) return;
  configurerEcranPause(lib);
  lib.blockSelection({ activitySelectionId: ID_SELECTION }, 'pauseParent');
}

/**
 * Blocage total décidé par le parent (17/12/2026) : toutes les apps de l'iPhone de l'enfant sont bloquées,
 * pas seulement celles choisies (mode « tout bloquer » de la bibliothèque). D'après Apple, Téléphone et les
 * appels d'urgence restent possibles (à vérifier sur un vrai iPhone).
 */
export function toutBloquer(actif: boolean): void {
  const lib = rnda();
  if (!lib) return;
  try {
    if (actif) {
      configurerEcranPause(lib);
      lib.enableBlockAllMode('blocageParent');
    } else {
      lib.disableBlockAllMode('blocageParentLeve');
    }
  } catch {
    // Pas d'autorisation Screen Time : rien à bloquer.
  }
}

/** Filtre des sites pour adultes dans Safari (filtre automatique d'Apple). */
export function filtrerSitesAdultes(actif: boolean): void {
  const lib = rnda();
  if (!lib) return;
  try {
    if (actif) lib.setWebContentFilterPolicy({ type: 'auto' }, 'filtreWeb');
    else lib.clearWebContentFilterPolicy('filtreWebArrete');
  } catch {
    // Pas d'autorisation Screen Time.
  }
}

export function leverPause(): void {
  rnda()?.resetBlocks('pauseSuspendue');
}
