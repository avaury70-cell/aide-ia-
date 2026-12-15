import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { texteHeure } from '../../core/horaires';
import { LIBELLE_BLOCAGE, prochaineHeure, septDerniersJours, texteHorloge } from '../../core/protection';
import { resteMinutes, sessionEnCours, utiliseMs } from '../../core/minutes';
import { texteDuree } from '../../core/texte';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { Bouton } from '../../ui/Bouton';
import { BarreTemps, CarteVive, LigneReglage, TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs } from '../../ui/theme';

/** En-tête du tableau de bord : temps d'écran du jour, état, et les gestes du parent (bloquer, arrêter, donner). */
export function EnteteEcran() {
  const etat = useEtat();
  const prog = useProgression();
  const [choix, setChoix] = useState(false);
  const prenom = etat.profil?.prenom ?? 'Ton enfant';
  const utilise = Math.round(utiliseMs(prog.bilan, prog.maintenant) / 60000);
  const b = prog.blocage;
  const ouvert = sessionEnCours(prog.bilan);

  const etatTexte = b
    ? `${LIBELLE_BLOCAGE[b.raison]}${b.jusqua !== null ? ` jusqu'à ${texteHorloge(b.jusqua)}` : ''} : apps et jeux en pause.`
    : ouvert && prog.finPrevue !== null
      ? `${prenom} utilise son temps : apps ouvertes jusqu'à ${texteHorloge(prog.finPrevue)}.`
      : `Apps en pause. ${prenom} peut encore utiliser ${texteDuree(resteMinutes(prog.bilan, prog.maintenant))}.`;

  return (
    <CarteVive>
      <Texte variante="corpsFort" couleur={Couleurs.blanc}>
        Temps d'écran aujourd'hui
      </Texte>
      <BarreTemps minutes={utilise} plafond={prog.plafond} />
      <Texte variante="legende" couleur={Couleurs.blanc}>
        {etatTexte}
      </Texte>

      {ouvert ? <Bouton titre="Arrêter le temps maintenant" variante="blanc" onPress={prog.arreterTemps} /> : null}

      {b?.raison === 'parent' ? (
        <Bouton titre="Débloquer l'écran" variante="blanc" onPress={prog.debloquerEcran} />
      ) : choix ? (
        <>
          <Bouton titre="Bloquer 1 heure" variante="blanc" onPress={() => { prog.bloquerEcran(Date.now() + 60 * 60000); setChoix(false); }} />
          <Bouton
            titre={`Bloquer jusqu'à demain ${texteHeure(prog.reglages.horaires.lever)}`}
            variante="blanc"
            onPress={() => {
              prog.bloquerEcran(prochaineHeure(Date.now() + 60000, prog.reglages.horaires.lever));
              setChoix(false);
            }}
          />
          <Bouton titre="Annuler" variante="secondaire" onPress={() => setChoix(false)} />
        </>
      ) : (
        <Bouton titre="Bloquer l'écran maintenant" variante="blanc" onPress={() => setChoix(true)} />
      )}
      {!b && prog.bilan.gagnees < prog.plafond ? (
        <Bouton titre={`Donner ${texteDuree(Math.min(15, prog.plafond - prog.bilan.gagnees))}`} variante="secondaire" onPress={() => prog.donnerTemps(15)} />
      ) : null}
      {!b && prog.bilan.gagnees >= prog.plafond ? (
        <Texte variante="legende" couleur={Couleurs.blanc}>
          Maximum du jour atteint. Pour donner plus, augmente-le dans Réglages.
        </Texte>
      ) : null}
    </CarteVive>
  );
}

/** Corps du tableau de bord : la semaine, les protections actives. */
export function TableauEcran({ allerAuxReglages }: { allerAuxReglages: () => void }) {
  const prog = useProgression();
  const r = prog.reglages;
  const aujourdhui = Math.round(utiliseMs(prog.bilan, prog.maintenant) / 60000);
  const jours = septDerniersJours(prog.historique, prog.maintenant, aujourdhui);
  const max = Math.max(prog.limiteSemaine, r.plafondWeekend ?? 0, ...jours.map((j) => j.minutes), 1);
  const moyenne = Math.round(jours.reduce((s, j) => s + j.minutes, 0) / jours.length);

  return (
    <>
      <TitreSection titre="Cette semaine" compteur={`moyenne ${texteDuree(moyenne)} / jour`} />
      <CarteGrise>
        <View style={styles.graphe} accessible accessibilityLabel={jours.map((j) => `${j.libelle} : ${texteDuree(j.minutes)}`).join(', ')}>
          {jours.map((j) => (
            <View key={j.jour} style={styles.colonne}>
              <Texte variante="legende" couleur={Couleurs.texteSecondaire} allowFontScaling={false}>
                {j.minutes > 0 ? j.minutes : ''}
              </Texte>
              <View style={styles.piste}>
                <View style={[styles.barre, { height: `${Math.max(2, (j.minutes / max) * 100)}%`, backgroundColor: j.libelle === 'Auj.' ? Couleurs.orange : Couleurs.violet }]} />
              </View>
              <Texte variante="legende" allowFontScaling={false}>
                {j.libelle}
              </Texte>
            </View>
          ))}
        </View>
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Minutes d'écran utilisées avec le temps gagné, jour par jour.
        </Texte>
      </CarteGrise>

      <TitreSection titre="Protections" />
      <CarteGrise>
        <LigneReglage
          icone="hourglass"
          titre="Maximum par jour"
          texte={`${texteDuree(prog.limiteSemaine)} en semaine${r.plafondWeekend !== null ? ` · ${texteDuree(r.plafondWeekend)} le week-end` : ''}`}
          onPress={allerAuxReglages}
        />
        <LigneReglage
          icone="eye"
          titre="Pause obligatoire"
          texte={r.pause.active ? `${texteDuree(r.pause.duree)} après ${texteDuree(r.pause.ecranMax)} d'écran` : 'Désactivée'}
          onPress={allerAuxReglages}
        />
        <LigneReglage
          icone="moon"
          titre="Mode nuit"
          texte={r.horaires.modeNuitActif ? `${texteHeure(r.horaires.coucher)} → ${texteHeure(r.horaires.lever)}` : 'Désactivé'}
          onPress={allerAuxReglages}
        />
        <LigneReglage
          icone="school"
          titre="Heures d'école"
          texte={r.ecole.active ? `${texteHeure(r.ecole.debut)} → ${texteHeure(r.ecole.fin)}` : 'Désactivées'}
          onPress={allerAuxReglages}
        />
      </CarteGrise>
    </>
  );
}

const styles = StyleSheet.create({
  graphe: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6, height: 150 },
  colonne: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  piste: { flex: 1, width: '70%', justifyContent: 'flex-end' },
  barre: { width: '100%', borderRadius: 8 },
});
