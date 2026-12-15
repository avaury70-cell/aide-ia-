/** « La bande » : une mascotte par partie de l'app. */
export type Mascotte = 'marmotte' | 'pixel' | 'tic' | 'lumi' | 'lenti';

export type PoseMarmotte = 'repos' | 'chrono' | 'bravo' | 'dodo';

export const INFO_MASCOTTE: Record<Mascotte, { nomFixe: string | null; espece: string; role: string }> = {
  marmotte: { nomFixe: null, espece: 'la marmotte', role: 'Guide du chemin du jour' },
  pixel: { nomFixe: 'Pixel', espece: 'le robot-sablier', role: 'Les défis et les quiz' },
  tic: { nomFixe: 'Tic', espece: 'le hérisson', role: 'Les tâches de la maison' },
  lumi: { nomFixe: 'Lumi', espece: 'la luciole', role: 'Le profil et les badges' },
  lenti: { nomFixe: 'Lenti', espece: 'le paresseux', role: 'La pause et le mode nuit' },
};

/** Nom affiché : pour la marmotte, le nom choisi par l'enfant. */
export function nomMascotte(m: Mascotte, nomMarmotte: string): string {
  return INFO_MASCOTTE[m].nomFixe ?? nomMarmotte;
}
