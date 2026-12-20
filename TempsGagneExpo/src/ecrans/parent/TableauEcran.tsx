import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { texteHeure } from '../../core/horaires';
import { EvenementJournal, GenreEvenement, LIBELLE_EVENEMENT } from '../../core/journal';
import { useEtat } from '../../etat/EtatApp';
import { BLOCAGE_SANS_FIN, JOURS_SEMAINE, LIBELLE_BLOCAGE, prochaineHeure, septDerniersJours, texteHorloge } from '../../core/protection';
import { cleJour, resteMinutes, sessionEnCours, utiliseMs } from '../../core/minutes';
import { texteSelection } from '../../core/selection';
import { BilanDeLaSemaine } from './BilanSemaine';
import { CibleVisite } from '../../ui/VisiteGuidee';
import { estEnLigne, texteVu } from '../../core/synchro';
import { texteDuree } from '../../core/texte';
import { useProgression } from '../../etat/Progression';
import { AnneauTemps } from '../../ui/AnneauTemps';
import { Pulse, useReduireAnimations } from '../../ui/Anime';
import { Bouton } from '../../ui/Bouton';
import { RoueDuree } from '../../ui/RoueDuree';
import { Icone } from '../../ui/Elements';
import { BarreTemps, CarteVive, LigneOption, TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Feuille, Rebond, TuileAction } from '../../ui/Tuiles';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices, alpha } from '../../ui/theme';

const ORANGE: [string, string] = ['#FF8A3D', '#D9560F'];
const VIOLET: [string, string] = ['#8C72FF', '#5B3FD9'];
const ROSE: [string, string] = ['#FF6B8A', '#C92A55'];
const VERT: [string, string] = ['#2FC58A', '#12875A'];

/**
 * La roue du temps : l'anneau de ce qu'il reste aujourd'hui, puis « Donner » ou « Retirer »,
 * une durée choisie minute par minute sur la roue, et un bouton Valider pour confirmer.
 * La même sur l'iPhone de l'enfant (espace parent) et sur celui du parent ; affichée dans un panneau.
 */
