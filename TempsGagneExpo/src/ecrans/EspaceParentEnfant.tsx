import { useState } from 'react';
import { Linking, Modal, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Horaires, PAS_HORAIRE, decalerHeure, texteHeure } from '../core/horaires';
import { texteDuree } from '../core/texte';
import { activitesDuCycle } from '../contenu';
import { lienPlans, texteIlYA } from '../core/position';
import { texteSelection } from '../core/selection';
import { INFO_TRANCHE } from '../core/trancheAge';
import { useEtat } from '../etat/EtatApp';
import { useProgression } from '../etat/Progression';
import { useSynchroEnfant } from '../etat/synchro/SynchroEnfant';
import { Flotte, Onde } from '../ui/Anime';
import { Icone } from '../ui/Elements';
import { Feuille } from '../ui/Tuiles';
import { Bouton } from '../ui/Bouton';
import { VerificationCode } from '../ui/ClavierCode';
import { useConfirmation } from '../ui/Confirmation';
import { Fond } from '../ui/Fond';
import { MiniCarte } from '../ui/MiniCarte';
import {
  BarreOnglets, BoutonRond, EnteteProfil, LigneOption, LigneReglage, PageVive, TitreSection,
} from '../ui/PageVive';
import { CarteGrise } from '../ui/Pate';
import { Texte } from '../ui/Texte';
import { Couleurs, Polices, alpha } from '../ui/theme';
import { EtapeChoixApps } from './configuration/ConfigurationEnfant';
import { NommerMascotte } from './NommerMascotte';
import { Interrupteur, Reglette } from './parent/Commandes';
import { ReglagesDesJeux } from './parent/ReglagesDesJeux';
import { ReglageBonusJeux, ReglagesEcole, ReglagesPause, ReglagesTempsEcran } from './parent/ReglagesEcran';
import { LiaisonSurIPhoneEnfant } from './parent/Liaison';
import { EnteteEcran, TableauEcran } from './parent/TableauEcran';
import { TachesParent } from './parent/TachesParent';
import { Resultats } from './parent/Resultats';
import { Trajets } from './parent/Trajets';
import { EtapeVisite, FournisseurVisite, VisiteGuidee, useVisiteGuidee } from '../ui/VisiteGuidee';

/** Espace parent sur l'iPhone de l'enfant, protégé par le code parent. */
export function EspaceParentEnfant() {
  const etat = useEtat();
  const [deverrouille, setDeverrouille] = useState(false);
  const params = useLocalSearchParams();
  if (!deverrouille) {
    return (
      <Fond parent>
        <VerificationCode
          message={
            params.action === 'changer'
              ? 'Pour revenir au choix parent / enfant, tape le code parent. Seul ton parent le connaît.'
              : 'Seul ton parent connaît ce code.'
          }
          surSucces={() => {
            // Bouton « Revenir au choix parent / enfant » de l'enfant : le bon code suffit, rien n'est effacé.
            if (params.action === 'changer') {
              etat.revenirAuChoix();
              router.back();
            } else setDeverrouille(true);
          }}
        />
        <Bouton titre="Fermer" variante="secondaire" onPress={() => router.back()} />
      </Fond>
    );
  }
  return <PanneauParent fermer={() => router.back()} />;
}

type Onglet = 'resume' | 'resultats' | 'taches' | 'position' | 'reglages';
const ORDRE: Onglet[] = ['resume', 'taches', 'position', 'resultats', 'reglages'];
type Section = 'temps' | 'pause' | 'nuit' | 'ecole' | 'apps' | 'jeux' | 'gagner' | 'web' | 'apple' | 'enfant' | 'liaison' | 'famille' | 'iphone';

const TITRES: Record<Section, { titre: string; icone: string; sousTitre: string }> = {
  temps: { titre: "Temps d'écran", icone: 'hourglass', sousTitre: 'Temps de base, et en option du temps en plus' },
  pause: { titre: 'Pause des yeux', icone: 'eye', sousTitre: "Après trop d'écran d'affilée" },
  nuit: { titre: 'Mode nuit', icone: 'moon', sousTitre: 'Tout dort la nuit' },
  ecole: { titre: "Heures d'école", icone: 'school', sousTitre: 'Pause pendant la classe' },
  apps: { titre: 'Apps bloquées', icone: 'pause-circle', sousTitre: "Bloquées en dehors de son temps d'écran" },
  jeux: { titre: 'Jeux', icone: 'game-controller', sousTitre: 'Jeux actifs et difficulté' },
  enfant: { titre: 'Enfant', icone: 'happy', sousTitre: 'Prénom, âge, mascotte' },
  liaison: { titre: 'Liaison', icone: 'link', sousTitre: "Avec l'iPhone du parent" },
  famille: { titre: 'Famille', icone: 'people', sousTitre: 'Les iPhones reliés' },
  iphone: { titre: 'Cet iPhone', icone: 'phone-portrait', sousTitre: 'Changer de mode, tout effacer' },
  gagner: { titre: 'Du temps en plus', icone: 'trophy', sousTitre: 'En option : gagné en jouant' },
  web: { titre: 'Sites pour adultes', icone: 'globe', sousTitre: 'Filtre dans Safari' },
  apple: { titre: 'Appels, SMS et apps', icone: 'call', sousTitre: "Ce qu'Apple permet de voir" },
};

