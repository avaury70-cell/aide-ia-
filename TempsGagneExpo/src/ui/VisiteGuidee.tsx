import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bouton } from './Bouton';
import { Icone } from './Elements';
import { Texte } from './Texte';
import { Couleurs, Polices, alpha } from './theme';

/**
 * Visite guidée de l'espace parent (18/12/2026, « guide et tuto ») : au premier passage, quelques
 * écrans montrent l'essentiel (temps, blocage de l'iPhone, blocage des apps, suivi) ; le reste se découvre
 * ensuite. On peut la revoir dans Réglages › « Revoir la visite guidée ».
 */
const CLE_VISITE = 'tg.visite-parent-vue';

type Etape = { icone: string; couleurs: [string, string]; titre: string; texte: string };

function etapes(prenom: string): Etape[] {
  return [
    {
      icone: 'shield-checkmark',
      couleurs: ['#8C72FF', '#5B3FD9'],
      titre: 'Bienvenue dans l’espace parent',
      texte: `En 30 secondes, voici l'essentiel pour protéger ${prenom}.`,
    },
    {
      icone: 'hourglass',
      couleurs: ['#FF8A3D', '#D9560F'],
      titre: 'Son temps, en direct',
      texte: `Tout en haut : le temps d'écran qu'il reste à ${prenom} aujourd'hui. « Donner du temps » ou « Retirer du temps » en un geste.`,
    },
    {
      icone: 'lock-closed',
      couleurs: ['#FF6B8A', '#C92A55'],
      titre: 'Bloquer l’iPhone',
      texte: 'Le bouton rose bloque toutes les apps tout de suite : 30 min, 1 h, jusqu’au lever, ou jusqu’à ce que tu débloques.',
    },
    {
      icone: 'apps',
      couleurs: ['#4F7BFF', '#3A4FD6'],
      titre: 'Blocage des applications',
      texte: `Les apps que tu choisis sont bloquées dès que son temps d'écran est fini. Un interrupteur pour activer ou désactiver.`,
    },
    {
      icone: 'stats-chart',
      couleurs: ['#2FC58A', '#12875A'],
      titre: 'Suivi et bilan de la semaine',
      texte: 'Plus bas : le bilan des 7 derniers jours, et l’historique jour par jour de tout ce qui s’est passé.',
    },
    {
      icone: 'compass',
      couleurs: ['#8C72FF', '#5B3FD9'],
      titre: 'Le reste, à ton rythme',
      texte: 'Nuit, école, pause des yeux, position, tâches et résultats : dans les onglets en bas, à découvrir quand tu veux.',
    },
  ];
}

/** Montre la visite au premier passage. `revoir()` la relance. */
export function useVisiteGuidee(): { visible: boolean; fermer: () => void; revoir: () => void } {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let actif = true;
    AsyncStorage.getItem(CLE_VISITE)
      .then((v) => {
        if (actif && !v) setVisible(true);
      })
      .catch(() => {});
    return () => {
      actif = false;
    };
  }, []);
  return {
    visible,
    fermer: () => {
      setVisible(false);
      AsyncStorage.setItem(CLE_VISITE, '1').catch(() => {});
    },
    revoir: () => setVisible(true),
  };
}

export function VisiteGuidee({ visible, fermer, prenom }: { visible: boolean; fermer: () => void; prenom: string }) {
  const liste = etapes(prenom);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (visible) setN(0);
  }, [visible]);
  const e = liste[Math.min(n, liste.length - 1)];
  const derniere = n >= liste.length - 1;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={fermer}>
      <View style={styles.fond}>
        <View style={styles.carte} accessibilityViewIsModal>
          <View style={styles.haut}>
            <Texte variante="legende" couleur={Couleurs.texteSecondaire} style={{ fontFamily: Polices.bold }}>
              {n + 1} sur {liste.length}
            </Texte>
            {derniere ? null : (
              <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Passer la visite" hitSlop={12}>
                <Texte variante="corpsFort" couleur={Couleurs.violet}>
                  Passer
                </Texte>
              </Pressable>
            )}
          </View>
          <LinearGradient colors={e.couleurs} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bulle}>
            <Icone nom={e.icone} taille={44} couleur={Couleurs.blanc} />
          </LinearGradient>
          <Texte variante="titre" centre accessibilityRole="header" style={{ fontFamily: Polices.extraBold }}>
            {e.titre}
          </Texte>
          <Texte centre couleur={Couleurs.texteSecondaire}>
            {e.texte}
          </Texte>
          <View style={styles.points} accessible accessibilityLabel={`Étape ${n + 1} sur ${liste.length}`}>
            {liste.map((x, i) => (
              <View key={x.titre} style={[styles.point, i === n && styles.pointActif]} />
            ))}
          </View>
          <Bouton titre={derniere ? "C'est parti !" : 'Suivant'} onPress={() => (derniere ? fermer() : setN(n + 1))} />
          {n > 0 ? <Bouton titre="Retour" variante="secondaire" onPress={() => setN(n - 1)} /> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: alpha('#1B1640', 0.55), justifyContent: 'center', padding: 20 },
  carte: { backgroundColor: Couleurs.blanc, borderRadius: 32, padding: 22, gap: 14, alignItems: 'stretch' },
  haut: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bulle: { width: 92, height: 92, borderRadius: 30, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  points: { flexDirection: 'row', gap: 6, alignSelf: 'center' },
  point: { width: 8, height: 8, borderRadius: 4, backgroundColor: Couleurs.bordure },
  pointActif: { width: 22, backgroundColor: Couleurs.violet },
});
