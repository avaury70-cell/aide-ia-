import { StyleSheet, View } from 'react-native';
import { Exercice } from '../../core/exercices';
import { Icone } from '../../ui/Elements';
import { Texte } from '../../ui/Texte';
import { Couleurs } from '../../ui/theme';
import { estImage } from './Reponses';

/** La règle du jeu en une phrase, selon la façon de jouer. */
export function regleDuJeu(e: Exercice, bienveillant: boolean): string {
  if (e.type === 'dictee') return 'Touche « Écouter le mot », puis choisis comment il s’écrit.';
  if (e.type === 'paires') {
    return bienveillant
      ? 'Touche deux images qui vont ensemble.'
      : 'Retourne deux cartes. Si elles vont ensemble, elles restent ouvertes. Retiens bien où elles sont !';
  }
  if (e.type === 'ordre') return 'Touche les cases dans le bon ordre : la première, puis la deuxième, et ainsi de suite.';
  if (e.ombre) return 'Regarde bien l’ombre, puis touche l’image qui se cache derrière.';
  const images = (e.choix ?? []).every(estImage);
  const base = images ? 'Lis la question, puis touche la bonne image.' : 'Lis la question, puis touche la bonne réponse.';
  if (e.chrono) return `${base} Vite, réponds avant la fin du chrono !`;
  if (bienveillant) return `${base} Tu peux réessayer autant que tu veux.`;
  return base;
}

/** Carte « Comment jouer », toujours visible pendant la partie. */
export function CommentJouer({ exercice, bienveillant, objectif }: { exercice: Exercice; bienveillant: boolean; objectif?: string }) {
  const regle = regleDuJeu(exercice, bienveillant);
  return (
    <View style={styles.carte} accessible accessibilityLabel={`Comment jouer : ${regle}${objectif ? ` ${objectif}` : ''}`}>
      <Icone nom="bulb-outline" taille={22} couleur={Couleurs.violet} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texte variante="legende" couleur={Couleurs.violet} style={{ fontWeight: '800' }}>
          Comment jouer
        </Texte>
        <Texte variante="legende" couleur={Couleurs.encre}>{regle}</Texte>
        {objectif ? (
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>{objectif}</Texte>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: Couleurs.violetClair,
    borderRadius: 18,
    padding: 12,
  },
});
