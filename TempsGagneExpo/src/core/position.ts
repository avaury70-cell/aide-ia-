/**
 * Localisation (décision du 15/12/2026, étendue le 17/12/2026) : désactivée par défaut, activée par le parent.
 * La dernière position et les trajets des dernières 24 h sont gardés (chiffrés dans le trousseau), puis effacés.
 * Une position n'est notée que quand l'enfant se déplace de 200 m ou plus (pas de suivi permanent).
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

/** Un point des trajets des dernières 24 h (demande du 17/12/2026 : « historique de localisation »). */
export type PointTrajet = { latitude: number; longitude: number; date: number; adresse: string | null };

/** Au plus 24 points gardés (le trousseau d'iOS n'aime pas les gros textes). */
export const POINTS_TRAJET = 24;

/** Les points des dernières 24 h, du plus ancien au plus récent. */
export function trajetRecent(trajet: PointTrajet[], maintenant: number): PointTrajet[] {
  return trajet.filter((x) => maintenant - x.date <= DUREE_CONSERVATION_MS).sort((a, b) => a.date - b.date);
}

/** Ajoute une nouvelle position au trajet (les points de plus de 24 h partent). */
export function ajouterAuTrajet(trajet: PointTrajet[], p: DernierePosition): PointTrajet[] {
  const arrondi = (x: number) => Math.round(x * 100000) / 100000;
  const point: PointTrajet = { latitude: arrondi(p.latitude), longitude: arrondi(p.longitude), date: p.date, adresse: p.adresse ? p.adresse.slice(0, 40) : null };
  return [...trajetRecent(trajet, p.date), point].slice(-POINTS_TRAJET);
}

/** Distance parcourue (mètres), heure de départ et d'arrivée. */
export function resumeTrajet(trajet: PointTrajet[]): { distance: number; debut: number | null; fin: number | null } {
  let distance = 0;
  for (let i = 1; i < trajet.length; i++) distance += distanceMetres(trajet[i - 1], trajet[i]);
  return { distance, debut: trajet.length ? trajet[0].date : null, fin: trajet.length ? trajet[trajet.length - 1].date : null };
}

/** « 850 m », « 2,4 km ». */
export function texteDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`;
  return `${(Math.round(metres / 100) / 10).toString().replace('.', ',')} km`;
}

/** Lien qui ouvre l'app Plans d'Apple sur un point du trajet. */
export function lienPlansPoint(p: PointTrajet): string {
  return `https://maps.apple.com/?ll=${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}&q=${encodeURIComponent('Mon enfant est passé ici')}`;
}
