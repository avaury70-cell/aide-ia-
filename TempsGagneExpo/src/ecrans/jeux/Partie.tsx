import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Activite, Exercice, choisirExercices } from '../../core/exercices';
import { minutesGagnees } from '../../core/reglagesJeux';
import { texteDuree } from '../../core/texte';
import { TOUS_LES_EXERCICES } from '../../contenu';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { nomMarmotteDuProfil } from '../../core/profil';
import { Bouton } from '../../ui/Bouton';
import { arreterLecture } from '../../ui/dictee/lireMot';
import { MascotteVue } from '../../ui/Mascottes';
import { BoutonRond, PageVive } from '../../ui/PageVive';
import { BarreProgression } from '../../ui/Pastille';
import { Texte } from '../../ui/Texte';
import { Couleurs } from '../../ui/theme';
import { VueChoix, VueOrdre, VuePaires } from './Vues';

/** Une partie : 5 exercices d'une activité, puis les minutes gagnées. */
export function Partie({ activite, surFermer }: { activite: Activite; surFermer: () => void }) {
  const etat = useEtat();
  const prog = useProgression();
  const tranche = etat.profil?.tranche ?? 'ile';
  const bienveillant = activite.cycle === 1;
  const [tour, setTour] = useState(0);

  // Les exercices sont tirés au début de chaque partie (difficulté adaptée, sans répéter les derniers).
  const exercices: Exercice[] = useMemo(
    () => choisirExercices(TOUS_LES_EXERCICES, activite.id, prog.niveau(activite.id).difficulte, prog.dejaFaits(activite.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activite.id, tour],
  );
  const [index, setIndex] = useState(0);
  const [bonnes, setBonnes] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [ajoutees, setAjoutees] = useState<number | null>(null);

  useEffect(() => () => arreterLecture(), []);

  const exercice = exercices[index];
  const fini = ajoutees !== null;

  const surFinExercice = (juste: boolean) => {
    prog.repondre(activite.id, exercice.id, juste);
    // 3–5 ans : aucune erreur n'est punie, chaque exercice terminé rapporte ses minutes.
    const gagne = juste || bienveillant;
    const nb = bonnes + (gagne ? 1 : 0);
    setBonnes(nb);
    if (index + 1 < exercices.length) {
      setIndex(index + 1);
      return;
    }
    // Les minutes de la partie sont celles choisies par le parent pour ce jeu (au prorata ou avec un seuil).
    const reglage = prog.reglageJeu(activite.id, activite.cycle);
    const mn = minutesGagnees(reglage.minutes, nb, exercices.length, bienveillant, prog.reglages.seuil);
    setMinutes(mn);
    setAjoutees(prog.finirPartie(mn, nb));
  };

  const rejouer = () => {
    setTour((t) => t + 1);
    setIndex(0);
    setBonnes(0);
    setMinutes(0);
    setAjoutees(null);
  };

  return (
    <PageVive
      tranche={tranche}
      entete={
        <View style={styles.entete}>
          <BoutonRond icone="close" libelle="Quitter la partie" onPress={surFermer} />
          <View style={{ flex: 1, gap: 6 }}>
            <Texte variante="sousTitre" couleur={Couleurs.blanc} accessibilityRole="header">
              {activite.emoji} {activite.titre}
            </Texte>
            {!fini ? (
              <BarreProgression
                valeur={index / Math.max(1, exercices.length)}
                couleur={Couleurs.orange}
                libelle={`Question ${index + 1} sur ${exercices.length}`}
              />
            ) : null}
          </View>
          <MascotteVue mascotte={activite.mascotte} taille={52} anime={false} decorative />
        </View>
      }
    >
      {!fini && exercice ? (
        <>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Question {index + 1} sur {exercices.length}
          </Texte>
          <Texte variante="titre">{exercice.consigne}</Texte>
          {exercice.type === 'paires' ? (
            <VuePaires key={`${tour}-${exercice.id}`} exercice={exercice} bienveillant={bienveillant} surFin={surFinExercice} />
          ) : exercice.type === 'ordre' ? (
            <VueOrdre key={`${tour}-${exercice.id}`} exercice={exercice} bienveillant={bienveillant} surFin={surFinExercice} />
          ) : (
            <VueChoix key={`${tour}-${exercice.id}`} exercice={exercice} bienveillant={bienveillant} surFin={surFinExercice} />
          )}
        </>
      ) : null}

      {fini ? (
        <View style={styles.bravo}>
          <View style={{ alignItems: 'center' }}>
            <MascotteVue mascotte="marmotte" pose="bravo" nomMarmotte={etat.profil ? nomMarmotteDuProfil(etat.profil) : undefined} taille={150} />
          </View>
          <Texte variante="grandTitre" centre>
            {bonnes === exercices.length ? 'Parfait !' : bonnes > 0 ? 'Bien joué !' : 'Tu progresses !'}
          </Texte>
          <Texte centre couleur={Couleurs.texteSecondaire}>
            {bonnes} bonne{bonnes > 1 ? 's' : ''} réponse{bonnes > 1 ? 's' : ''} sur {exercices.length}
          </Texte>
          <View style={styles.gain} accessible accessibilityLabel={`Tu as gagné ${texteDuree(ajoutees ?? 0)}`}>
            <Texte variante="grandChiffre" couleur={Couleurs.blanc} centre>
              + {texteDuree(ajoutees ?? 0)}
            </Texte>
          </View>
          {ajoutees === 0 && minutes === 0 && prog.reglages.seuil > 0 && !bienveillant ? (
            <Texte centre variante="corpsFort">
              Il faut {Math.min(prog.reglages.seuil, exercices.length)} bonnes réponses sur {exercices.length} pour gagner du temps. Tu vas y arriver !
            </Texte>
          ) : null}
          {ajoutees === 0 && minutes > 0 ? (
            <Texte centre variante="corpsFort">Tu as déjà gagné tout ton temps pour aujourd'hui. Reviens demain !</Texte>
          ) : null}
          <Bouton titre="Rejouer" variante="orange" onPress={rejouer} />
          <Bouton titre="Retour aux jeux" variante="secondaire" onPress={surFermer} />
        </View>
      ) : null}
    </PageVive>
  );
}

const styles = StyleSheet.create({
  entete: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bravo: { alignItems: 'stretch', gap: 14 },
  gain: { backgroundColor: Couleurs.orange, borderRadius: 28, paddingVertical: 10, alignSelf: 'center', paddingHorizontal: 28 },
});
