import { ReactNode } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FournisseurEtat, useEtat } from '../etat/EtatApp';
import { TrancheDesMascottes } from '../ui/Mascottes';
import { FournisseurProgression } from '../etat/Progression';
import { FournisseurFamille } from '../etat/synchro/Famille';
import { FournisseurSynchroEnfant } from '../etat/synchro/SynchroEnfant';

/** Les mascottes prennent l'animal qui correspond à l'âge de l'enfant de cet iPhone. */
function MascottesDuProfil({ children }: { children: ReactNode }) {
  const etat = useEtat();
  return <TrancheDesMascottes.Provider value={etat.profil?.tranche ?? null}>{children}</TrancheDesMascottes.Provider>;
}

export default function Racine() {
  // Polices rangées dans l'app (src/polices, licence SIL OFL) depuis le 18/12/2026 : Snack n'arrivait parfois pas à
  // télécharger le paquet @expo-google-fonts sur iPhone (« Unable to fetch module @expo-google-fonts~nunito »).
  const [policesChargees, erreur] = useFonts({
    Nunito_500Medium: require('../polices/Nunito_500Medium.ttf'),
    Nunito_600SemiBold: require('../polices/Nunito_600SemiBold.ttf'),
    Nunito_700Bold: require('../polices/Nunito_700Bold.ttf'),
    Nunito_800ExtraBold: require('../polices/Nunito_800ExtraBold.ttf'),
    Baloo2_500Medium: require('../polices/Baloo2_500Medium.ttf'),
    Baloo2_600SemiBold: require('../polices/Baloo2_600SemiBold.ttf'),
    Baloo2_700Bold: require('../polices/Baloo2_700Bold.ttf'),
    Baloo2_800ExtraBold: require('../polices/Baloo2_800ExtraBold.ttf'),
  });

  // Pas d'expo-splash-screen ici (17/12/2026) : Snack n'arrivait parfois pas à le télécharger sur iPhone
  // (« Unable to fetch module expo-splash-screen »). L'écran de lancement disparaît tout seul.
  if (!policesChargees && !erreur) return null;

  return (
    <SafeAreaProvider>
      <FournisseurEtat>
        <MascottesDuProfil>
          <FournisseurProgression>
            <FournisseurSynchroEnfant>
              <FournisseurFamille>
                <StatusBar style="dark" />
                <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
                  <Stack.Screen name="index" />
                  <Stack.Screen name="charte" options={{ animation: 'slide_from_right' }} />
                  {/* Plein écran, sans « glisser vers le bas pour fermer » (18/12/2026) : en faisant défiler la page vers le bas, le parent la fermait sans le vouloir. On ferme avec la croix. */}
                  <Stack.Screen name="espace-parent" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
                  <Stack.Screen name="enfant" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
                </Stack>
              </FournisseurFamille>
            </FournisseurSynchroEnfant>
          </FournisseurProgression>
        </MascottesDuProfil>
      </FournisseurEtat>
    </SafeAreaProvider>
  );
}
