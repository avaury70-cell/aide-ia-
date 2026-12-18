import { Pressable, StyleSheet, View } from 'react-native';
import { PAS_HORAIRE, decalerHeure, texteHeure } from '../../core/horaires';
import { CHOIX_DUREE_PAUSE, CHOIX_ECRAN_MAX, JOURS_SEMAINE, PlageHoraire, basculerJour, decalerDansListe } from '../../core/protection';
import { texteDuree } from '../../core/texte';
import { INFO_TRANCHE } from '../../core/trancheAge';
import { useProgression } from '../../etat/Progression';
import { LigneReglage, TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices } from '../../ui/theme';
import { ChoixDuree, Interrupteur, Reglette } from './Commandes';

const LIMITE_MIN = 15;
const LIMITE_MAX = 240;
const borner = (m: number) => Math.max(LIMITE_MIN, Math.min(LIMITE_MAX, m));
const BONUS_MIN = 5;
const BONUS_MAX = 120;

/**
 * Le temps d'écran, en deux étapes simples (18/12/2026, « un nouvel utilisateur ne comprend pas comment l'app règle
 * le temps ») : ① le temps de base, donné chaque jour sans jouer ; ② en option, du temps en plus gagné en jouant.
 * `enTete` : affiche les numéros et titres d'étape (aussi utilisé dans la configuration).
 */
export function ReglagesTempsEcran() {
  return (
    <>
      <ReglageTempsDeBase />
      <ReglageBonusJeux />
    </>
  );
}

/** ① Temps de base, chaque jour, sans jouer (semaine, et un autre temps possible le week-end). */
export function ReglageTempsDeBase() {
  const prog = useProgression();
  const r = prog.reglages;
  const profil = prog.enfant;
  const prenom = profil?.prenom ?? 'Ton enfant';
  const weekend = r.plafondWeekend;
  return (
    <CarteGrise>
      <View style={styles.titreEtape}>
        <View style={styles.numero}>
          <Texte variante="corpsFort" couleur={Couleurs.blanc}>1</Texte>
        </View>
        <Texte variante="sousTitre" style={{ flex: 1 }}>Temps de base, chaque jour</Texte>
      </View>
      <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
        {prenom} l'a tous les jours, sans jouer et sans rien faire.
      </Texte>
      <ChoixDuree
        valeur={prog.limiteSemaine}
        min={LIMITE_MIN}
        max={LIMITE_MAX}
        onValider={(m) => prog.modifierReglages((x) => ({ ...x, plafond: borner(m) }))}
        libelle="Temps d'écran de base par jour"
      />
      <LigneReglage
        icone="calendar"
        titre="Un autre temps le week-end"
        droite={
          <Interrupteur
            valeur={weekend !== null}
            onChange={(v) => prog.modifierReglages((x) => ({ ...x, plafondWeekend: v ? prog.limiteSemaine : null }))}
            libelle="Un autre temps le week-end"
          />
        }
      />
      {weekend !== null ? (
        <ChoixDuree
          valeur={weekend}
          min={LIMITE_MIN}
          max={LIMITE_MAX}
          onValider={(m) => prog.modifierReglages((x) => ({ ...x, plafondWeekend: borner(m) }))}
          libelle="Temps d'écran de base le samedi et le dimanche"
        />
      ) : null}
      <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
        Conseillé pour {profil ? `${profil.age} ans` : 'cet âge'} : {texteDuree(profil ? INFO_TRANCHE[profil.tranche].plafondParDefautMinutes : 60)} au plus.
      </Texte>
    </CarteGrise>
  );
}

/** ② En option : du temps en plus, gagné en jouant (et avec les tâches). */
export function ReglageBonusJeux() {
  const prog = useProgression();
  const r = prog.reglages;
  const prenom = prog.enfant?.prenom ?? 'ton enfant';
  return (
    <CarteGrise>
      <View style={styles.titreEtape}>
        <View style={[styles.numero, { backgroundColor: r.tempsAGagner ? Couleurs.succes : Couleurs.texteSecondaire }]}>
          <Texte variante="corpsFort" couleur={Couleurs.blanc}>2</Texte>
        </View>
        <Texte variante="sousTitre" style={{ flex: 1 }}>En option : du temps en plus en jouant</Texte>
      </View>
      <LigneReglage
        icone="trophy"
        titre={r.tempsAGagner ? 'Activé' : 'Désactivé'}
        texte={r.tempsAGagner ? `${prenom} peut gagner du temps en plus avec les jeux et les tâches.` : `${prenom} n'a que son temps de base. Les jeux restent là pour apprendre.`}
        droite={
          <Interrupteur
            valeur={r.tempsAGagner}
            onChange={(v) => prog.modifierReglages((x) => ({ ...x, tempsAGagner: v }))}
            libelle="Du temps en plus en jouant"
          />
        }
      />
      {r.tempsAGagner ? (
        <>
          <Texte variante="corpsFort">Jusqu'à combien en plus par jour ?</Texte>
          <ChoixDuree
            valeur={r.bonusJeux}
            min={BONUS_MIN}
            max={BONUS_MAX}
            onValider={(m) => prog.modifierReglages((x) => ({ ...x, bonusJeux: Math.max(BONUS_MIN, Math.min(BONUS_MAX, Math.round(m))) }))}
            libelle="Temps en plus à gagner en jouant, par jour"
          />
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Au total : {texteDuree(prog.limiteSemaine)} de base + {texteDuree(r.bonusJeux)} à gagner = {texteDuree(prog.limiteSemaine + r.bonusJeux)} au plus par jour.
          </Texte>
        </>
      ) : null}
    </CarteGrise>
  );
}

