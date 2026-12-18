import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CompteRendu, compteRenduDe, comptesRendusGardes, joursDeLaSemaine, resumer } from '../../core/compteRendu';
import { texteDuree } from '../../core/texte';
import { useProgression } from '../../etat/Progression';
import { ChoixJour } from '../../ui/ChoixJour';
import { Icone } from '../../ui/Elements';
import { TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { BarreProgression } from '../../ui/Pastille';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices } from '../../ui/theme';

/**
 * Compte rendu du jour (demande du 17/12/2026) : un résumé calme de ce que l'enfant a joué, ce qui va bien,
 * et les questions ratées avec la bonne réponse, pour en parler ensemble sans pression.
 */
export function CompteRenduJour() {
  const prog = useProgression();
  const jours = joursDeLaSemaine(prog.maintenant);
  const aujourdhui = jours[jours.length - 1].cle;
  const [jourChoisi, setJourChoisi] = useState(aujourdhui);
  // Si la journée change pendant que l'écran est ouvert, « Auj. » reste juste.
  const cle = jours.some((j) => j.cle === jourChoisi) ? jourChoisi : aujourdhui;
  const jour = jours.find((j) => j.cle === cle) ?? jours[jours.length - 1];
  const prenom = prog.enfant?.prenom ?? 'Votre enfant';
  const gardes = comptesRendusGardes(prog.stats);
  const cr: CompteRendu = compteRenduDe(gardes.find((c) => c.jour === cle), cle);
  const r = resumer(cr, prenom, jour.quand);
  const phrase = r.phrase;
  const matieres = Object.keys(cr.parMatiere);

  return (
    <>
      <TitreSection titre="Compte rendu, jour par jour" />
      <CarteGrise>
        <ChoixJour jours={jours} choisi={cle} choisir={setJourChoisi} marques={gardes.filter((c) => c.parties > 0).map((c) => c.jour)} />

        <Texte variante="corpsFort">{phrase}</Texte>

        {cr.parties > 0 ? (
          <View style={styles.chiffres}>
            <Chiffre valeur={String(cr.parties)} libelle={cr.parties > 1 ? 'parties' : 'partie'} />
            <Chiffre valeur={`${cr.bonnes}/${cr.questions}`} libelle="bonnes réponses" />
            {prog.reglages.tempsAGagner || cr.minutesGagnees > 0 ? <Chiffre valeur={`+${texteDuree(cr.minutesGagnees)}`} libelle="gagnées" /> : null}
          </View>
        ) : null}

        {matieres.map((m) => {
          const sc = cr.parMatiere[m];
          const valeur = sc.questions > 0 ? sc.bonnes / sc.questions : 0;
          return (
            <View key={m} style={{ gap: 4 }}>
              <View style={styles.ligne}>
                <Texte variante="corpsFort" style={{ flex: 1 }}>{m}</Texte>
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>{sc.bonnes} sur {sc.questions}</Texte>
              </View>
              <BarreProgression valeur={valeur} couleur={valeur >= 0.6 ? Couleurs.succes : Couleurs.orange} libelle={`${m} : ${sc.bonnes} bonnes réponses sur ${sc.questions}`} />
            </View>
          );
        })}

        {r.pointsForts.length > 0 ? (
          <Texte variante="legende" couleur={Couleurs.succes} style={{ fontFamily: Polices.bold }}>
            ✓ Ça va bien : {r.pointsForts.join(', ')}
          </Texte>
        ) : null}
        {r.aRevoir.length > 0 ? (
          <Texte variante="legende" couleur={Couleurs.temps} style={{ fontFamily: Polices.bold }}>
            À revoir tranquillement : {r.aRevoir.join(', ')}
          </Texte>
        ) : null}

        <View style={styles.conseil}>
          <Icone nom="heart" taille={18} couleur={Couleurs.violet} />
          <Texte variante="legende" style={{ flex: 1 }}>{r.conseil}</Texte>
        </View>
      </CarteGrise>

      {cr.erreurs.length > 0 ? (
        <>
          <TitreSection titre="Questions à revoir ensemble" compteur={String(cr.erreurs.length)} />
          <CarteGrise>
            {cr.erreurs
              .slice()
              .reverse()
              .map((e, i) => (
                <View key={i} style={[styles.erreur, i > 0 ? styles.separe : null]} accessible accessibilityLabel={`${e.jeu}, ${e.matiere}. Question : ${e.consigne}. Bonne réponse : ${e.bonneReponse}.${e.explication ? ` ${e.explication}` : ''}`}>
                  <Texte variante="legende" couleur={Couleurs.texteSecondaire}>{e.matiere} · {e.jeu}</Texte>
                  <Texte variante="corpsFort">{e.consigne}</Texte>
                  <Texte variante="legende" couleur={Couleurs.succes} style={{ fontFamily: Polices.bold }}>Bonne réponse : {e.bonneReponse}</Texte>
                  {e.explication ? <Texte variante="legende" couleur={Couleurs.texteSecondaire}>{e.explication}</Texte> : null}
                </View>
              ))}
            <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
              Seules les réponses aux jeux sont notées, gardées 7 jours.
            </Texte>
          </CarteGrise>
        </>
      ) : null}
    </>
  );
}

function Chiffre({ valeur, libelle }: { valeur: string; libelle: string }) {
  return (
    <View style={styles.chiffre}>
      <Texte variante="sousTitre" style={{ fontFamily: Polices.extraBold }} couleur={Couleurs.violet}>{valeur}</Texte>
      <Texte variante="legende" couleur={Couleurs.texteSecondaire} centre>{libelle}</Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  chiffres: { flexDirection: 'row', gap: 8 },
  chiffre: { flex: 1, backgroundColor: Couleurs.blanc, borderRadius: 16, paddingVertical: 10, alignItems: 'center' },
  ligne: { flexDirection: 'row', alignItems: 'center' },
  conseil: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: Couleurs.violetClair, borderRadius: 16, padding: 12 },
  erreur: { gap: 2 },
  separe: { borderTopWidth: 1, borderTopColor: Couleurs.bordure, paddingTop: 10 },
});
