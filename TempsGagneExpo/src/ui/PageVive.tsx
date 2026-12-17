import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mascotte, PoseMarmotte } from '../core/mascotte';
import { texteDuree } from '../core/texte';
import { TrancheAge } from '../core/trancheAge';
import { Bouton } from './Bouton';
import { Icone, NomIcone } from './Elements';
import { MascotteVue } from './Mascottes';
import { Pate } from './Pate';
import { Texte } from './Texte';
import { Couleurs, Formes, Polices, alpha } from './theme';
import { TrancheContexte } from './TrancheContexte';

/**
 * Écran d'accueil de la charte : en-tête violet vif en haut, puis une grande feuille blanche
 * aux coins arrondis qui défile par-dessus. `pied` : barre d'onglets fixée en bas (facultative).
 */
export function PageVive({
  entete,
  children,
  pied,
  tranche,
}: {
  entete: ReactNode;
  children: ReactNode;
  pied?: ReactNode;
  tranche?: TrancheAge | null;
}) {
  return (
    <TrancheContexte.Provider value={tranche ?? null}>
      <View style={[styles.plein, { backgroundColor: Couleurs.violetVif }]}>
        <SafeAreaView style={styles.plein} edges={['top', 'left', 'right']}>
          {/* Le fond de la page défilante est blanc ; le violet appartient à l'en-tête seul, quelle que soit sa hauteur
              (avant, un fond blanc fixe passait derrière les textes blancs d'un en-tête haut : illisible). */}
          <ScrollView style={[styles.plein, { backgroundColor: Couleurs.blanc }]} contentContainerStyle={styles.defilement} keyboardShouldPersistTaps="handled">
            <LinearGradient colors={[Couleurs.violetVif, Couleurs.violetVifBas]} style={styles.entete}>
              {/* Violet au-dessus, quand on tire la page vers le bas. */}
              <View style={styles.debordHaut} />
              {entete}
            </LinearGradient>
            <View style={styles.feuille}>{children}</View>
          </ScrollView>
          {pied}
        </SafeAreaView>
      </View>
    </TrancheContexte.Provider>
  );
}

/** Ligne du haut : avatar rond, nom en blanc et une action à droite (cadenas, réglages…). */
export function EnteteProfil({
  mascotte,
  pose,
  nomMarmotte,
  titre,
  sousTitre,
  droite,
}: {
  mascotte: Mascotte;
  pose?: PoseMarmotte;
  nomMarmotte?: string;
  titre: string;
  sousTitre?: string;
  droite?: ReactNode;
}) {
  return (
    <View style={styles.profil}>
      <View style={styles.avatar}>
        <MascotteVue mascotte={mascotte} pose={pose} nomMarmotte={nomMarmotte} taille={46} anime={false} decorative />
      </View>
      <View style={{ flex: 1 }}>
        <Texte variante="sousTitre" couleur={Couleurs.blanc} accessibilityRole="header">
          {titre}
        </Texte>
        {sousTitre ? (
          <Texte variante="legende" couleur={Couleurs.blanc}>
            {sousTitre}
          </Texte>
        ) : null}
      </View>
      {droite}
    </View>
  );
}

/** Petit bouton rond translucide de l'en-tête (cadenas, fermer…). */
export function BoutonRond({ icone, libelle, onPress }: { icone: NomIcone; libelle: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={libelle} hitSlop={10}>
      {({ pressed }) => (
        <View style={[styles.rond, { backgroundColor: alpha(Couleurs.blanc, pressed ? 0.32 : 0.2) }]}>
          <Icone nom={icone} taille={22} couleur={Couleurs.blanc} />
        </View>
      )}
    </Pressable>
  );
}

/** Bloc translucide posé sur l'en-tête violet (« Temps gagné aujourd'hui »). */
export function CarteVive({ children }: { children: ReactNode }) {
  return <View style={styles.carteVive}>{children}</View>;
}

