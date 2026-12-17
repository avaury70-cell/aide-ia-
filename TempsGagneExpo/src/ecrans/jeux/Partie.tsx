import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { niveauExpertDe } from '../../core/badges';
import { ErreurNotee } from '../../core/compteRendu';
import { Activite, Exercice, choisirExercices } from '../../core/exercices';
import { NIVEAUX_EXPERT, BONNES_POUR_REUSSIR, estActiviteExpert, exercicesExpert, niveauOuvert, niveauReussi, niveauxExpert } from '../../core/mathsExpert';
import { NOM_MEDAILLE, medailleDuNiveau } from '../../core/rangs';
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
import { Icone } from '../../ui/Elements';
import { Confettis, Decor, Pulse, Tourne } from '../../ui/Anime';
import { MedailleVue } from '../../ui/Medaille';
import { Couleurs, Polices } from '../../ui/theme';
import { CommentJouer } from './CommentJouer';
import { VueChoix, VueOrdre, VuePaires } from './Vues';

/** Une partie : 5 exercices d'une activité, puis les minutes gagnées. */
export function Partie({ activite, etape, surFermer }: { activite: Activite; etape?: number; surFermer: () => void }) {
  const etat = useEtat();
  const prog = useProgression();
  const tranche = etat.profil?.tranche ?? 'ile';
  const bienveillant = activite.cycle === 1;
  const [tour, setTour] = useState(0);
  // Maths Expert : l'enfant choisit d'abord son niveau (null : écran des niveaux).
  const expert = estActiviteExpert(activite.id);
  const [niveauExpert, setNiveauExpert] = useState<number | null>(null);
  const meilleurExpert = niveauExpertDe(prog.stats, activite.id);

  // Les exercices sont tirés au début de chaque partie (difficulté adaptée, sans répéter les derniers).
  const exercices: Exercice[] = useMemo(
    () =>
      expert
        ? exercicesExpert(activite.cycle, niveauExpert ?? 1)
        : choisirExercices(TOUS_LES_EXERCICES, activite.id, prog.niveau(activite.id).difficulte, prog.dejaFaits(activite.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activite.id, tour, niveauExpert],
  );
  const [medailleGagnee, setMedailleGagnee] = useState(false);
  const [index, setIndex] = useState(0);
  const [bonnes, setBonnes] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [ajoutees, setAjoutees] = useState<number | null>(null);
  const [erreurs, setErreurs] = useState<ErreurNotee[]>([]);

  useEffect(() => () => arreterLecture(), []);

  const exercice = exercices[index];
  const fini = ajoutees !== null;

  const surFinExercice = (juste: boolean) => {
    prog.repondre(activite.id, exercice.id, juste);
    // Question ratée : gardée pour le compte rendu du jour du parent.
    if (!juste) setErreurs((l) => [...l, erreurDe(exercice, activite)]);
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
    const reussi = expert && niveauExpert !== null && niveauReussi(nb, activite.cycle);
    setMedailleGagnee(reussi);
    setAjoutees(
      prog.finirPartie(mn, nb, {
        matiere: activite.matiere,
        activite: activite.id,
        titre: activite.titre,
        niveauExpertReussi: reussi && niveauExpert !== null ? niveauExpert : 0,
        etape,
        questions: exercices.length,
        erreurs: juste ? erreurs : [...erreurs, erreurDe(exercice, activite)],
      }),
    );
  };

  const commencerNiveau = (n: number) => {
    setNiveauExpert(n);
    setTour((t) => t + 1);
    setIndex(0);
    setBonnes(0);
    setErreurs([]);
    setMinutes(0);
    setAjoutees(null);
    setMedailleGagnee(false);
  };

  const rejouer = () => {
    setTour((t) => t + 1);
    setIndex(0);
    setBonnes(0);
    setErreurs([]);
    setMinutes(0);
    setAjoutees(null);
    setMedailleGagnee(false);
  };

  const choixNiveau = expert && niveauExpert === null;
  const objectif = expert
    ? activite.cycle === 1
      ? 'Finis les 5 questions pour gagner la médaille.'
      : `Réussis ${BONNES_POUR_REUSSIR} questions sur 5 pour gagner la médaille et ouvrir le niveau suivant.`
    : prog.reglages.tempsAGagner
      ? `${exercices.length} questions : plus tu as de bonnes réponses, plus tu gagnes de temps.`
      : `${exercices.length} questions : fais de ton mieux, ton parent verra tes progrès !`;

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
            {!fini && !choixNiveau ? (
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
      {choixNiveau ? (
        <ChoixNiveauExpert cycle={activite.cycle} meilleur={meilleurExpert} surChoisir={commencerNiveau} />
      ) : null}

      {!fini && !choixNiveau && exercice ? (
        <>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            {expert && niveauExpert !== null ? `Niveau ${niveauExpert} · ` : ''}Question {index + 1} sur {exercices.length}
          </Texte>
          <CommentJouer exercice={exercice} bienveillant={bienveillant} objectif={objectif} />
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

      {fini && !choixNiveau ? (
        <View style={styles.bravo}>
          {bonnes > 0 ? <Confettis key={`confettis-${tour}`} /> : null}
          <View style={{ alignItems: 'center' }}>
            {bonnes > 0 ? (
              <Tourne duree={8000} style={styles.etincelles}>
                <Decor nom="etincelles" taille={190} />
              </Tourne>
            ) : null}
            <MascotteVue mascotte="marmotte" pose="bravo" nomMarmotte={etat.profil ? nomMarmotteDuProfil(etat.profil) : undefined} taille={150} />
          </View>
          <Texte variante="grandTitre" centre>
            {bonnes === exercices.length ? 'Parfait !' : bonnes > 0 ? 'Bien joué !' : 'Tu progresses !'}
          </Texte>
          <Texte centre couleur={Couleurs.texteSecondaire}>
            {bonnes} bonne{bonnes > 1 ? 's' : ''} réponse{bonnes > 1 ? 's' : ''} sur {exercices.length}
          </Texte>
          {expert && niveauExpert !== null ? (
            medailleGagnee ? (
              <View style={styles.medaille}>
                <Pulse echelle={1.1} duree={700}>
                  <MedailleVue medaille={medailleDuNiveau(niveauExpert)} taille={96} />
                </Pulse>
                <Texte variante="sousTitre" centre>
                  Niveau {niveauExpert} réussi : tu gagnes la {NOM_MEDAILLE[medailleDuNiveau(niveauExpert)]} !
                </Texte>
                {niveauExpert < NIVEAUX_EXPERT ? (
                  <Texte centre couleur={Couleurs.texteSecondaire}>Le niveau {niveauExpert + 1} est débloqué 🔓</Texte>
                ) : (
                  <Texte centre couleur={Couleurs.texteSecondaire}>Tu as fini tous les niveaux : tu es une vraie légende des maths !</Texte>
                )}
              </View>
            ) : (
              <Texte centre variante="corpsFort">
                Encore un effort : il faut {BONNES_POUR_REUSSIR} bonnes réponses sur 5 pour la médaille. Tu peux y arriver !
              </Texte>
            )
          ) : null}
          {prog.reglages.tempsAGagner ? (
            <View style={styles.gain} accessible accessibilityLabel={`Tu as gagné ${texteDuree(ajoutees ?? 0)}`}>
              <Texte variante="grandChiffre" couleur={Couleurs.blanc} centre>
                + {texteDuree(ajoutees ?? 0)}
              </Texte>
            </View>
          ) : null}
          {prog.reglages.tempsAGagner && ajoutees === 0 && minutes === 0 && prog.reglages.seuil > 0 && !bienveillant ? (
            <Texte centre variante="corpsFort">
              Il faut {Math.min(prog.reglages.seuil, exercices.length)} bonnes réponses sur {exercices.length} pour gagner du temps. Tu vas y arriver !
            </Texte>
          ) : null}
          {prog.reglages.tempsAGagner && ajoutees === 0 && minutes > 0 ? (
            <Texte centre variante="corpsFort">Tu as déjà gagné tout ton temps pour aujourd'hui. Reviens demain !</Texte>
          ) : null}
          {expert && medailleGagnee && niveauExpert !== null && niveauExpert < NIVEAUX_EXPERT ? (
            <Bouton titre={`Niveau ${niveauExpert + 1}`} variante="orange" onPress={() => commencerNiveau(niveauExpert + 1)} />
          ) : null}
          <Bouton titre={expert ? 'Rejouer ce niveau' : 'Rejouer'} variante={expert && medailleGagnee ? 'secondaire' : 'orange'} onPress={rejouer} />
          {expert ? <Bouton titre="Choisir un niveau" variante="secondaire" onPress={() => { setNiveauExpert(null); setAjoutees(null); setIndex(0); setBonnes(0); setErreurs([]); }} /> : null}
          <Bouton titre="Retour aux jeux" variante="secondaire" onPress={surFermer} />
        </View>
      ) : null}
    </PageVive>
  );
}

/** Une question ratée, en texte, pour le compte rendu du parent. */
function erreurDe(e: Exercice, a: Activite): ErreurNotee {
  const bonne =
    e.type === 'ordre'
      ? (e.elements ?? []).join(' → ')
      : e.type === 'paires'
        ? (e.paires ?? []).map((p) => `${p[0]} = ${p[1]}`).join(', ')
        : (e.choix ?? [])[e.bonneReponse ?? 0] ?? '';
  const consigne = e.type === 'dictee' && e.mot ? `${e.consigne} (mot : ${e.mot})` : e.consigne;
  return {
    jeu: a.titre,
    matiere: a.matiere,
    consigne: e.illustration && e.type !== 'dictee' && !e.ombre ? `${consigne} ${e.illustration}` : consigne,
    bonneReponse: bonne,
    explication: e.explication,
  };
}

/** Maths Expert : les 5 niveaux, chacun avec sa médaille ; un niveau s'ouvre quand le précédent est réussi. */
function ChoixNiveauExpert({ cycle, meilleur, surChoisir }: { cycle: number; meilleur: number; surChoisir: (n: number) => void }) {
  const ouvert = niveauOuvert(meilleur);
  return (
    <View style={{ gap: 12 }}>
      <Texte variante="titre" accessibilityRole="header">Choisis ton niveau</Texte>
      <Texte couleur={Couleurs.texteSecondaire}>
        {cycle === 1
          ? 'Chaque niveau terminé te donne une médaille et ouvre le suivant.'
          : `Réussis ${BONNES_POUR_REUSSIR} questions sur 5 pour gagner la médaille et ouvrir le niveau suivant. Les calculs changent à chaque partie !`}
      </Texte>
      {niveauxExpert(cycle).map((n) => {
        const gagne = n.niveau <= meilleur;
        const verrouille = n.niveau > ouvert;
        return (
          <Pressable
            key={n.niveau}
            onPress={() => surChoisir(n.niveau)}
            disabled={verrouille}
            accessibilityRole="button"
            accessibilityState={{ disabled: verrouille }}
            accessibilityLabel={`Niveau ${n.niveau} : ${n.titre}. ${n.texte}. ${gagne ? 'Médaille gagnée' : verrouille ? 'Verrouillé' : 'À jouer'}`}
            style={({ pressed }) => [styles.niveau, gagne ? styles.niveauGagne : null, { opacity: verrouille ? 0.55 : pressed ? 0.8 : 1 }]}
          >
            <MedailleVue medaille={medailleDuNiveau(n.niveau)} taille={52} gagnee={gagne} />
            <View style={{ flex: 1, gap: 2 }}>
              <Texte variante="corpsFort">Niveau {n.niveau} · {n.titre}</Texte>
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>{n.texte}</Texte>
            </View>
            {verrouille ? (
              <Icone nom="lock-closed" taille={22} couleur={Couleurs.texteSecondaire} />
            ) : gagne ? (
              <Icone nom="checkmark-circle" taille={26} couleur={Couleurs.succes} />
            ) : (
              <View style={styles.jouer}>
                <Texte variante="legende" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }}>Jouer</Texte>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  etincelles: { position: 'absolute', top: -20, opacity: 0.55 },
  medaille: { alignItems: 'center', gap: 6, backgroundColor: Couleurs.soleil, borderRadius: 28, padding: 16 },
  niveau: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Couleurs.carteGrise, borderRadius: 22, padding: 12, minHeight: 72 },
  niveauGagne: { backgroundColor: Couleurs.soleil },
  jouer: { backgroundColor: Couleurs.temps, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  entete: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bravo: { alignItems: 'stretch', gap: 14 },
  gain: { backgroundColor: Couleurs.orange, borderRadius: 28, paddingVertical: 10, alignSelf: 'center', paddingHorizontal: 28 },
});
