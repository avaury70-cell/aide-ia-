import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { BilanJour, bilanDuJour, resteMinutes, sessionEnCours, utiliseMs } from '../core/minutes';
import { LIBELLE_BLOCAGE } from '../core/protection';
import { Tache } from '../core/taches';
import { estEnLigne, texteVu } from '../core/synchro';
import { texteDuree } from '../core/texte';
import { TrancheAge, estTrancheValide } from '../core/trancheAge';
import { useEtat } from '../etat/EtatApp';
import { ReglagesJeu, calculerEcran, completerReglages } from '../etat/Progression';
import { useFamille } from '../etat/synchro/Famille';
import { EnfantServeur } from '../etat/synchro/serveur';
import { AnneauTemps } from '../ui/AnneauTemps';
import { Bouton } from '../ui/Bouton';
import { useConfirmation } from '../ui/Confirmation';
import { Icone } from '../ui/Elements';
import { BarreOnglets, BoutonRond, CarteVive, EnteteProfil, LigneReglage, PageVive, TitreSection } from '../ui/PageVive';
import { CarteGrise } from '../ui/Pate';
import { Texte } from '../ui/Texte';
import { Couleurs, Polices, alpha } from '../ui/theme';
import { Apparait, Flotte, Pulse } from '../ui/Anime';
import { teinteCarte } from '../ui/CarteJeu';
import { MascotteVue } from '../ui/Mascottes';
import { Rebond } from '../ui/Tuiles';
import { ChampCode, CodeAffiche } from './parent/Liaison';

type Onglet = 'enfants' | 'ajouter' | 'plus';
const ORDRE: Onglet[] = ['enfants', 'ajouter', 'plus'];

/** Espace parent sur l'iPhone du parent : les enfants de la famille, suivis et réglés à distance. */
export function AccueilParent() {
  const etat = useEtat();
  const famille = useFamille();
  const [onglet, setOnglet] = useState<Onglet>('enfants');
  const [confirmation, demander] = useConfirmation();
  const revenirAuChoix = () =>
    demander({
      titre: 'Revenir au choix parent / enfant ?',
      texte: "Rien n'est effacé. Tu pourras choisir à nouveau si cet iPhone est le tien ou celui de ton enfant.",
      confirmer: 'Revenir au choix',
      onConfirmer: () => etat.revenirAuChoix(),
    });
  const aValider = famille.enfants.reduce((n, e) => n + tachesAValider(e), 0);

  return (
    <PageVive
      entete={
        <>
          <EnteteProfil
            mascotte="lumi"
            titre="Ma famille"
            sousTitre={
              famille.liaison
                ? `${famille.enfants.length} enfant${famille.enfants.length > 1 ? 's' : ''} relié${famille.enfants.length > 1 ? 's' : ''}`
                : 'Espace parent'
            }
            droite={<BoutonRond icone="arrow-back" libelle="Revenir au choix parent / enfant" onPress={revenirAuChoix} />}
          />
          <EnteteFamille allerAjouter={() => setOnglet('ajouter')} />
        </>
      }
      pied={
        <BarreOnglets
          actif={ORDRE.indexOf(onglet)}
          onglets={[
            { icone: 'people', libelle: aValider > 0 ? `Enfants (${aValider})` : 'Enfants', onPress: () => setOnglet('enfants') },
            { icone: 'person-add', libelle: 'Ajouter', onPress: () => setOnglet('ajouter') },
            { icone: 'ellipsis-horizontal', libelle: 'Plus', onPress: () => setOnglet('plus') },
          ]}
        />
      }
    >
      {onglet === 'enfants' ? <OngletEnfants allerAjouter={() => setOnglet('ajouter')} /> : null}
      {onglet === 'ajouter' ? <OngletAjouter /> : null}
      {onglet === 'plus' ? (
        <>
          <TitreSection titre="Plus" />
          <CarteGrise>
            <LigneReglage icone="color-palette" titre="Voir la charte et la bande" onPress={() => router.push('/charte')} />
            <LigneReglage icone="swap-horizontal" titre="Revenir au choix parent / enfant" texte="Rien n'est effacé." onPress={revenirAuChoix} />
            {famille.liaison ? (
              <LigneReglage
                icone="log-out"
                titre="Quitter la famille sur cet iPhone"
                texte="Cet iPhone ne suit plus les enfants. Les autres parents gardent l'accès."
                onPress={() =>
                  demander({
                    titre: 'Quitter la famille sur cet iPhone ?',
                    texte: "Pour revenir, il faudra un code « autre parent » donné depuis l'iPhone d'un autre parent de la famille.",
                    confirmer: 'Quitter',
                    onConfirmer: famille.quitter,
                  })
                }
              />
            ) : null}
          </CarteGrise>
          {etat.profil && etat.configuration.configurationTerminee ? (
            <>
              <TitreSection titre="Cet iPhone" />
              <CarteGrise>
                <LigneReglage
                  icone="phone-portrait"
                  titre={`Configuré aussi pour ${etat.profil.prenom}`}
                  texte="Pratique pour essayer l'app sur un seul iPhone."
                />
                <Bouton titre={`Espace parent de ${etat.profil.prenom}`} variante="secondaire" onPress={() => router.push('/espace-parent')} />
                <Bouton titre={`Revenir à l'écran de ${etat.profil.prenom}`} variante="secondaire" onPress={() => etat.choisirMode('enfant')} />
              </CarteGrise>
            </>
          ) : null}
        </>
      ) : null}
      {confirmation}
    </PageVive>
  );
}

