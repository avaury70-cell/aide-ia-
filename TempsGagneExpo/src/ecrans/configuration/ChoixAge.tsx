import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { texteDuree } from '../../core/texte';
import { INFO_TRANCHE, TRANCHES, TrancheAge } from '../../core/trancheAge';
import { Icone } from '../../ui/Elements';
import { MascotteVue } from '../../ui/Mascottes';
import { Texte } from '../../ui/Texte';
import { Couleurs, Polices, alpha, fondDeTranche } from '../../ui/theme';

/** Classe la plus courante à cet âge (« 7 ans » → « CE1 »). */
export function classeHabituelle(age: number, t: TrancheAge): string {
  const info = INFO_TRANCHE[t];
  return info.classes[Math.max(0, Math.min(info.classes.length - 1, age - info.ages[0]))];
}

function agesDe(t: TrancheAge): number[] {
  const [debut, fin] = INFO_TRANCHE[t].ages;
  return Array.from({ length: fin - debut + 1 }, (_, i) => debut + i);
}

/**
 * Menu déroulant de l'âge : un champ « 7 ans · CE1 ▾ » ; en le touchant, la liste s'ouvre juste en dessous,
 * rangée par tranche (avec sa mascotte et son interface). Toucher un âge le choisit et referme le menu.
 */
export function ChoixAge({ age, onChange }: { age: number | null; onChange: (age: number) => void }) {
  const [ouvert, setOuvert] = useState(age === null);
  const trancheChoisie = age === null ? null : TRANCHES.find((t) => age >= INFO_TRANCHE[t].ages[0] && age <= INFO_TRANCHE[t].ages[1]) ?? null;

  const basculer = (valeur: boolean) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOuvert(valeur);
  };

  const choisir = (a: number) => {
    Haptics.selectionAsync().catch(() => {});
    onChange(a);
    basculer(false);
  };

  return (
    <View style={styles.bloc}>
      <Pressable
        onPress={() => basculer(!ouvert)}
        accessibilityRole="button"
        accessibilityLabel={age === null ? "Choisir l'âge" : `Âge : ${age} ans`}
        accessibilityHint={ouvert ? 'Ferme la liste des âges' : 'Ouvre la liste des âges'}
        accessibilityState={{ expanded: ouvert }}
        style={({ pressed }) => [styles.champ, ouvert && styles.champOuvert, pressed && { backgroundColor: Couleurs.violetClair }]}
      >
        {trancheChoisie && age !== null ? (
          <>
            <MascotteVue mascotte="marmotte" tranche={trancheChoisie} taille={40} anime={false} decorative />
            <View style={{ flex: 1 }}>
              <Texte variante="corpsFort">{age} ans</Texte>
              <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                Souvent en {classeHabituelle(age, trancheChoisie)} · {INFO_TRANCHE[trancheChoisie].nomInterface}
              </Texte>
            </View>
          </>
        ) : (
          <Texte variante="corpsFort" couleur={Couleurs.texteSecondaire} style={{ flex: 1 }}>
            Choisir l'âge
          </Texte>
        )}
        <Icone nom={ouvert ? 'chevron-up' : 'chevron-down'} taille={24} couleur={Couleurs.violet} />
      </Pressable>

      {ouvert ? (
        <View style={styles.menu} accessibilityRole="menu">
          {TRANCHES.map((t) => {
            const info = INFO_TRANCHE[t];
            return (
              <View key={t} style={[styles.groupe, { backgroundColor: t === 'discussion' ? Couleurs.peche : fondDeTranche(t) }]}>
                <View style={styles.enteteGroupe} accessible accessibilityRole="header">
                  <MascotteVue mascotte="marmotte" tranche={t} taille={34} anime={false} decorative />
                  <View style={{ flex: 1 }}>
                    <Texte variante="legende" style={{ fontFamily: Polices.extraBold }}>
                      {info.ages[0]}–{info.ages[1]} ans · {info.nomInterface}
                    </Texte>
                    <Texte variante="legende" couleur={Couleurs.texteSecondaire}>
                      Jusqu'à {texteDuree(info.plafondParDefautMinutes)} d'écran par jour
                    </Texte>
                  </View>
                </View>
                <View style={styles.ages}>
                  {agesDe(t).map((a) => {
                    const choisi = a === age;
                    return (
                      <Pressable
                        key={a}
                        onPress={() => choisir(a)}
                        accessibilityRole="menuitem"
                        accessibilityLabel={`${a} ans, souvent en ${classeHabituelle(a, t)}`}
                        accessibilityState={{ selected: choisi }}
                        style={({ pressed }) => [
                          styles.age,
                          choisi && styles.ageChoisi,
                          pressed && !choisi && { backgroundColor: Couleurs.violetClair },
                        ]}
                      >
                        <Texte variante="corpsFort" couleur={choisi ? Couleurs.blanc : Couleurs.encre} centre>
                          {a} ans
                        </Texte>
                        <Texte variante="legende" couleur={choisi ? Couleurs.blanc : Couleurs.texteSecondaire} centre>
                          {classeHabituelle(a, t)}
                        </Texte>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: { gap: 8 },
  champ: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Couleurs.blanc,
    borderWidth: 2,
    borderColor: Couleurs.bordure,
  },
  champOuvert: { borderColor: Couleurs.violet },
  menu: {
    gap: 8,
    padding: 8,
    borderRadius: 24,
    backgroundColor: Couleurs.blanc,
    borderWidth: 1,
    borderColor: Couleurs.bordure,
    boxShadow: `0px 10px 24px ${alpha('#3B2C86', 0.12)}`,
  },
  groupe: { borderRadius: 18, padding: 10, gap: 8 },
  enteteGroupe: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ages: { flexDirection: 'row', gap: 8 },
  age: {
    flex: 1,
    minHeight: 56,
    borderRadius: 14,
    backgroundColor: Couleurs.blanc,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  ageChoisi: { backgroundColor: Couleurs.violet },
});
