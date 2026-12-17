import { ReactNode, useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { Baloo2_500Medium, Baloo2_600SemiBold, Baloo2_700Bold, Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FournisseurEtat, useEtat } from '../etat/EtatApp';
import { TrancheDesMascottes } from '../ui/Mascottes';
import { FournisseurProgression } from '../etat/Progression';
import { FournisseurFamille } from '../etat/synchro/Famille';
import { FournisseurSynchroEnfant } from '../etat/synchro/SynchroEnfant';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Les mascottes prennent l'animal qui correspond à l'âge de l'enfant de cet iPhone. */
function MascottesDuProfil({ children }: { children: ReactNode }) {
  const etat = useEtat();
  return <TrancheDesMascottes.Provider value={etat.profil?.tranche ?? null}>{children}</TrancheDesMascottes.Provider>;
}

export default function Racine() {
  const [policesChargees, erreur] = useFonts({
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Baloo2_500Medium,
    Baloo2_600SemiBold,
    Baloo2_700Bold,
    Baloo2_800ExtraBold,
  });

  useEffect(() => {
    if (policesChargees || erreur) SplashScreen.hideAsync().catch(() => {});
  }, [policesChargees, erreur]);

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
                  <Stack.Screen name="espace-parent" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
                  <Stack.Screen name="enfant" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
                </Stack>
              </FournisseurFamille>
            </FournisseurSynchroEnfant>
          </FournisseurProgression>
        </MascottesDuProfil>
      </FournisseurEtat>
    </SafeAreaProvider>
  );
}
