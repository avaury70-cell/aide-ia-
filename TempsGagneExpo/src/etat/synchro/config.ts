/**
 * Adresse du projet Supabase de Temps Gagné et sa clé publique (Project Settings › API).
 * La clé publique peut être dans l'app : la base n'accepte que les fonctions de
 * `supabase/installation.sql`, qui vérifient qui appelle.
 * Vide = liaison pas encore configurée (l'app marche quand même, chaque iPhone seul).
 */
export const SUPABASE_URL = 'https://ghrdhmbnnxxbdcdqavzh.supabase.co';
export const SUPABASE_CLE = 'sb_publishable_rOz0C8VRDYGBt35QpjB7rA_gOyj9r2c';

export function liaisonConfiguree(): boolean {
  return SUPABASE_URL.length > 0 && SUPABASE_CLE.length > 0;
}
