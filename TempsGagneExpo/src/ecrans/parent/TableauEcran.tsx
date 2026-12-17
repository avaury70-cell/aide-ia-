import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { texteHeure } from '../../core/horaires';
import { mouvementsDeTemps } from '../../core/journal';
import { useEtat } from '../../etat/EtatApp';
import { LIBELLE_BLOCAGE, prochaineHeure, septDerniersJours, texteHorloge } from '../../core/protection';
import { resteMinutes, sessionEnCours, utiliseMs } from '../../core/minutes';
import { estEnLigne, texteVu } from '../../core/synchro';
import { texteDuree } from '../../core/texte';
import { useProgression } from '../../etat/Progression';
import { CompteRenduJour } from './CompteRenduJour';
import { AnneauTemps } from '../../ui/AnneauTemps';
import { Bouton } from '../../ui/Bouton';
import { RoueDuree } from '../../ui/RoueDuree';
import { Icone } from '../../ui/Elements';
import { BarreTemps, CarteVive, LigneReglage, TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs, alpha } from '../../ui/theme';

/**
 * La roue du temps : l'anneau de ce qu'il reste aujourd'hui, puis « Donner » ou « Retirer »,
 * une durée choisie minute par minute sur la roue, et un bouton Valider pour confirmer.
 * La même sur l'iPhone de l'enfant (espace parent) et sur celui du parent.
 */