/** Haut de page : créer la famille, ou le résumé du jour. */
function EnteteFamille({ allerAjouter }: { allerAjouter: () => void }) {
  const famille = useFamille();
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [rejoindre, setRejoindre] = useState(false);

  if (!famille.configuree) {
    return (
      <CarteVive>
        <Texte variante="sousTitre" couleur={Couleurs.blanc}>
          Liaison des deux iPhones bientôt prête
        </Texte>
        <Texte couleur={Couleurs.blanc}>
          Le serveur de la famille n'est pas encore configuré dans cette version. En attendant, tout se règle dans l'espace parent de l'iPhone
          de ton enfant (cadenas, code parent).
        </Texte>
      </CarteVive>
    );
  }
  if (!famille.pret) return null;
  if (!famille.liaison) {
    return (
      <CarteVive>
        <Texte variante="sousTitre" couleur={Couleurs.blanc}>
          Suis et règle tes enfants depuis ton iPhone
        </Texte>
        <Texte couleur={Couleurs.blanc}>
          Crée ta famille, puis relie l'iPhone de chaque enfant avec un code à 6 chiffres. Aucun e-mail, aucun compte à créer.
        </Texte>
        {erreur ? (
          <Texte variante="corpsFort" couleur={Couleurs.blanc}>
            ⚠️ {erreur}
          </Texte>
        ) : null}
        <Bouton
          titre="Créer ma famille"
          variante="blanc"
          chargement={envoi}
          onPress={async () => {
            setEnvoi(true);
            setErreur(await famille.creerFamille());
            setEnvoi(false);
          }}
        />
        {rejoindre ? (
          <View style={styles.blocBlanc}>
            <Texte variante="corpsFort">Code donné par l'autre parent</Texte>
            <ChampCode titreBouton="Rejoindre la famille" onValider={famille.rejoindre} />
          </View>
        ) : (
          <Bouton titre="Un autre parent m'a donné un code" variante="secondaire" onPress={() => setRejoindre(true)} />
        )}
      </CarteVive>
    );
  }
  if (famille.enfants.length === 0) {
    return (
      <CarteVive>
        <Texte variante="sousTitre" couleur={Couleurs.blanc}>
          Ta famille est créée
        </Texte>
        <Texte couleur={Couleurs.blanc}>Relie maintenant l'iPhone de ton enfant : il te faut juste un code.</Texte>
        <Bouton titre="Ajouter un enfant" variante="blanc" onPress={allerAjouter} />
      </CarteVive>
    );
  }
  const maintenant = Date.now();
  const total = famille.enfants.reduce((n, e) => n + Math.round(utiliseMs(bilanDe(e, maintenant), maintenant) / 60000), 0);
  return (
    <CarteVive>
      <Texte variante="corpsFort" couleur={Couleurs.blanc}>
        Temps d'écran de la famille aujourd'hui
      </Texte>
      <Texte variante="grandTitre" couleur={Couleurs.blanc}>
        {texteDuree(total)}
      </Texte>
      <Texte variante="legende" couleur={Couleurs.blanc}>
        Touche un enfant pour voir son temps, le régler avec la roue du temps, valider ses tâches ou bloquer son écran.
      </Texte>
      {famille.erreur ? (
        <Texte variante="legende" couleur={Couleurs.blanc}>
          ⚠️ {famille.erreur}
        </Texte>
      ) : null}
    </CarteVive>
  );
}

function bilanDe(e: EnfantServeur, maintenant: number): BilanJour {
  const b = (e.etat as { bilan?: BilanJour }).bilan;
  return bilanDuJour(b ?? null, maintenant);
}

function tachesAValider(e: EnfantServeur): number {
  const t = (e.etat as { taches?: Tache[] }).taches ?? [];
  return t.filter((x) => x.etat === 'aValider').length;
}

