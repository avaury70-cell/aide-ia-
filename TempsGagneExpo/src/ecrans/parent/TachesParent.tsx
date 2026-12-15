import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { EMOJIS_TACHE } from '../../core/taches';
import { texteDuree } from '../../core/texte';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { Bouton } from '../../ui/Bouton';
import { useConfirmation } from '../../ui/Confirmation';
import { TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Pastille, Validation } from '../../ui/Pastille';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices } from '../../ui/theme';
import { Reglette } from './Commandes';

const PAS_TACHE = 5;
const borner = (m: number) => Math.max(1, Math.min(60, m));
/** − / + par pas de 5 min (1 → 5 → 10…). */
const moinsTache = (m: number) => borner(m <= PAS_TACHE ? 1 : m - PAS_TACHE);
const plusTache = (m: number) => borner(m < PAS_TACHE ? PAS_TACHE : m + PAS_TACHE);

/** Onglet Tâches de l'espace parent : valider en personne, régler le temps, ajouter ou supprimer des tâches. */
export function TachesParent() {
  const etat = useEtat();
  const prog = useProgression();
  const [confirmation, demander] = useConfirmation();
  const [modifier, setModifier] = useState(false);
  const [titre, setTitre] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS_TACHE[0]);
  const [minutes, setMinutes] = useState(10);
  const prenom = etat.profil?.prenom ?? 'ton enfant';

  const ajouter = () => {
    if (!titre.trim()) return;
    prog.ajouterTache(titre, minutes, emoji);
    setTitre('');
  };

  return (
    <>
      <Texte variante="titre" accessibilityRole="header">
        Tâches de la maison
      </Texte>
      <Texte couleur={Couleurs.texteSecondaire}>
        Va vérifier en personne avec {prenom}, puis valide. Les minutes sont ajoutées tout de suite.
      </Texte>
      <Bouton
        titre={modifier ? 'Terminer les modifications' : 'Modifier les tâches et le temps'}
        variante={modifier ? 'principal' : 'secondaire'}
        onPress={() => setModifier(!modifier)}
      />

      {prog.taches.length === 0 ? (
        <CarteGrise>
          <Texte couleur={Couleurs.texteSecondaire}>Aucune tâche. Ajoute-en une ci-dessous.</Texte>
        </CarteGrise>
      ) : null}

      {prog.taches.map((t) => (
        <CarteGrise key={t.id}>
          <View style={styles.ligne}>
            <Texte allowFontScaling={false} style={{ fontSize: 30, lineHeight: 38 }}>
              {t.emoji}
            </Texte>
            <View style={{ flex: 1, gap: 4 }}>
              <Texte variante="corpsFort">{t.titre}</Texte>
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                + {texteDuree(t.minutes)}
              </Texte>
            </View>
          </View>
          {modifier ? (
            <>
              <Reglette
                petite
                valeur={texteDuree(t.minutes)}
                moins={() => prog.changerMinutesTache(t.id, moinsTache(t.minutes))}
                plus={() => prog.changerMinutesTache(t.id, plusTache(t.minutes))}
                libelle={`Temps gagné : ${t.titre}`}
              />
              <Bouton
                titre="Supprimer cette tâche"
                variante="secondaire"
                onPress={() =>
                  demander({ titre: `Supprimer « ${t.titre} » ?`, confirmer: 'Supprimer', onConfirmer: () => prog.supprimerTache(t.id) })
                }
              />
            </>
          ) : (
            <>
              {t.etat === 'aFaire' ? <Pastille texte="Pas encore faite" /> : null}
              {t.etat === 'validee' ? <Validation texte="Validée" /> : null}
              {t.etat === 'aValider' ? (
                <>
                  <Pastille texte="À vérifier" couleur={Couleurs.peche} />
                  <Bouton titre={`J'ai vérifié : valider (+ ${texteDuree(t.minutes)})`} onPress={() => prog.validerTache(t.id)} />
                  <Bouton titre="Pas encore fini" variante="secondaire" onPress={() => prog.refuserTache(t.id)} />
                </>
              ) : null}
            </>
          )}
        </CarteGrise>
      ))}

      <TitreSection titre="Ajouter une tâche" />
      <CarteGrise>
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
        <View style={styles.emojis}>
          {EMOJIS_TACHE.map((e) => (
            <Pressable
              key={e}
              onPress={() => setEmoji(e)}
              accessibilityRole="radio"
              accessibilityState={{ checked: e === emoji }}
              accessibilityLabel={`Image ${e}`}
              style={[styles.emoji, { borderColor: e === emoji ? Couleurs.violet : Couleurs.bordure, backgroundColor: e === emoji ? Couleurs.violetClair : Couleurs.blanc }]}
            >
              <Texte allowFontScaling={false} style={{ fontSize: 24, lineHeight: 30 }}>
                {e}
              </Texte>
            </Pressable>
          ))}
        </View>
        <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
          Temps gagné quand tu valides :
        </Texte>
        <Reglette petite valeur={texteDuree(minutes)} moins={() => setMinutes(moinsTache(minutes))} plus={() => setMinutes(plusTache(minutes))} libelle="Temps de la nouvelle tâche" />
        <Bouton titre="Ajouter la tâche" onPress={ajouter} desactive={!titre.trim()} />
      </CarteGrise>
      {confirmation}
    </>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14 },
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
