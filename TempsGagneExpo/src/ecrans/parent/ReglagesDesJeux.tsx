import { StyleSheet, View } from 'react-native';
import { activitesDuCycle } from '../../contenu';
import { CHOIX_DIFFICULTE, CHOIX_SEUIL, decalerMinutesJeu } from '../../core/reglagesJeux';
import { texteDuree } from '../../core/texte';
import { INFO_TRANCHE } from '../../core/trancheAge';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { Bouton } from '../../ui/Bouton';
import { TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs } from '../../ui/theme';
import { ChoixPastilles, Interrupteur, Reglette } from './Commandes';

/** Réglages des jeux : difficulté, bonnes réponses exigées, et pour chaque jeu : actif + minutes par partie. */
export function ReglagesDesJeux() {
  const etat = useEtat();
  const prog = useProgression();
  const cycle = INFO_TRANCHE[etat.profil?.tranche ?? 'ile'].cycle;
  const activites = activitesDuCycle(cycle);
  const r = prog.reglages;

  const changerJeu = (id: string, actif: boolean, minutes: number) =>
    prog.modifierReglages((x) => ({ ...x, jeux: { ...x.jeux, [id]: { actif, minutes } } }));

  return (
    <>
      <TitreSection titre="Jeux" />
      <CarteGrise>
        <Texte variante="corpsFort">Difficulté des questions</Texte>
        <ChoixPastilles
          libelle="Difficulté"
          options={CHOIX_DIFFICULTE.map((c) => ({ cle: c.valeur === null ? 'auto' : String(c.valeur), libelle: c.libelle }))}
          valeur={r.difficulte === null ? 'auto' : String(r.difficulte)}
          onChange={(cle) => prog.modifierReglages((x) => ({ ...x, difficulte: cle === 'auto' ? null : Number(cle) }))}
        />
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Automatique : les questions deviennent plus difficiles après 3 bonnes réponses de suite, plus faciles après 2 erreurs.
        </Texte>

        {cycle > 1 ? (
          <>
            <Texte variante="corpsFort">Pour gagner le temps d'une partie</Texte>
            <ChoixPastilles
              libelle="Bonnes réponses exigées"
              options={CHOIX_SEUIL.map((c) => ({ cle: String(c.valeur), libelle: c.libelle }))}
              valeur={String(r.seuil)}
              onChange={(cle) => prog.modifierReglages((x) => ({ ...x, seuil: Number(cle) }))}
            />
            <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
              {r.seuil === 0
                ? 'Au prorata : 3 bonnes réponses sur 5 rapportent les 3/5 du temps du jeu.'
                : `Il faut au moins ${r.seuil} bonnes réponses sur 5, sinon la partie ne rapporte rien.`}
            </Texte>
          </>
        ) : (
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Chez les 3–5 ans, aucune erreur n'est punie : chaque partie terminée rapporte tout son temps.
          </Texte>
        )}
      </CarteGrise>

      <TitreSection titre="Temps gagné par jeu" compteur={`${activites.filter((a) => prog.reglageJeu(a.id, a.cycle).actif).length}/${activites.length}`} />
      {activites.map((a) => {
        const j = prog.reglageJeu(a.id, a.cycle);
        return (
          <CarteGrise key={a.id} style={{ opacity: j.actif ? 1 : 0.7 }}>
            <View style={styles.ligne}>
              <Texte allowFontScaling={false} style={{ fontSize: 28, lineHeight: 36 }}>
                {a.emoji}
              </Texte>
              <View style={{ flex: 1, gap: 2 }}>
                <Texte variante="corpsFort">{a.titre}</Texte>
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  {a.matiere} · {a.texte}
                </Texte>
              </View>
              <Interrupteur valeur={j.actif} onChange={(v) => changerJeu(a.id, v, j.minutes)} libelle={`Jeu ${a.titre} actif`} />
            </View>
            {j.actif ? (
              <>
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  Une partie réussie rapporte :
                </Texte>
                <Reglette
                  petite
                  valeur={texteDuree(j.minutes)}
                  moins={() => changerJeu(a.id, true, decalerMinutesJeu(j.minutes, -1))}
                  plus={() => changerJeu(a.id, true, decalerMinutesJeu(j.minutes, 1))}
                  libelle={`Temps gagné : ${a.titre}`}
                />
              </>
            ) : (
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                Caché sur l'île aux jeux.
              </Texte>
            )}
          </CarteGrise>
        );
      })}
      <Bouton
        titre="Remettre les jeux par défaut"
        variante="secondaire"
        onPress={() => prog.modifierReglages((x) => ({ ...x, jeux: {}, difficulte: null, seuil: 0 }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
