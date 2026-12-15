import { router } from 'expo-router';
import { texteDuree } from '../../core/texte';
import { nomMarmotteDuProfil } from '../../core/profil';
import { resteMinutes } from '../../core/minutes';
import { useEtat } from '../../etat/EtatApp';
import { useProgression } from '../../etat/Progression';
import { BoutonRond, EnteteProfil } from '../../ui/PageVive';

/** En-tête commun aux onglets de l'enfant : avatar, prénom, temps restant, cadenas de l'espace parent. */
export function EnteteEnfant() {
  const etat = useEtat();
  const prog = useProgression();
  const nom = etat.profil ? nomMarmotteDuProfil(etat.profil) : 'Nino';
  const reste = resteMinutes(prog.bilan, prog.maintenant);
  return (
    <EnteteProfil
      mascotte="marmotte"
      nomMarmotte={nom}
      titre={etat.profil?.prenom ?? ''}
      sousTitre={prog.nuit ? 'Mode nuit : à demain !' : reste > 0 ? `Il te reste ${texteDuree(reste)}` : `Avec ${nom}`}
      droite={<BoutonRond icone="lock-closed" libelle="Espace parent" onPress={() => router.push('/espace-parent')} />}
    />
  );
}

/** Minutes qu'une partie peut rapporter au plus (5 exercices). */
export function minutesMaxPartie(minutesParExercice: number[]): number {
  if (minutesParExercice.length === 0) return 0;
  const tries = [...minutesParExercice].sort((a, b) => b - a);
  return tries.slice(0, 5).reduce((s, m) => s + m, 0);
}
