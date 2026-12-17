import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { texteHeure } from '../../core/horaires';
import { LIBELLE_BLOCAGE, prochaineHeure, septDerniersJours, texteHorloge } from '../../core/protection';
import { resteMinutes, sessionEnCours, utiliseMs } from '../../core/minutes';
import { estEnLigne, texteVu } from '../../core/synchro';
import { texteDuree } from '../../core/texte';
import { useProgression } from '../../etat/Progression';
import { AnneauTemps } from '../../ui/AnneauTemps';
import { Bouton } from '../../ui/Bouton';
import { Icone } from '../../ui/Elements';
import { BarreTemps, CarteVive, LigneReglage, TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs, alpha } from '../../ui/theme';

/** Pas de la roue du temps (minutes données ou retirées d'un appui). */
const PAS_ROUE = 15;

/**
 * La roue du temps : ce qu'il reste à l'enfant aujourd'hui, avec − et + pour retirer ou donner 15 min.
 * La même sur l'iPhone de l'enfant (espace parent) et sur celui du parent.
 */
export function RoueTemps() {
  const prog = useProgression();
  const reste = resteMinutes(prog.bilan, prog.maintenant);
  const utilise = Math.ceil(utiliseMs(prog.bilan, prog.maintenant) / 60000);
  const peutRetirer = prog.bilan.gagnees > utilise;
  const peutDonner = !prog.blocage && prog.bilan.gagnees < prog.plafond;
  const prenom = prog.enfant?.prenom ?? 'Ton enfant';
  return (
    <View style={styles.roue}>
      <BoutonRoue icone="remove" libelle={`Retirer ${PAS_ROUE} minutes à ${prenom}`} actif={peutRetirer} onPress={() => prog.retirerTemps(PAS_ROUE)} />
      <View accessible accessibilityLabel={`Il reste ${texteDuree(reste)} à ${prenom}, sur un maximum de ${texteDuree(prog.plafond)} aujourd'hui`}>
        <AnneauTemps part={prog.plafond > 0 ? reste / prog.plafond : 0} taille={130} fond={alpha(Couleurs.blanc, 0.22)}>
          <Texte variante="titre" centre couleur={Couleurs.blanc} allowFontScaling={false}>
            {texteDuree(reste)}
          </Texte>
          <Texte variante="legende" centre couleur={Couleurs.blanc} allowFontScaling={false}>
            restantes
          </Texte>
        </AnneauTemps>
      </View>
      <BoutonRoue icone="add" libelle={`Donner ${PAS_ROUE} minutes à ${prenom}`} actif={peutDonner} onPress={() => prog.donnerTemps(PAS_ROUE)} />
    </View>
  );
}

function BoutonRoue({ icone, libelle, actif, onPress }: { icone: string; libelle: string; actif: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={actif ? onPress : undefined}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      accessibilityState={{ disabled: !actif }}
      style={({ pressed }) => [styles.boutonRoue, { opacity: actif ? (pressed ? 0.7 : 1) : 0.35 }]}
    >
      <Icone nom={icone} taille={26} couleur={Couleurs.violet} />
      <Texte variante="legende" couleur={Couleurs.violet} allowFontScaling={false}>
        {PAS_ROUE} min
      </Texte>
    </Pressable>
  );
}

/** En-tête du tableau de bord : temps d'écran du jour, état, et les gestes du parent (bloquer, arrêter, donner). */
export function EnteteEcran() {
  const prog = useProgression();
  const [choix, setChoix] = useState(false);
  const prenom = prog.enfant?.prenom ?? 'Ton enfant';
  const d = prog.distant;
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
      <RoueTemps />
      <BarreTemps minutes={utilise} plafond={prog.plafond} />
      <Texte variante="legende" couleur={Couleurs.blanc}>
        {etatTexte}
      </Texte>
      {d ? (
        <View style={styles.ligneDistante} accessible>
          <View style={[styles.point, { backgroundColor: estEnLigne(d.vuLe, prog.maintenant) ? '#5BE3A5' : alpha(Couleurs.blanc, 0.5) }]} />
          <Texte variante="legende" couleur={Couleurs.blanc} style={{ flex: 1 }}>
            {estEnLigne(d.vuLe, prog.maintenant)
              ? `Temps Gagné est ouvert sur l'iPhone de ${prenom}.`
              : `iPhone de ${prenom} vu ${texteVu(d.vuLe, prog.maintenant)}.`}
            {d.enAttente > 0
              ? ` ${d.enAttente} demande${d.enAttente > 1 ? 's' : ''} en attente : ${d.enAttente > 1 ? 'elles seront faites' : 'elle sera faite'} dès que Temps Gagné s'ouvrira sur son iPhone.`
              : ''}
          </Texte>
        </View>
      ) : null}
      {d?.erreur ? (
        <Texte variante="legende" couleur={Couleurs.blanc}>
          ⚠️ {d.erreur}
        </Texte>
      ) : null}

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
      {!b && prog.bilan.gagnees >= prog.plafond ? (
        <Texte variante="legende" couleur={Couleurs.blanc}>
          Maximum du jour atteint ({texteDuree(prog.plafond)}). Pour donner plus, augmente-le dans Réglages.
        </Texte>
      ) : (
        <Texte variante="legende" couleur={Couleurs.blanc}>
          Touche + pour donner 15 min (jusqu'au maximum du jour, {texteDuree(prog.plafond)}), − pour en retirer.
        </Texte>
      )}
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
  roue: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  boutonRoue: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Couleurs.blanc,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ligneDistante: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  point: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  graphe: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6, height: 150 },
  colonne: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  piste: { flex: 1, width: '70%', justifyContent: 'flex-end' },
  barre: { width: '100%', borderRadius: 8 },
});
