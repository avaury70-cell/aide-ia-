import { Pressable, StyleSheet, View } from 'react-native';
import { PAS_HORAIRE, decalerHeure, texteHeure } from '../../core/horaires';
import { CHOIX_DUREE_PAUSE, CHOIX_ECRAN_MAX, JOURS_SEMAINE, PlageHoraire, basculerJour, decalerDansListe } from '../../core/protection';
import { texteDuree } from '../../core/texte';
import { INFO_TRANCHE } from '../../core/trancheAge';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { LigneReglage, TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices } from '../../ui/theme';
import { Interrupteur, Reglette } from './Commandes';

const LIMITE_MIN = 15;
const LIMITE_MAX = 240;
const borner = (m: number) => Math.max(LIMITE_MIN, Math.min(LIMITE_MAX, m));

/** Réglages qui protègent l'enfant : temps d'écran maximum (semaine, week-end) et pause obligatoire. */
export function ReglagesEcran() {
  const etat = useEtat();
  const prog = useProgression();
  const r = prog.reglages;
  const profil = etat.profil;
  const weekend = r.plafondWeekend;

  return (
    <>
      <TitreSection titre="Temps d'écran" />
      <CarteGrise>
        <Texte variante="corpsFort">Maximum par jour (lundi → vendredi)</Texte>
        <Reglette
          valeur={texteDuree(prog.limiteSemaine)}
          moins={() => prog.modifierReglages((x) => ({ ...x, plafond: borner(prog.limiteSemaine - 15) }))}
          plus={() => prog.modifierReglages((x) => ({ ...x, plafond: borner(prog.limiteSemaine + 15) }))}
          libelle="Temps d'écran maximum par jour"
        />
        <LigneReglage
          icone="calendar"
          titre="Autre limite le week-end"
          droite={
            <Interrupteur
              valeur={weekend !== null}
              onChange={(v) => prog.modifierReglages((x) => ({ ...x, plafondWeekend: v ? prog.limiteSemaine : null }))}
              libelle="Autre limite le week-end"
            />
          }
        />
        {weekend !== null ? (
          <Reglette
            valeur={texteDuree(weekend)}
            moins={() => prog.modifierReglages((x) => ({ ...x, plafondWeekend: borner(weekend - 15) }))}
            plus={() => prog.modifierReglages((x) => ({ ...x, plafondWeekend: borner(weekend + 15) }))}
            libelle="Temps d'écran maximum le samedi et le dimanche"
          />
        ) : null}
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Le temps gagné ne dépasse jamais ce maximum. Conseillé pour {profil ? `${profil.age} ans` : 'cet âge'} :{' '}
          {texteDuree(profil ? INFO_TRANCHE[profil.tranche].plafondParDefautMinutes : 60)} au plus.
        </Texte>
      </CarteGrise>

      <TitreSection titre="Pause obligatoire" />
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
export function ReglagesEcole() {
  const prog = useProgression();
  const e = prog.reglages.ecole;
  const changer = (f: (x: PlageHoraire) => PlageHoraire) => prog.modifierReglages((x) => ({ ...x, ecole: f(x.ecole) }));
  return (
    <>
      <TitreSection titre="Heures d'école" />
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
  jours: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  jour: { minWidth: 52, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Couleurs.bordure, paddingHorizontal: 8 },
});