/**
 * Espace parent : temps d'écran, tâches, position, réglages.
 * Sur l'iPhone de l'enfant (avec le code parent) ou, à distance, sur l'iPhone du parent (`prog.distant`).
 * Refait le 17/12/2026 : gros boutons, réglages en tuiles colorées qui ouvrent chacune un panneau.
 */
export function PanneauParent({ fermer, retirerEnfant }: { fermer: () => void; retirerEnfant?: () => void }) {
  const etat = useEtat();
  const prog = useProgression();
  const synchro = useSynchroEnfant();
  const profil = prog.enfant;
  const prenom = profil?.prenom ?? 'ton enfant';
  const distant = prog.distant !== null;
  const r = prog.reglages;
  // « ?onglet=reglages » : ouvert depuis l'écran du mode nuit de l'enfant.
  const params = useLocalSearchParams();
  const [onglet, setOnglet] = useState<Onglet>(params.onglet === 'reglages' ? 'reglages' : 'resume');
  const [section, setSection] = useState<Section | null>(params.onglet === 'reglages' ? 'nuit' : null);
  const [fenetre, setFenetre] = useState<'apps' | 'nom' | null>(null);
  const [confirmation, demander] = useConfirmation();
  const visite = useVisiteGuidee();
  const pause = etat.configuration.pauseActive;
  const aValider = prog.taches.filter((t) => t.etat === 'aValider').length;
  const cycle = INFO_TRANCHE[profil?.tranche ?? 'ile'].cycle;
  const jeux = activitesDuCycle(cycle);
  const jeuxActifs = jeux.filter((a) => prog.reglageJeu(a.id, a.cycle).actif).length;
  const appsEnPause = distant ? !!prog.distant?.pauseApps : pause;

  // Une fenêtre ne s'ouvre pas par-dessus un panneau sur iPhone : on ferme le panneau, puis on ouvre.
  const apresPanneau = (f: () => void) => {
    setSection(null);
    setTimeout(f, 450);
  };

  const revenirAuChoix = () =>
    demander({
      titre: 'Revenir au choix parent / enfant ?',
      texte: "Rien n'est effacé : le profil, le code, les réglages et le temps sont gardés. Choisis ensuite « Je suis le parent » ou « C'est le téléphone de mon enfant ».",
      confirmer: 'Revenir au choix',
      onConfirmer: () => {
        etat.revenirAuChoix();
        router.back();
      },
    });

  const reinitialiser = () =>
    demander({
      titre: 'Tout effacer sur cet iPhone ?',
      texte: "Le profil, le code parent, le temps du jour et les réglages sont supprimés, et les apps ne sont plus en pause. Il faudra tout reconfigurer.",
      confirmer: 'Tout effacer',
      onConfirmer: async () => {
        await etat.reinitialiser();
        router.back();
      },
    });

  // Protections : le maximum par jour est toujours actif ; les autres se règlent.
  const protections = [true, r.pause.active, r.horaires.modeNuitActif, r.ecole.active, appsEnPause, r.filtreWeb];
  const actives = protections.filter(Boolean).length;

  return (
    <FournisseurVisite>
    <PageVive
      entete={
        <>
          <EnteteProfil
            mascotte="marmotte"
            nomMarmotte={profil?.nomMarmotte ?? undefined}
            titre={profil?.prenom ?? 'Espace parent'}
            sousTitre={profil ? `${distant ? 'Suivi à distance' : 'Espace parent'} · ${profil.age} ans` : 'Espace parent'}
            droite={
              <View style={styles.boutonsHaut}>
                {distant ? null : <BoutonRond icone="swap-horizontal" libelle="Revenir au choix parent / enfant" onPress={revenirAuChoix} />}
                <BoutonRond icone="close" libelle="Fermer" onPress={fermer} />
              </View>
            }
          />
          {onglet === 'resume' ? <EnteteEcran /> : null}
        </>
      }
      pied={
        <BarreOnglets
          actif={ORDRE.indexOf(onglet)}
          onglets={[
            { icone: 'hourglass', libelle: 'Écran', onPress: () => setOnglet('resume'), cible: 'onglet-resume' },
            { icone: 'checkbox', libelle: 'Tâches', pastille: aValider, onPress: () => setOnglet('taches'), cible: 'onglet-taches' },
            { icone: 'location', libelle: 'Position', onPress: () => setOnglet('position'), cible: 'onglet-position' },
            { icone: 'ribbon', libelle: 'Résultats', onPress: () => setOnglet('resultats'), cible: 'onglet-resultats' },
            { icone: 'settings', libelle: 'Réglages', onPress: () => setOnglet('reglages'), cible: 'onglet-reglages' },
          ]}
        />
      }
    >
      {onglet === 'resume' ? (
        <TableauEcran
          allerAuxReglages={(s) => {
            setOnglet('reglages');
            setSection(s === 'pause' || s === 'nuit' || s === 'ecole' || s === 'temps' || s === 'gagner' || s === 'apps' || s === 'web' ? s : null);
          }}
        />
      ) : null}

      {onglet === 'resultats' ? <Resultats /> : null}

      {onglet === 'taches' ? <TachesParent /> : null}

      {onglet === 'position' ? <OngletPosition /> : null}

      {onglet === 'reglages' ? (
        <>
          <LinearGradient colors={['#2FC58A', '#0B6646']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View pointerEvents="none" style={styles.rondHero} />
            <View style={styles.ligne}>
              <Flotte amplitude={4}>
                <View style={styles.bouclier}>
                  <Icone nom="shield-checkmark" taille={34} couleur="#0B6646" />
                </View>
              </Flotte>
              <View style={{ flex: 1, gap: 2 }}>
                <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} accessibilityRole="header">
                  Protection de {prenom}
                </Texte>
                <Texte variante="legende" couleur={Couleurs.blanc}>
                  {actives} protection{actives > 1 ? 's' : ''} sur {protections.length} activée{actives > 1 ? 's' : ''} · tout se règle ci-dessous
                </Texte>
              </View>
            </View>
            <View style={styles.segments} accessible accessibilityLabel={`${actives} protections actives sur ${protections.length}`}>
              {protections.map((p, i) => (
                <View key={i} style={[styles.segment, { backgroundColor: p ? Couleurs.blanc : alpha(Couleurs.blanc, 0.3) }]} />
              ))}
            </View>
          </LinearGradient>

          {/* Options rangées par questions simples (18/12/2026 : « plus simple et clair ») ; un interrupteur direct quand c'est possible. */}
          <TitreSection titre="1. Son temps d'écran" />
          <CarteGrise>
            <LigneOption
              icone="gift"
              titre="Temps de base, chaque jour"
              etat={`${texteDuree(prog.limiteSemaine)} par jour, sans jouer${r.plafondWeekend !== null ? ` · ${texteDuree(r.plafondWeekend)} le week-end` : ''}`}
              actif
              onPress={() => setSection('temps')}
            />
            <LigneOption
              icone="trophy"
              titre="En option : du temps en plus en jouant"
              etat={r.tempsAGagner ? `Activé · jusqu'à + ${texteDuree(r.bonusJeux)} par jour` : 'Désactivé'}
              actif={r.tempsAGagner}
              interrupteur={{ valeur: r.tempsAGagner, onChange: (v) => prog.modifierReglages((x) => ({ ...x, tempsAGagner: v })) }}
              onPress={() => setSection('gagner')}
            />
          </CarteGrise>

          <TitreSection titre="2. Qu'est-ce qui est bloqué ?" />
          <CarteGrise>
            <LigneOption
              icone="pause-circle"
              titre="Apps bloquées"
              etat={appsEnPause ? (distant ? 'Activé · les apps choisies' : `Activé · ${texteSelection(etat.selection)}`) : 'Désactivé'}
              actif={appsEnPause}
              onPress={() => setSection('apps')}
            />
            <LigneOption
              icone="globe"
              titre="Sites pour adultes"
              etat={r.filtreWeb ? 'Bloqués dans Safari' : 'Non bloqués'}
              actif={r.filtreWeb}
              interrupteur={{ valeur: r.filtreWeb, onChange: (v) => prog.modifierReglages((x) => ({ ...x, filtreWeb: v })) }}
              onPress={() => setSection('web')}
            />
          </CarteGrise>

          <TitreSection titre="3. Quand tout s'arrête ?" />
          <CarteGrise>
            <LigneOption
              icone="moon"
              titre="La nuit"
              etat={r.horaires.modeNuitActif ? `Activé · de ${texteHeure(r.horaires.coucher)} à ${texteHeure(r.horaires.lever)}` : 'Désactivé'}
              actif={r.horaires.modeNuitActif}
              interrupteur={{ valeur: r.horaires.modeNuitActif, onChange: (v) => prog.modifierReglages((x) => ({ ...x, horaires: { ...x.horaires, modeNuitActif: v } })) }}
              onPress={() => setSection('nuit')}
            />
            <LigneOption
              icone="school"
              titre="Pendant l'école"
              etat={r.ecole.active ? `Activé · de ${texteHeure(r.ecole.debut)} à ${texteHeure(r.ecole.fin)}` : 'Désactivé'}
              actif={r.ecole.active}
              interrupteur={{ valeur: r.ecole.active, onChange: (v) => prog.modifierReglages((x) => ({ ...x, ecole: { ...x.ecole, active: v } })) }}
              onPress={() => setSection('ecole')}
            />
            <LigneOption
              icone="eye"
              titre="Pause pour les yeux"
              etat={r.pause.active ? `Activé · ${texteDuree(r.pause.duree)} de pause après ${texteDuree(r.pause.ecranMax)}` : 'Désactivé'}
              actif={r.pause.active}
              interrupteur={{ valeur: r.pause.active, onChange: (v) => prog.modifierReglages((x) => ({ ...x, pause: { ...x.pause, active: v } })) }}
              onPress={() => setSection('pause')}
            />
          </CarteGrise>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Pour tout bloquer tout de suite : onglet Écran › « Bloquer l'iPhone ».
          </Texte>

          <TitreSection titre="4. Qu'est-ce que je peux voir ?" />
          <CarteGrise>
            <LigneOption
              icone="location"
              titre="Sa position et ses trajets"
              etat={r.positionActive ? 'Activé · onglet Position' : 'Désactivé'}
              actif={r.positionActive}
              onPress={() => setOnglet('position')}
            />
            <LigneOption icone="ribbon" titre="Ses résultats" etat="Onglet Résultats" onPress={() => setOnglet('resultats')} />
            <LigneOption icone="call" titre="Appels, SMS et apps" etat="Ce qu'Apple permet de voir" onPress={() => setSection('apple')} />
          </CarteGrise>

          <TitreSection titre="Jeux pour apprendre" />
          <CarteGrise>
            <LigneOption
              icone="game-controller"
              titre="Jeux"
              etat={`${jeuxActifs} jeu${jeuxActifs > 1 ? 'x' : ''} sur ${jeux.length} · difficulté`}
              onPress={() => setSection('jeux')}
            />
          </CarteGrise>

          <TitreSection titre="Compte" />
          <CarteGrise>
            <LigneOption icone="compass" titre="Revoir la visite guidée" etat="L’essentiel en 30 secondes" onPress={() => { setOnglet('resume'); visite.revoir(); }} />
            <LigneOption icone="happy" titre="Enfant" etat={profil ? `${profil.prenom} · ${profil.age} ans` : '—'} onPress={() => setSection('enfant')} />
            {distant ? (
              <LigneOption icone="people" titre="Famille" etat="Retirer de la famille" onPress={() => setSection('famille')} />
            ) : (
              <LigneOption
                icone="link"
                titre="Suivre depuis mon iPhone"
                etat={synchro.liaison ? 'Relié à ton iPhone' : 'Pas encore relié'}
                actif={synchro.configuree ? !!synchro.liaison : undefined}
                onPress={() => setSection('liaison')}
              />
            )}
            {distant ? null : <LigneOption icone="phone-portrait" titre="Cet iPhone" etat="Changer de mode, tout effacer" onPress={() => setSection('iphone')} />}
          </CarteGrise>
        </>
      ) : null}

      <Bouton titre="Fermer" variante="secondaire" onPress={fermer} />
      {confirmation}
      <VisiteGuidee
        visible={visite.visible && section === null && fenetre === null}
        fermer={visite.fermer}
        etapes={etapesVisite(prenom)}
        allerA={(o) => setOnglet(o === 'taches' || o === 'position' || o === 'resultats' || o === 'reglages' ? o : 'resume')}
      />

      <Feuille
        visible={section !== null}
        icone={section ? TITRES[section].icone : 'settings'}
        titre={section ? TITRES[section].titre : ''}
        sousTitre={section ? TITRES[section].sousTitre : undefined}
        fermer={() => setSection(null)}
      >
        {section === 'temps' ? <ReglagesTempsEcran /> : null}
        {section === 'pause' ? <ReglagesPause /> : null}
        {section === 'nuit' ? <ReglagesNuit /> : null}
        {section === 'ecole' ? <ReglagesEcole sansTitre /> : null}
        {section === 'jeux' ? <ReglagesDesJeux sansTitre /> : null}
        {section === 'gagner' ? (
          <>
            <ReglageBonusJeux />
            <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
              Dans les deux cas, {prenom} a son temps de base chaque jour et tes protections restent les mêmes : nuit, école, pause des yeux, blocage. Tu vois toujours ses résultats dans l'onglet Résultats.
            </Texte>
          </>
        ) : null}
        {section === 'web' ? (
          <>
            <LigneInterrupteur
              titre="Bloquer les sites pour adultes"
              texte="Le filtre automatique d'Apple dans Safari et dans les apps qui affichent des pages web."
              valeur={r.filtreWeb}
              onChange={(v) => prog.modifierReglages((x) => ({ ...x, filtreWeb: v }))}
            />
            <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
              Le filtre agit avec la version complète de l'app (Temps d'écran d'Apple). Dans l'aperçu (Expo Go), il est seulement enregistré.
            </Texte>
          </>
        ) : null}
        {section === 'apple' ? <AppelsEtApps prenom={prenom} /> : null}
        {section === 'apps' ? (
          prog.distant ? (
            <CarteGrise>
              <LigneReglage
                icone="pause-circle"
                titre="Apps bloquées"
                texte={`${prog.distant.pauseApps ? 'Oui' : 'Non (suspendue)'}. Le choix des apps se fait sur l'iPhone de ${prenom} (cadenas, code parent).`}
              />
              {prog.distant.demo ? (
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  Mode démo (Expo Go) : la pause est simulée, et ses réglages ne s'appliquent que quand Temps Gagné est ouvert sur son iPhone.
                </Texte>
              ) : null}
            </CarteGrise>
          ) : (
            <CarteGrise>
              <LigneReglage icone="pause-circle" titre="Bloquer les apps choisies" droite={<Interrupteur valeur={pause} onChange={etat.activerPause} libelle="Bloquer les apps choisies" />} />
              <LigneReglage icone="apps" titre="Apps choisies" texte={texteSelection(etat.selection)} onPress={() => apresPanneau(() => setFenetre('apps'))} />
              {!etat.screenTimeDisponible ? (
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  Mode démo (Expo Go) : la pause est simulée.
                </Texte>
              ) : null}
            </CarteGrise>
          )
        ) : null}
        {section === 'enfant' ? (
          <CarteGrise>
            <Info libelle="Prénom" valeur={profil?.prenom ?? '—'} />
            <Info libelle="Âge" valeur={profil ? `${profil.age} ans` : '—'} />
            <Info libelle="Interface" valeur={profil ? INFO_TRANCHE[profil.tranche].nomInterface : '—'} />
            {distant ? (
              <Info libelle="Mascotte" valeur={profil?.nomMarmotte ?? '—'} />
            ) : (
              <LigneReglage icone="happy" titre="Mascotte" texte={profil?.nomMarmotte ?? '—'} onPress={() => apresPanneau(() => setFenetre('nom'))} />
            )}
          </CarteGrise>
        ) : null}
        {section === 'liaison' ? <LiaisonSurIPhoneEnfant sansTitre /> : null}
        {section === 'famille' ? (
          <CarteGrise>
            <LigneReglage
              icone="person-remove"
              titre={`Retirer ${prenom} de la famille`}
              texte="Son iPhone n'est plus relié au tien. Rien n'est effacé sur son iPhone."
              onPress={() =>
                apresPanneau(() =>
                  demander({
                    titre: `Retirer ${prenom} de la famille ?`,
                    texte: "Tu ne pourras plus suivre ni régler son iPhone d'ici. Pour le relier à nouveau, il faudra un nouveau code.",
                    confirmer: 'Retirer',
                    onConfirmer: () => retirerEnfant?.(),
                  }),
                )
              }
            />
          </CarteGrise>
        ) : null}
        {section === 'iphone' ? (
          <>
            <CarteGrise>
              <LigneReglage icone="shield-checkmark" titre="Autorisation Temps d'écran" texte={etat.autorisation === 'accordee' ? 'Accordée' : 'Retirée'} />
            </CarteGrise>
            <CarteGrise>
              <LigneReglage icone="swap-horizontal" titre="Revenir au choix parent / enfant" texte="Rien n'est effacé." onPress={() => apresPanneau(revenirAuChoix)} />
              <LigneReglage icone="trash" titre="Tout effacer sur cet iPhone" texte="Supprime le profil, le code et les réglages." onPress={() => apresPanneau(reinitialiser)} />
            </CarteGrise>
          </>
        ) : null}
        <Bouton titre="Terminé" onPress={() => setSection(null)} />
      </Feuille>

      <Modal visible={fenetre !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setFenetre(null)}>
        {fenetre === 'apps' ? (
          <Fond parent>
            <EtapeChoixApps suivant={() => setFenetre(null)} titreBouton="Terminé" />
            <Bouton titre="Fermer" variante="secondaire" onPress={() => setFenetre(null)} />
          </Fond>
        ) : fenetre === 'nom' ? (
          <Fond tranche={profil?.tranche === 'discussion' ? null : profil?.tranche} trancheBoutons={profil?.tranche ?? null}>
            <NommerMascotte surTermine={() => setFenetre(null)} />
            <Bouton titre="Fermer sans changer" variante="secondaire" onPress={() => setFenetre(null)} />
          </Fond>
        ) : null}
      </Modal>
    </PageVive>
    </FournisseurVisite>
  );
}

