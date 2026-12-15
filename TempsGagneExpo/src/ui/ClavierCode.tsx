import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LONGUEUR_CODE } from '../core/codeParent';
import { useEtat } from '../etat/EtatApp';
import { Pate } from './Pate';
import { Texte } from './Texte';
import { Couleurs } from './theme';

const TOUCHES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

/** Pavé numérique pour le code parent (4 chiffres). La saisie s'efface une fois complète. */
export function ClavierCode({
  titre,
  message,
  erreur,
  surCodeComplet,
}: {
  titre: string;
  message?: string;
  erreur?: string | null;
  surCodeComplet: (code: string) => void;
}) {
  const [saisie, setSaisie] = useState('');

  const appuyer = (touche: string) => {
    Haptics.selectionAsync().catch(() => {});
    if (touche === '⌫') {
      setSaisie((s) => s.slice(0, -1));
      return;
    }
    if (saisie.length >= LONGUEUR_CODE) return;
    const nouvelle = saisie + touche;
    setSaisie(nouvelle);
    if (nouvelle.length === LONGUEUR_CODE) {
      setTimeout(() => {
        setSaisie('');
        surCodeComplet(nouvelle);
      }, 150);
    }
  };

  return (
    <View style={styles.conteneur}>
      <View style={{ gap: 8 }}>
        <Texte variante="titre" centre accessibilityRole="header">
          {titre}
        </Texte>
        {message ? (
          <Texte centre couleur={Couleurs.texteSecondaire}>
            {message}
          </Texte>
        ) : null}
      </View>

      <View style={styles.points} accessible accessibilityLabel={`${saisie.length} chiffre${saisie.length > 1 ? 's' : ''} sur 4`}>
        {Array.from({ length: LONGUEUR_CODE }, (_, i) => (
          <View key={i} style={[styles.point, { backgroundColor: i < saisie.length ? Couleurs.violet : Couleurs.blanc }]} />
        ))}
      </View>

      {erreur ? (
        <Texte variante="corpsFort" centre couleur={Couleurs.violetPresse} accessibilityLiveRegion="polite">
          {erreur}
        </Texte>
      ) : null}

      <View style={styles.grille}>
        {TOUCHES.map((touche, i) =>
          touche === '' ? (
            <View key={i} style={styles.touche} />
          ) : (
            <Pressable
              key={i}
              onPress={() => appuyer(touche)}
              accessibilityRole="button"
              accessibilityLabel={touche === '⌫' ? 'Effacer' : touche}
            >
              {({ pressed }) => (
                <Pate rayon={39} enfonce={pressed} style={styles.touche} styleInterieur={styles.centre}>
                  <Texte variante="titre">{touche}</Texte>
                </Pate>
              )}
            </Pressable>
          ),
        )}
      </View>
    </View>
  );
}

/** Vérification du code parent, avec blocage progressif après 5 erreurs. */
export function VerificationCode({ titre = 'Code parent', message = 'Seul ton parent connaît ce code.', surSucces }: { titre?: string; message?: string; surSucces: () => void }) {
  const etat = useEtat();
  const [erreur, setErreur] = useState<string | null>(null);
  return (
    <ClavierCode
      titre={titre}
      message={message}
      erreur={erreur}
      surCodeComplet={async (code) => {
        const r = await etat.verifierCodeParent(code);
        if (r.type === 'bon') {
          setErreur(null);
          surSucces();
        } else if (r.type === 'mauvais') {
          setErreur(`Ce n'est pas le bon code. Encore ${r.essaisRestants} essai${r.essaisRestants > 1 ? 's' : ''}.`);
        } else {
          const secondes = Math.max(1, Math.ceil((r.jusqua - Date.now()) / 1000));
          setErreur(secondes >= 60 ? `Trop d'essais. Réessaie dans ${Math.ceil(secondes / 60)} min.` : `Trop d'essais. Réessaie dans ${secondes} s.`);
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  conteneur: { gap: 24, alignItems: 'center' },
  points: { flexDirection: 'row', gap: 18 },
  point: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: Couleurs.violet },
  grille: { flexDirection: 'row', flexWrap: 'wrap', width: 3 * 78 + 2 * 22, columnGap: 22, rowGap: 16 },
  touche: { width: 78, height: 78 },
  centre: { alignItems: 'center', justifyContent: 'center' },
});
