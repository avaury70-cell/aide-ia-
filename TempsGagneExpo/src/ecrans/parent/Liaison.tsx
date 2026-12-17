import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { estCodeLiaison, nettoyerCode, texteCode, texteVu } from '../../core/synchro';
import { useProgression } from '../../etat/Progression';
import { useSynchroEnfant } from '../../etat/synchro/SynchroEnfant';
import { Bouton } from '../../ui/Bouton';
import { useConfirmation } from '../../ui/Confirmation';
import { LigneReglage, TitreSection } from '../../ui/PageVive';
import { CarteGrise } from '../../ui/Pate';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices } from '../../ui/theme';

/** Saisie d'un code de liaison à 6 chiffres (au toucher, clavier numérique). */
export function ChampCode({ titreBouton, onValider }: { titreBouton: string; onValider: (code: string) => Promise<string | null> }) {
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const valider = async () => {
    if (!estCodeLiaison(code) || envoi) return;
    setEnvoi(true);
    const e = await onValider(code);
    setEnvoi(false);
    setErreur(e);
    if (!e) setCode('');
  };
  return (
    <View style={{ gap: 10 }}>
      <TextInput
        value={texteCode(code)}
        onChangeText={(t) => setCode(nettoyerCode(t))}
        placeholder="123 456"
        placeholderTextColor={Couleurs.texteSecondaire}
        keyboardType="number-pad"
        maxLength={7}
        returnKeyType="done"
        onSubmitEditing={valider}
        accessibilityLabel="Code à 6 chiffres"
        style={styles.champ}
      />
      {erreur ? (
        <Texte variante="corpsFort" couleur={Couleurs.temps}>
          {erreur}
        </Texte>
      ) : null}
      <Bouton titre={titreBouton} desactive={!estCodeLiaison(code)} chargement={envoi} onPress={valider} />
    </View>
  );
}

/** Le code à recopier sur l'autre iPhone, en grand. */
export function CodeAffiche({ code }: { code: string }) {
  return (
    <View style={styles.code} accessible accessibilityLabel={`Code : ${code.split('').join(' ')}. Valable 15 minutes.`}>
      <Texte variante="grandChiffre" centre couleur={Couleurs.violet} allowFontScaling={false}>
        {texteCode(code)}
      </Texte>
      <Texte variante="legende" centre couleur={Couleurs.texteSecondaire}>
        Valable 15 minutes, une seule fois.
      </Texte>
    </View>
  );
}

/** Sur l'iPhone de l'enfant (espace parent › Réglages) : relier cet iPhone à celui du parent. */
export function LiaisonSurIPhoneEnfant({ sansTitre }: { sansTitre?: boolean }) {
  const synchro = useSynchroEnfant();
  const prog = useProgression();
  const [confirmation, demander] = useConfirmation();
  const prenom = prog.enfant?.prenom ?? 'ton enfant';

  return (
    <>
      {sansTitre ? null : <TitreSection titre="Liaison avec ton iPhone" />}
      <CarteGrise>
        {!synchro.configuree ? (
          <LigneReglage
            icone="link"
            titre="Pas encore disponible"
            texte="Le serveur de la famille n'est pas encore configuré dans cette version de l'app."
          />
        ) : synchro.liaison ? (
          <>
            <LigneReglage
              icone="link"
              titre="Relié à l'iPhone du parent"
              texte={`Dernier échange ${texteVu(synchro.derniereSynchro, prog.maintenant)}. Tu peux tout suivre et tout régler depuis ton iPhone.`}
            />
            {synchro.erreur ? (
              <Texte variante="legende" couleur={Couleurs.temps}>
                {synchro.erreur}
              </Texte>
            ) : null}
            <LigneReglage
              icone="unlink"
              titre="Délier cet iPhone"
              texte="Ton iPhone ne verra plus celui-ci."
              onPress={() =>
                demander({
                  titre: 'Délier cet iPhone ?',
                  texte: `Ton iPhone ne pourra plus suivre ni régler celui de ${prenom}. Le temps, les tâches et les réglages restent ici.`,
                  confirmer: 'Délier',
                  onConfirmer: () => synchro.delier(),
                })
              }
            />
          </>
        ) : (
          <>
            <Texte variante="corpsFort">Suivre et régler {prenom} depuis ton iPhone</Texte>
            <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
              Sur ton iPhone : Temps Gagné › « Je suis le parent » › onglet « Ajouter » › « Obtenir un code ». Tape ce code ici.
            </Texte>
            <ChampCode titreBouton="Relier à mon iPhone" onValider={synchro.relier} />
          </>
        )}
      </CarteGrise>
      {confirmation}
    </>
  );
}

const styles = StyleSheet.create({
  champ: {
    minHeight: 64,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Couleurs.bordure,
    backgroundColor: Couleurs.blanc,
    fontFamily: Polices.extraBold,
    fontSize: 30,
    letterSpacing: 4,
    textAlign: 'center',
    color: Couleurs.encre,
  },
  code: { backgroundColor: Couleurs.blanc, borderRadius: 20, paddingVertical: 14, gap: 2 },
});
