/** Résumé du choix d'apps, tel que renvoyé par le sélecteur d'Apple (nombres seulement : les apps sont anonymes). */
export type ResumeSelection = { applicationCount: number; categoryCount: number; webDomainCount: number };

export const SELECTION_VIDE: ResumeSelection = { applicationCount: 0, categoryCount: 0, webDomainCount: 0 };

export function selectionVide(s: ResumeSelection): boolean {
  return s.applicationCount + s.categoryCount + s.webDomainCount === 0;
}

/** « 3 apps, 2 catégories et 1 site » */
export function texteSelection(s: ResumeSelection): string {
  const morceaux = [
    [s.applicationCount, 'app', 'apps'],
    [s.categoryCount, 'catégorie', 'catégories'],
    [s.webDomainCount, 'site', 'sites'],
  ]
    .filter(([n]) => (n as number) > 0)
    .map(([n, un, plusieurs]) => `${n} ${(n as number) > 1 ? plusieurs : un}`);
  if (morceaux.length === 0) return 'Rien de choisi';
  if (morceaux.length === 1) return morceaux[0];
  return `${morceaux.slice(0, -1).join(', ')} et ${morceaux[morceaux.length - 1]}`;
}
