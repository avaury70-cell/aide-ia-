import { StyleSheet, View } from 'react-native';
import { resteMinutes, sessionEnCours } from '../../core/minutes';
import { texteHeure } from '../../core/horaires';
import { texteDuree } from '../../core/texte';
import { useProgression } from '../../etat/Progression';
import { AnneauTemps } from '../../ui/AnneauTemps';
import { Bouton } from '../../ui/Bouton';
import { CarteGrise } from '../../ui/Pate';
import { texteHorloge } from '../../core/protection';
import { CarteBlocage } from './commun';
import { BarreProgression } from '../../ui/Pastille';
import { Texte } from '../../ui/Texte';
import { Couleurs } from '../../ui/theme';

/** Le cercle du temps d'écran restant, et le bouton pour l'utiliser. */
export function CercleTemps({ taille = 230 }: { taille?: number }) {
  const prog = useProgression();
  const reste = resteMinutes(prog.bilan, prog.maintenant);
  const part = prog.bilan.gagnees > 0 ? reste / prog.bilan.gagnees : 0;
  return (
    <View style={{ alignItems: 'center' }} accessible accessibilityLabel={`Il te reste ${texteDuree(reste)} de temps d'écran`}>
      <AnneauTemps part={part} taille={taille}>
        <Texte variante="grandChiffre" centre couleur={Couleurs.encre}>
          {reste}
        </Texte>
        <Texte variante="corpsFort" centre couleur={Couleurs.texteSecondaire}>
          {reste > 1 ? 'minutes' : 'minute'}
        </Texte>
      </AnneauTemps>
    </View>
  );
}

/** Bouton « Utiliser mon temps » / « Remettre la pause ». */
export function BoutonTemps({ variante = 'orange' }: { variante?: 'orange' | 'blanc' }) {
  const prog = useProgression();
  const reste = resteMinutes(prog.bilan, prog.maintenant);
  if (prog.blocage) return null;
  if (sessionEnCours(prog.bilan)) return <Bouton titre="Remettre la pause" variante="secondaire" onPress={prog.remettrePause} />;
  return <Bouton titre="Utiliser mon temps" variante={variante} desactive={reste <= 0} onPress={prog.ouvrirTemps} />;
}

export function OngletTemps({ allerAuxJeux }: { allerAuxJeux: () => void }) {
  const prog = useProgression();
  const reste = resteMinutes(prog.bilan, prog.maintenant);
  const fin = prog.finPrevue;
  const h = prog.reglages.horaires;
  return (
    <>
      <Texte variante="titre" centre accessibilityRole="header">
        Mon temps d'écran
      </Texte>
      <CercleTemps />
      {prog.blocage ? (
        <CarteBlocage />
      ) : fin !== null ? (
        <Texte centre variante="corpsFort" couleur={Couleurs.succes}>
          Tes apps sont ouvertes jusqu'à {texteHorloge(fin)}
        </Texte>
      ) : (
        <Texte centre couleur={Couleurs.texteSecondaire}>
          {reste > 0 ? 'Tes apps sont en pause. Utilise ton temps quand tu veux.' : prog.reglages.tempsAGagner ? 'Joue sur l’île pour gagner du temps !' : 'Plus de temps d’écran pour aujourd’hui. À demain !'}
        </Texte>
      )}
      <BoutonTemps />
      {reste <= 0 && !prog.blocage && prog.reglages.tempsAGagner ? <Bouton titre="Aller jouer" variante="secondaire" onPress={allerAuxJeux} /> : null}
      <CarteGrise>
        <Texte variante="corpsFort">Aujourd'hui</Texte>
        <Texte couleur={Couleurs.texteSecondaire}>
          {prog.reglages.tempsAGagner
            ? `Gagné : ${texteDuree(prog.bilan.gagnees)} sur ${texteDuree(prog.plafond)} au maximum`
            : `Ton temps d’écran aujourd’hui : ${texteDuree(prog.bilan.gagnees)}, choisi par ton parent`}
        </Texte>
        {prog.reglages.tempsAGagner ? <BarreProgression valeur={prog.bilan.gagnees / Math.max(1, prog.plafond)} couleur={Couleurs.orange} libelle="Temps gagné aujourd'hui" /> : null}
        {prog.reglages.pause.active ? (
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Pause pour tes yeux : {texteDuree(prog.reglages.pause.duree)} après {texteDuree(prog.reglages.pause.ecranMax)} d'écran d'affilée.
          </Texte>
        ) : null}
        {h.modeNuitActif ? (
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Mode nuit de {texteHeure(h.coucher)} à {texteHeure(h.lever)}.
          </Texte>
        ) : null}
      </CarteGrise>
    </>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
