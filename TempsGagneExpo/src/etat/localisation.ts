import * as Location from 'expo-location';
import { DEPLACEMENT_MIN_METRES, DernierePosition } from '../core/position';

/**
 * Position de l'enfant, seulement si le parent l'a activée. On ne suit pas l'enfant en permanence :
 * l'iPhone ne prévient l'app qu'après un déplacement d'au moins 200 m.
 * Pour l'instant (Expo Go), cela marche quand l'app est ouverte ; en arrière-plan, il faudra
 * le « development build » (changements de position importants, iOS).
 */

export async function demanderPermission(): Promise<boolean> {
  try {
    const r = await Location.requestForegroundPermissionsAsync();
    return r.granted;
  } catch {
    return false;
  }
}

export async function permissionAccordee(): Promise<boolean> {
  try {
    return (await Location.getForegroundPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

async function adresse(latitude: number, longitude: number): Promise<string | null> {
  try {
    const [a] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (!a) return null;
    const rue = [a.streetNumber, a.street].filter(Boolean).join(' ');
    return [rue, a.city].filter(Boolean).join(', ') || null;
  } catch {
    // Pas d'adresse (aperçu web, pas de réseau) : on garde les coordonnées.
    return null;
  }
}

/** Surveille les déplacements ; renvoie de quoi arrêter. */
export async function suivreDeplacements(rappel: (p: DernierePosition) => void): Promise<() => void> {
  try {
    const abonnement = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, distanceInterval: DEPLACEMENT_MIN_METRES, timeInterval: 60000 },
      async (l) => {
        const { latitude, longitude, accuracy } = l.coords;
        rappel({ latitude, longitude, precision: Math.round(accuracy ?? 0), date: l.timestamp || Date.now(), adresse: await adresse(latitude, longitude) });
      },
    );
    return () => abonnement.remove();
  } catch {
    return () => {};
  }
}
