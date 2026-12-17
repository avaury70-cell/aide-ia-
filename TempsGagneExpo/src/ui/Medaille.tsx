import { Image, View } from 'react-native';
import { Medaille, NOM_MEDAILLE } from '../core/rangs';

// Médailles : images 3D « Fluent Emoji » de Microsoft (licence MIT, voir src/images/LICENCE-fluent-emoji.txt).
const IMAGES: Record<Medaille, number> = {
  bronze: require('../images/recompenses/bronze.png'),
  argent: require('../images/recompenses/argent.png'),
  or: require('../images/recompenses/or.png'),
  trophee: require('../images/recompenses/trophee.png'),
  diamant: require('../images/recompenses/diamant.png'),
};

const ETOILE = require('../images/recompenses/etoile.png');

/** Une médaille ; grisée et pâle si elle n'est pas encore gagnée. */
export function MedailleVue({ medaille, taille = 48, gagnee = true }: { medaille: Medaille; taille?: number; gagnee?: boolean }) {
  return (
    <View
      accessible
      accessibilityLabel={`${NOM_MEDAILLE[medaille]}${gagnee ? '' : ', pas encore gagnée'}`}
      style={{ width: taille, height: taille, opacity: gagnee ? 1 : 0.25 }}
    >
      <Image source={IMAGES[medaille]} style={{ width: taille, height: taille }} resizeMode="contain" />
    </View>
  );
}

/** Petite étoile brillante (décoration). */
export function EtoileVue({ taille = 32 }: { taille?: number }) {
  return <Image source={ETOILE} style={{ width: taille, height: taille }} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
}
