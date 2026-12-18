import { useContext } from 'react';
import { contexteDurable } from './contexteDurable';
import { TrancheAge } from '../core/trancheAge';

/** Tranche d'âge de l'interface affichée (`null` côté parent). Règle la taille des boutons, etc. */
export const TrancheContexte = contexteDurable<TrancheAge | null>('trancheEcran', null);

export function useTranche(): TrancheAge | null {
  return useContext(TrancheContexte);
}
