import { useState } from 'react';
import { Linking, Modal, StyleSheet, Switch, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { PAS_HORAIRE, decalerHeure, texteHeure } from '../core/horaires';
import { LIBELLE_EVENEMENT } from '../core/journal';
import { resteMinutes, sessionEnCours } from '../core/minutes';
import { lienPlans, texteIlYA } from '../core/position';
import { nomMarmotteDuProfil } from '../core/profil';
import { texteSelection } from '../core/selection';
import { texteDuree } from '../core/texte';
import { INFO_TRANCHE } from '../core/trancheAge';
import { useEtat } from '../etat/EtatApp';
import { useProgression } from '../etat/Progression';
import { Bouton } from '../ui/Bouton';
import { VerificationCode } from '../ui/ClavierCode';
import { useConfirmation } from '../ui/Confirmation';
import { Fond } from '../ui/Fond';
import { MiniCarte } from '../ui/MiniCarte';
import {
  BarreOnglets, BarreTemps, BoutonRond, CarteVive, EnteteProfil, LigneReglage, PageVive, TitreSection,
} from '../ui/PageVive';
import { CarteGrise } from '../ui/Pate';
import { Pastille, Validation } from '../ui/Pastille';
import { Texte } from '../ui/Texte';
import { Couleurs } from '../ui/theme';
import { EtapeChoixApps } from './configuration/ConfigurationEnfant';
import { NommerMascotte } from './NommerMascotte';

/** Espace parent sur l'iPhone de l'enfant, protégé par le code parent. */
export function EspaceParentEnfant() {
  const [deverrouille, setDeverrouille] = useState(false);
  if (!deverrouille) {
    return (
      <Fond parent>
        <VerificationCode surSucces={() => setDeverrouille(true)} />
        <Bouton titre="Fermer" variante="secondaire" onPress={() => router.back()} />
      </Fond>
    );
  }
  return <Reglages />;
}

type Onglet = 'resume' | 'taches' | 'position' | 'reglages';
const ORDRE: Onglet[] = ['resume', 'taches', 'position', 'reglages'];

function Interrupteur({ valeur, onChange, libelle }: { valeur: boolean; onChange: (v: boolean) => void; libelle: string }) {
  return (
    <Switch
      value={valeur}
      onValueChange={onChange}
      trackColor={{ true: Couleurs.violet, false: Couleurs.bordure }}
      thumbColor={Couleurs.blanc}
      ios_backgroundColor={Couleurs.bordure}
      // Aperçu web : même rond blanc que sur iPhone.
      {...({ activeThumbColor: Couleurs.blanc } as object)}
      accessibilityLabel={libelle}
    />
  );
}

function Reglages() {
  const etat = useEtat();
  const prog = useProgression();
  const profil = etat.profil;
  // « ?onglet=reglages » : ouvert depuis l'écran du mode nuit de l'enfant.
  const params = useLocalSearchParams();
  const [onglet, setOnglet] = useState<Onglet>(params.onglet === 'reglages' ? 'reglages' : 'resume');
  const [fenetre, setFenetre] = useState<'apps' | 'nom' | null>(null);
  const [confirmation, demander] = useConfirmation();
  const pause = etat.configuration.pauseActive;
  const aValider = prog.taches.filter((t) => t.etat === 'aValider').length;

  const reinitialiser = () =>
    demander({
      titre: 'Réinitialiser cet iPhone ?',
      texte: 'Les apps ne seront plus en pause. Il faudra tout reconfigurer.',
      confirmer: 'Réinitialiser',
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
            nomMarmotte={profil ? nomMarmotteDuProfil(profil) : undefined}
            titre={profil?.prenom ?? 'Espace parent'}
            sousTitre={profil ? `Espace parent · ${profil.age} ans` : 'Espace parent'}
            droite={<BoutonRond icone="close" libelle="Fermer l'espace parent" onPress={() => router.back()} />}
          />
          {onglet === 'resume' ? (
            <CarteVive>
              <Texte variante="corpsFort" couleur={Couleurs.blanc}>
                Temps gagné aujourd'hui
              </Texte>
              <BarreTemps minutes={prog.bilan.gagnees} plafond={prog.plafond} />
              <Texte variante="legende" couleur={Couleurs.blanc}>
                {sessionEnCours(prog.bilan)
                  ? `${profil?.prenom ?? 'Ton enfant'} utilise son temps : encore ${texteDuree(resteMinutes(prog.bilan, prog.maintenant))}.`
                  : `Reste à utiliser : ${texteDuree(resteMinutes(prog.bilan, prog.maintenant))}.`}
              </Texte>
              <Bouton titre={pause ? 'Ouvrir toutes les apps' : 'Remettre la pause'} variante="blanc" onPress={() => etat.activerPause(!pause)} />
              <Texte variante="legende" couleur={Couleurs.blanc} centre>
                {pause ? 'Les apps choisies sont en pause (hors temps gagné).' : "Toutes les apps sont ouvertes jusqu'à ce que tu remettes la pause."}
              </Texte>
            </CarteVive>
          ) : null}
        </>
      }
      pied={
        <BarreOnglets
          actif={ORDRE.indexOf(onglet)}
          onglets={[
            { icone: 'stats-chart', libelle: 'Résumé', onPress: () => setOnglet('resume') },
            { icone: 'checkbox', libelle: aValider > 0 ? `Tâches (${aValider})` : 'Tâches', onPress: () => setOnglet('taches') },
            { icone: 'location', libelle: 'Position', onPress: () => setOnglet('position') },
            { icone: 'settings', libelle: 'Réglages', onPress: () => setOnglet('reglages') },
          ]}
        />
      }
    >
      {onglet === 'resume' ? (
        <>
          <TitreSection titre="Aujourd'hui" />
          <CarteGrise>
            <Info libelle="Temps gagné" valeur={`${texteDuree(prog.bilan.gagnees)} sur ${texteDuree(prog.plafond)}`} />
            <Info libelle="Parties jouées (total)" valeur={String(prog.stats.partiesJouees)} />
            <Info libelle="Tâches à vérifier" valeur={String(aValider)} />
            <Info libelle="Mode nuit" valeur={prog.reglages.horaires.modeNuitActif ? `${texteHeure(prog.reglages.horaires.coucher)} → ${texteHeure(prog.reglages.horaires.lever)}` : 'Désactivé'} />
          </CarteGrise>
          <TitreSection titre="Journal" compteur={etat.journal.length > 0 ? String(etat.journal.length) : undefined} />
          <CarteGrise>
            {etat.journal.length === 0 ? <Texte couleur={Couleurs.texteSecondaire}>Rien pour le moment.</Texte> : null}
            {[...etat.journal]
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

      {onglet === 'taches' ? (
        <>
          <Texte variante="titre" accessibilityRole="header">
            Tâches de la maison
          </Texte>
          <Texte couleur={Couleurs.texteSecondaire}>
            Va vérifier en personne avec {profil?.prenom ?? 'ton enfant'}, puis valide. Les minutes sont ajoutées tout de suite.
          </Texte>
          {prog.taches.map((t) => (
            <CarteGrise key={t.id}>
              <View style={styles.ligne}>
                <Texte allowFontScaling={false} style={{ fontSize: 30, lineHeight: 38 }}>{t.emoji}</Texte>
                <View style={{ flex: 1, gap: 4 }}>
                  <Texte variante="corpsFort">{t.titre}</Texte>
                  <Texte variante="legende" couleur={Couleurs.texteSecondaire}>+ {texteDuree(t.minutes)}</Texte>
                </View>
              </View>
              {t.etat === 'aFaire' ? <Pastille texte="Pas encore faite" /> : null}
              {t.etat === 'validee' ? <Validation texte="Validée" /> : null}
              {t.etat === 'aValider' ? (
                <>
                  <Pastille texte="À vérifier" couleur={Couleurs.peche} />
                  <Bouton titre={`J'ai vérifié : valider (+ ${texteDuree(t.minutes)})`} onPress={() => prog.validerTache(t.id)} />
                  <Bouton titre="Pas encore fini" variante="secondaire" onPress={() => prog.refuserTache(t.id)} />
                </>
              ) : null}
            </CarteGrise>
          ))}
        </>
      ) : null}

      {onglet === 'position' ? <OngletPosition /> : null}

      {onglet === 'reglages' ? (
        <>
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

          <TitreSection titre="Pause" />
          <CarteGrise>
            <LigneReglage icone="pause-circle" titre="Apps en pause" droite={<Interrupteur valeur={pause} onChange={etat.activerPause} libelle="Apps en pause" />} />
            <LigneReglage icone="apps" titre="Apps choisies" texte={texteSelection(etat.selection)} onPress={() => setFenetre('apps')} />
          </CarteGrise>

          <TitreSection titre="Temps gagnable par jour" />
          <CarteGrise>
            <Reglette
              valeur={texteDuree(prog.plafond)}
              moins={() => prog.modifierReglages((r) => ({ ...r, plafond: Math.max(15, prog.plafond - 15) }))}
              plus={() => prog.modifierReglages((r) => ({ ...r, plafond: Math.min(240, prog.plafond + 15) }))}
              libelle="Temps gagnable par jour"
            />
            <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
              Par défaut pour {profil ? `${profil.age} ans` : 'cet âge'} : {texteDuree(profil ? INFO_TRANCHE[profil.tranche].plafondParDefautMinutes : 60)}.
            </Texte>
          </CarteGrise>

          <TitreSection titre="Enfant" />
          <CarteGrise>
            <Info libelle="Prénom" valeur={profil?.prenom ?? '—'} />
            <Info libelle="Âge" valeur={profil ? `${profil.age} ans` : '—'} />
            <Info libelle="Interface" valeur={profil ? INFO_TRANCHE[profil.tranche].nomInterface : '—'} />
            <LigneReglage icone="happy" titre="Mascotte" texte={profil ? nomMarmotteDuProfil(profil) : '—'} onPress={() => setFenetre('nom')} />
          </CarteGrise>

          <TitreSection titre="Protections" />
          <CarteGrise>
            <LigneReglage icone="shield-checkmark" titre="Autorisation Temps d'écran" texte={etat.autorisation === 'accordee' ? 'Accordée' : 'Retirée'} />
            {!etat.screenTimeDisponible ? (
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                Mode démo (Expo Go) : la pause est simulée.
              </Texte>
            ) : null}
          </CarteGrise>

          <Bouton titre="Réinitialiser cet iPhone" variante="secondaire" onPress={reinitialiser} />
        </>
      ) : null}

      <Bouton titre="Fermer" onPress={() => router.back()} />
      {confirmation}

      <Modal visible={fenetre !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setFenetre(null)}>
        {fenetre === 'apps' ? (
          <Fond parent>
            <EtapeChoixApps suivant={() => setFenetre(null)} titreBouton="Terminé" />
          </Fond>
        ) : fenetre === 'nom' ? (
          <Fond tranche={profil?.tranche === 'discussion' ? null : profil?.tranche} trancheBoutons={profil?.tranche ?? null}>
            <NommerMascotte surTermine={() => setFenetre(null)} />
          </Fond>
        ) : null}
      </Modal>
    </PageVive>
  );
}

/** La position de l'enfant : dernière position seulement, mise à jour quand il se déplace. */
function OngletPosition() {
  const etat = useEtat();
  const prog = useProgression();
  const p = prog.position;
  const [refus, setRefus] = useState(false);
  const prenom = etat.profil?.prenom ?? 'ton enfant';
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
          • Seule la dernière position est gardée, chiffrée sur cet iPhone, et effacée après 24 h.{'\n'}
          • {prenom} voit « Tes parents voient où tu es » dans son profil.{'\n'}
          • Pour l'instant, la position se met à jour quand l'app est ouverte, et se lit ici, sur l'iPhone de {prenom}. La voir
          depuis ton iPhone viendra avec la liaison entre les deux iPhones (étape 6).
        </Texte>
      </CarteGrise>
    </>
  );
}

function Reglette({ valeur, moins, plus, libelle }: { valeur: string; moins: () => void; plus: () => void; libelle: string }) {
  return (
    <View style={styles.reglette} accessible accessibilityLabel={`${libelle} : ${valeur}`} accessibilityRole="adjustable"
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'increment' ? plus() : moins())}
    >
      <BoutonRegle icone="remove" libelle={`Diminuer : ${libelle}`} onPress={moins} />
      <Texte variante="titre" centre style={{ flex: 1 }}>{valeur}</Texte>
      <BoutonRegle icone="add" libelle={`Augmenter : ${libelle}`} onPress={plus} />
    </View>
  );
}

function BoutonRegle({ icone, libelle, onPress }: { icone: string; libelle: string; onPress: () => void }) {
  return (
    <View style={styles.boutonRegle}>
      <Bouton titre={icone === 'add' ? '+' : '−'} variante="secondaire" onPress={onPress} indice={libelle} />
    </View>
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
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  reglette: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  boutonRegle: { width: 72 },
});
