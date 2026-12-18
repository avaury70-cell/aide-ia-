import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { EMOJIS_TACHE } from '../../core/taches';
import { texteDuree } from '../../core/texte';
import { useProgression } from '../../etat/Progression';
import { Bouton } from '../../ui/Bouton';
import { useConfirmation } from '../../ui/Confirmation';
import { TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { BarreProgression, Pastille } from '../../ui/Pastille';
import { Apparait, Flotte, Pulse } from '../../ui/Anime';
import { Icone } from '../../ui/Elements';
import { MascotteVue } from '../../ui/Mascottes';
import { Feuille, Rebond } from '../../ui/Tuiles';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices } from '../../ui/theme';
import { Reglette } from './Commandes';

const PAS_TACHE = 5;
const borner = (m: number) => Math.max(1, Math.min(60, m));
/** − / + par pas de 5 min (1 → 5 → 10…). */
const moinsTache = (m: number) => borner(m <= PAS_TACHE ? 1 : m - PAS_TACHE);
const plusTache = (m: number) => borner(m < PAS_TACHE ? PAS_TACHE : m + PAS_TACHE);

/**
 * Onglet Tâches de l'espace parent : valider en personne, régler le temps, ajouter ou supprimer des tâches.
 * Refait le 17/12/2026 : les tâches à vérifier en premier, en grand ; l'ajout dans un panneau.
 */
