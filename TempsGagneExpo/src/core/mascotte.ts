import { TrancheAge } from './trancheAge';

/** « La bande » : une mascotte par partie de l'app. Son animal change avec l'âge de l'enfant (`ESPECES`). */
export type Mascotte = 'marmotte' | 'pixel' | 'tic' | 'lumi' | 'lenti';

export type PoseMarmotte = 'repos' | 'chrono' | 'bravo' | 'dodo';

export const INFO_MASCOTTE: Record<Mascotte, { nomFixe: string | null; role: string }> = {
  marmotte: { nomFixe: null, role: 'Guide du chemin du jour' },
  pixel: { nomFixe: 'Pixel', role: 'Les défis et les quiz' },
  tic: { nomFixe: 'Tic', role: 'Les tâches de la maison' },
  lumi: { nomFixe: 'Lumi', role: 'Le profil et les badges' },
  lenti: { nomFixe: 'Lenti', role: 'La pause et le mode nuit' },
};

/**
 * L'animal de chaque mascotte, selon l'âge (17/12/2026) : peluches douces chez les 3–5 ans, animaux
 * rigolos chez les 6–8 ans, aventuriers chez les 9–11 ans, style plus « stylé » chez les 12–14 ans.
 */
export const ESPECES: Record<TrancheAge, Record<Mascotte, string>> = {
  cabane: { marmotte: "l'ourson", pixel: 'le poussin', tic: 'le lapin', lumi: 'la licorne', lenti: 'le koala' },
  ile: { marmotte: 'le renard', pixel: 'le pingouin', tic: 'le hérisson', lumi: 'la coccinelle', lenti: 'le paresseux' },
  soleil: { marmotte: 'le lion', pixel: 'le robot', tic: 'la pieuvre', lumi: 'la chouette', lenti: 'le panda' },
  discussion: { marmotte: 'le loup', pixel: "l'alien pixel", tic: 'le raton laveur', lumi: 'le papillon', lenti: 'le chat' },
};

export function especeDe(m: Mascotte, tranche: TrancheAge): string {
  return ESPECES[tranche][m];
}

/** Nom affiché : pour la marmotte, le nom choisi par l'enfant. */
export function nomMascotte(m: Mascotte, nomMarmotte: string): string {
  return INFO_MASCOTTE[m].nomFixe ?? nomMarmotte;
}