export function RoueTemps({ sensInitial = 'donner' }: { sensInitial?: 'donner' | 'retirer' }) {
  const prog = useProgression();
  const [sens, setSens] = useState<'donner' | 'retirer'>(sensInitial);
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
        <AnneauTemps part={prog.plafond > 0 ? reste / prog.plafond : 0} taille={130}>
          <Texte variante="titre" centre allowFontScaling={false}>
            {texteDuree(reste)}
          </Texte>
          <Texte variante="legende" centre couleur={Couleurs.texteSecondaire} allowFontScaling={false}>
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
            style={[styles.sensBouton, sens === x && { backgroundColor: x === 'donner' ? Couleurs.orange : Couleurs.violet }]}
          >
            <Icone nom={x === 'donner' ? 'add-circle' : 'remove-circle'} taille={20} couleur={sens === x ? Couleurs.blanc : Couleurs.violet} />
            <Texte variante="corpsFort" couleur={sens === x ? Couleurs.blanc : Couleurs.violet}>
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
            variante={sens === 'donner' ? 'orange' : 'principal'}
            onPress={valider}
          />
        </>
      ) : (
        <CarteGrise>
          <Texte couleur={Couleurs.texteSecondaire}>
            {sens === 'donner'
              ? prog.blocage
                ? "L'écran est bloqué : débloque-le d'abord pour donner du temps."
                : `Maximum du jour atteint (${texteDuree(prog.plafond)}). Pour donner plus, augmente-le dans Réglages › Temps d'écran.`
              : `Rien à retirer : ${prenom} n'a plus de temps d'écran à retirer aujourd'hui.`}
          </Texte>
        </CarteGrise>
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

/** En-tête du tableau de bord : ce qu'il reste, l'état, et trois gros boutons (donner, retirer, bloquer). */
export function EnteteEcran() {
  const prog = useProgression();
  const [panneau, setPanneau] = useState<'donner' | 'retirer' | 'bloquer' | null>(null);
  const prenom = prog.enfant?.prenom ?? 'Ton enfant';
  const d = prog.distant;
  const utilise = Math.round(utiliseMs(prog.bilan, prog.maintenant) / 60000);
  const reste = resteMinutes(prog.bilan, prog.maintenant);
  const b = prog.blocage;
  const ouvert = sessionEnCours(prog.bilan);

  const statut = b ? 'Bloqué' : ouvert ? 'Utilise son temps' : 'Apps en pause';
  const couleurStatut = b ? '#D6335A' : ouvert ? '#16A06A' : Couleurs.violet;
  const etatTexte = b
    ? `${LIBELLE_BLOCAGE[b.raison]}${b.jusqua !== null ? ` jusqu'à ${texteHorloge(b.jusqua)}` : ''} : apps et jeux en pause.`
    : ouvert && prog.finPrevue !== null
      ? `Apps ouvertes jusqu'à ${texteHorloge(prog.finPrevue)}.`
      : `${prenom} peut encore utiliser ${texteDuree(reste)}.`;

  const bloquer = (jusqua: number) => {
    prog.bloquerEcran(jusqua);
    setPanneau(null);
  };

  return (
    <CarteVive>
      <CibleVisite id="temps" style={{ gap: 14 }}>
      <View style={styles.ligneHaut}>
        <View accessible accessibilityLabel={`Il reste ${texteDuree(reste)} sur ${texteDuree(prog.plafond)} aujourd'hui`}>
          <AnneauTemps part={prog.plafond > 0 ? reste / prog.plafond : 0} taille={112} fond={alpha(Couleurs.blanc, 0.22)}>
            <Texte variante="sousTitre" centre couleur={Couleurs.blanc} allowFontScaling={false} style={{ fontFamily: Polices.extraBold }}>
              {texteDuree(reste)}
            </Texte>
            <Texte variante="legende" centre couleur={Couleurs.blanc} allowFontScaling={false}>
              restantes
            </Texte>
          </AnneauTemps>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={styles.statut} accessible accessibilityLabel={`État : ${statut}`}>
            {ouvert && !b ? (
              <Pulse echelle={1.4} duree={700}>
                <View style={[styles.pointStatut, { backgroundColor: couleurStatut }]} />
              </Pulse>
            ) : (
              <View style={[styles.pointStatut, { backgroundColor: couleurStatut }]} />
            )}
            <Texte variante="legende" style={{ fontFamily: Polices.extraBold }} couleur={couleurStatut}>
              {statut}
            </Texte>
          </View>
          <Texte variante="legende" couleur={Couleurs.blanc}>
            {etatTexte}
          </Texte>
        </View>
      </View>
      <BarreTemps minutes={utilise} plafond={prog.plafond} />
      </CibleVisite>

      <CibleVisite id="gestes">
      <View style={styles.actions}>
        <TuileAction icone="add" titre="Donner du temps" teinte={ORANGE} onPress={() => setPanneau('donner')} />
        <TuileAction icone="remove" titre="Retirer du temps" teinte={VIOLET} onPress={() => setPanneau('retirer')} />
        <CibleVisite id="bloquer" style={{ flex: 1 }}>
        {b?.raison === 'parent' ? (
          <TuileAction icone="lock-open" titre="Débloquer" teinte={VERT} onPress={prog.debloquerEcran} libelle="Débloquer l'écran" />
        ) : (
          <TuileAction icone="lock-closed" titre="Bloquer l'iPhone" teinte={ROSE} onPress={() => setPanneau('bloquer')} />
        )}
        </CibleVisite>
      </View>
      </CibleVisite>
      {ouvert ? <Bouton titre="Arrêter le temps maintenant" variante="blanc" onPress={prog.arreterTemps} /> : null}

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

      <Feuille
        visible={panneau === 'donner' || panneau === 'retirer'}
        icone="time"
        titre="Roue du temps"
        sousTitre={`Pour ${prenom}, aujourd'hui`}
        fermer={() => setPanneau(null)}
      >
        {panneau === 'donner' || panneau === 'retirer' ? <RoueTemps sensInitial={panneau} /> : null}
      </Feuille>

      <Feuille visible={panneau === 'bloquer'} icone="lock-closed" titre="Bloquer l'iPhone" sousTitre="Toutes les apps en pause tout de suite" fermer={() => setPanneau(null)}>
        <Texte couleur={Couleurs.texteSecondaire}>
          Pendant le blocage, toutes les apps de l'iPhone de {prenom} sont bloquées (les appels d'urgence restent possibles). Tu peux débloquer quand tu veux.
        </Texte>
        <ChoixBlocage icone="hourglass" titre="30 minutes" texte={`Jusqu'à ${texteHorloge(Date.now() + 30 * 60000)}`} onPress={() => bloquer(Date.now() + 30 * 60000)} />
        <ChoixBlocage icone="time" titre="1 heure" texte={`Jusqu'à ${texteHorloge(Date.now() + 60 * 60000)}`} onPress={() => bloquer(Date.now() + 60 * 60000)} />
        <ChoixBlocage
          icone="moon"
          titre={`Jusqu'à demain ${texteHeure(prog.reglages.horaires.lever)}`}
          texte="Jusqu'au lever"
          onPress={() => bloquer(prochaineHeure(Date.now() + 60000, prog.reglages.horaires.lever))}
        />
        <ChoixBlocage
          icone="lock-closed"
          titre="Jusqu'à ce que je débloque"
          texte="Tout l'iPhone reste bloqué"
          onPress={() => bloquer(BLOCAGE_SANS_FIN)}
        />
      </Feuille>
    </CarteVive>
  );
}

