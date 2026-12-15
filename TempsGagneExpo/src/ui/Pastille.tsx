import { View } from 'react-native';
import { texteDuree } from '../core/texte';
import { Icone } from './Elements';
import { Texte } from './Texte';
import { Couleurs, Polices } from './theme';

/** Petite étiquette colorée (« Bientôt », « À valider »…). */
export function Pastille({ texte, couleur = Couleurs.violetClair, couleurTexte = Couleurs.encre }: { texte: string; couleur?: string; couleurTexte?: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: couleur, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}>
      <Texte variante="legende" couleur={couleurTexte} style={{ fontFamily: Polices.bold }}>
        {texte}
      </Texte>
    </View>
  );
}

/** Pastille orange du temps d'écran : « 25 min / 1 h ». */
export function PastilleTemps({ minutes, plafond }: { minutes: number; plafond?: number }) {
  const texte = plafond === undefined ? texteDuree(minutes) : `${texteDuree(minutes)} / ${texteDuree(plafond)}`;
  return (
    <View
      accessible
      accessibilityLabel={plafond === undefined ? `Temps : ${texteDuree(minutes)}` : `Temps gagné : ${texteDuree(minutes)} sur ${texteDuree(plafond)}`}
      style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Couleurs.temps, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}
    >
      <Icone nom="time" taille={18} couleur={Couleurs.blanc} />
      <Texte variante="corpsFort" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }}>
        {texte}
      </Texte>
    </View>
  );
}

/** Étiquette de récompense : « + 15 min ». */
export function EtiquetteMinutes({ minutes }: { minutes: number }) {
  return <Pastille texte={`+ ${texteDuree(minutes)}`} couleur={Couleurs.soleil} />;
}

/** Coche de validation : « Tâche validée ». */
export function Validation({ texte }: { texte: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: Couleurs.menthe, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
      <Icone nom="checkmark-circle" taille={20} couleur={Couleurs.succes} />
      <Texte variante="corpsFort" couleur={Couleurs.succes}>
        {texte}
      </Texte>
    </View>
  );
}

/** Barre de progression arrondie (valeur de 0 à 1). */
export function BarreProgression({ valeur, couleur = Couleurs.succes, libelle }: { valeur: number; couleur?: string; libelle?: string }) {
  const v = Math.max(0, Math.min(1, Number.isFinite(valeur) ? valeur : 0));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={libelle}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={{ height: 10, borderRadius: 5, backgroundColor: Couleurs.violetClair, overflow: 'hidden' }}
    >
      <View style={{ width: `${v * 100}%`, height: '100%', borderRadius: 5, backgroundColor: couleur }} />
    </View>
  );
}
