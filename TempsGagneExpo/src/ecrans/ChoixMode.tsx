import { Pressable, StyleSheet, View } from 'react-native';
import { Mascotte } from '../core/mascotte';
import { useEtat } from '../etat/EtatApp';
import { EnTete, Icone } from '../ui/Elements';
import { useConfirmation } from '../ui/Confirmation';
import { Fond } from '../ui/Fond';
import { MascotteVue } from '../ui/Mascottes';
import { Pate } from '../ui/Pate';
import { Texte } from '../ui/Texte';
import { Couleurs } from '../ui/theme';

/** Premier lancement : « Je suis le parent » ou « C'est le téléphone de mon enfant ». */
export function ChoixMode() {
  const etat = useEtat();
  const [confirmation, demander] = useConfirmation();

  const confirmerEnfant = () =>
    demander({
      titre: 'Configurer cet iPhone pour ton enfant ?',
      texte: 'Cet iPhone doit être connecté au compte Apple de ton enfant, membre de ton Partage familial.',
      confirmer: "Oui, c'est son iPhone",
      onConfirmer: () => etat.choisirMode('enfant'),
    });

  return (
    <Fond>
      <EnTete
        mascotte="marmotte"
        pose="chrono"
        titre="Bienvenue dans Temps Gagné"
        texte="Les jeux et les réseaux sont en pause. Ton enfant gagne des minutes d'écran en réussissant des défis."
      />
      <Texte variante="sousTitre" centre>
        Sur quel iPhone es-tu ?
      </Texte>
      <CarteChoix
        mascotte="lumi"
        titre="Je suis le parent"
        texte="Sur ton iPhone : suivre le temps gagné, valider les tâches, régler les horaires."
        onPress={() => etat.choisirMode('parent')}
      />
      <CarteChoix
        mascotte="marmotte"
        titre="C'est le téléphone de mon enfant"
        texte="À configurer par toi, avec l'iPhone de ton enfant en main."
        onPress={confirmerEnfant}
      />
      {confirmation}
    </Fond>
  );
}

function CarteChoix({ mascotte, titre, texte, onPress }: { mascotte: Mascotte; titre: string; texte: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={titre} accessibilityHint={texte}>
      {({ pressed }) => (
        <Pate enfonce={pressed} styleInterieur={styles.carte}>
          <MascotteVue mascotte={mascotte} taille={64} anime={false} decorative />
          <View style={styles.textes}>
            <Texte variante="sousTitre">{titre}</Texte>
            <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
              {texte}
            </Texte>
          </View>
          <Icone nom="chevron-forward" />
        </Pate>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  carte: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20 },
  textes: { flex: 1, gap: 6 },
});