function ChoixBlocage({ icone, titre, texte, onPress }: { icone: string; titre: string; texte: string; onPress: () => void }) {
  return (
    <Rebond onPress={onPress} libelle={`Bloquer ${titre}`}>
      <View style={styles.choixBlocage}>
        <LinearGradient colors={ROSE} style={styles.bulleChoix}>
          <Icone nom={icone} taille={22} couleur={Couleurs.blanc} />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Texte variante="corpsFort">{titre}</Texte>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            {texte}
          </Texte>
        </View>
        <Icone nom="chevron-forward" couleur={Couleurs.texteSecondaire} />
      </View>
    </Rebond>
  );
}

/**
 * Corps du tableau de bord. Ordre voulu par le porteur du projet (18/12/2026, « le parent doit trouver
 * rapidement les fonctions principales ») : le blocage des apps, le temps d'écran, puis le suivi du temps ;
 * le reste (nuit, école, pause des yeux…) est plus bas et dans Réglages.
 */
export function TableauEcran({ allerAuxReglages }: { allerAuxReglages: (section: string) => void }) {
  const etat = useEtat();
  const prog = useProgression();
  const r = prog.reglages;
  const distant = !!prog.distant;
  const appsBloquees = prog.distant ? !!prog.distant.pauseApps : etat.configuration.pauseActive;
  const autres = [
    r.horaires.modeNuitActif ? 'Nuit' : '',
    r.ecole.active ? 'École' : '',
    r.pause.active ? 'Pause des yeux' : '',
  ].filter((x) => x !== '');
  return (
    <>
      <CibleVisite id="apps" style={{ gap: 16 }}>
      <TitreSection titre="Blocage des applications" />
      <CarteGrise>
        <LigneOption
          icone="apps"
          titre="Apps bloquées"
          etat={
            appsBloquees
              ? distant
                ? 'Activé · bloquées quand son temps est fini'
                : `Activé · ${texteSelection(etat.selection)}`
              : 'Désactivé · ses apps ne sont pas bloquées'
          }
          actif={appsBloquees}
          interrupteur={distant ? undefined : { valeur: appsBloquees, onChange: etat.activerPause }}
          onPress={() => allerAuxReglages('apps')}
        />
        <LigneOption
          icone="globe"
          titre="Sites pour adultes"
          etat={r.filtreWeb ? 'Bloqués dans Safari' : 'Non bloqués'}
          actif={r.filtreWeb}
          interrupteur={{ valeur: r.filtreWeb, onChange: (v) => prog.modifierReglages((x) => ({ ...x, filtreWeb: v })) }}
          onPress={() => allerAuxReglages('web')}
        />
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Les apps choisies sont bloquées dès que son temps d'écran est fini. Pour tout bloquer tout de suite : « Bloquer l'iPhone », en haut.
        </Texte>
      </CarteGrise>

      </CibleVisite>

      {/* Comment le temps est réglé, en deux étapes (18/12/2026 : à comprendre du premier coup). */}
      <CibleVisite id="tempsEcran" style={{ gap: 16 }}>
      <TitreSection titre="Son temps d'écran" />
      <CarteGrise>
        <LigneOption
          icone="gift"
          titre="Temps de base, chaque jour"
          etat={`${texteDuree(prog.base)} aujourd’hui, sans jouer`}
          actif
          onPress={() => allerAuxReglages('temps')}
        />
        <LigneOption
          icone="trophy"
          titre="En option : du temps en plus en jouant"
          etat={r.tempsAGagner ? `Activé · jusqu'à + ${texteDuree(r.bonusJeux)} par jour` : 'Désactivé'}
          actif={r.tempsAGagner}
          interrupteur={{ valeur: r.tempsAGagner, onChange: (v) => prog.modifierReglages((x) => ({ ...x, tempsAGagner: v })) }}
          onPress={() => allerAuxReglages('gagner')}
        />
      </CarteGrise>

      </CibleVisite>

      <BilanDeLaSemaine />

      <CibleVisite id="suivi" style={{ gap: 16 }}>
        <SuiviDuTemps />
      </CibleVisite>

      {/* Le reste est secondaire : un seul résumé ici, tout se règle dans l'onglet Réglages. */}
      <TitreSection titre="Autres protections" />
      <CarteGrise>
        <LigneOption
          icone="shield-checkmark"
          titre="Nuit, école, pause des yeux"
          etat={autres.length > 0 ? `Activé · ${autres.join(' · ')}` : 'Désactivé'}
          actif={autres.length > 0}
          onPress={() => allerAuxReglages('')}
        />
      </CarteGrise>
    </>
  );
}