/** L'onglet « Enfants » : un carte par enfant inscrit. */
function OngletEnfants({ allerAjouter }: { allerAjouter: () => void }) {
  const famille = useFamille();
  if (!famille.configuree || !famille.liaison) {
    return (
      <>
        <TitreSection titre="Comment ça marche" />
        <CarteGrise>
          <LigneReglage icone="phone-portrait" titre="Sur l'iPhone de ton enfant" texte="Installe Temps Gagné et choisis « C'est le téléphone de mon enfant »." />
          <LigneReglage icone="shield-checkmark" titre="Laisse-toi guider" texte="Autorisation, code parent, choix des apps à mettre en pause." />
          <LigneReglage icone="link" titre="Relie les deux iPhones" texte="Un code à 6 chiffres, et tu suis tout d'ici." />
        </CarteGrise>
      </>
    );
  }
  return (
    <>
      <TitreSection titre="Mes enfants" compteur={famille.enfants.length > 0 ? String(famille.enfants.length) : undefined} />
      {famille.enfants.length === 0 ? (
        <CarteGrise>
          <Texte couleur={Couleurs.texteSecondaire}>Aucun enfant relié pour l'instant.</Texte>
          <Bouton titre="Ajouter un enfant" onPress={allerAjouter} />
        </CarteGrise>
      ) : null}
      {famille.enfants.map((e, i) => (
        <CarteEnfant key={e.id} enfant={e} index={i} />
      ))}
      {famille.enfants.length > 0 ? <Bouton titre="Ajouter un enfant" variante="secondaire" onPress={allerAjouter} /> : null}
      {famille.derniereMaj !== null ? (
        <Texte variante="legende" centre couleur={Couleurs.texteSecondaire}>
          Mis à jour {texteVu(famille.derniereMaj, Date.now())} · toutes les 10 secondes
        </Texte>
      ) : null}
    </>
  );
}

function CarteEnfant({ enfant, index }: { enfant: EnfantServeur; index: number }) {
  const maintenant = Date.now();
  const tranche: TrancheAge = estTrancheValide(enfant.tranche) ? (enfant.tranche as TrancheAge) : 'ile';
  const reglages = completerReglages(enfant.reglages as Partial<ReglagesJeu>);
  const bilan = bilanDe(enfant, maintenant);
  const calcul = calculerEcran(reglages, bilan, maintenant, tranche);
  const reste = resteMinutes(bilan, maintenant);
  const utilise = Math.round(utiliseMs(bilan, maintenant) / 60000);
  const aValider = tachesAValider(enfant);
  const enLigne = estEnLigne(enfant.vu_le || null, maintenant);
  const ouvert = sessionEnCours(bilan);
  const statut = calcul.blocage ? LIBELLE_BLOCAGE[calcul.blocage.raison] : ouvert ? 'Utilise son temps' : 'Apps en pause';
  const teinte = teinteCarte(index);

  return (
    <Apparait delai={index * 90}>
      <Rebond
        onPress={() => router.push(`/enfant?id=${enfant.id}`)}
        libelle={`${enfant.prenom}, ${enfant.age} ans. ${statut}. Il reste ${texteDuree(reste)}. ${texteDuree(utilise)} utilisées aujourd'hui.${aValider > 0 ? ` ${aValider} tâche à valider.` : ''}`}
        indice="Ouvre son temps d'écran, ses tâches et ses réglages"
      >
        <LinearGradient colors={teinte} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.carte}>
          <View pointerEvents="none" style={styles.rond} />
          <View style={styles.ligneCarte}>
            <Flotte amplitude={4} delai={index * 300}>
              <View style={styles.avatar}>
                <MascotteVue mascotte="marmotte" tranche={tranche} taille={52} anime={false} decorative />
              </View>
            </Flotte>
            <View style={{ flex: 1, gap: 4 }}>
              <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }}>
                {enfant.prenom} · {enfant.age} ans
              </Texte>
              <View style={styles.pilule}>
                <View style={[styles.point, { backgroundColor: calcul.blocage ? '#D6335A' : ouvert ? '#16A06A' : Couleurs.violet }]} />
                <Texte variante="legende" style={{ fontFamily: Polices.bold }} numberOfLines={1}>
                  {statut}
                </Texte>
              </View>
            </View>
            <AnneauTemps part={calcul.plafond > 0 ? reste / calcul.plafond : 0} taille={74} couleur={Couleurs.blanc} fond={alpha(Couleurs.blanc, 0.25)}>
              <Texte variante="corpsFort" centre couleur={Couleurs.blanc} allowFontScaling={false}>
                {reste}
              </Texte>
              <Texte variante="legende" centre couleur={Couleurs.blanc} allowFontScaling={false} style={{ fontSize: 11, lineHeight: 13 }}>
                min
              </Texte>
            </AnneauTemps>
          </View>
          <View style={styles.barre}>
            <View style={[styles.barrePleine, { width: `${calcul.plafond > 0 ? Math.min(100, (utilise / calcul.plafond) * 100) : 0}%` }]} />
          </View>
          <View style={styles.ligneBas}>
            <Texte variante="legende" couleur={Couleurs.blanc} style={{ flex: 1 }}>
              {texteDuree(utilise)} utilisées sur {texteDuree(calcul.plafond)}
            </Texte>
            {aValider > 0 ? (
              <Pulse echelle={1.08} duree={800}>
                <View style={styles.badge}>
                  <Texte variante="legende" couleur={Couleurs.temps} style={{ fontFamily: Polices.extraBold }}>
                    {aValider} tâche{aValider > 1 ? 's' : ''} à valider
                  </Texte>
                </View>
              </Pulse>
            ) : null}
          </View>
          <View style={styles.ligneBas}>
            <View style={[styles.point, { backgroundColor: enLigne ? '#5BE3A5' : alpha(Couleurs.blanc, 0.5) }]} />
            <Texte variante="legende" couleur={Couleurs.blanc} style={{ flex: 1 }}>
              {enLigne ? 'App ouverte maintenant' : `Vu ${texteVu(enfant.vu_le || null, maintenant)}`}
            </Texte>
            <Texte variante="legende" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }}>
              Voir
            </Texte>
            <Icone nom="chevron-forward" taille={18} couleur={Couleurs.blanc} />
          </View>
        </LinearGradient>
      </Rebond>
    </Apparait>
  );
}

