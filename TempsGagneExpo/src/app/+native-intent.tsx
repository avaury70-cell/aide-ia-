import Constants from 'expo-constants';
import { Identifiants } from '../core/identifiants';

/**
 * Expo Router lit ce fichier avant de calculer l'adresse de départ de l'app.
 *
 * Dans Expo Snack, la configuration (app.json) n'est pas envoyée : il manque le « schéma »
 * de l'app (tempsgagne://) et le démarrage plantait avec « Cannot make a deep link into a
 * standalone app with no custom scheme defined ». On le complète ici, avant tout calcul.
 * Dans la vraie app, le schéma est déjà dans app.json : rien ne change.
 */
export function completerSchema(config: { scheme?: string | string[] } | null | undefined): void {
  if (config && !config.scheme) config.scheme = Identifiants.schema;
}

try {
  completerSchema(Constants.expoConfig);
} catch {
  // Configuration en lecture seule : on laisse Expo Router faire.
}

/** Les adresses reçues ne sont pas modifiées. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return path;
}