/** Mode nuit : interrupteur, heures du coucher et du lever. */
/** Les étapes de la visite guidée, dans l'ordre de ce qui compte le plus (20/12/2026). */
function etapesVisite(prenom: string): EtapeVisite[] {
  return [
    { onglet: 'resume', titre: 'Bienvenue dans l’espace parent 👋', texte: `Je te montre en 1 minute où sont les commandes pour protéger ${prenom}. Touche « Suivant ».` },
    { onglet: 'resume', cible: 'temps', titre: 'Son temps, en direct', texte: `Ici : le temps d'écran qu'il reste à ${prenom} aujourd'hui, et ce qu'il a déjà utilisé.` },
    { onglet: 'resume', cible: 'gestes', titre: 'Donner ou retirer du temps', texte: 'Ces boutons ajoutent ou enlèvent du temps pour aujourd’hui, en un geste.' },
    { onglet: 'resume', cible: 'bloquer', titre: 'Bloquer l’iPhone', texte: 'Le bouton rose bloque toutes les apps tout de suite : 30 min, 1 h, jusqu’au lever, ou jusqu’à ce que tu débloques.' },
    { onglet: 'resume', cible: 'apps', titre: 'Blocage des applications', texte: `Les apps choisies sont bloquées dès que son temps est fini. L'interrupteur active ou désactive le blocage.` },
    { onglet: 'resume', cible: 'tempsEcran', titre: 'Son temps d’écran par jour', texte: 'Le temps de base, donné chaque jour sans rien faire. En option : du temps en plus en jouant.' },
    { onglet: 'resume', cible: 'bilan', titre: 'Le bilan de la semaine', texte: 'Le temps des 7 derniers jours, comparé à la semaine d’avant.' },
    { onglet: 'resume', cible: 'suivi', titre: 'Le suivi, jour par jour', texte: 'Touche un jour sur le graphique : tu vois son temps et tout ce qui s’est passé ce jour-là.' },
    { onglet: 'taches', cible: 'onglet-taches', fixe: true, titre: 'Les tâches de la maison', texte: `Dans cet onglet : les tâches de ${prenom}. Quand il a fini, tu vérifies avec lui et tu valides.` },
    { onglet: 'position', cible: 'onglet-position', fixe: true, titre: 'Sa position', texte: 'Si tu l’actives : où il est, et ses trajets des dernières 24 h.' },
    { onglet: 'resultats', cible: 'onglet-resultats', fixe: true, titre: 'Ses résultats', texte: 'Ses jeux pour apprendre : réussite, matières, questions à revoir ensemble.' },
    { onglet: 'reglages', cible: 'onglet-reglages', fixe: true, titre: 'Tous les réglages', texte: 'Nuit, école, pause des yeux, apps bloquées… Tout se règle ici, à ton rythme.' },
    { onglet: 'resume', titre: 'C’est tout !', texte: 'Tu peux revoir cette visite quand tu veux : Réglages › Compte › « Revoir la visite guidée ».' },
  ];
}