/** L'onglet « Ajouter » : code pour l'iPhone d'un enfant, ou pour un autre parent. */
function OngletAjouter() {
  const famille = useFamille();
  const [code, setCode] = useState<{ pour: 'parent' | 'enfant'; code: string } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  if (!famille.configuree || !famille.liaison) {
    return (
      <CarteGrise>
        <Texte couleur={Couleurs.texteSecondaire}>
          {famille.configuree ? "Crée d'abord ta famille (en haut de la page)." : "La liaison des deux iPhones n'est pas encore configurée dans cette version."}
        </Texte>
      </CarteGrise>
    );
  }

  const obtenir = async (pour: 'parent' | 'enfant') => {
    setEnvoi(true);
    const r = await famille.nouveauCode(pour);
    setEnvoi(false);
    setErreur(r.erreur);
    setCode(r.code ? { pour, code: r.code } : null);
  };

  return (
    <>
      <TitreSection titre="Ajouter un enfant" />
      <CarteGrise>
        <LigneReglage icone="phone-portrait" titre="1. Sur l'iPhone de ton enfant" texte="Temps Gagné configuré (« C'est le téléphone de mon enfant »)." />
        <LigneReglage icone="lock-closed" titre="2. Ouvre son espace parent" texte="Onglet Moi › Espace parent, puis ton code parent." />
        <LigneReglage icone="settings" titre="3. Réglages › Liaison avec ton iPhone" texte="Tape le code qui s'affiche ici." />
        {code?.pour === 'enfant' ? <CodeAffiche code={code.code} /> : null}
        <Bouton
          titre={code?.pour === 'enfant' ? 'Obtenir un autre code' : 'Obtenir un code'}
          chargement={envoi}
          onPress={() => obtenir('enfant')}
        />
        {code?.pour === 'enfant' ? (
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Dès que le code est tapé, ton enfant apparaît dans l'onglet Enfants.
          </Texte>
        ) : null}
      </CarteGrise>

      <TitreSection titre="Ajouter un autre parent" />
      <CarteGrise>
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Sur son iPhone : Temps Gagné › « Je suis le parent » › « Un autre parent m'a donné un code ». Il voit et règle les mêmes enfants que toi.
        </Texte>
        {code?.pour === 'parent' ? <CodeAffiche code={code.code} /> : null}
        <Bouton titre="Obtenir un code pour un autre parent" variante="secondaire" chargement={envoi} onPress={() => obtenir('parent')} />
      </CarteGrise>
      {erreur ? (
        <Texte variante="corpsFort" couleur={Couleurs.temps}>
          {erreur}
        </Texte>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  carte: { borderRadius: 28, padding: 16, gap: 10, overflow: 'hidden' },
  rond: { position: 'absolute', width: 140, height: 140, borderRadius: 70, right: -40, top: -50, backgroundColor: alpha('#FFFFFF', 0.12) },
  ligneCarte: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  pilule: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: Couleurs.blanc, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, maxWidth: '100%' },
  barre: { height: 10, borderRadius: 5, backgroundColor: alpha('#FFFFFF', 0.25), overflow: 'hidden' },
  barrePleine: { height: '100%', borderRadius: 5, backgroundColor: '#FFD45C' },
  ligneBas: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: { backgroundColor: Couleurs.blanc, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  point: { width: 9, height: 9, borderRadius: 5 },
  blocBlanc: { backgroundColor: Couleurs.blanc, borderRadius: 20, padding: 14, gap: 10 },
});