export function RoueTemps() {
  const prog = useProgression();
  const [sens, setSens] = useState<'donner' | 'retirer'>('donner');
  const [duree, setDuree] = useState(15);
  const [fait, setFait] = useState<string | null>(null);
  const reste = resteMinutes(prog.bilan, prog.maintenant);
  const utilise = Math.ceil(utiliseMs(prog.bilan, prog.maintenant) / 60000);
  const maxDonner = prog.blocage ? 0 : Math.max(0, prog.plafond - prog.bilan.gagnees);
  const maxRetirer = Math.max(0, prog.bilan.gagnees - utilise);
  const max = sens === 'donner' ? maxDonner : maxRetirer;
  const choisie = Math.min(duree, max);
  const prenom = prog.enfant?.prenom ?? 'ton enfant';

  useEffect(() => {
    if (!fait) return;
    const id = setTimeout(() => setFait(null), 5000);
    return () => clearTimeout(id);
  }, [fait]);

  const valider = () => {
    if (choisie <= 0) return;
    if (sens === 'donner') prog.donnerTemps(choisie);
    else prog.retirerTemps(choisie);
    setFait(sens === 'donner' ? `✓ ${texteDuree(choisie)} donnée${choisie > 1 ? 's' : ''} à ${prenom}` : `✓ ${texteDuree(choisie)} retirée${choisie > 1 ? 's' : ''} à ${prenom}`);
  };

  return (
    <View style={{ gap: 14 }}>
      <View style={{ alignItems: 'center' }} accessible accessibilityLabel={`Il reste ${texteDuree(reste)} à ${prenom}, sur un maximum de ${texteDuree(prog.plafond)} aujourd'hui`}>
        <AnneauTemps part={prog.plafond > 0 ? reste / prog.plafond : 0} taille={150} fond={alpha(Couleurs.blanc, 0.22)}>
          <Texte variante="titre" centre couleur={Couleurs.blanc} allowFontScaling={false}>
            {texteDuree(reste)}
          </Texte>
          <Texte variante="legende" centre couleur={Couleurs.blanc} allowFontScaling={false}>
            restantes
          </Texte>
        </AnneauTemps>
      </View>

      <View style={styles.sens} accessibilityRole="tablist">
        {(['donner', 'retirer'] as ('donner' | 'retirer')[]).map((x) => (
          <Pressable
            key={x}
            onPress={() => setSens(x)}
            accessibilityRole="tab"
            accessibilityState={{ selected: sens === x }}
            style={[styles.sensBouton, sens === x && styles.sensChoisi]}
          >
            <Icone nom={x === 'donner' ? 'add-circle' : 'remove-circle'} taille={20} couleur={sens === x ? Couleurs.violet : Couleurs.blanc} />
            <Texte variante="corpsFort" couleur={sens === x ? Couleurs.violet : Couleurs.blanc}>
              {x === 'donner' ? 'Donner' : 'Retirer'}
            </Texte>
          </Pressable>
        ))}
      </View>

      {max > 0 ? (
        <>
          <RoueDuree
            minutes={choisie}
            onChange={setDuree}
            min={1}
            max={max}
            libelle={sens === 'donner' ? `Temps à donner à ${prenom}` : `Temps à retirer à ${prenom}`}
          />
          <Bouton
            titre={sens === 'donner' ? `Valider : donner ${texteDuree(choisie)}` : `Valider : retirer ${texteDuree(choisie)}`}
            variante={sens === 'donner' ? 'orange' : 'blanc'}
            onPress={valider}
          />
        </>
      ) : (
        <Texte variante="legende" couleur={Couleurs.blanc}>
          {sens === 'donner'
            ? prog.blocage
              ? "L'écran est bloqué : débloque-le d'abord pour donner du temps."
              : `Maximum du jour atteint (${texteDuree(prog.plafond)}). Pour donner plus, augmente-le dans Réglages.`
            : `Rien à retirer : ${prenom} n'a pas de temps gagné inutilisé.`}
        </Texte>
      )}
      {fait ? (
        <View style={styles.fait} accessibilityLiveRegion="polite">
          <Texte variante="corpsFort" couleur={Couleurs.succes}>
            {fait}
          </Texte>
        </View>
      ) : null}
    </View>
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
      <CompteRenduJour />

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

      <HistoriqueTemps />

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

const LIBELLE_MOUVEMENT: Record<string, string> = {
  tempsDonne: 'Donné par un parent',
  tempsRetire: 'Retiré par un parent',
  partieTerminee: 'Gagné en jouant',
  tacheValidee: 'Tâche validée',
};

/** Historique du temps : chaque minute ajoutée ou retirée, avec d'où elle vient. */
function HistoriqueTemps() {
  const etat = useEtat();
  const prog = useProgression();
  const journal = prog.distant ? prog.distant.journal : etat.journal;
  const liste = mouvementsDeTemps(journal).slice(-12).reverse();
  return (
    <>
      <TitreSection titre="Historique du temps" />
      <CarteGrise>
        {liste.length === 0 ? <Texte couleur={Couleurs.texteSecondaire}>Aucun temps gagné, donné ou retiré pour l'instant.</Texte> : null}
        {liste.map((e, i) => {
          const m = e.minutes ?? 0;
          return (
            <View key={`${e.date}-${i}`} style={styles.mouvement} accessible accessibilityLabel={`${m > 0 ? 'Plus' : 'Moins'} ${texteDuree(Math.abs(m))}, ${LIBELLE_MOUVEMENT[e.genre] ?? ''}`}>
              <View style={[styles.pastilleMouvement, { backgroundColor: m > 0 ? Couleurs.menthe : Couleurs.peche }]}>
                <Icone nom={m > 0 ? 'add' : 'remove'} taille={18} couleur={m > 0 ? Couleurs.succes : Couleurs.temps} />
              </View>
              <View style={{ flex: 1 }}>
                <Texte variante="corpsFort">{LIBELLE_MOUVEMENT[e.genre] ?? 'Temps'}</Texte>
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  {new Date(e.date).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </Texte>
              </View>
              <Texte variante="corpsFort" couleur={m > 0 ? Couleurs.succes : Couleurs.temps}>
                {m > 0 ? '+' : '−'} {texteDuree(Math.abs(m))}
              </Texte>
            </View>
          );
        })}
      </CarteGrise>
    </>
  );
}

const styles = StyleSheet.create({
  mouvement: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pastilleMouvement: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sens: { flexDirection: 'row', backgroundColor: alpha(Couleurs.blanc, 0.18), borderRadius: 999, padding: 4, gap: 4 },
  sensBouton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 46, borderRadius: 999 },
  sensChoisi: { backgroundColor: Couleurs.blanc },
  fait: { backgroundColor: Couleurs.blanc, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 },
  ligneDistante: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  point: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  graphe: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6, height: 150 },
  colonne: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  piste: { flex: 1, width: '70%', justifyContent: 'flex-end' },
  barre: { width: '100%', borderRadius: 8 },
});