function ReglagesNuit() {
  const prog = useProgression();
  const h = prog.reglages.horaires;
  const changer = (f: (x: Horaires) => Horaires) => prog.modifierReglages((r) => ({ ...r, horaires: f(r.horaires) }));
  return (
    <CarteGrise>
      <LigneReglage
        icone="moon"
        titre="Mode nuit"
        texte="Tout reste en pause, les jeux dorment."
        droite={<Interrupteur valeur={h.modeNuitActif} onChange={(v) => changer((x) => ({ ...x, modeNuitActif: v }))} libelle="Mode nuit" />}
      />
      <Bouton
        titre={h.modeNuitActif ? 'Désactiver le mode nuit' : 'Activer le mode nuit'}
        variante={h.modeNuitActif ? 'secondaire' : 'principal'}
        onPress={() => changer((x) => ({ ...x, modeNuitActif: !x.modeNuitActif }))}
      />
      {prog.nuit ? (
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          C'est l'heure du mode nuit en ce moment : les apps et les jeux sont en pause.
        </Texte>
      ) : null}
      {h.modeNuitActif ? (
        <>
          <Texte variante="corpsFort">🌙 Coucher</Texte>
          <Reglette
            valeur={texteHeure(h.coucher)}
            moins={() => changer((x) => ({ ...x, coucher: decalerHeure(x.coucher, -PAS_HORAIRE) }))}
            plus={() => changer((x) => ({ ...x, coucher: decalerHeure(x.coucher, PAS_HORAIRE) }))}
            libelle="Heure du coucher"
          />
          <Texte variante="corpsFort">☀️ Lever</Texte>
          <Reglette
            valeur={texteHeure(h.lever)}
            moins={() => changer((x) => ({ ...x, lever: decalerHeure(x.lever, -PAS_HORAIRE) }))}
            plus={() => changer((x) => ({ ...x, lever: decalerHeure(x.lever, PAS_HORAIRE) }))}
            libelle="Heure du lever"
          />
        </>
      ) : null}
    </CarteGrise>
  );
}

