import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Exercice, melanger } from '../../core/exercices';
import { Bouton } from '../../ui/Bouton';
import { lireMot } from '../../ui/dictee/lireMot';
import { Icone } from '../../ui/Elements';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices } from '../../ui/theme';
import { CaseReponse, EtatCase, estImage } from './Reponses';

type PropsVue = {
  exercice: Exercice;
  /** 3–5 ans : on peut réessayer sans fin, aucune erreur n'est punie. */
  bienveillant: boolean;
  /** Appelé une seule fois, quand l'exercice est fini. `juste` : réussi du premier coup. */
  surFin: (juste: boolean) => void;
};

function vibrer(juste: boolean) {
  Haptics.notificationAsync(juste ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
}

/** Grande illustration (emoji), éventuellement en ombre (jeu des ombres). */
export function Illustration({ texte, ombre }: { texte: string; ombre?: boolean }) {
  return (
    <View style={styles.illustration} accessible accessibilityLabel={ombre ? 'Une ombre mystère' : texte}>
      <Texte
        centre
        allowFontScaling={false}
        style={[
          { fontSize: texte.length > 6 ? 40 : 72, lineHeight: texte.length > 6 ? 52 : 88 },
          ombre ? { color: 'transparent', textShadowColor: Couleurs.encre, textShadowRadius: 1, textShadowOffset: { width: 0, height: 0 } } : null,
        ]}
      >
        {texte}
      </Texte>
    </View>
  );
}

/** Réponse à choisir (et dictée : on écoute d'abord le mot). */
export function VueChoix({ exercice, bienveillant, surFin }: PropsVue) {
  const choix = exercice.choix ?? [];
  const bonne = exercice.bonneReponse ?? 0;
  const [essais, setEssais] = useState<number[]>([]);
  const [fini, setFini] = useState(false);
  const [restant, setRestant] = useState(exercice.chrono ?? 0);
  const images = choix.every(estImage);

  // Quiz chrono : le temps file ; à zéro, la bonne réponse s'affiche.
  useEffect(() => {
    if (!exercice.chrono || fini) return;
    if (restant <= 0) {
      setFini(true);
      vibrer(false);
      return;
    }
    const id = setTimeout(() => setRestant((r) => r - 1), 1000);
    return () => clearTimeout(id);
  }, [exercice.chrono, restant, fini]);

  const toucher = (i: number) => {
    if (fini || essais.includes(i)) return;
    const juste = i === bonne;
    vibrer(juste);
    setEssais((e) => [...e, i]);
    if (juste || !bienveillant) setFini(true);
  };

  const etat = (i: number): EtatCase => {
    if (i === bonne && (fini || essais.includes(i))) return 'juste';
    if (essais.includes(i)) return 'faux';
    if (fini) return 'grise';
    return 'neutre';
  };

  const reussi = essais.length === 1 && essais[0] === bonne;

  return (
    <View style={styles.vue}>
      {exercice.type === 'dictee' && exercice.mot ? (
        <Bouton
          titre="Écouter le mot"
          variante="secondaire"
          icone={<Icone nom="volume-high" taille={24} />}
          onPress={() => lireMot(exercice.mot ?? '')}
          indice="L'app lit le mot à voix haute"
        />
      ) : null}
      {exercice.illustration ? <Illustration texte={exercice.illustration} ombre={exercice.ombre} /> : null}
      {exercice.chrono && !fini ? (
        <View style={styles.chrono} accessible accessibilityLabel={`Encore ${restant} secondes`}>
          <Icone nom="timer-outline" taille={20} couleur={Couleurs.orange} />
          <View style={styles.pisteChrono}>
            <View style={[styles.barreChrono, { width: `${(restant / exercice.chrono) * 100}%` }]} />
          </View>
          <Texte variante="corpsFort" couleur={Couleurs.temps}>{restant} s</Texte>
        </View>
      ) : null}
      <View style={images ? styles.grille : styles.liste}>
        {choix.map((c, i) => (
          <CaseReponse key={`${c}-${i}`} texte={c} etat={etat(i)} onPress={() => toucher(i)} desactive={fini} />
        ))}
      </View>
      {!fini && essais.length > 0 && bienveillant ? (
        <Texte centre variante="corpsFort" couleur={Couleurs.texteSecondaire}>Presque ! Essaie encore 😊</Texte>
      ) : null}
      {fini ? <FinExercice juste={reussi || bienveillant} explication={exercice.explication} surSuite={() => surFin(reussi)} /> : null}
    </View>
  );
}

/** Retrouver les paires (memory). Les 3–5 ans voient les images ; les plus grands les retournent. */
export function VuePaires({ exercice, bienveillant, surFin }: PropsVue) {
  const cartes = useMemo(
    () => melanger((exercice.paires ?? []).flatMap((p, i) => [{ cle: `${i}a`, paire: i, texte: p[0] }, { cle: `${i}b`, paire: i, texte: p[1] }])),
    [exercice],
  );
  const [trouvees, setTrouvees] = useState<number[]>([]);
  const [ouvertes, setOuvertes] = useState<string[]>([]);
  const [erreurs, setErreurs] = useState(0);
  const total = exercice.paires?.length ?? 0;
  const fini = trouvees.length === total;
  const cache = !bienveillant;

  const toucher = (cle: string, paire: number) => {
    if (fini || trouvees.includes(paire) || ouvertes.includes(cle) || ouvertes.length === 2) return;
    const nouvelles = [...ouvertes, cle];
    setOuvertes(nouvelles);
    if (nouvelles.length < 2) return;
    const [a, b] = nouvelles.map((k) => cartes.find((c) => c.cle === k));
    if (a && b && a.paire === b.paire) {
      vibrer(true);
      setTrouvees((t) => [...t, a.paire]);
      setOuvertes([]);
    } else {
      vibrer(false);
      setErreurs((e) => e + 1);
      setTimeout(() => setOuvertes([]), cache ? 900 : 500);
    }
  };

  return (
    <View style={styles.vue}>
      <View style={styles.grille}>
        {cartes.map((c) => {
          const trouvee = trouvees.includes(c.paire);
          const ouverte = ouvertes.includes(c.cle);
          const visible = !cache || trouvee || ouverte;
          return (
            <CaseReponse
              key={c.cle}
              texte={visible ? c.texte : '❔'}
              libelle={visible ? c.texte : 'Carte retournée'}
              etat={trouvee ? 'juste' : ouverte ? 'faux' : 'neutre'}
              onPress={() => toucher(c.cle, c.paire)}
              desactive={trouvee || fini}
            />
          );
        })}
      </View>
      <Texte centre variante="legende" couleur={Couleurs.texteSecondaire}>
        {trouvees.length} paire{trouvees.length > 1 ? 's' : ''} sur {total}
      </Texte>
      {fini ? <FinExercice juste surSuite={() => surFin(bienveillant || erreurs <= total)} /> : null}
    </View>
  );
}

/** Remettre dans l'ordre : on touche les éléments l'un après l'autre. */
export function VueOrdre({ exercice, bienveillant, surFin }: PropsVue) {
  const elements = exercice.elements ?? [];
  const melange = useMemo(() => {
    let m = melanger(elements.map((texte, rang) => ({ texte, rang })));
    // Jamais déjà dans le bon ordre.
    if (m.every((e, i) => e.rang === i)) m = [...m.slice(1), m[0]];
    return m;
  }, [exercice]);
  const [places, setPlaces] = useState<number[]>([]);
  const [erreur, setErreur] = useState<number | null>(null);
  const [erreurs, setErreurs] = useState(0);
  const fini = places.length === elements.length;

  const toucher = (rang: number) => {
    if (fini || places.includes(rang)) return;
    if (rang === places.length) {
      vibrer(true);
      setPlaces((p) => [...p, rang]);
      setErreur(null);
    } else {
      vibrer(false);
      setErreur(rang);
      setErreurs((e) => e + 1);
    }
  };

  return (
    <View style={styles.vue}>
      <View style={styles.rangee} accessible accessibilityLabel={`Rangés : ${places.map((r) => elements[r]).join(', ') || 'rien encore'}`}>
        {elements.map((_, i) => (
          <View key={i} style={styles.place}>
            <Texte centre allowFontScaling={false} style={{ fontSize: 34, lineHeight: 42 }}>
              {i < places.length ? elements[places[i]] : ''}
            </Texte>
            <Texte variante="legende" couleur={Couleurs.texteSecondaire} centre style={{ fontFamily: Polices.bold }}>
              {i + 1}
            </Texte>
          </View>
        ))}
      </View>
      <View style={styles.grille}>
        {melange.map((e) => (
          <CaseReponse
            key={e.rang}
            texte={e.texte}
            etat={places.includes(e.rang) ? 'grise' : erreur === e.rang ? 'faux' : 'neutre'}
            onPress={() => toucher(e.rang)}
            desactive={places.includes(e.rang) || fini}
          />
        ))}
      </View>
      {erreur !== null && !fini ? (
        <Texte centre variante="corpsFort" couleur={Couleurs.texteSecondaire}>Pas encore celui-là. Que se passe-t-il avant ?</Texte>
      ) : null}
      {fini ? <FinExercice juste surSuite={() => surFin(bienveillant || erreurs === 0)} /> : null}
    </View>
  );
}

function FinExercice({ juste, explication, surSuite }: { juste: boolean; explication?: string; surSuite: () => void }) {
  return (
    <View style={[styles.fin, { backgroundColor: juste ? Couleurs.menthe : Couleurs.peche }]} accessibilityRole="alert">
      <Texte variante="sousTitre" couleur={juste ? Couleurs.succes : Couleurs.encre}>
        {juste ? 'Bravo !' : 'Voici la bonne réponse'}
      </Texte>
      {explication ? <Texte>{explication}</Texte> : null}
      <Bouton titre="Suivant" onPress={surSuite} />
    </View>
  );
}

const styles = StyleSheet.create({
  vue: { gap: 16 },
  illustration: { alignItems: 'center', justifyContent: 'center', minHeight: 110, backgroundColor: Couleurs.carteGrise, borderRadius: 28, padding: 12 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  liste: { gap: 12 },
  chrono: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pisteChrono: { flex: 1, height: 10, borderRadius: 5, backgroundColor: Couleurs.carteGrise, overflow: 'hidden' },
  barreChrono: { height: '100%', borderRadius: 5, backgroundColor: Couleurs.orange },
  rangee: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  place: { width: 64, minHeight: 78, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: Couleurs.bordure, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  fin: { borderRadius: 24, padding: 18, gap: 10 },
});
