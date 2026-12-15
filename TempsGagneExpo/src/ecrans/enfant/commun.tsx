import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { texteBlocageEnfant } from '../../core/protection';
import { texteDuree } from '../../core/texte';
import { nomMarmotteDuProfil } from '../../core/profil';
import { resteMinutes, sessionEnCours } from '../../core/minutes';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { Bouton } from '../../ui/Bouton';
import { MascotteVue } from '../../ui/Mascottes';
import { BoutonRond, EnteteProfil } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs } from '../../ui/theme';

/** En-tête commun aux onglets de l'enfant : avatar, prénom, temps restant, cadenas de l'espace parent. */
export function EnteteEnfant() {
  const etat = useEtat();
  const prog = useProgression();
  const nom = etat.profil ? nomMarmotteDuProfil(etat.profil) : 'Nino';
  const reste = resteMinutes(prog.bilan, prog.maintenant);
  return (
    <EnteteProfil
      mascotte="marmotte"
      nomMarmotte={nom}
      titre={etat.profil?.prenom ?? ''}
      sousTitre={
        prog.blocage
          ? texteBlocageEnfant(prog.blocage).titre
          : sessionEnCours(prog.bilan) && prog.finPrevue !== null && prog.finPrevue - prog.maintenant <= 5 * 60000
            ? `Plus que ${texteDuree(Math.max(1, Math.ceil((prog.finPrevue - prog.maintenant) / 60000)))} !`
            : reste > 0
              ? `Il te reste ${texteDuree(reste)}`
              : `Avec ${nom}`
      }
      droite={<BoutonRond icone="lock-closed" libelle="Espace parent" onPress={() => router.push('/espace-parent')} />}
    />
  );
}

/** Carte affichée quand l'écran est bloqué : nuit, école, pause pour les yeux ou blocage du parent. */
export function CarteBlocage({ compacte }: { compacte?: boolean }) {
  const prog = useProgression();
  const b = prog.blocage;
  if (!b) return null;
  const t = texteBlocageEnfant(b);
  return (
    <CarteGrise>
      <View style={styles.ligne}>
        <MascotteVue mascotte="lenti" pose={b.raison === 'nuit' ? 'dodo' : undefined} taille={compacte ? 56 : 64} anime={false} decorative />
        <View style={{ flex: 1, gap: 4 }}>
          <Texte variante="corpsFort">{t.titre}</Texte>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            {t.texte}
          </Texte>
        </View>
      </View>
      <Bouton titre="Parent : changer les réglages" variante="secondaire" onPress={() => router.push('/espace-parent?onglet=reglages')} />
    </CarteGrise>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
