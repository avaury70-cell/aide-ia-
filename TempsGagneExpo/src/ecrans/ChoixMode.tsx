import { Pressable, StyleSheet, View } from 'react-native';
import { Mascotte } from '../core/mascotte';
import { useEtat } from '../etat/EtatApp';
import { Icone } from '../ui/Elements';
import { useConfirmation } from '../ui/Confirmation';
import { PageVive, TitreSection } from '../ui/PageVive';
import { MascotteVue } from '../ui/Mascottes';
import { Pate } from '../ui/Pate';
import { Texte } from '../ui/Texte';
import { Couleurs, Formes } from '../ui/theme';

/** Premier lancement : « Je suis le parent » ou « C'est le téléphone de mon enfant ». */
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
    <PageVive
      entete={
        <View style={styles.accueil}>
          <MascotteVue mascotte="marmotte" pose="chrono" taille={130} />
          <Texte variante="grandTitre" centre couleur={Couleurs.blanc} accessibilityRole="header">
            Bienvenue dans Temps Gagné
          </Texte>
          <Texte centre couleur={Couleurs.blanc}>
            Le contrôle parental de ton enfant : temps d'écran, blocage, nuit, sites pour adultes, position et résultats.
          </Texte>
        </View>
      }
    >
      <TitreSection titre="Sur quel iPhone es-tu ?" />
      <CarteChoix
        mascotte="lumi"
        titre="Je suis le parent"
        texte="Sur ton iPhone : gérer son temps d'écran, bloquer son iPhone, voir où il est et ses résultats."
        onPress={() => etat.choisirMode('parent')}
      />
      <CarteChoix
        mascotte="marmotte"
        titre="C'est le téléphone de mon enfant"
        texte="À configurer par toi, avec l'iPhone de ton enfant en main."
        // Déjà configuré pour l'enfant : on y retourne directement, avec tout ce qui avait été réglé.
        onPress={etat.configuration.configurationTerminee ? () => etat.choisirMode('enfant') : confirmerEnfant}
      />
      {confirmation}
    </PageVive>
  );
}

function CarteChoix({ mascotte, titre, texte, onPress }: { mascotte: Mascotte; titre: string; texte: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={titre} accessibilityHint={texte}>
      {({ pressed }) => (
        <Pate couleur={pressed ? Couleurs.violetClair : Couleurs.carteGrise} plat rayon={Formes.rayonGrand} styleInterieur={styles.carte}>
          <View style={styles.bulle}>
            <MascotteVue mascotte={mascotte} taille={56} anime={false} decorative />
          </View>
          <View style={styles.textes}>
            <Texte variante="sousTitre">{titre}</Texte>
            <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
              {texte}
            </Texte>
          </View>
          <View style={styles.fleche}>
            <Icone nom="chevron-forward" couleur={Couleurs.blanc} />
          </View>
        </Pate>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  accueil: { alignItems: 'center', gap: 10, paddingTop: 8 },
  carte: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  bulle: { width: 72, height: 72, borderRadius: 36, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  fleche: { width: 36, height: 36, borderRadius: 18, backgroundColor: Couleurs.violet, alignItems: 'center', justifyContent: 'center' },
  textes: { flex: 1, gap: 6 },
});
