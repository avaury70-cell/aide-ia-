import { createContext, useContext } from 'react';
import { TrancheAge } from '../core/trancheAge';

/** Tranche d'âge de l'interface affichée (`null` côté parent). Règle la taille des boutons, etc. */
export const TrancheContexte = createContext<TrancheAge | null>(null);

export function useTranche(): TrancheAge | null {
  return useContext(TrancheContexte);
}