/**
 * Suivi du temps, trié jour par jour (18/12/2026) : le graphique des 7 derniers jours sert aussi à choisir
 * le jour ; en dessous, le temps d'écran de ce jour-là et tout ce qui s'est passé, avec l'heure.
 */
function SuiviDuTemps() {
  const etat = useEtat();
  const prog = useProgression();
  const r = prog.reglages;
  const reduire = useReduireAnimations();
  const aujourdhui = Math.round(utiliseMs(prog.bilan, prog.maintenant) / 60000);
  const jours = septDerniersJours(prog.historique, prog.maintenant, aujourdhui);
  const max = Math.max(prog.limiteSemaine, r.plafondWeekend ?? 0, ...jours.map((j) => j.minutes), 1);
  const moyenne = Math.round(jours.reduce((s, j) => s + j.minutes, 0) / jours.length);
  const [choisi, setChoisi] = useState(jours.length - 1);
  const pousse = useRef(new Animated.Value(reduire ? 1 : 0)).current;
  useEffect(() => {
    if (reduire) return;
    Animated.timing(pousse, { toValue: 1, duration: 700, useNativeDriver: false }).start();
  }, [pousse, reduire]);
  const jour = jours[choisi] ?? jours[jours.length - 1];
  const nomJour = (cle: string, libelle: string) => {
    if (libelle === 'Auj.') return "Aujourd'hui";
    const d = new Date(`${cle}T12:00:00`);
    const nom = JOURS_SEMAINE.find((j) => j.numero === d.getDay())?.long ?? libelle;
    return `${nom.charAt(0).toUpperCase()}${nom.slice(1)} ${d.getDate()}`;
  };
  const [tout, setTout] = useState(false);
  const journal: EvenementJournal[] = prog.distant ? prog.distant.journal : etat.journal;
  const duJour = journal.filter((e) => cleJour(e.date) === jour.jour);
  const liste = [...duJour].reverse().slice(0, tout ? duJour.length : 6);
  const choisir = (i: number) => {
    setChoisi(i);
    setTout(false);
  };

  return (
    <>
      <TitreSection titre="Suivi du temps" compteur={`moyenne ${texteDuree(moyenne)} / jour`} />
      <CarteGrise>
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Jour par jour : touche un jour pour voir son temps d'écran et tout ce qui s'est passé ce jour-là.
        </Texte>
        <View style={styles.bulleJour} accessibilityLiveRegion="polite">
          <Texte variante="corpsFort">{nomJour(jour.jour, jour.libelle)}</Texte>
          <Texte variante="corpsFort" couleur={Couleurs.temps}>
            {texteDuree(jour.minutes)} d'écran
          </Texte>
        </View>
        <View style={styles.graphe}>
          {jours.map((j, i) => {
            const selection = i === choisi;
            const hauteur = `${Math.max(3, (j.minutes / max) * 100)}%`;
            return (
              <Pressable
                key={j.jour}
                style={styles.colonne}
                onPress={() => choisir(i)}
                accessibilityRole="button"
                accessibilityState={{ selected: selection }}
                accessibilityLabel={`${nomJour(j.jour, j.libelle)} : ${texteDuree(j.minutes)}`}
              >
                <View style={styles.piste}>
                  <Animated.View
                    style={{
                      width: '100%',
                      height: pousse.interpolate({ inputRange: [0, 1], outputRange: ['0%', hauteur] }),
                      borderRadius: 10,
                      overflow: 'hidden',
                    }}
                  >
                    <LinearGradient
                      colors={selection ? ORANGE : [alpha(Couleurs.violet, 0.55), alpha(Couleurs.violet, 0.35)]}
                      style={StyleSheet.absoluteFill}
                    />
                  </Animated.View>
                </View>
                <View style={[styles.etiquetteJour, selection && { backgroundColor: Couleurs.encre }]}>
                  <Texte variante="legende" allowFontScaling={false} couleur={selection ? Couleurs.blanc : Couleurs.texteSecondaire} style={{ fontFamily: Polices.bold }}>
                    {j.libelle}
                  </Texte>
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.separation} />
        {liste.length === 0 ? (
          <Texte couleur={Couleurs.texteSecondaire}>{choisi === jours.length - 1 ? "Rien d'autre pour le moment aujourd'hui." : 'Rien d’autre ce jour-là.'}</Texte>
        ) : null}
        {liste.map((e, i) => {
          const m = e.minutes ?? 0;
          const ic = iconeDe(e.genre);
          const titre = m !== 0 ? LIBELLE_MOUVEMENT[e.genre] ?? LIBELLE_EVENEMENT[e.genre] : LIBELLE_EVENEMENT[e.genre];
          return (
            <View key={`${e.date}-${i}`} style={styles.evenement} accessible accessibilityLabel={`${titre}${m !== 0 ? `, ${m > 0 ? 'plus' : 'moins'} ${texteDuree(Math.abs(m))}` : ''}`}>
              <View style={styles.frise}>
                <View style={[styles.pastilleEvenement, { backgroundColor: alpha(ic.couleur, 0.14) }]}>
                  <Icone nom={ic.icone} taille={18} couleur={ic.couleur} />
                </View>
                {i < liste.length - 1 ? <View style={styles.trait} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: 8 }}>
                <Texte variante="corpsFort">{titre}</Texte>
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  {new Date(e.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </Texte>
              </View>
              {m !== 0 ? (
                <View style={[styles.minutes, { backgroundColor: m > 0 ? Couleurs.menthe : Couleurs.peche }]}>
                  <Texte variante="legende" couleur={m > 0 ? Couleurs.succes : Couleurs.temps} style={{ fontFamily: Polices.extraBold }}>
                    {m > 0 ? '+' : '−'} {texteDuree(Math.abs(m))}
                  </Texte>
                </View>
              ) : null}
            </View>
          );
        })}
        {duJour.length > 6 ? <Bouton titre={tout ? 'Voir moins' : `Voir tout (${duJour.length})`} variante="secondaire" onPress={() => setTout(!tout)} /> : null}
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

function iconeDe(genre: GenreEvenement): { icone: string; couleur: string } {
  const table: Record<string, { icone: string; couleur: string }> = {
    tempsDonne: { icone: 'add', couleur: '#16A06A' },
    tempsRetire: { icone: 'remove', couleur: '#D9560F' },
    partieTerminee: { icone: 'game-controller', couleur: '#6A4BD8' },
    tacheTerminee: { icone: 'checkbox', couleur: '#C2521A' },
    tacheValidee: { icone: 'checkmark-done', couleur: '#16A06A' },
    ecranBloque: { icone: 'lock-closed', couleur: '#C92A55' },
    ecranDebloque: { icone: 'lock-open', couleur: '#16A06A' },
    tempsOuvert: { icone: 'play', couleur: '#2F6FDB' },
    tempsTermine: { icone: 'stop', couleur: '#646A8E' },
    tempsArrete: { icone: 'stop', couleur: '#C92A55' },
    pauseObligatoire: { icone: 'eye', couleur: '#11808F' },
    autorisationPerdue: { icone: 'warning', couleur: '#C92A55' },
    codeParentBloque: { icone: 'warning', couleur: '#C92A55' },
    positionActivee: { icone: 'location', couleur: '#2F6FDB' },
    positionDesactivee: { icone: 'location', couleur: '#646A8E' },
  };
  return table[genre] ?? { icone: 'ellipse', couleur: '#7656EE' };
}

const styles = StyleSheet.create({
  ligneHaut: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  statut: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: Couleurs.blanc, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pointStatut: { width: 9, height: 9, borderRadius: 5 },
  actions: { flexDirection: 'row', gap: 8 },
  sens: { flexDirection: 'row', backgroundColor: Couleurs.violetClair, borderRadius: 999, padding: 4, gap: 4 },
  sensBouton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 46, borderRadius: 999 },
  fait: { backgroundColor: Couleurs.menthe, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 },
  ligneDistante: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  point: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  choixBlocage: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Couleurs.carteGrise, borderRadius: 20, padding: 14 },
  bulleChoix: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  separation: { height: 1, backgroundColor: Couleurs.bordure, marginVertical: 2 },
  bulleJour: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Couleurs.blanc, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  graphe: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6, height: 160 },
  colonne: { flex: 1, alignItems: 'center', gap: 6, height: '100%' },
  piste: { flex: 1, width: '72%', justifyContent: 'flex-end' },
  etiquetteJour: { borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2 },
  evenement: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  frise: { alignItems: 'center', alignSelf: 'stretch' },
  pastilleEvenement: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  trait: { flex: 1, width: 2, backgroundColor: Couleurs.bordure, marginTop: 2 },
  minutes: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginTop: 4 },
});
