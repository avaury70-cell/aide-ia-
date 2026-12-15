/** Outils de texte communs (français). */

/** Minuscules sans accents. */
export function sansAccents(texte: string): string {
  return texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function estLettre(c: string): boolean {
  return /^\p{L}$/u.test(c);
}

/** Espaces superflus retirés. */
export function nettoyerEspaces(texte: string): string {
  return texte.split(/\s+/u).filter(Boolean).join(' ');
}

export function majusculeInitiale(texte: string): string {
  const [premier, ...reste] = Array.from(texte);
  return premier ? premier.toLocaleUpperCase('fr-FR') + reste.join('') : texte;
}

/** Nombre de caractères visibles (les emojis et accents comptent pour 1). */
export function longueur(texte: string): number {
  return Array.from(texte.normalize('NFC')).length;
}

/** Durée lisible : 30 → « 30 min », 60 → « 1 h », 90 → « 1 h 30 ». */
export function texteDuree(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m}`;
}

/** Accord simple : pluriel(3, 'essai') → « 3 essais ». */
export function pluriel(n: number, singulier: string, plurielMot = `${singulier}s`): string {
  return `${n} ${n > 1 ? plurielMot : singulier}`;
}