/** Barre du temps : se remplit en orange, avec l'horloge et « 25 min / 1 h » en blanc. */
export function BarreTemps({ minutes, plafond }: { minutes: number; plafond: number }) {
  const part = plafond > 0 ? Math.max(0, Math.min(1, minutes / plafond)) : 0;
  return (
    <View
      style={styles.barreTemps}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Temps gagné : ${texteDuree(minutes)} sur ${texteDuree(plafond)}`}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(part * 100) }}
    >
      <View style={[styles.remplissage, { width: `${part * 100}%` }]} />
      <View style={styles.contenuTemps}>
        <Icone nom="time" taille={24} couleur={Couleurs.blanc} />
        <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold, fontSize: 20 }}>
          {texteDuree(minutes)} sur {texteDuree(plafond)}
        </Texte>
      </View>
    </View>
  );
}

/** Carte de défi colorée : titre blanc, mascotte à droite, gros bouton orange « + 15 min ». */
export function CarteDefi({
  couleur,
  mascotte,
  titre,
  texte,
  minutes,
  onPress,
}: {
  couleur: string;
  mascotte: Mascotte;
  titre: string;
  texte: string;
  minutes: number;
  onPress: () => void;
}) {
  return (
    <Pate couleur={couleur} rayon={Formes.rayonGrand} styleInterieur={styles.defi}>
      <View style={styles.ligneDefi}>
        <View style={{ flex: 1, gap: 4 }}>
          <Texte variante="titre" couleur={Couleurs.blanc}>
            {titre}
          </Texte>
          <Texte couleur={Couleurs.blanc}>{texte}</Texte>
        </View>
        <View style={styles.bulleMascotte}>
          <MascotteVue mascotte={mascotte} taille={64} anime={false} decorative />
        </View>
      </View>
      <Bouton
        titre={`+ ${texteDuree(minutes)}`}
        variante="orange"
        indice={`${titre} : gagner ${texteDuree(minutes)}`}
        onPress={onPress}
      />
    </Pate>
  );
}

/** Titre de section sur la feuille blanche, avec un compteur facultatif à droite. */
export function TitreSection({ titre, compteur }: { titre: string; compteur?: string }) {
  return (
    <View style={styles.titreSection}>
      <Texte variante="sousTitre" accessibilityRole="header" style={{ flex: 1 }}>
        {titre}
      </Texte>
      {compteur ? (
        <View style={styles.compteur}>
          <Texte variante="legende" couleur={Couleurs.texteSecondaire} style={{ fontFamily: Polices.bold }}>
            {compteur}
          </Texte>
        </View>
      ) : null}
    </View>
  );
}

/** Ligne d'une carte grise : icône dans un carré blanc, titre, texte, élément à droite (interrupteur, chevron). */
export function LigneReglage({
  icone,
  titre,
  texte,
  droite,
  onPress,
}: {
  icone: NomIcone;
  titre: string;
  texte?: string;
  droite?: ReactNode;
  onPress?: () => void;
}) {
  const contenu = (
    <View style={styles.ligneReglage}>
      <View style={styles.carreIcone}>
        <Icone nom={icone} taille={20} couleur={Couleurs.violet} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Texte variante="corpsFort">{titre}</Texte>
        {texte ? (
          <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
            {texte}
          </Texte>
        ) : null}
      </View>
      {droite ?? (onPress ? <Icone nom="chevron-forward" couleur={Couleurs.texteSecondaire} /> : null)}
    </View>
  );
  if (!onPress) return contenu;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={titre} accessibilityHint={texte}>
      {({ pressed }) => <View style={{ opacity: pressed ? 0.6 : 1 }}>{contenu}</View>}
    </Pressable>
  );
}

export type Onglet = {
  icone: NomIcone;
  libelle: string;
  onPress?: () => void;
  /** Petit nombre dans une bulle orange (ex. tâches à faire) ; rien si 0. */
  pastille?: number;
};

/**
 * Barre d'onglets du bas : flottante, arrondie, l'onglet actif dans une pastille violette (icône pleine + nom),
 * les autres en gris. Grandes zones à toucher (56 pt de haut).
 */
export function BarreOnglets({ onglets, actif }: { onglets: Onglet[]; actif: number }) {
  const marges = useSafeAreaInsets();
  return (
    <View style={[styles.ongletsZone, { paddingBottom: Math.max(marges.bottom, 12) }]}>
      <View style={styles.onglets} accessibilityRole="tablist">
        {onglets.map((o, i) => {
          const choisi = i === actif;
          const icone = choisi || o.icone.endsWith('-outline') ? o.icone : `${o.icone}-outline`;
          return (
            <Pressable
              key={`${i}-${o.icone}`}
              onPress={o.onPress}
              style={({ pressed }) => [styles.onglet, choisi && styles.ongletChoisi, pressed && !choisi && { backgroundColor: Couleurs.violetClair }]}
              accessibilityRole="tab"
              accessibilityLabel={o.pastille ? `${o.libelle}, ${o.pastille} à faire` : o.libelle}
              accessibilityState={{ selected: choisi }}
            >
              <View>
                <Icone nom={icone} taille={22} couleur={choisi ? Couleurs.blanc : Couleurs.texteSecondaire} />
                {o.pastille ? (
                  <View style={styles.bulleOnglet}>
                    <Texte allowFontScaling={false} couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold, fontSize: 10, lineHeight: 13 }}>
                      {o.pastille > 9 ? '9+' : o.pastille}
                    </Texte>
                  </View>
                ) : null}
              </View>
              <Texte
                numberOfLines={1}
                allowFontScaling={false}
                couleur={choisi ? Couleurs.blanc : Couleurs.texteSecondaire}
                style={{ fontFamily: Polices.bold, fontSize: 11, lineHeight: 14 }}
              >
                {o.libelle}
              </Texte>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plein: { flex: 1 },
  bulleOnglet: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: Couleurs.temps,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Couleurs.blanc,
  },
  debordHaut: { position: 'absolute', left: 0, right: 0, top: -1000, height: 1000, backgroundColor: Couleurs.violetVif },
  defilement: { flexGrow: 1 },
  entete: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 56, gap: 18 },
  feuille: {
    flexGrow: 1,
    marginTop: -28,
    backgroundColor: Couleurs.blanc,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
    gap: 16,
  },
  profil: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: alpha(Couleurs.blanc, 0.22),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rond: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  carteVive: { backgroundColor: alpha(Couleurs.blanc, 0.14), borderRadius: 24, padding: 16, gap: 14 },
  barreTemps: { height: 56, borderRadius: 16, backgroundColor: alpha(Couleurs.blanc, 0.18), overflow: 'hidden', justifyContent: 'center' },
  remplissage: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: Couleurs.orange },
  contenuTemps: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  defi: { padding: 20, gap: 16 },
  ligneDefi: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bulleMascotte: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: alpha(Couleurs.blanc, 0.9),
    alignItems: 'center',
    justifyContent: 'center',
  },
  titreSection: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  compteur: { backgroundColor: Couleurs.carteGrise, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  ligneReglage: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44 },
  carreIcone: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Couleurs.blanc,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ongletsZone: { backgroundColor: Couleurs.blanc, paddingHorizontal: 12, paddingTop: 6 },
  onglets: {
    flexDirection: 'row',
    backgroundColor: Couleurs.blanc,
    borderRadius: 28,
    padding: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: Couleurs.bordure,
    shadowColor: '#3B2C86',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  onglet: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 56, borderRadius: 22, paddingHorizontal: 2 },
  ongletChoisi: { backgroundColor: Couleurs.violet },
});
