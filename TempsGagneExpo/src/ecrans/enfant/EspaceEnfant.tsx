import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Activite } from '../../core/exercices';
import { resteMinutes, sessionEnCours } from '../../core/minutes';
import { texteBlocageEnfant } from '../../core/protection';
import { texteDuree } from '../../core/texte';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { AnneauTemps } from '../../ui/AnneauTemps';
import { BarreOnglets, CarteVive, PageVive } from '../../ui/PageVive';
import { Texte } from '../../ui/Texte';
import { Couleurs, alpha } from '../../ui/theme';
import { etapeActuelle } from '../../core/chemin';
import { Partie } from '../jeux/Partie';
import { EnteteEnfant } from './commun';
import { OngletAccueil } from './OngletAccueil';
import { OngletIle } from './OngletIle';
import { OngletMoi } from './OngletMoi';
import { OngletTaches } from './OngletTaches';
import { BoutonTemps, OngletTemps } from './OngletTemps';

type Onglet = 'accueil' | 'ile' | 'temps' | 'taches' | 'moi';
const ORDRE: Onglet[] = ['accueil', 'temps', 'taches', 'ile', 'moi'];

/** L'espace de l'enfant, avec ses 5 onglets en bas de l'écran. */
export function EspaceEnfant() {
  const etat = useEtat();
  const prog = useProgression();
  const [onglet, setOnglet] = useState<Onglet>('accueil');
  const [partie, setPartie] = useState<Activite | null>(null);
  // Étape du chemin de l'île jouée. Une partie lancée d'ailleurs (défis du jour) compte pour l'étape
  // actuelle : chaque partie fait avancer sur le chemin.
  const [etape, setEtape] = useState<number | undefined>(undefined);
  const aFaire = prog.taches.filter((t) => t.etat === 'aFaire').length;

  const jouer = (a: Activite, numero?: number) => {
    if (prog.blocage) return;
    setEtape(numero ?? etapeActuelle(prog.stats.chemin));
    setPartie(a);
  };

  return (
    <>
      <PageVive
        tranche={etat.profil?.tranche ?? null}
        entete={
          <>
            <EnteteEnfant />
            {onglet === 'accueil' ? <BlocTemps /> : null}
          </>
        }
        pied={
          <BarreOnglets
            actif={ORDRE.indexOf(onglet)}
            onglets={[
              { icone: 'home', libelle: 'Accueil', onPress: () => setOnglet('accueil') },
              { icone: 'time', libelle: 'Temps', onPress: () => setOnglet('temps') },
              { icone: 'checkbox', libelle: 'Tâches', pastille: aFaire, onPress: () => setOnglet('taches') },
              { icone: 'boat', libelle: 'Jeux', onPress: () => setOnglet('ile') },
              { icone: 'star', libelle: 'Moi', onPress: () => setOnglet('moi') },
            ]}
          />
        }
      >
        {onglet === 'accueil' ? <OngletAccueil jouer={jouer} allerAuxTaches={() => setOnglet('taches')} allerAuxJeux={() => setOnglet('ile')} /> : null}
        {onglet === 'ile' ? <OngletIle jouer={jouer} /> : null}
        {onglet === 'temps' ? <OngletTemps allerAuxJeux={() => setOnglet('ile')} /> : null}
        {onglet === 'taches' ? <OngletTaches /> : null}
        {onglet === 'moi' ? <OngletMoi /> : null}
      </PageVive>

      <Modal visible={partie !== null} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setPartie(null)}>
        {partie ? <Partie activite={partie} etape={etape} surFermer={() => setPartie(null)} /> : null}
      </Modal>
    </>
  );
}

/** Bloc de l'en-tête : petit cercle du temps restant et bouton pour l'utiliser. */
function BlocTemps() {
  const prog = useProgression();
  const reste = resteMinutes(prog.bilan, prog.maintenant);
  const part = prog.bilan.gagnees > 0 ? reste / prog.bilan.gagnees : 0;
  const ouvert = sessionEnCours(prog.bilan);
  return (
    <CarteVive>
      <View style={styles.ligne}>
        <AnneauTemps part={part} taille={96} couleur={Couleurs.orange} fond={alpha(Couleurs.blanc, 0.25)}>
          <Texte variante="sousTitre" couleur={Couleurs.blanc} centre>
            {reste}
          </Texte>
        </AnneauTemps>
        <View style={{ flex: 1, gap: 4 }}>
          <Texte variante="corpsFort" couleur={Couleurs.blanc}>
            {prog.blocage ? texteBlocageEnfant(prog.blocage).titre : ouvert ? 'Tes apps sont ouvertes' : 'Temps à utiliser'}
          </Texte>
          <Texte variante="legende" couleur={Couleurs.blanc}>
            {reste > 0 ? `${texteDuree(reste)} restantes` : prog.reglages.tempsAGagner ? 'Gagne du temps en jouant !' : 'Plus de temps pour aujourd’hui'}
            {prog.reglages.tempsAGagner ? ` · ${texteDuree(prog.bilan.gagnees)} gagnées sur ${texteDuree(prog.plafond)}` : ` · ${texteDuree(prog.bilan.gagnees)} pour aujourd’hui`}
          </Texte>
        </View>
      </View>
      <BoutonTemps variante="blanc" />
    </CarteVive>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 16 },
});
