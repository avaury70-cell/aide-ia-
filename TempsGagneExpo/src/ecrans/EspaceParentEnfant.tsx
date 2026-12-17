import { useState } from 'react';
import { Linking, Modal, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { PAS_HORAIRE, decalerHeure, texteHeure } from '../core/horaires';
import { LIBELLE_EVENEMENT } from '../core/journal';
import { lienPlans, texteIlYA } from '../core/position';
import { texteSelection } from '../core/selection';
import { INFO_TRANCHE } from '../core/trancheAge';
import { useEtat } from '../etat/EtatApp';
import { useProgression } from '../etat/Progression';
import { Bouton } from '../ui/Bouton';
import { VerificationCode } from '../ui/ClavierCode';
import { useConfirmation } from '../ui/Confirmation';
import { Fond } from '../ui/Fond';
import { MiniCarte } from '../ui/MiniCarte';
import {
  BarreOnglets, BoutonRond, EnteteProfil, LigneReglage, PageVive, TitreSection,
} from '../ui/PageVive';
import { CarteGrise } from '../ui/Pate';
import { Texte } from '../ui/Texte';
import { Couleurs } from '../ui/theme';
import { EtapeChoixApps } from './configuration/ConfigurationEnfant';
import { NommerMascotte } from './NommerMascotte';
import { Interrupteur, Reglette } from './parent/Commandes';
import { ReglagesDesJeux } from './parent/ReglagesDesJeux';
import { ReglagesEcole, ReglagesEcran } from './parent/ReglagesEcran';
import { LiaisonSurIPhoneEnfant } from './parent/Liaison';
import { EnteteEcran, TableauEcran } from './parent/TableauEcran';
import { TachesParent } from './parent/TachesParent';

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

type Onglet = 'resume' | 'taches' | 'position' | 'reglages';
const ORDRE: Onglet[] = ['resume', 'taches', 'position', 'reglages'];

/**
 * Espace parent : temps d'écran, tâches, position, réglages.
 * Sur l'iPhone de l'enfant (avec le code parent) ou, à distance, sur l'iPhone du parent (`prog.distant`).
 */
export function PanneauParent({ fermer, retirerEnfant }: { fermer: () => void; retirerEnfant?: () => void }) {
  const etat = useEtat();
  const prog = useProgression();
  const profil = prog.enfant;
  const distant = prog.distant !== null;
  const journal = prog.distant ? prog.distant.journal : etat.journal;
  // « ?onglet=reglages » : ouvert depuis l'écran du mode nuit de l'enfant.
  const params = useLocalSearchParams();
  const [onglet, setOnglet] = useState<Onglet>(params.onglet === 'reglages' ? 'reglages' : 'resume');
  const [fenetre, setFenetre] = useState<'apps' | 'nom' | null>(null);
  const [confirmation, demander] = useConfirmation();
  const pause = etat.configuration.pauseActive;
  const aValider = prog.taches.filter((t) => t.etat === 'aValider').length;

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
      texte: "Le profil, le code parent, le temps gagné et les réglages sont supprimés, et les apps ne sont plus en pause. Il faudra tout reconfigurer.",
      confirmer: 'Tout effacer',
      onConfirmer: async () => {
        await etat.reinitialiser();
        router.back();
      },
    });


  return (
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
            { icone: 'hourglass', libelle: 'Écran', onPress: () => setOnglet('resume') },
            { icone: 'checkbox', libelle: aValider > 0 ? `Tâches (${aValider})` : 'Tâches', onPress: () => setOnglet('taches') },
            { icone: 'location', libelle: 'Position', onPress: () => setOnglet('position') },
            { icone: 'settings', libelle: 'Réglages', onPress: () => setOnglet('reglages') },
          ]}
        />
      }
    >
      {onglet === 'resume' ? (
        <>
          <TableauEcran allerAuxReglages={() => setOnglet('reglages')} />
          <TitreSection titre="Journal" compteur={journal.length > 0 ? String(journal.length) : undefined} />
          <CarteGrise>
            {journal.length === 0 ? <Texte couleur={Couleurs.texteSecondaire}>Rien pour le moment.</Texte> : null}
            {[...journal]
              .reverse()
              .slice(0, 20)
              .map((e, i) => (
                <View key={`${e.date}-${i}`} accessible style={{ gap: 2 }}>
                  <Texte>{LIBELLE_EVENEMENT[e.genre]}</Texte>
                  <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                    {new Date(e.date).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                  </Texte>
                </View>
              ))}
          </CarteGrise>
        </>
      ) : null}

      {onglet === 'taches' ? <TachesParent /> : null}

      {onglet === 'position' ? <OngletPosition /> : null}

      {onglet === 'reglages' ? (
        <>
          <ReglagesEcran />

          <TitreSection titre="Mode nuit" />
          <CarteGrise>
            <LigneReglage
              icone="moon"
              titre="Mode nuit"
              texte="Tout reste en pause, les jeux dorment."
              droite={
                <Interrupteur
                  valeur={prog.reglages.horaires.modeNuitActif}
                  onChange={(v) => prog.modifierReglages((r) => ({ ...r, horaires: { ...r.horaires, modeNuitActif: v } }))}
                  libelle="Mode nuit"
                />
              }
            />
            <Bouton
              titre={prog.reglages.horaires.modeNuitActif ? 'Désactiver le mode nuit' : 'Activer le mode nuit'}
              variante={prog.reglages.horaires.modeNuitActif ? 'principal' : 'secondaire'}
              onPress={() => prog.modifierReglages((r) => ({ ...r, horaires: { ...r.horaires, modeNuitActif: !r.horaires.modeNuitActif } }))}
            />
            {prog.nuit ? (
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                C'est l'heure du mode nuit en ce moment : les jeux et le temps gagné sont bloqués.
              </Texte>
            ) : null}
            {prog.reglages.horaires.modeNuitActif ? (
              <>
                <Texte variante="corpsFort">Coucher</Texte>
                <Reglette
                  valeur={texteHeure(prog.reglages.horaires.coucher)}
                  moins={() => prog.modifierReglages((r) => ({ ...r, horaires: { ...r.horaires, coucher: decalerHeure(r.horaires.coucher, -PAS_HORAIRE) } }))}
                  plus={() => prog.modifierReglages((r) => ({ ...r, horaires: { ...r.horaires, coucher: decalerHeure(r.horaires.coucher, PAS_HORAIRE) } }))}
                  libelle="Heure du coucher"
                />
                <Texte variante="corpsFort">Lever</Texte>
                <Reglette
                  valeur={texteHeure(prog.reglages.horaires.lever)}
                  moins={() => prog.modifierReglages((r) => ({ ...r, horaires: { ...r.horaires, lever: decalerHeure(r.horaires.lever, -PAS_HORAIRE) } }))}
                  plus={() => prog.modifierReglages((r) => ({ ...r, horaires: { ...r.horaires, lever: decalerHeure(r.horaires.lever, PAS_HORAIRE) } }))}
                  libelle="Heure du lever"
                />
              </>
            ) : null}
          </CarteGrise>

          <ReglagesEcole />

          <ReglagesDesJeux />

          <TitreSection titre="Pause" />
          {prog.distant ? (
            <CarteGrise>
              <LigneReglage
                icone="pause-circle"
                titre="Apps en pause"
                texte={`${prog.distant.pauseApps ? 'Oui' : 'Non (suspendue)'}. Le choix des apps se fait sur l'iPhone de ${profil?.prenom ?? 'ton enfant'} (cadenas, code parent).`}
              />
              {prog.distant.demo ? (
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                  Mode démo (Expo Go) : la pause est simulée, et ses réglages ne s'appliquent que quand Temps Gagné est ouvert sur son iPhone.
                </Texte>
              ) : null}
            </CarteGrise>
          ) : (
            <CarteGrise>
              <LigneReglage icone="pause-circle" titre="Apps en pause" droite={<Interrupteur valeur={pause} onChange={etat.activerPause} libelle="Apps en pause" />} />
              <LigneReglage icone="apps" titre="Apps choisies" texte={texteSelection(etat.selection)} onPress={() => setFenetre('apps')} />
            </CarteGrise>
          )}

          <TitreSection titre="Enfant" />
          <CarteGrise>
            <Info libelle="Prénom" valeur={profil?.prenom ?? '—'} />
            <Info libelle="Âge" valeur={profil ? `${profil.age} ans` : '—'} />
            <Info libelle="Interface" valeur={profil ? INFO_TRANCHE[profil.tranche].nomInterface : '—'} />
            {distant ? (
              <Info libelle="Mascotte" valeur={profil?.nomMarmotte ?? '—'} />
            ) : (
              <LigneReglage icone="happy" titre="Mascotte" texte={profil?.nomMarmotte ?? '—'} onPress={() => setFenetre('nom')} />
            )}
          </CarteGrise>

          {distant ? null : <LiaisonSurIPhoneEnfant />}

          {distant ? (
            <>
              <TitreSection titre="Famille" />
              <CarteGrise>
                <LigneReglage
                  icone="person-remove"
                  titre={`Retirer ${profil?.prenom ?? 'cet enfant'} de la famille`}
                  texte="Son iPhone n'est plus relié au tien. Rien n'est effacé sur son iPhone."
                  onPress={() =>
                    demander({
                      titre: `Retirer ${profil?.prenom ?? 'cet enfant'} de la famille ?`,
                      texte: "Tu ne pourras plus suivre ni régler son iPhone d'ici. Pour le relier à nouveau, il faudra un nouveau code.",
                      confirmer: 'Retirer',
                      onConfirmer: () => retirerEnfant?.(),
                    })
                  }
                />
              </CarteGrise>
            </>
          ) : null}
        </>
      ) : null}

      {onglet === 'reglages' && !distant ? (
        <>
          <TitreSection titre="Protections" />
          <CarteGrise>
            <LigneReglage icone="shield-checkmark" titre="Autorisation Temps d'écran" texte={etat.autorisation === 'accordee' ? 'Accordée' : 'Retirée'} />
            {!etat.screenTimeDisponible ? (
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                Mode démo (Expo Go) : la pause est simulée.
              </Texte>
            ) : null}
          </CarteGrise>

          <TitreSection titre="Cet iPhone" />
          <CarteGrise>
            <LigneReglage
              icone="swap-horizontal"
              titre="Revenir au choix parent / enfant"
              texte="Rien n'est effacé."
              onPress={revenirAuChoix}
            />
            <LigneReglage icone="trash" titre="Tout effacer sur cet iPhone" texte="Supprime le profil, le code et les réglages." onPress={reinitialiser} />
          </CarteGrise>
        </>
      ) : null}

      <Bouton titre="Fermer" onPress={fermer} />
      {confirmation}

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
  );
}

