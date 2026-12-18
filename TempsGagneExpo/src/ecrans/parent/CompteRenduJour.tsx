import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CompteRendu, compteRenduDe, resumer } from '../../core/compteRendu';
import { cleJour } from '../../core/minutes';
import { texteDuree } from '../../core/texte';
import { useProgression } from '../../etat/Progression';
import { Icone } from '../../ui/Elements';
import { TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { BarreProgression } from '../../ui/Pastille';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices } from '../../ui/theme';

const UN_JOUR = 24 * 3600 * 1000;

/**
 * Compte rendu du jour (demande du 17/12/2026) : un résumé calme de ce que l'enfant a joué, ce qui va bien,
 * et les questions ratées avec la bonne réponse, pour en parler ensemble sans pression.
 */
export function CompteRenduJour() {
  const prog = useProgression();
  const [jourChoisi, setJourChoisi] = useState<'auj' | 'hier'>('auj');
  const prenom = prog.enfant?.prenom ?? 'Votre enfant';
  const s = prog.stats;
  const cleAuj = cleJour(prog.maintenant);
  const cleHier = cleJour(prog.maintenant - UN_JOUR);
  const hier = [s.compteRendu, s.compteRenduAvant].find((c) => c && c.jour === cleHier);
  const cr: CompteRendu = jourChoisi === 'auj' ? compteRenduDe(s.compteRendu, cleAuj) : compteRenduDe(hier, cleHier);
  const r = resumer(cr, prenom);
  const phrase = jourChoisi === 'hier' ? r.phrase.replace("aujourd'hui", 'hier') : r.phrase;
  const matieres = Object.keys(cr.parMatiere);

  return (
    <>
      <TitreSection titre="Compte rendu du jour" />
      <CarteGrise>
        <View style={styles.choix} accessibilityRole="tablist">
          {[
            { cle: 'auj', titre: "Aujourd'hui" },
            { cle: 'hier', titre: 'Hier' },
          ].map((o) => {
            const choisi = jourChoisi === o.cle;
            return (
              <Pressable
                key={o.cle}
                onPress={() => setJourChoisi(o.cle === 'hier' ? 'hier' : 'auj')}
                accessibilityRole="tab"
                accessibilityState={{ selected: choisi }}
                style={[styles.choixBouton, choisi ? styles.choixActif : null]}
              >
                <Texte variante="corpsFort" couleur={choisi ? Couleurs.blanc : Couleurs.encre}>{o.titre}</Texte>
              </Pressable>
            );
          })}
        </View>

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
              Seules les réponses aux jeux sont notées, et seulement pour aujourd'hui et hier.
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
  choix: { flexDirection: 'row', backgroundColor: Couleurs.blanc, borderRadius: 999, padding: 4, gap: 4 },
  choixBouton: { flex: 1, minHeight: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  choixActif: { backgroundColor: Couleurs.violet },
  chiffres: { flexDirection: 'row', gap: 8 },
  chiffre: { flex: 1, backgroundColor: Couleurs.blanc, borderRadius: 16, paddingVertical: 10, alignItems: 'center' },
  ligne: { flexDirection: 'row', alignItems: 'center' },
  conseil: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: Couleurs.violetClair, borderRadius: 16, padding: 12 },
  erreur: { gap: 2 },
  separe: { borderTopWidth: 1, borderTopColor: Couleurs.bordure, paddingTop: 10 },
});
