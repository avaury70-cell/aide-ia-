import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Couleurs as C } from '../core/charte';
import { INFO_MASCOTTE, Mascotte, PoseMarmotte } from '../core/mascotte';
import { texteDuree } from '../core/texte';
import { INFO_TRANCHE, TRANCHES, libelleTranche } from '../core/trancheAge';
import { Bouton } from '../ui/Bouton';
import { Fond } from '../ui/Fond';
import { MascotteVue } from '../ui/Mascottes';
import { Carte, Pate } from '../ui/Pate';
import { BarreProgression, EtiquetteMinutes, Pastille, PastilleTemps, Validation } from '../ui/Pastille';
import { Texte } from '../ui/Texte';
import { TrancheContexte } from '../ui/TrancheContexte';
import { CouleursAbonnement, Polices, fondDeTranche } from '../ui/theme';

/** Couleurs montrées dans le catalogue : [nom, code couleur]. */
const NUANCES: [string, string][] = [
  ['Fond', C.fond], ['Encre', C.encre], ['Texte secondaire', C.texteSecondaire],
  ['Violet', C.violet], ['Violet pressé', C.violetPresse], ['Pêche', C.peche],
  ['Menthe', C.menthe], ['Soleil', C.soleil], ['Fond parent', C.fondParent],
];

const POSES: { pose: PoseMarmotte; libelle: string }[] = [
  { pose: 'repos', libelle: 'Repos' },
  { pose: 'chrono', libelle: 'Chrono' },
  { pose: 'bravo', libelle: 'Bravo' },
  { pose: 'dodo', libelle: 'Dodo' },
];

