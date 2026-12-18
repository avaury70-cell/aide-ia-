import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { CodeParent, MESSAGE_ERREUR_CODE, creerCode } from '../../core/codeParent';
import { nomMarmotteDuProfil, reseauxSociauxInterdits, EtapeConfiguration, ETAPES_NUMEROTEES, MESSAGE_ERREUR_PRENOM, etapePrecedente, etapeSuivante, numeroEtape, retourPermis, verifierPrenom } from '../../core/profil';
import { selectionVide, texteSelection } from '../../core/selection';
import { texteDuree } from '../../core/texte';
import { INFO_TRANCHE, trancheDepuisAge } from '../../core/trancheAge';
import { useEtat } from '../../etat/EtatApp';
import * as ScreenTime from '../../screentime';
import { Bouton } from '../../ui/Bouton';
import { ClavierCode } from '../../ui/ClavierCode';
import { EnTete, Icone, LigneInfo, Progression } from '../../ui/Elements';
import { Fond } from '../../ui/Fond';
import { TrancheDesMascottes } from '../../ui/Mascottes';
import { ChoixAge } from './ChoixAge';
import { Carte, Pate } from '../../ui/Pate';
import { Pastille } from '../../ui/Pastille';
import { Texte } from '../../ui/Texte';
import { Couleurs, Formes, Polices } from '../../ui/theme';
import { NommerMascotte } from '../NommerMascotte';
import { ReglageBonusJeux, ReglageTempsDeBase } from '../parent/ReglagesEcran';

/**
 * Configuration de l'iPhone de l'enfant, faite par le parent, téléphone en main :
 * profil → autorisation → code parent → apps à mettre en pause → nom de la mascotte.
 */
