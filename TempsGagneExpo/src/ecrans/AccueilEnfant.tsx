import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { rendreGabarit } from '../core/gabarit';
import { nomMarmotteDuProfil } from '../core/profil';
import { texteDuree } from '../core/texte';
import { INFO_TRANCHE } from '../core/trancheAge';
import { useEtat } from '../etat/EtatApp';
import { Icone } from '../ui/Elements';
import { Fond } from '../ui/Fond';
import { MascotteVue } from '../ui/Mascottes';
import { Carte, Pate } from '../ui/Pate';
import { BarreProgression, Pastille, PastilleTemps } from '../ui/Pastille';
import { Texte } from '../ui/Texte';
import { Couleurs } from '../ui/theme';

/** Accueil de l'enfant (provisoire). Les 4 interfaces par âge et les défis arrivent aux étapes 4 et 5. */
export function AccueilEnfant() {
  const etat = useEtat();
  const profil = etat.profil;
  const tranche = profil?.tranche ?? 'ile';
  const nom = profil ? nomMarmotteDuProfil(profil) : 'Nino';
  const sombre = tranche === 'discussion';
  const pause = etat.configuration.pauseActive;

  const plafond = INFO_TRANCHE[tranche].plafondParDefautMinutes;
  // Le moteur des minutes arrive à l'étape 3 : pour l'instant, rien n'est encore gagné.
  const minutesGagnees = 0;
  const couleurTexte = sombre ? Couleurs.blanc : Couleurs.encre;

  return (
    <Fond tranche={tranche}>
      <Pate style={styles.entete} styleInterieur={styles.enteteInterieur}>
        <View style={styles.avatar}>
          <MascotteVue mascotte="marmotte" nomMarmotte={nom} taille={52} anime={false} decorative />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Texte variante="sousTitre">{profil?.prenom}</Texte>
          <PastilleTemps minutes={minutesGagnees} plafond={plafond} />
        </View>
        <Pressable
          onPress={() => router.push('/espace-parent')}
          accessibilityRole="button"
          accessibilityLabel="Espace parent"
          hitSlop={12}
          style={styles.cadenas}
        >
          <Icone nom="lock-closed" taille={20} couleur={Couleurs.violet} />
        </Pressable>
      </Pate>

      <View style={styles.centre}>
        <MascotteVue mascotte="marmotte" nomMarmotte={nom} taille={150} />
        <Texte variante="grandTitre" centre couleur={couleurTexte}>
          Salut {profil?.prenom} !
        </Texte>
        <Texte centre couleur={sombre ? 'rgba(255,255,255,0.85)' : Couleurs.texteSecondaire}>
          {rendreGabarit("{marmotte} t'attend pour gagner du temps.", nom)}
        </Texte>
      </View>

      {etat.autorisation !== 'accordee' ? (
        <Carte couleur={Couleurs.peche}>
          <Texte variante="corpsFort">La pause ne fonctionne plus</Texte>
          <Texte>L'autorisation Temps d'écran a été retirée. Demande à ton parent.</Texte>
        </Carte>
      ) : null}

      <Carte>
        <View style={styles.ligne} accessible>
          <MascotteVue mascotte="lenti" pose={pause ? 'dodo' : 'repos'} taille={56} anime={false} decorative />
          <View style={{ flex: 1, gap: 6 }}>
            <Pastille
              texte={pause ? 'Apps en pause' : 'Apps ouvertes'}
              couleur={pause ? Couleurs.peche : Couleurs.menthe}
              couleurTexte={pause ? Couleurs.encre : Couleurs.succes}
            />
            <Texte variante="corpsFort">{pause ? 'Tes jeux font une pause' : 'Pause suspendue par ton parent'}</Texte>
            <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
              {pause ? 'Réussis des défis pour gagner du temps.' : 'Tes apps sont ouvertes pour le moment.'}
            </Texte>
          </View>
        </View>
      </Carte>

      <Carte>
        <View style={styles.ligne} accessible>
          <MascotteVue mascotte="pixel" taille={56} anime={false} decorative />
          <View style={{ flex: 1, gap: 6 }}>
            <Pastille texte="Bientôt" />
            <Texte variante="corpsFort">Les défis arrivent très vite avec Pixel !</Texte>
          </View>
        </View>
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Temps gagné aujourd'hui : {texteDuree(minutesGagnees)} sur {texteDuree(plafond)}
        </Texte>
        <BarreProgression valeur={minutesGagnees / plafond} libelle="Temps gagné aujourd'hui" />
      </Carte>
    </Fond>
  );
}

const styles = StyleSheet.create({
  entete: { borderRadius: 24 },
  enteteInterieur: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: Couleurs.violetClair, alignItems: 'center', justifyContent: 'center' },
  cadenas: { width: 44, height: 44, borderRadius: 22, backgroundColor: Couleurs.violetClair, alignItems: 'center', justifyContent: 'center' },
  centre: { alignItems: 'center', gap: 10 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