export function TachesParent() {
  const prog = useProgression();
  const [confirmation, demander] = useConfirmation();
  const [modifier, setModifier] = useState(false);
  const [ajout, setAjout] = useState(false);
  const [titre, setTitre] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS_TACHE[0]);
  const [minutes, setMinutes] = useState(10);
  const prenom = prog.enfant?.prenom ?? 'ton enfant';
  const aVerifier = prog.taches.filter((t) => t.etat === 'aValider');
  const validees = prog.taches.filter((t) => t.etat === 'validee').length;

  const ajouter = () => {
    if (!titre.trim()) return;
    prog.ajouterTache(titre, minutes, emoji);
    setTitre('');
    setAjout(false);
  };

  return (
    <>
      <LinearGradient colors={['#FF9F5A', '#C2521A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" style={styles.rond} />
        <View style={styles.ligne}>
          <Flotte amplitude={5}>
            <View style={styles.bulleMascotte}>
              <MascotteVue mascotte="tic" taille={54} anime={false} decorative />
            </View>
          </Flotte>
          <View style={{ flex: 1, gap: 2 }}>
            <Texte variante="sousTitre" couleur={Couleurs.blanc} style={{ fontFamily: Polices.extraBold }} accessibilityRole="header">
              Tâches de la maison
            </Texte>
            <Texte variante="legende" couleur={Couleurs.blanc}>
              {aVerifier.length > 0
                ? `${aVerifier.length} à vérifier avec ${prenom}`
                : `Rien à vérifier pour l'instant`}
            </Texte>
          </View>
        </View>
        <BarreProgression
          valeur={prog.taches.length > 0 ? validees / prog.taches.length : 0}
          couleur={Couleurs.blanc}
          libelle={`${validees} tâches validées sur ${prog.taches.length}`}
        />
        <Texte variante="legende" couleur={Couleurs.blanc}>
          {validees} sur {prog.taches.length} validée{validees > 1 ? 's' : ''} · va vérifier en personne, puis valide : les minutes sont ajoutées tout de suite.
        </Texte>
      </LinearGradient>

      {aVerifier.length > 0 ? <TitreSection titre="À vérifier" compteur={String(aVerifier.length)} /> : null}
      {aVerifier.map((t) => (
        <Apparait key={t.id}>
          <View style={styles.carteVerifier}>
            <View style={styles.ligne}>
              <Pulse echelle={1.1} duree={900}>
                <View style={styles.bulleEmoji}>
                  <Texte allowFontScaling={false} style={{ fontSize: 30, lineHeight: 38 }}>{t.emoji}</Texte>
                </View>
              </Pulse>
              <View style={{ flex: 1, gap: 2 }}>
                <Texte variante="corpsFort">{t.titre}</Texte>
                <Texte variante="legende" couleur={Couleurs.temps} style={{ fontFamily: Polices.bold }}>
                  {prenom} dit avoir fini · + {texteDuree(t.minutes)}
                </Texte>
              </View>
            </View>
            <Bouton titre={`J'ai vérifié : valider (+ ${texteDuree(t.minutes)})`} variante="orange" onPress={() => prog.validerTache(t.id)} />
            <Bouton titre="Pas encore fini" variante="secondaire" onPress={() => prog.refuserTache(t.id)} />
          </View>
        </Apparait>
      ))}

      <TitreSection titre="Toutes les tâches" compteur={String(prog.taches.length)} />
      <CarteGrise>
        {prog.taches.length === 0 ? <Texte couleur={Couleurs.texteSecondaire}>Aucune tâche. Ajoutes-en une ci-dessous.</Texte> : null}
        {prog.taches.map((t, i) => (
          <View key={t.id} style={[{ gap: 10 }, i > 0 ? styles.separe : null]}>
            <View style={styles.ligne}>
              <View style={[styles.bulleEmoji, { width: 46, height: 46, borderRadius: 16 }]}>
                <Texte allowFontScaling={false} style={{ fontSize: 24, lineHeight: 30 }}>{t.emoji}</Texte>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Texte variante="corpsFort">{t.titre}</Texte>
                <Texte variante="legende" couleur={Couleurs.texteSecondaire}>+ {texteDuree(t.minutes)}</Texte>
              </View>
              {modifier ? (
                <Rebond
                  onPress={() => demander({ titre: `Supprimer « ${t.titre} » ?`, confirmer: 'Supprimer', onConfirmer: () => prog.supprimerTache(t.id) })}
                  libelle={`Supprimer la tâche ${t.titre}`}
                >
                  <View style={styles.poubelle}>
                    <Icone nom="trash" taille={20} couleur={Couleurs.temps} />
                  </View>
                </Rebond>
              ) : t.etat === 'validee' ? (
                <Pastille texte="✓ Validée" couleur={Couleurs.menthe} couleurTexte={Couleurs.succes} />
              ) : t.etat === 'aValider' ? (
                <Pastille texte="À vérifier" couleur={Couleurs.peche} />
              ) : (
                <Pastille texte="À faire" />
              )}
            </View>
            {modifier && prog.reglages.tempsAGagner ? (
              <Reglette
                petite
                valeur={texteDuree(t.minutes)}
                moins={() => prog.changerMinutesTache(t.id, moinsTache(t.minutes))}
                plus={() => prog.changerMinutesTache(t.id, plusTache(t.minutes))}
                libelle={`Temps gagné : ${t.titre}`}
              />
            ) : null}
          </View>
        ))}
      </CarteGrise>

      <View style={styles.boutons}>
        <Rebond onPress={() => setAjout(true)} libelle="Ajouter une tâche" style={{ flex: 1 }}>
          <View style={styles.ajouter}>
            <Icone nom="add-circle" taille={26} couleur={Couleurs.violet} />
            <Texte variante="corpsFort" couleur={Couleurs.violet}>Ajouter</Texte>
          </View>
        </Rebond>
        <Rebond onPress={() => setModifier(!modifier)} libelle={modifier ? 'Terminer les modifications' : 'Modifier les tâches et le temps'} style={{ flex: 1 }}>
          <View style={[styles.ajouter, modifier ? { backgroundColor: Couleurs.violet, borderColor: Couleurs.violet } : null]}>
            <Icone nom={modifier ? 'checkmark' : 'create'} taille={24} couleur={modifier ? Couleurs.blanc : Couleurs.violet} />
            <Texte variante="corpsFort" couleur={modifier ? Couleurs.blanc : Couleurs.violet}>{modifier ? 'Terminé' : 'Modifier'}</Texte>
          </View>
        </Rebond>
      </View>

      <Feuille visible={ajout} icone="add-circle" titre="Nouvelle tâche" sousTitre={`Pour ${prenom}`} fermer={() => setAjout(false)}>
        <CarteGrise>
          <Texte variante="corpsFort">Nom de la tâche</Texte>
          <TextInput
            value={titre}
            onChangeText={setTitre}
            placeholder="Ex. : Plier mon linge"
            placeholderTextColor={Couleurs.texteSecondaire}
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={ajouter}
            accessibilityLabel="Nom de la nouvelle tâche"
            style={styles.champ}
          />
          <Texte variante="corpsFort">Image</Texte>
          <View style={styles.emojis}>
            {EMOJIS_TACHE.map((e) => (
              <Pressable
                key={e}
                onPress={() => setEmoji(e)}
                accessibilityRole="radio"
                accessibilityState={{ checked: e === emoji }}
                accessibilityLabel={`Image ${e}`}
                style={[styles.emoji, { borderColor: e === emoji ? Couleurs.violet : Couleurs.bordure, backgroundColor: e === emoji ? Couleurs.violetClair : Couleurs.blanc, transform: [{ scale: e === emoji ? 1.08 : 1 }] }]}
              >
                <Texte allowFontScaling={false} style={{ fontSize: 24, lineHeight: 30 }}>
                  {e}
                </Texte>
              </Pressable>
            ))}
          </View>
          {prog.reglages.tempsAGagner ? (
            <>
              <Texte variante="corpsFort">Temps en plus quand tu valides</Texte>
              <Reglette petite valeur={texteDuree(minutes)} moins={() => setMinutes(moinsTache(minutes))} plus={() => setMinutes(plusTache(minutes))} libelle="Temps en plus de la nouvelle tâche" />
            </>
          ) : null}
        </CarteGrise>
        <Bouton titre="Ajouter la tâche" onPress={ajouter} desactive={!titre.trim()} />
      </Feuille>
      {confirmation}
    </>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  hero: { borderRadius: 28, padding: 16, gap: 12, overflow: 'hidden' },
  rond: { position: 'absolute', width: 150, height: 150, borderRadius: 75, right: -40, top: -60, backgroundColor: 'rgba(255,255,255,0.12)' },
  bulleMascotte: { width: 66, height: 66, borderRadius: 33, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  carteVerifier: { backgroundColor: Couleurs.peche, borderRadius: 24, padding: 16, gap: 10, borderWidth: 2, borderColor: '#FFC7A6' },
  bulleEmoji: { width: 58, height: 58, borderRadius: 20, backgroundColor: Couleurs.blanc, alignItems: 'center', justifyContent: 'center' },
  separe: { borderTopWidth: 1, borderTopColor: Couleurs.bordure, paddingTop: 12 },
  poubelle: { width: 44, height: 44, borderRadius: 22, backgroundColor: Couleurs.peche, alignItems: 'center', justifyContent: 'center' },
  boutons: { flexDirection: 'row', gap: 10 },
  ajouter: { minHeight: 60, borderRadius: 22, borderWidth: 2, borderStyle: 'dashed', borderColor: Couleurs.violet, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Couleurs.violetClair },
  champ: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Couleurs.bordure,
    backgroundColor: Couleurs.blanc,
    paddingHorizontal: 14,
    fontFamily: Polices.semiBold,
    fontSize: 17,
    color: Couleurs.encre,
  },
  emojis: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emoji: { width: 48, height: 48, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