export function ConfigurationEnfant() {
  const etat = useEtat();
  const [etape, setEtape] = useState<EtapeConfiguration>('bienvenue');

  // Si l'app a été fermée en cours de route, reprendre à la bonne étape.
  useEffect(() => {
    if (etape !== 'bienvenue' || !etat.profil) return;
    if (etat.autorisation !== 'accordee') setEtape('autorisation');
    else if (!etat.codeParentExiste) setEtape('codeParent');
    else setEtape('choixApps');
    // Seulement à l'ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const avancer = () => setEtape((e) => etapeSuivante(e));
  const numero = numeroEtape(etape);
  const precedente = etapePrecedente(etape);
  const tranche = etat.profil?.tranche ?? null;
  const fondEnfant = (etape === 'nomMascotte' || etape === 'termine') && tranche !== 'discussion' ? tranche : null;

  return (
    <Fond tranche={fondEnfant} trancheBoutons={etape === 'nomMascotte' ? tranche : null}>
      {numero ? (
        <View style={styles.haut}>
          {retourPermis(etape) && precedente ? (
            <Pressable onPress={() => setEtape(precedente)} accessibilityRole="button" accessibilityLabel="Retour" hitSlop={12} style={styles.retour}>
              <Icone nom="chevron-back" taille={24} />
            </Pressable>
          ) : null}
          <Progression numero={numero} total={ETAPES_NUMEROTEES.length} />
        </View>
      ) : null}

      {etape === 'bienvenue' && <EtapeBienvenue suivant={avancer} />}
      {etape === 'profil' && <EtapeProfil suivant={avancer} />}
      {etape === 'autorisation' && <EtapeAutorisation suivant={avancer} />}
      {etape === 'codeParent' && <EtapeCodeParent suivant={avancer} />}
      {etape === 'tempsEcran' && <EtapeTempsEcran suivant={avancer} />}
      {etape === 'choixApps' && <EtapeChoixApps suivant={avancer} />}
      {etape === 'nomMascotte' && <NommerMascotte surTermine={avancer} />}
      {etape === 'termine' && <EtapeTerminee />}
    </Fond>
  );
}

// ——— Bienvenue ———

function EtapeBienvenue({ suivant }: { suivant: () => void }) {
  const etat = useEtat();
  return (
    <>
      <EnTete
        mascotte="marmotte"
        pose="chrono"
        titre="Configurons l'iPhone de ton enfant"
        texte="Compte 5 minutes. Garde l'iPhone de ton enfant en main : il te faudra ton identifiant Apple."
      />
      <Carte>
        <LigneInfo icone="people">Ton enfant doit faire partie de ton Partage familial, et cet iPhone doit être connecté à son compte Apple.</LigneInfo>
        <LigneInfo icone="lock-closed">Tu vas créer un code parent : il protège tes réglages sur cet iPhone.</LigneInfo>
        <LigneInfo icone="hand-left">Aucune photo, aucun micro, aucune publicité. Seuls le prénom et l'âge de ton enfant sont enregistrés.</LigneInfo>
      </Carte>
      <Bouton titre="C'est parti" onPress={suivant} />
      <Bouton titre="Retour au choix parent / enfant" variante="secondaire" onPress={() => etat.revenirAuChoix()} />
    </>
  );
}

// ——— Profil ———

function EtapeProfil({ suivant }: { suivant: () => void }) {
  const etat = useEtat();
  const [prenom, setPrenom] = useState(etat.profil?.prenom ?? '');
  // Pas d'âge choisi d'avance : le parent le choisit dans le menu déroulant.
  const [age, setAge] = useState<number | null>(etat.profil?.age ?? null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [erreurAge, setErreurAge] = useState(false);
  const tranche = age === null ? null : trancheDepuisAge(age);

  const valider = () => {
    const r = verifierPrenom(prenom);
    if (!r.ok) {
      setErreur(MESSAGE_ERREUR_PRENOM[r.erreur]);
      return;
    }
    setErreur(null);
    if (age === null) {
      setErreurAge(true);
      return;
    }
    etat.enregistrerProfil(r.valeur, age, tranche ?? 'ile');
    suivant();
  };

  return (
    // Les mascottes de l'écran prennent déjà l'animal de l'âge choisi.
    <TrancheDesMascottes.Provider value={tranche}>
      <EnTete mascotte="lumi" titre="Qui utilise cet iPhone ?" texte="Le prénom et l'âge règlent l'interface et les exercices." />

      <View style={{ gap: 8 }}>
        <Texte variante="corpsFort">Prénom</Texte>
        <Pate rayon={Formes.rayonPetit} enfonce>
          <TextInput
            value={prenom}
            onChangeText={setPrenom}
            placeholder="Prénom de ton enfant"
            placeholderTextColor={Couleurs.texteSecondaire}
            autoCapitalize="words"
            autoCorrect={false}
            textContentType="givenName"
            returnKeyType="done"
            accessibilityLabel="Prénom de ton enfant"
            style={styles.champ}
          />
        </Pate>
        {erreur ? (
          <Texte variante="legende" couleur={Couleurs.violetPresse}>
            {erreur}
          </Texte>
        ) : null}
      </View>

      <View style={{ gap: 8 }}>
        <Texte variante="corpsFort">Âge</Texte>
        <ChoixAge age={age} onChange={(a) => { setAge(a); setErreurAge(false); }} />
        {erreurAge ? (
          <Texte variante="legende" couleur={Couleurs.violetPresse}>
            Choisis l'âge de ton enfant.
          </Texte>
        ) : null}
      </View>

      {tranche ? (
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Jusqu'à {texteDuree(INFO_TRANCHE[tranche].plafondParDefautMinutes)} d'écran par jour au départ : tu pourras changer ce maximum dans les réglages.
        </Texte>
      ) : null}

      <Bouton titre="Continuer" onPress={valider} />
    </TrancheDesMascottes.Provider>
  );
}

// ——— Autorisation ———

function EtapeAutorisation({ suivant }: { suivant: () => void }) {
  const etat = useEtat();
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<ScreenTime.ErreurAutorisation | null>(null);

  const demander = async () => {
    setEnCours(true);
    try {
      const statut = await etat.demanderAutorisation();
      setErreur(null);
      if (statut === 'accordee') suivant();
    } catch (e) {
      setErreur(ScreenTime.erreurDepuis(e));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <>
      <EnTete
        mascotte="lenti"
        titre="Autoriser Temps Gagné"
        texte="iOS va te demander ton identifiant Apple de parent. C'est ce qui permet de mettre des apps en pause."
      />
      <Carte>
        <LigneInfo icone="shield-checkmark">Ton enfant ne pourra pas retirer l'autorisation sans toi.</LigneInfo>
        <LigneInfo icone="eye-off">Apple ne nous montre jamais ce que fait ton enfant : seulement des apps qu'on ne peut pas identifier.</LigneInfo>
      </Carte>

      {!etat.screenTimeDisponible ? (
        <Carte couleur={Couleurs.soleil}>
          <Pastille texte="Mode démo" couleur={Couleurs.blanc} />
          <Texte>Dans Expo Go, la pause des apps est simulée. Elle fonctionnera pour de vrai dans la version installée de l'app.</Texte>
        </Carte>
      ) : null}

      {erreur ? (
        <Carte couleur={Couleurs.peche}>
          <Texte variante="corpsFort">{ScreenTime.MESSAGE_AUTORISATION[erreur].titre}</Texte>
          <Texte>{ScreenTime.MESSAGE_AUTORISATION[erreur].message}</Texte>
        </Carte>
      ) : null}

      {etat.autorisation === 'accordee' ? (
        <>
          <Pastille texte="Autorisation accordée" couleur={Couleurs.menthe} couleurTexte={Couleurs.succes} />
          <Bouton titre="Continuer" onPress={suivant} />
        </>
      ) : (
        <Bouton titre="Autoriser" onPress={demander} chargement={enCours} />
      )}
    </>
  );
}

// ——— Code parent ———

function EtapeCodeParent({ suivant }: { suivant: () => void }) {
  const etat = useEtat();
  const [premier, setPremier] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const surCode = async (code: string) => {
    if (premier === null) {
      const essai = creerCode(code, code);
      if (!essai.ok) {
        setErreur(MESSAGE_ERREUR_CODE[essai.erreur]);
        return;
      }
      setErreur(null);
      setPremier(code);
      return;
    }
    const r = creerCode(premier, code);
    setPremier(null);
    if (!r.ok) {
      setErreur(MESSAGE_ERREUR_CODE[r.erreur]);
      return;
    }
    try {
      await etat.enregistrerCodeParent(r.valeur as CodeParent);
      suivant();
    } catch {
      setErreur("Le code n'a pas pu être enregistré. Réessaie.");
    }
  };

  return (
    <ClavierCode
      titre={premier === null ? 'Crée ton code parent' : 'Confirme ton code'}
      message={
        premier === null
          ? "4 chiffres que ton enfant ne connaît pas. Il ouvre l'espace parent sur cet iPhone."
          : 'Tape le même code une deuxième fois.'
      }
      erreur={erreur}
      surCodeComplet={surCode}
    />
  );
}

// ——— Temps d'écran (18/12/2026) ———

/**
 * Dès l'installation, le parent voit comment l'app règle le temps : ① le temps de base, donné chaque jour sans jouer ;
 * ② en option, du temps en plus gagné en jouant. Tout se change ensuite dans l'espace parent.
 */
function EtapeTempsEcran({ suivant }: { suivant: () => void }) {
  const etat = useEtat();
  const prenom = etat.profil?.prenom ?? 'ton enfant';
  return (
    <>
      <EnTete mascotte="marmotte" pose="chrono" titre="Combien de temps d'écran par jour ?" texte={`Choisis le temps de ${prenom}. Tu pourras le changer quand tu veux dans l'espace parent.`} />
      <ReglageTempsDeBase />
      <ReglageBonusJeux />
      <Bouton titre="Continuer" onPress={suivant} />
    </>
  );
}

// ——— Choix des apps ———

/** Choix simulé dans Expo Go (le sélecteur d'Apple n'y existe pas). */
const SELECTION_DEMO = { applicationCount: 6, categoryCount: 2, webDomainCount: 0 };

export function EtapeChoixApps({ suivant, titreBouton = 'Continuer' }: { suivant: () => void; titreBouton?: string }) {
  const etat = useEtat();
  const [ouvert, setOuvert] = useState(false);
  const Selecteur = ScreenTime.selecteurApps();
  const selection = etat.selection;
  const prenom = etat.profil?.prenom ?? 'ton enfant';

  const ouvrir = () => {
    if (Selecteur) setOuvert(true);
    else etat.enregistrerSelection(SELECTION_DEMO);
  };

  return (
    <>
      <EnTete
        mascotte="lenti"
        pose="dodo"
        titre="Quelles apps mettre en pause ?"
        texte={`Choisis les jeux, les réseaux et les vidéos. Elles s'ouvriront seulement pendant le temps d'écran que tu autorises à ${prenom}.`}
      />

      {etat.profil && reseauxSociauxInterdits(etat.profil) ? (
        <Carte couleur={Couleurs.soleil}>
          <LigneInfo icone="chatbubbles">Avant 15 ans, les réseaux sociaux restent en pause : coche la catégorie « Réseaux sociaux ».</LigneInfo>
        </Carte>
      ) : null}

      <Carte>
        <Texte variante="sousTitre">{texteSelection(selection)}</Texte>
        {!Selecteur ? (
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            Mode démo : un choix d'apps est simulé.
          </Texte>
        ) : null}
        <Bouton titre={selectionVide(selection) ? 'Choisir les apps' : 'Modifier le choix'} variante="secondaire" onPress={ouvrir} />
      </Carte>

      <Bouton titre={titreBouton} onPress={suivant} desactive={selectionVide(selection)} />

      {Selecteur && ouvert ? (
        <Selecteur
          style={styles.ancre}
          familyActivitySelectionId={ScreenTime.ID_SELECTION}
          headerText="Apps à mettre en pause"
          footerText="Elles s'ouvriront seulement pendant le temps d'écran autorisé."
          onSelectionChange={(e) => {
            const { applicationCount, categoryCount, webDomainCount } = e.nativeEvent;
            etat.enregistrerSelection({ applicationCount, categoryCount, webDomainCount });
          }}
          onDismissRequest={() => setOuvert(false)}
        />
      ) : null}
    </>
  );
}

// ——— Fin ———

function EtapeTerminee() {
  const etat = useEtat();
  const profil = etat.profil;
  const [enCours, setEnCours] = useState(false);
  return (
    <>
      <EnTete
        mascotte="marmotte"
        pose="bravo"
        nomMarmotte={profil ? nomMarmotteDuProfil(profil) : undefined}
        titre="Tout est prêt !"
        texte={`Les apps choisies sont maintenant en pause. Elles s'ouvriront seulement pendant le temps d'écran que tu autorises à ${profil?.prenom ?? 'ton enfant'}.`}
      />
      <Carte>
        <LigneInfo icone="notifications">Autorise les notifications : elles préviendront quand le temps d'écran se termine.</LigneInfo>
        <LigneInfo icone="lock-closed">Pour changer les réglages sur cet iPhone, touche le cadenas et tape ton code parent.</LigneInfo>
      </Carte>
      <Bouton
        titre="Terminer"
        chargement={enCours}
        onPress={async () => {
          setEnCours(true);
          await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: false } }).catch(() => {});
          etat.terminerConfiguration();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  haut: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  retour: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  champ: { minHeight: 56, paddingHorizontal: 18, fontFamily: Polices.semiBold, fontSize: 20, color: Couleurs.encre },
  ancre: { width: 1, height: 1, position: 'absolute' },
});
