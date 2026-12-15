import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { rendreGabarit } from '../core/gabarit';
import { nomMarmotteDuProfil } from '../core/profil';
import { useEtat } from '../etat/EtatApp';
import { Icone } from '../ui/Elements';
import { Fond } from '../ui/Fond';
import { MascotteVue } from '../ui/Mascottes';
import { Carte } from '../ui/Pate';
import { Pastille } from '../ui/Pastille';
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

  return (
    <Fond tranche={tranche}>
      <View style={styles.haut}>
        <Pressable
          onPress={() => router.push('/espace-parent')}
          accessibilityRole="button"
          accessibilityLabel="Espace parent"
          hitSlop={12}
          style={styles.cadenas}
        >
          <Icone nom="lock-closed" taille={22} couleur={sombre ? '#FFFFFF' : Couleurs.violet} />
        </Pressable>
      </View>

      <View style={styles.centre}>
        <MascotteVue mascotte="marmotte" nomMarmotte={nom} taille={170} />
        <Texte variante="grandTitre" centre couleur={sombre ? '#FFFFFF' : Couleurs.encre}>
          Salut {profil?.prenom} !
        </Texte>
        <Texte centre couleur={sombre ? 'rgba(255,255,255,0.85)' : Couleurs.texteSecondaire}>
          {rendreGabarit("{marmotte} t'attend pour gagner du temps.", nom)}
        </Texte>
      </View>

      {etat.autorisation !== 'accordee' ? (
        <Carte couleur={Couleurs.peche}>
          <Texte variante="corpsFort">⚠️ La pause ne fonctionne plus</Texte>
          <Texte>L'autorisation Temps d'écran a été retirée. Demande à ton parent.</Texte>
        </Carte>
      ) : null}

      <Carte couleur={pause ? Couleurs.blanc : Couleurs.menthe}>
        <View style={styles.ligne} accessible>
          <MascotteVue mascotte="lenti" pose={pause ? 'dodo' : 'repos'} taille={60} anime={false} decorative />
          <View style={{ flex: 1, gap: 4 }}>
            <Texte variante="corpsFort">{pause ? 'Tes apps sont en pause' : 'Pause suspendue par ton parent'}</Texte>
            <Texte variante="legende">{pause ? 'Réussis des défis pour gagner du temps.' : 'Tes apps sont ouvertes pour le moment.'}</Texte>
          </View>
        </View>
      </Carte>

      <Carte couleur={Couleurs.soleil}>
        <View style={styles.ligne} accessible>
          <MascotteVue mascotte="pixel" taille={60} anime={false} decorative />
          <View style={{ flex: 1, gap: 6 }}>
            <Pastille texte="Bientôt" couleur={Couleurs.blanc} />
            <Texte variante="corpsFort">Les défis arrivent très vite avec Pixel !</Texte>
          </View>
        </View>
      </Carte>
    </Fond>
  );
}

const styles = StyleSheet.create({
  haut: { flexDirection: 'row', justifyContent: 'flex-end' },
  cadenas: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  centre: { alignItems: 'center', gap: 10 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
