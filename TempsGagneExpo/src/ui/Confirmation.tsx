import { ReactElement, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Bouton } from './Bouton';
import { Carte } from './Pate';
import { Texte } from './Texte';
import { Couleurs } from './theme';

export type DemandeConfirmation = {
  titre: string;
  texte?: string;
  /** Texte du bouton qui confirme (ex. « Réinitialiser »). */
  confirmer: string;
  /** Texte du bouton qui annule. Par défaut : « Annuler ». `null` : simple information, un seul bouton. */
  annuler?: string | null;
  onConfirmer: () => void;
};

/**
 * Fenêtre de confirmation aux couleurs de l'app. Remplace la fenêtre système (Alert) :
 * même rôle, mais elle s'affiche partout (iPhone, Expo Go, aperçu web de Snack).
 *
 * Utilisation :
 *   const [confirmation, demander] = useConfirmation();
 *   demander({ titre: '…', confirmer: 'Oui', onConfirmer: () => … });
 *   … puis placer {confirmation} dans l'écran.
 */
export function useConfirmation(): [ReactElement, (demande: DemandeConfirmation) => void] {
  const [demande, setDemande] = useState<DemandeConfirmation | null>(null);
  const fermer = () => setDemande(null);

  const element = (
    <Modal visible={demande !== null} transparent animationType="fade" onRequestClose={fermer}>
      <View style={styles.voile}>
        {demande ? (
          <Carte style={styles.carte}>
            <View accessible accessibilityRole="alert" style={styles.textes}>
              <Texte variante="titre" centre>
                {demande.titre}
              </Texte>
              {demande.texte ? (
                <Texte centre couleur={Couleurs.texteSecondaire}>
                  {demande.texte}
                </Texte>
              ) : null}
            </View>
            <Bouton
              titre={demande.confirmer}
              onPress={() => {
                const action = demande.onConfirmer;
                fermer();
                action();
              }}
            />
            {demande.annuler === null ? null : (
              <Bouton titre={demande.annuler ?? 'Annuler'} variante="secondaire" onPress={fermer} />
            )}
          </Carte>
        ) : null}
      </View>
    </Modal>
  );

  return [element, setDemande];
}

const styles = StyleSheet.create({
  voile: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(42, 33, 69, 0.45)' },
  carte: { maxWidth: 480, width: '100%', alignSelf: 'center' },
  textes: { gap: 8, marginBottom: 8 },
});
