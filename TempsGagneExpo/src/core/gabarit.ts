import { sansAccents } from './texte';

/**
 * Textes où le nom de la marmotte est remplacé par celui choisi par l'enfant.
 * - `{marmotte}` → « Nino »
 * - `{de marmotte}` → « de Nino » ou « d'Éclair » (élision devant une voyelle)
 * - `{que marmotte}` → « que Nino » ou « qu'Orion »
 */
export function rendreGabarit(texte: string, nom: string): string {
  const elide = commenceParVoyelle(nom);
  return texte
    .replaceAll('{de marmotte}', elide ? `d'${nom}` : `de ${nom}`)
    .replaceAll('{que marmotte}', elide ? `qu'${nom}` : `que ${nom}`)
    .replaceAll('{marmotte}', nom);
}

export function commenceParVoyelle(mot: string): boolean {
  const premiere = sansAccents(Array.from(mot)[0] ?? '');
  return ['a', 'e', 'i', 'o', 'u', 'y'].includes(premiere);
}
