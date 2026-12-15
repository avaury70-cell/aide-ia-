/**
 * Localisation, niveau « dernière position » (décision du 15/12/2026) : désactivée par défaut, activée par
 * le parent. Seule la dernière position est gardée (chiffrée dans le trousseau), effacée après 24 h.
 * Elle n'est mise à jour que quand l'enfant se déplace (pas de suivi permanent).
 */

export type DernierePosition = {
  latitude: number;
  longitude: number;
  /** Précision en mètres. */
  precision: number;
  date: number;
  /** Adresse approximative (« 12 rue des Lilas, Lyon »), si l'iPhone a pu la trouver. */
  adresse: string | null;
};

/** Une nouvelle position n'est enregistrée qu'après un déplacement d'au moins 200 m. */
export const DEPLACEMENT_MIN_METRES = 200;
export const DUREE_CONSERVATION_MS = 24 * 60 * 60 * 1000;

export function estPerimee(p: DernierePosition, maintenant: number): boolean {
  return maintenant - p.date > DUREE_CONSERVATION_MS;
}

/** Distance en mètres entre deux points (formule de haversine). */
export function distanceMetres(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const R = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Faut-il enregistrer cette nouvelle position ? (première fois, ancienne périmée, ou vrai déplacement) */
export function doitEnregistrer(ancienne: DernierePosition | null, nouvelle: DernierePosition): boolean {
  if (!ancienne || estPerimee(ancienne, nouvelle.date)) return true;
  return distanceMetres(ancienne, nouvelle) >= DEPLACEMENT_MIN_METRES;
}

/** « il y a 5 min », « il y a 2 h ». */
export function texteIlYA(date: number, maintenant: number): string {
  const min = Math.max(0, Math.round((maintenant - date) / 60000));
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  return `il y a ${Math.floor(min / 60)} h`;
}

/** Lien qui ouvre l'app Plans d'Apple sur la position (aucun service de carte tiers dans l'app). */
export function lienPlans(p: DernierePosition): string {
  return `https://maps.apple.com/?ll=${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}&q=${encodeURIComponent('Position de mon enfant')}`;
}
