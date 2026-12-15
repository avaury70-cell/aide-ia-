import * as Speech from 'expo-speech';

/**
 * Le seul son de l'app : la dictée. L'app lit un mot à voix haute, uniquement quand l'enfant
 * appuie sur le bouton « Écouter ». Aucun micro, jamais.
 */
export function lireMot(mot: string): void {
  Speech.stop();
  Speech.speak(mot, { language: 'fr-FR', rate: 0.85 });
}

export function arreterLecture(): void {
  Speech.stop();
}