/** Pause obligatoire (pause des yeux) après trop d'écran d'affilée. */
export function ReglagesPause() {
  const prog = useProgression();
  const r = prog.reglages;
  return (
    <>
      <CarteGrise>
        <LigneReglage
          icone="eye"
          titre="Pause pour les yeux"
          texte="Après trop d'écran d'affilée, tout se remet en pause un moment."
          droite={
            <Interrupteur
              valeur={r.pause.active}
              onChange={(v) => prog.modifierReglages((x) => ({ ...x, pause: { ...x.pause, active: v } }))}
              libelle="Pause obligatoire"
            />
          }
        />
        {r.pause.active ? (
          <>
            <Texte variante="corpsFort">Écran d'affilée au maximum</Texte>
            <Reglette
              petite
              valeur={texteDuree(r.pause.ecranMax)}
              moins={() => prog.modifierReglages((x) => ({ ...x, pause: { ...x.pause, ecranMax: decalerDansListe(CHOIX_ECRAN_MAX, x.pause.ecranMax, -1) } }))}
              plus={() => prog.modifierReglages((x) => ({ ...x, pause: { ...x.pause, ecranMax: decalerDansListe(CHOIX_ECRAN_MAX, x.pause.ecranMax, 1) } }))}
              libelle="Écran d'affilée au maximum"
            />
            <Texte variante="corpsFort">Durée de la pause</Texte>
            <Reglette
              petite
              valeur={texteDuree(r.pause.duree)}
              moins={() => prog.modifierReglages((x) => ({ ...x, pause: { ...x.pause, duree: decalerDansListe(CHOIX_DUREE_PAUSE, x.pause.duree, -1) } }))}
              plus={() => prog.modifierReglages((x) => ({ ...x, pause: { ...x.pause, duree: decalerDansListe(CHOIX_DUREE_PAUSE, x.pause.duree, 1) } }))}
              libelle="Durée de la pause"
            />
          </>
        ) : null}
      </CarteGrise>
    </>
  );
}

/** Heures d'école : tout reste en pause (apps et jeux), les jours choisis. */
export function ReglagesEcole({ sansTitre }: { sansTitre?: boolean }) {
  const prog = useProgression();
  const e = prog.reglages.ecole;
  const changer = (f: (x: PlageHoraire) => PlageHoraire) => prog.modifierReglages((x) => ({ ...x, ecole: f(x.ecole) }));
  return (
    <>
      {sansTitre ? null : <TitreSection titre="Heures d'école" />}
      <CarteGrise>
        <LigneReglage
          icone="school"
          titre="Pause pendant l'école"
          texte="Apps et jeux en pause pendant les heures de classe."
          droite={<Interrupteur valeur={e.active} onChange={(v) => changer((x) => ({ ...x, active: v }))} libelle="Pause pendant l'école" />}
        />
        {e.active ? (
          <>
            <Texte variante="corpsFort">Début</Texte>
            <Reglette
              petite
              valeur={texteHeure(e.debut)}
              moins={() => changer((x) => ({ ...x, debut: decalerHeure(x.debut, -PAS_HORAIRE) }))}
              plus={() => changer((x) => ({ ...x, debut: decalerHeure(x.debut, PAS_HORAIRE) }))}
              libelle="Début de l'école"
            />
            <Texte variante="corpsFort">Fin</Texte>
            <Reglette
              petite
              valeur={texteHeure(e.fin)}
              moins={() => changer((x) => ({ ...x, fin: decalerHeure(x.fin, -PAS_HORAIRE) }))}
              plus={() => changer((x) => ({ ...x, fin: decalerHeure(x.fin, PAS_HORAIRE) }))}
              libelle="Fin de l'école"
            />
            {e.debut >= e.fin ? (
              <Texte variante="legende" couleur={Couleurs.temps}>
                L'heure de fin doit être après l'heure de début.
              </Texte>
            ) : null}
            <Texte variante="corpsFort">Jours d'école</Texte>
            <View style={styles.jours}>
              {JOURS_SEMAINE.map((j) => {
                const choisi = e.jours.includes(j.numero);
                return (
                  <Pressable
                    key={j.numero}
                    onPress={() => changer((x) => basculerJour(x, j.numero))}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: choisi }}
                    accessibilityLabel={`École le ${j.long}`}
                    style={[styles.jour, { backgroundColor: choisi ? Couleurs.violet : Couleurs.blanc }]}
                  >
                    <Texte variante="legende" couleur={choisi ? Couleurs.blanc : Couleurs.encre} style={{ fontFamily: Polices.extraBold }}>
                      {j.court}
                    </Texte>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
      </CarteGrise>
    </>
  );
}

const styles = StyleSheet.create({
  titreEtape: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  numero: { width: 30, height: 30, borderRadius: 15, backgroundColor: Couleurs.violet, alignItems: 'center', justifyContent: 'center' },
  jours: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  jour: { minWidth: 52, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Couleurs.bordure, paddingHorizontal: 8 },
});