/** La position de l'enfant : dernière position seulement, mise à jour quand il se déplace. */
function OngletPosition() {
  const prog = useProgression();
  const p = prog.position;
  const [refus, setRefus] = useState(false);
  const prenom = prog.enfant?.prenom ?? 'ton enfant';
  const distant = prog.distant !== null;
  const active = prog.reglages.positionActive;
  return (
    <>
      <LinearGradient colors={['#4F8BF0', '#1F4FB0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" style={styles.rondHero} />
        <View style={styles.ligne}>
          <View style={styles.zoneOnde}>
            {active ? <Onde taille={58} couleur={Couleurs.blanc} /> : null}
            <View style={styles.bouclier}>
              <Icone nom="location" taille={30} couleur="#1F4FB0" />
            </View>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} accessibilityRole="header">
              Position de {prenom}
            </Texte>
            <Texte variante="legende" couleur={Couleurs.blanc}>
              {active ? (p ? `Vue ${texteIlYA(p.date, prog.maintenant)}` : 'En attente de la première position') : 'Désactivée (par défaut)'}
            </Texte>
          </View>
          <Interrupteur
            valeur={active}
            onChange={async (v) => setRefus(!(await prog.activerPosition(v)))}
            libelle="Voir où se trouve mon enfant"
          />
        </View>
      </LinearGradient>
      {refus ? (
        <Texte variante="corpsFort" couleur={Couleurs.temps}>
          L'iPhone a refusé l'accès à la position. Autorise-le dans Réglages › Temps Gagné › Position.
        </Texte>
      ) : null}

      {active ? (
        <CarteGrise>
          <MiniCarte />
          {p ? (
            <>
              <Texte variante="corpsFort">{p.adresse ?? `${p.latitude.toFixed(4)}, ${p.longitude.toFixed(4)}`}</Texte>
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                Mise à jour {texteIlYA(p.date, prog.maintenant)} · précision {p.precision} m
              </Texte>
              <Bouton titre="Ouvrir dans Plans" variante="secondaire" onPress={() => Linking.openURL(lienPlans(p)).catch(() => {})} />
            </>
          ) : (
            <Texte couleur={Couleurs.texteSecondaire}>En attente de la première position de {prenom}…</Texte>
          )}
        </CarteGrise>
      ) : null}

      {active ? <Trajets trajet={prog.trajet} prenom={prenom} maintenant={prog.maintenant} /> : null}

      <TitreSection titre="Comment ça marche" />
      <CarteGrise>
        <LigneReglage icone="walk" titre="Pas de suivi permanent" texte={`Mise à jour seulement quand ${prenom} se déplace (200 m ou plus).`} />
        <LigneReglage icone="time" titre="Effacée après 24 h" texte="La dernière position et les trajets du jour, rien de plus ancien." />
        <LigneReglage icone="eye" titre={`${prenom} est prévenu`} texte="« Tes parents voient où tu es » dans son profil." />
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          {distant
            ? `En l'activant d'ici, l'iPhone de ${prenom} demandera l'accès à sa position à la prochaine ouverture de Temps Gagné. Pour l'instant (mode démo), la position se met à jour quand Temps Gagné est ouvert sur son iPhone.`
            : "Pour l'instant (mode démo), la position se met à jour quand l'app est ouverte. Si cet iPhone est relié au tien, tu la vois aussi d'ici."}
        </Texte>
      </CarteGrise>
    </>
  );
}

function LigneInterrupteur({ titre, texte, valeur, onChange }: { titre: string; texte: string; valeur: boolean; onChange: (v: boolean) => void }) {
  return (
    <CarteGrise>
      <View style={styles.ligne}>
        <View style={{ flex: 1, gap: 2 }}>
          <Texte variante="corpsFort">{titre}</Texte>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>{texte}</Texte>
        </View>
        <Interrupteur valeur={valeur} onChange={onChange} libelle={titre} />
      </View>
    </CarteGrise>
  );
}

/**
 * Appels, SMS et apps utilisées (demande du 17/12/2026) : sur iPhone, Apple interdit à toute app de lire
 * l'historique des appels, les SMS / iMessage et le détail des apps ouvertes. On le dit clairement, et on
 * guide le parent vers ce qu'Apple propose lui-même dans le Partage familial.
 */
function AppelsEtApps({ prenom }: { prenom: string }) {
  return (
    <>
      <CarteGrise>
        <Texte variante="corpsFort">Pourquoi Temps Gagné ne montre pas les appels et les SMS</Texte>
        <Texte couleur={Couleurs.texteSecondaire}>
          Sur iPhone, Apple interdit à toutes les applications de lire l'historique des appels, les SMS, les iMessage et le
          détail des apps ouvertes. Aucune app de contrôle parental de l'App Store ne peut le faire sur iPhone : c'est
          réservé au Temps d'écran d'Apple.
        </Texte>
      </CarteGrise>
      <TitreSection titre="Avec le Partage familial d'Apple (gratuit)" />
      <CarteGrise>
        <LigneReglage icone="bar-chart" titre="Voir les apps utilisées" texte={`Sur ton iPhone : Réglages › Temps d'écran › ${prenom} › Voir toute l'activité (temps par app et par site).`} />
        <LigneReglage icone="call" titre="Choisir qui peut l'appeler ou lui écrire" texte={`Réglages › Temps d'écran › ${prenom} › Limites de communication : seulement ses contacts, ou seulement la famille.`} />
        <LigneReglage icone="shield-checkmark" titre="Sécurité des communications" texte="Floute les images choquantes reçues dans Messages, et propose de l'aide." />
        <LigneReglage icone="cart" titre="Demander l'achat" texte="Tu valides chaque app ou achat avant qu'il soit fait." />
      </CarteGrise>
      <TitreSection titre="Dans Temps Gagné" />
      <CarteGrise>
        <LigneReglage icone="hourglass" titre="Temps d'écran" texte="Le temps de chaque jour, la semaine, l'historique de chaque minute donnée ou retirée." />
        <LigneReglage icone="ribbon" titre="Résultats" texte="Les parties jouées, la réussite par matière, les questions à revoir." />
        <LigneReglage icone="location" titre="Position et trajets" texte="Si tu l'actives : sa position et ses trajets des dernières 24 h." />
        <LigneReglage icone="lock-closed" titre="Blocage total" texte="Onglet Écran › Bloquer l'iPhone › Jusqu'à ce que je débloque." />
      </CarteGrise>
    </>
  );
}

function Info({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View style={styles.info} accessible accessibilityLabel={`${libelle} : ${valeur}`}>
      <Texte couleur={Couleurs.texteSecondaire}>{libelle}</Texte>
      <Texte variante="corpsFort" style={{ flexShrink: 1, textAlign: 'right' }}>
        {valeur}
      </Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 28, padding: 16, gap: 14, overflow: 'hidden' },
  rondHero: { position: 'absolute', width: 150, height: 150, borderRadius: 75, right: -40, top: -60, backgroundColor: alpha('#FFFFFF', 0.12) },
  bouclier: { width: 58, height: 58, borderRadius: 20, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  zoneOnde: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  segments: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 8, borderRadius: 4 },
  info: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  boutonsHaut: { flexDirection: 'row', gap: 10 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
