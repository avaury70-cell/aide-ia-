import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { niveauExpertDe } from '../../core/badges';
import { totalEtoiles } from '../../core/chemin';
import { NIVEAUX_EXPERT } from '../../core/mathsExpert';
import { RANGS, medailleDuNiveau, rangDe } from '../../core/rangs';
import { appreciation, dernieresParties, resultatsParMatiere, resultatsSemaine, reussite } from '../../core/resultats';
import { texteDuree } from '../../core/texte';
import { useProgression } from '../../etat/Progression';
import { Flotte } from '../../ui/Anime';
import { Icone } from '../../ui/Elements';
import { MedailleVue } from '../../ui/Medaille';
import { TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Rebond } from '../../ui/Tuiles';
import { Couleurs, Polices, alpha } from '../../ui/theme';
import { CompteRenduJour } from './CompteRenduJour';

const COULEUR_NIVEAU = ['#B8BCD6', '#E0702A', '#2F9BE0', '#1E9E63'];

function texteHeure(date: number): string {
  const d = new Date(date);
  return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Onglet « Résultats » du parent (demande du 17/12/2026) : ce que l'enfant a appris, sur l'iPhone de l'enfant
 * et à distance (les parties sont partagées par la liaison). Toujours dit avec calme.
 */
export function Resultats() {
  const prog = useProgression();
  const prenom = prog.enfant?.prenom ?? 'votre enfant';
  const parties = prog.stats.parties ?? [];
  const semaine = resultatsSemaine(parties, prog.maintenant);
  const totalParties = semaine.reduce((n, j) => n + j.parties, 0);
  const totalBonnes = semaine.reduce((n, j) => n + j.bonnes, 0);
  const totalQuestions = semaine.reduce((n, j) => n + j.questions, 0);
  const matieres = resultatsParMatiere(parties, semaine.map((j) => j.jour));
  const [toutes, setToutes] = useState(false);
  const liste = dernieresParties(parties, toutes ? 30 : 6);
  const maxParties = Math.max(1, ...semaine.map((j) => j.parties));
  const parMatiere = prog.stats.parMatiere ?? {};
  const rangs = Object.keys(parMatiere).sort((a, b) => parMatiere[b] - parMatiere[a]);
  const expert = Object.keys(prog.stats.expert ?? {});
  const pourcent = Math.round(reussite(totalBonnes, totalQuestions) * 100);

  return (
    <>
      <LinearGradient colors={['#7A5CF0', '#3E2AA8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" style={styles.rond} />
        <View style={styles.ligne}>
          <Flotte amplitude={4}>
            <View style={styles.bulle}>
              <Icone nom="ribbon" taille={32} couleur="#3E2AA8" />
            </View>
          </Flotte>
          <View style={{ flex: 1, gap: 2 }}>
            <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} accessibilityRole="header">
              Résultats de {prenom}
            </Texte>
            <Texte variante="legende" couleur={Couleurs.blanc}>Les 7 derniers jours</Texte>
          </View>
        </View>
        <View style={styles.chiffres}>
          <Chiffre valeur={String(totalParties)} libelle={totalParties > 1 ? 'parties' : 'partie'} />
          <Chiffre valeur={totalQuestions > 0 ? `${pourcent} %` : '—'} libelle="de réussite" />
          <Chiffre valeur={`⭐ ${totalEtoiles(prog.stats.chemin)}`} libelle="étoiles en tout" />
        </View>
      </LinearGradient>

      <TitreSection titre="Chaque jour" compteur="parties jouées" />
      <CarteGrise>
        <View style={styles.graphe}>
          {semaine.map((j) => {
            const a = appreciation(j.bonnes, j.questions);
            return (
              <View
                key={j.jour}
                style={styles.colonne}
                accessible
                accessibilityLabel={`${j.libelle} : ${j.parties} partie${j.parties > 1 ? 's' : ''}${j.questions > 0 ? `, ${Math.round(reussite(j.bonnes, j.questions) * 100)} % de réussite` : ''}`}
              >
                <Texte variante="legende" allowFontScaling={false} style={{ fontFamily: Polices.bold }}>{j.parties > 0 ? j.parties : ''}</Texte>
                <View style={styles.piste}>
                  <View style={{ width: '100%', height: `${Math.max(4, (j.parties / maxParties) * 100)}%`, borderRadius: 10, backgroundColor: j.parties > 0 ? COULEUR_NIVEAU[a.niveau] : alpha(Couleurs.violet, 0.15) }} />
                </View>
                <Texte variante="legende" allowFontScaling={false} couleur={Couleurs.texteSecondaire}>{j.libelle}</Texte>
              </View>
            );
          })}
        </View>
        <View style={styles.legende}>
          <Pastille couleur={COULEUR_NIVEAU[3]} texte="Très bien" />
          <Pastille couleur={COULEUR_NIVEAU[2]} texte="Bien" />
          <Pastille couleur={COULEUR_NIVEAU[1]} texte="À revoir" />
        </View>
      </CarteGrise>

      <TitreSection titre="Par matière" compteur="7 jours" />
      <CarteGrise>
        {matieres.length === 0 ? (
          <Texte couleur={Couleurs.texteSecondaire}>Pas encore de partie cette semaine.</Texte>
        ) : (
          matieres.map((m) => {
            const a = appreciation(m.bonnes, m.questions);
            const part = reussite(m.bonnes, m.questions);
            return (
              <View key={m.matiere} style={{ gap: 4 }} accessible accessibilityLabel={`${m.matiere} : ${m.bonnes} bonnes réponses sur ${m.questions}, ${a.texte}`}>
                <View style={styles.ligneMatiere}>
                  <Texte variante="corpsFort" style={{ flex: 1 }}>{m.matiere}</Texte>
                  <Texte variante="legende" couleur={COULEUR_NIVEAU[a.niveau]} style={{ fontFamily: Polices.extraBold }}>{a.texte}</Texte>
                </View>
                <View style={styles.barre}>
                  <View style={{ width: `${Math.max(3, part * 100)}%`, height: '100%', borderRadius: 6, backgroundColor: COULEUR_NIVEAU[a.niveau] }} />
                </View>
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  {m.bonnes} bonnes réponses sur {m.questions} · {m.parties} partie{m.parties > 1 ? 's' : ''}
                </Texte>
              </View>
            );
          })
        )}
      </CarteGrise>

      <CompteRenduJour />

      <TitreSection titre="Dernières parties" compteur={parties.length > 6 ? `${parties.length} en tout` : undefined} />
      <CarteGrise>
        {liste.length === 0 ? (
          <Texte couleur={Couleurs.texteSecondaire}>{prenom} n'a pas encore joué.</Texte>
        ) : (
          liste.map((p, i) => {
            const a = appreciation(p.bonnes, p.questions);
            const aujourdhui = p.jour === semaine[6].jour;
            return (
              <View key={`${p.quand}-${i}`} style={[styles.partie, i > 0 ? styles.separe : null]} accessible accessibilityLabel={`${p.jeu}, ${p.matiere} : ${p.bonnes} sur ${p.questions}`}>
                <View style={[styles.score, { backgroundColor: COULEUR_NIVEAU[a.niveau] }]}>
                  <Texte variante="corpsFort" couleur={Couleurs.blanc} allowFontScaling={false}>{p.bonnes}/{p.questions}</Texte>
                </View>
                <View style={{ flex: 1 }}>
                  <Texte variante="corpsFort" numberOfLines={1}>{p.jeu}</Texte>
                  <Texte variante="legende" couleur={Couleurs.texteSecondaire} numberOfLines={1}>
                    {p.matiere} · {aujourdhui ? "aujourd'hui" : p.jour.split('-').reverse().slice(0, 2).join('/')} à {texteHeure(p.quand)}
                    {p.minutes > 0 ? ` · + ${texteDuree(p.minutes)}` : ''}
                  </Texte>
                </View>
              </View>
            );
          })
        )}
        {parties.length > 6 ? (
          <Rebond onPress={() => setToutes((t) => !t)} libelle={toutes ? 'Voir moins' : 'Voir plus de parties'} style={styles.voirTout}>
            <Texte variante="corpsFort" couleur={Couleurs.violet}>{toutes ? 'Voir moins' : 'Voir plus'}</Texte>
          </Rebond>
        ) : null}
      </CarteGrise>

      <TitreSection titre="Médailles" />
      <CarteGrise>
        {rangs.length === 0 && expert.length === 0 ? (
          <Texte couleur={Couleurs.texteSecondaire}>Les médailles arrivent avec les bonnes réponses (5 dans une matière pour la première).</Texte>
        ) : null}
        {rangs.map((m) => {
          const e = rangDe(parMatiere[m]);
          return (
            <View key={m} style={styles.ligne} accessible accessibilityLabel={`${m} : ${e.rang ? e.rang.nom : 'pas encore de médaille'}, ${parMatiere[m]} bonnes réponses`}>
              <MedailleVue medaille={(e.rang ?? RANGS[0]).medaille} taille={40} gagnee={!!e.rang} />
              <View style={{ flex: 1 }}>
                <Texte variante="corpsFort">{m}</Texte>
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  {e.rang ? e.rang.nom : 'Pas encore de médaille'} · {parMatiere[m]} bonnes réponses
                  {e.prochain ? ` · encore ${e.restant} pour ${e.prochain.nom}` : ''}
                </Texte>
              </View>
            </View>
          );
        })}
        {expert.map((id) => {
          const n = niveauExpertDe(prog.stats, id);
          return (
            <View key={id} style={styles.ligne} accessible accessibilityLabel={`Maths Expert : niveau ${n} sur ${NIVEAUX_EXPERT}`}>
              <MedailleVue medaille={medailleDuNiveau(Math.max(1, n))} taille={40} gagnee={n > 0} />
              <View style={{ flex: 1 }}>
                <Texte variante="corpsFort">Maths Expert</Texte>
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>Niveau {n} réussi sur {NIVEAUX_EXPERT}</Texte>
              </View>
            </View>
          );
        })}
      </CarteGrise>
    </>
  );
}

function Chiffre({ valeur, libelle }: { valeur: string; libelle: string }) {
  return (
    <View style={styles.chiffre} accessible accessibilityLabel={`${valeur} ${libelle}`}>
      <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} allowFontScaling={false}>{valeur}</Texte>
      <Texte variante="legende" couleur={Couleurs.blanc} centre>{libelle}</Texte>
    </View>
  );
}

function Pastille({ couleur, texte }: { couleur: string; texte: string }) {
  return (
    <View style={styles.pastille}>
      <View style={[styles.point, { backgroundColor: couleur }]} />
      <Texte variante="legende" couleur={Couleurs.texteSecondaire}>{texte}</Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 28, padding: 16, gap: 14, overflow: 'hidden' },
  rond: { position: 'absolute', width: 150, height: 150, borderRadius: 75, right: -40, top: -60, backgroundColor: alpha('#FFFFFF', 0.12) },
  bulle: { width: 58, height: 58, borderRadius: 20, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chiffres: { flexDirection: 'row', gap: 8 },
  chiffre: { flex: 1, alignItems: 'center', backgroundColor: alpha('#FFFFFF', 0.16), borderRadius: 18, paddingVertical: 10, paddingHorizontal: 4 },
  graphe: { flexDirection: 'row', height: 150, gap: 6, alignItems: 'flex-end' },
  colonne: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  piste: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  legende: { flexDirection: 'row', gap: 14, flexWrap: 'wrap' },
  pastille: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  point: { width: 10, height: 10, borderRadius: 5 },
  ligneMatiere: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barre: { height: 12, borderRadius: 6, backgroundColor: alpha(Couleurs.violet, 0.12), overflow: 'hidden' },
  partie: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  separe: { borderTopWidth: 1, borderTopColor: Couleurs.bordure },
  score: { width: 52, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  voirTout: { alignSelf: 'center', paddingVertical: 6, paddingHorizontal: 14 },
});