/** Catalogue de la charte : la bande, couleurs, textes, boutons, interfaces, abonnement. */
export function CatalogueCharte() {
  const [pose, setPose] = useState<PoseMarmotte>('repos');
  const [nom, setNom] = useState('Nino');
  const [lumiere, setLumiere] = useState(0.6);

  return (
    <Fond>
      <Bouton titre="Retour" variante="secondaire" onPress={() => router.back()} />

      <Section titre="La bande">
        <View style={styles.ligne}>
          <MascotteVue mascotte="marmotte" pose={pose} nomMarmotte={nom} taille={140} />
          <View style={{ flex: 1, gap: 8 }}>
            <Texte variante="titre">{nom}</Texte>
            <Texte variante="legende" couleur={C.texteSecondaire}>
              {INFO_MASCOTTE.marmotte.role}
            </Texte>
          </View>
        </View>
        <View style={styles.puces}>
          {POSES.map((p) => (
            <Puce key={p.pose} texte={p.libelle} choisie={p.pose === pose} onPress={() => setPose(p.pose)} />
          ))}
        </View>
        <Texte variante="corpsFort">Nom par défaut selon l'âge</Texte>
        <View style={styles.puces}>
          {TRANCHES.map((t) => (
            <Puce
              key={t}
              texte={`${INFO_TRANCHE[t].nomMarmotteParDefaut} · ${libelleTranche(t)}`}
              choisie={nom === INFO_TRANCHE[t].nomMarmotteParDefaut}
              onPress={() => setNom(INFO_TRANCHE[t].nomMarmotteParDefaut)}
            />
          ))}
        </View>
        <View style={styles.grille}>
          {(['pixel', 'tic', 'lumi', 'lenti'] as Mascotte[]).map((m) => (
            <Carte key={m} style={styles.case}>
              <View style={{ alignItems: 'center', gap: 6 }}>
                <MascotteVue mascotte={m} pose={m === 'lenti' ? 'dodo' : 'repos'} lumiere={lumiere} taille={96} />
                <Texte variante="corpsFort">{INFO_MASCOTTE[m].nomFixe}</Texte>
                <Texte variante="legende" couleur={C.texteSecondaire} centre>
                  {INFO_MASCOTTE[m].role}
                </Texte>
              </View>
            </Carte>
          ))}
        </View>
        <Texte variante="legende" couleur={C.texteSecondaire}>
          Lumière de Lumi : {Math.round(lumiere * 100)} %
        </Texte>
        <View style={styles.puces}>
          {[0, 0.3, 0.6, 1].map((l) => (
            <Puce key={l} texte={`${l * 100} %`} choisie={l === lumiere} onPress={() => setLumiere(l)} />
          ))}
        </View>
      </Section>

      <Section titre="Couleurs">
        <View style={styles.grille}>
          {NUANCES.map(([nomCouleur, hex]) => (
            <View key={nomCouleur} style={styles.nuance} accessible accessibilityLabel={`${nomCouleur}, ${hex}`}>
              <Pate rayon={22} couleur={hex} style={{ height: 64 }} />
              <Texte variante="legende">{nomCouleur}</Texte>
              <Texte variante="legende" couleur={C.texteSecondaire}>
                {hex}
              </Texte>
            </View>
          ))}
        </View>
      </Section>

      <Section titre="Textes">
        <Texte variante="grandTitre">Grand titre</Texte>
        <Texte variante="titre">Titre</Texte>
        <Texte variante="sousTitre">Sous-titre</Texte>
        <Texte>Texte courant : bravo, tu as gagné 20 minutes !</Texte>
        <Texte variante="legende" couleur={C.texteSecondaire}>
          Légende
        </Texte>
        <Texte variante="grandChiffre" couleur={C.violet}>
          45 min
        </Texte>
      </Section>

      <Section titre="Boutons">
        <Bouton titre="Gagner du temps" onPress={() => {}} />
        <Bouton titre="Pas encore" variante="secondaire" onPress={() => {}} />
        <Bouton titre="Bouton désactivé" onPress={() => {}} desactive />
        <Texte variante="legende" couleur={C.texteSecondaire}>
          Chez les 3–8 ans, les boutons font 60 pt de haut minimum :
        </Texte>
        <TrancheContexte.Provider value="cabane">
          <Bouton titre="J'ai fini !" onPress={() => {}} />
        </TrancheContexte.Provider>
      </Section>

      <Section titre="Cartes et pastilles">
        <Carte>
          <View style={styles.ligne}>
            <MascotteVue mascotte="tic" taille={56} anime={false} decorative />
            <View style={{ flex: 1, gap: 6 }}>
              <Texte variante="corpsFort">Ranger sa chambre</Texte>
              <View style={styles.puces}>
                <Pastille texte="À valider" couleur={C.peche} />
                <EtiquetteMinutes minutes={20} />
              </View>
            </View>
          </View>
        </Carte>
        <Carte couleur={C.soleil}>
          <Texte variante="corpsFort">Aujourd'hui : 35 min gagnées sur 60</Texte>
        </Carte>
        <View style={styles.puces}>
          <PastilleTemps minutes={25} plafond={60} />
          <Validation texte="Tâche validée" />
        </View>
        <BarreProgression valeur={35 / 60} libelle="35 minutes gagnées sur 60" />
      </Section>

      <Section titre="Les 4 interfaces">
        {TRANCHES.map((t) => (
          <View
            key={t}
            accessible
            style={[styles.tranche, { backgroundColor: t === 'discussion' ? C.discussionHaut : fondDeTranche(t), borderColor: t === 'discussion' ? C.discussionAccentDebut : 'transparent' }]}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Texte variante="sousTitre" couleur={t === 'discussion' ? '#FFFFFF' : C.encre}>
                {INFO_TRANCHE[t].nomInterface}
              </Texte>
              <Texte variante="legende" couleur={t === 'discussion' ? '#FFFFFF' : C.encre}>
                {libelleTranche(t)} · cycle {INFO_TRANCHE[t].cycle} · {texteDuree(INFO_TRANCHE[t].plafondParDefautMinutes)}/jour
              </Texte>
            </View>
            <MascotteVue mascotte="marmotte" nomMarmotte={INFO_TRANCHE[t].nomMarmotteParDefaut} taille={54} anime={false} decorative tranche={t} />
          </View>
        ))}
      </Section>

      <Section titre="Abonnement">
        <View style={styles.abonnement}>
          <Texte style={{ fontFamily: Polices.balooExtraBold, fontSize: 30, lineHeight: 38 }} couleur={CouleursAbonnement.bleuNuit}>
            14 jours gratuits
          </Texte>
          <Texte style={{ fontFamily: Polices.balooMedium, fontSize: 17, lineHeight: 24 }} couleur={CouleursAbonnement.bleuNuit}>
            Puis 3,99 € par mois, ou 29,99 € par an (2,50 € par mois).
          </Texte>
          <View style={styles.boutonOrange} accessible accessibilityRole="button" accessibilityLabel="Commencer l'essai">
            <Texte style={{ fontFamily: Polices.balooExtraBold, fontSize: 20, lineHeight: 26 }} couleur="#FFFFFF">
              Commencer l'essai
            </Texte>
          </View>
        </View>
      </Section>
    </Fond>
  );
}

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 16 }}>
      <Texte variante="titre" accessibilityRole="header">
        {titre}
      </Texte>
      {children}
    </View>
  );
}

function Puce({ texte, choisie, onPress }: { texte: string; choisie: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: choisie }} style={[styles.puce, { backgroundColor: choisie ? C.violet : C.blanc }]}>
      <Texte variante="legende" couleur={choisie ? '#FFFFFF' : C.encre} style={{ fontFamily: Polices.bold }}>
        {texte}
      </Texte>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  puce: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  case: { width: '47%' },
  nuance: { width: '29%', gap: 4 },
  tranche: { flexDirection: 'row', alignItems: 'center', padding: 18, borderRadius: 28, borderWidth: 3 },
  abonnement: { backgroundColor: CouleursAbonnement.fond, borderRadius: 28, padding: 20, gap: 12 },
  boutonOrange: {
    minHeight: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CouleursAbonnement.orange,
    shadowColor: CouleursAbonnement.orangeOmbre,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
});
