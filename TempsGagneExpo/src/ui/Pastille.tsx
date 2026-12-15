import { View } from 'react-native';
import { Texte } from './Texte';
import { Couleurs, Polices } from './theme';

/** Petite étiquette colorée (« +20 min », « À valider »…). */
export function Pastille({ texte, couleur = Couleurs.menthe }: { texte: string; couleur?: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: couleur, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
      <Texte variante="legende" style={{ fontFamily: Polices.bold }}>
        {texte}
      </Texte>
    </View>
  );
}
