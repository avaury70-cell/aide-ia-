import { Context, createContext } from 'react';

/**
 * Contexte React qui survit aux rechargements de code (18/12/2026). Dans Expo Snack, une mise à jour du code
 * peut réexécuter un fichier : `createContext` y fabriquait alors un nouveau contexte, différent de celui du
 * fournisseur déjà affiché, et l'app plantait (« useEtat doit être utilisé dans <FournisseurEtat> »).
 * Ici, chaque contexte est rangé sous son nom et réutilisé.
 */
const registre: Record<string, unknown> = (() => {
  const g = globalThis as unknown as { __contextesTempsGagne?: Record<string, unknown> };
  if (!g.__contextesTempsGagne) g.__contextesTempsGagne = {};
  return g.__contextesTempsGagne;
})();

export function contexteDurable<T>(nom: string, defaut: T): Context<T> {
  const existant = registre[nom];
  if (existant) return existant as Context<T>;
  const c = createContext<T>(defaut);
  registre[nom] = c;
  return c;
}