/** La position de l'enfant : dernière position seulement, mise à jour quand il se déplace. */
function OngletPosition() {
  const prog = useProgression();
  const p = prog.position;
  const [refus, setRefus] = useState(false);
  const prenom = prog.enfant?.prenom ?? 'ton enfant';
  const distant = prog.distant !== null;
  return (
    <>
      <Texte variante="titre" accessibilityRole="header">
        Position
      </Texte>
      <CarteGrise>
        <LigneReglage
          icone="location"
          titre="Voir où se trouve mon enfant"
          texte="Désactivé par défaut."
          droite={
            <Interrupteur
              valeur={prog.reglages.positionActive}
              onChange={async (v) => setRefus(!(await prog.activerPosition(v)))}
              libelle="Voir où se trouve mon enfant"
            />
          }
        />
        {refus ? (
          <Texte variante="corpsFort" couleur={Couleurs.temps}>
            L'iPhone a refusé l'accès à la position. Autorise-le dans Réglages › Temps Gagné › Position.
          </Texte>
        ) : null}
      </CarteGrise>

      {prog.reglages.positionActive ? (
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

      <CarteGrise>
        <Texte variante="corpsFort">Comment ça marche</Texte>
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          • Pas de suivi permanent : la position est mise à jour seulement quand {prenom} se déplace (200 m ou plus).{'\n'}
          • Seule la dernière position est gardée, et effacée après 24 h.{'\n'}
          • {prenom} voit « Tes parents voient où tu es » dans son profil.{'\n'}
          {distant
            ? `• En l'activant d'ici, l'iPhone de ${prenom} demandera l'accès à sa position à la prochaine ouverture de Temps Gagné.\n• Pour l'instant (mode démo), la position se met à jour quand Temps Gagné est ouvert sur son iPhone.`
            : `• Pour l'instant (mode démo), la position se met à jour quand l'app est ouverte. Si cet iPhone est relié au tien, tu la vois aussi d'ici.`}
        </Texte>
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
  info: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  boutonsHaut: { flexDirection: 'row', gap: 10 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
