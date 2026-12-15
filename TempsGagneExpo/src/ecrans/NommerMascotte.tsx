import { useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { LONGUEUR_MAX_NOM, MESSAGE_ERREUR_NOM, NomMarmotte, choisirIdee, ideesNoms, proposerNom } from '../core/nomMarmotte';
import { longueur } from '../core/texte';
import { INFO_TRANCHE, nomLibreAutorise } from '../core/trancheAge';
import { useEtat } from '../etat/EtatApp';
import { Bouton } from '../ui/Bouton';
import { VerificationCode } from '../ui/ClavierCode';
import { EnTete } from '../ui/Elements';
import { Fond } from '../ui/Fond';
import { MascotteVue } from '../ui/Mascottes';
import { Pate } from '../ui/Pate';
import { Texte } from '../ui/Texte';
import { Couleurs, Formes, Polices } from '../ui/theme';

/**
 * « Donne un nom à ta mascotte » : l'enfant baptise sa marmotte.
 * - 3–5 ans : 4 idées en grandes images, sans clavier.
 * - à partir de 6 ans : 4 idées ou un nom tapé (12 lettres max), validé par le parent avec son code.
 */
export function NommerMascotte({ surTermine }: { surTermine: () => void }) {
  const etat = useEtat();
  const tranche = etat.profil?.tranche ?? 'ile';
  const idees = ideesNoms(tranche);
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [aValider, setAValider] = useState<NomMarmotte | null>(null);
  const apercu = saisie.trim() || INFO_TRANCHE[tranche].nomMarmotteParDefaut;

  const choisir = (idee: string) => {
    const nom = choisirIdee(idee, tranche);
    if (!nom) return;
    etat.enregistrerNomMarmotte(nom);
    surTermine();
  };

  const proposer = () => {
    const r = proposerNom(saisie);
    if (!r.ok) {
      setErreur(MESSAGE_ERREUR_NOM[r.erreur]);
      return;
    }
    setErreur(null);
    setAValider(r.valeur);
  };

  return (
    <>
      <View style={styles.entete}>
        <MascotteVue mascotte="marmotte" nomMarmotte={apercu} taille={150} />
        <Texte variante="titre" centre accessibilityRole="header">
          Donne un nom à ta mascotte
        </Texte>
        {nomLibreAutorise(tranche) ? (
          <Texte centre couleur={Couleurs.texteSecondaire}>
            Choisis une idée ou invente son nom !
          </Texte>
        ) : null}
      </View>

      {nomLibreAutorise(tranche) ? (
        <>
          <View style={styles.grille}>
            {idees.map((idee) => (
              <Bouton key={idee} titre={idee} variante="secondaire" onPress={() => choisir(idee)} style={styles.case} />
            ))}
          </View>
          <View style={{ gap: 8 }}>
            <Pate rayon={Formes.rayonPetit} enfonce styleInterieur={styles.ligneChamp}>
              <TextInput
                value={saisie}
                onChangeText={(t) => setSaisie(Array.from(t).slice(0, LONGUEUR_MAX_NOM).join(''))}
                placeholder="Ou tape un nom"
                placeholderTextColor={Couleurs.texteSecondaire}
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={proposer}
                accessibilityLabel="Nom de ta mascotte"
                style={styles.champ}
              />
              <Texte variante="legende" couleur={Couleurs.texteSecondaire} accessibilityLabel={`${longueur(saisie)} lettres sur ${LONGUEUR_MAX_NOM}`}>
                {longueur(saisie)}/{LONGUEUR_MAX_NOM}
              </Texte>
            </Pate>
            {erreur ? (
              <Texte variante="corpsFort" couleur={Couleurs.violetPresse}>
                {erreur}
              </Texte>
            ) : null}
          </View>
          <Bouton titre="C'est son nom !" onPress={proposer} desactive={!saisie.trim()} />
        </>
      ) : (
        <View style={styles.grille}>
          {idees.map((idee) => (
            <Pressable key={idee} onPress={() => choisir(idee)} accessibilityRole="button" accessibilityLabel={idee} accessibilityHint="Choisir ce nom" style={styles.case}>
              {({ pressed }) => (
                <Pate enfonce={pressed} styleInterieur={styles.carteImage}>
                  <MascotteVue mascotte="marmotte" nomMarmotte={idee} taille={80} anime={false} decorative />
                  <Texte variante="sousTitre">{idee}</Texte>
                </Pate>
              )}
            </Pressable>
          ))}
        </View>
      )}

      <Modal visible={!!aValider} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAValider(null)}>
        {aValider ? (
          <ValidationParent
            nom={aValider}
            surDecision={(accepte) => {
              const nom = aValider;
              setAValider(null);
              if (accepte) {
                etat.enregistrerNomMarmotte({ valeur: nom.valeur, etat: 'valide' });
                surTermine();
              } else {
                setSaisie('');
                setErreur('Choisis un autre nom !');
              }
            }}
          />
        ) : null}
      </Modal>
    </>
  );
}

/** Le parent valide le nom tapé par l'enfant, avec son code. */
function ValidationParent({ nom, surDecision }: { nom: NomMarmotte; surDecision: (accepte: boolean) => void }) {
  const [code, setCode] = useState(false);
  return (
    <Fond>
      {code ? (
        <VerificationCode message={`Pour valider le nom « ${nom.valeur} ».`} surSucces={() => surDecision(true)} />
      ) : (
        <>
          <EnTete mascotte="marmotte" nomMarmotte={nom.valeur} titre={`« ${nom.valeur} »`} texte="Montre ce nom à ton parent : il doit le valider." />
          <Bouton titre="Valider ce nom (parent)" onPress={() => setCode(true)} />
          <Bouton titre="Choisir un autre nom" variante="secondaire" onPress={() => surDecision(false)} />
        </>
      )}
    </Fond>
  );
}

const styles = StyleSheet.create({
  entete: { alignItems: 'center', gap: 10 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  case: { width: '47%' },
  carteImage: { alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 140, padding: 12 },
  ligneChamp: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, minHeight: 56, gap: 8 },
  champ: { flex: 1, minWidth: 0, fontFamily: Polices.semiBold, fontSize: 20, color: Couleurs.encre, minHeight: 56 },
});
