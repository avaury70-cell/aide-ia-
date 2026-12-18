/**
 * Liaison entre l'iPhone du parent et celui de l'enfant (étape 6), logique pure et testée.
 *
 * L'iPhone de l'enfant envoie régulièrement une photo de son état (temps du jour, tâches, journal…)
 * et reçoit les réglages et les commandes du parent (donner ou retirer du temps, valider une tâche…).
 * Le serveur (Supabase) ne fait que garder ces données pour la famille.
 */
import { Statistiques } from './badges';
import { EvenementJournal } from './journal';
import { BilanJour, arreterSession, bilanDuJour, gagner, retirer } from './minutes';
import { DernierePosition, PointTrajet } from './position';
import { Historique } from './protection';
import {
  Tache, ajouterTache, changerMinutesTache, refuserTache, supprimerTache, validerTache,
} from './taches';
import { TrancheAge } from './trancheAge';

/** Ce que l'iPhone de l'enfant partage avec ses parents. */
export type EtatPartage = {
  prenom: string;
  age: number;
  tranche: TrancheAge;
  nomMarmotte: string | null;
  bilan: BilanJour;
  historique: Historique;
  taches: Tache[];
  stats: Statistiques;
  /** Les 30 derniers événements. */
  journal: EvenementJournal[];
  /** Seulement si le parent a activé la position. */
  position: DernierePosition | null;
  /** Trajets des dernières 24 h, seulement si le parent a activé la position. */
  trajet?: PointTrajet[];
  /** Apps choisies en pause (réglage de l'iPhone de l'enfant). */
  pauseApps: boolean;
  /** Mode démo : Temps d'écran simulé (Expo Go). */
  demo: boolean;
  /** Heure de l'iPhone de l'enfant au moment de l'envoi. */
  envoyeLe: number;
};

/** Événements du journal partagés avec le parent : assez pour l'historique jour par jour sur une semaine (18/12/2026). */
export const TAILLE_JOURNAL_PARTAGE = 150;

/** Ce que le parent peut demander à distance. */
export type GenreCommande =
  | 'donner'
  | 'retirer'
  | 'arreter'
  | 'validerTache'
  | 'refuserTache'
  | 'ajouterTache'
  | 'supprimerTache'
  | 'minutesTache';

export type ValeurCommande = {
  minutes?: number;
  id?: string;
  titre?: string;
  emoji?: string;
};

export type Commande = { id: number; genre: GenreCommande; valeur: ValeurCommande };

const GENRES: string[] = ['donner', 'retirer', 'arreter', 'validerTache', 'refuserTache', 'ajouterTache', 'supprimerTache', 'minutesTache'];

export function estGenreCommande(g: string): boolean {
  return GENRES.indexOf(g) >= 0;
}

/** Ce que la commande change sur le temps et les tâches (pour l'aperçu immédiat chez le parent). */
export function appliquerCommande(
  etat: { bilan: BilanJour; taches: Tache[] },
  c: Commande,
  plafond: number,
  maintenant: number,
): { bilan: BilanJour; taches: Tache[] } {
  const bilan = bilanDuJour(etat.bilan, maintenant);
  const v = c.valeur;
  switch (c.genre) {
    case 'donner':
      return { ...etat, bilan: gagner(bilan, v.minutes ?? 0, plafond).bilan };
    case 'retirer':
      return { ...etat, bilan: retirer(bilan, v.minutes ?? 0, maintenant).bilan };
    case 'arreter':
      return { ...etat, bilan: arreterSession(bilan, maintenant) };
    case 'validerTache': {
      const r = validerTache(etat.taches, v.id ?? '');
      return { taches: r.taches, bilan: r.minutes > 0 ? gagner(bilan, r.minutes, plafond).bilan : bilan };
    }
    case 'refuserTache':
      return { ...etat, taches: refuserTache(etat.taches, v.id ?? '') };
    case 'ajouterTache':
      return { ...etat, taches: ajouterTache(etat.taches, v.titre ?? '', v.minutes ?? 5, v.emoji ?? '⭐', `perso-${c.id}`) };
    case 'supprimerTache':
      return { ...etat, taches: supprimerTache(etat.taches, v.id ?? '') };
    case 'minutesTache':
      return { ...etat, taches: changerMinutesTache(etat.taches, v.id ?? '', v.minutes ?? 5) };
  }
  return etat;
}

/** Garde les identifiants des commandes déjà faites (pour ne jamais en refaire une deux fois). */
export function noterCommandesFaites(faites: number[], ids: number[]): number[] {
  const tout = [...faites];
  for (const id of ids) if (tout.indexOf(id) < 0) tout.push(id);
  return tout.slice(-100);
}

/** Commandes reçues qui restent à faire, dans l'ordre où le parent les a envoyées. */
export function commandesAFaire(recues: Commande[], faites: number[]): Commande[] {
  return recues
    .filter((c) => faites.indexOf(c.id) < 0 && estGenreCommande(c.genre))
    .sort((a, b) => a.id - b.id);
}

/**
 * Réglages : chaque écriture sur le serveur augmente la version.
 * L'iPhone de l'enfant prend ceux du serveur s'ils sont plus récents que ceux qu'il connaît.
 */
export function doitPrendreReglages(versionServeur: number, versionConnue: number): boolean {
  return versionServeur > versionConnue;
}

/** Code de liaison : 6 chiffres. */
export function nettoyerCode(saisie: string): string {
  return saisie.replace(/[^0-9]/g, '').slice(0, 6);
}

export function estCodeLiaison(code: string): boolean {
  return /^[0-9]{6}$/.test(code);
}

/** « 482 913 » : plus facile à lire et à recopier. */
export function texteCode(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

/** « à l'instant », « il y a 3 min », « il y a 2 h », « il y a 3 jours ». */
export function texteVu(date: number | null, maintenant: number): string {
  if (date === null) return 'jamais';
  const min = Math.floor(Math.max(0, maintenant - date) / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.floor(h / 24);
  return `il y a ${j} jour${j > 1 ? 's' : ''}`;
}

/** L'iPhone de l'enfant est-il ouvert en ce moment (il envoie son état toutes les 15 s) ? */
export function estEnLigne(date: number | null, maintenant: number): boolean {
  return date !== null && maintenant - date < 60000;
}

/** Message d'erreur du serveur → phrase pour le parent. */
export function texteErreurServeur(message: string): string {
  if (message.indexOf('code_invalide') >= 0) return "Ce code n'existe pas ou a expiré (il dure 15 minutes). Demande-en un nouveau.";
  if (message.indexOf('trop_essais') >= 0) return 'Trop de codes faux. Réessaie dans une heure.';
  if (message.indexOf('pas_de_famille') >= 0) return "Cet iPhone n'est plus relié à la famille.";
  if (message.indexOf('pas_relie') >= 0) return "Cet iPhone n'est plus relié : le parent l'a retiré de la famille.";
  if (message.indexOf('anonymous') >= 0 || message.indexOf('Anonymous') >= 0)
    return 'Le serveur refuse les connexions anonymes : active « Allow anonymous sign-ins » dans Supabase.';
  if (message.indexOf('reseau') >= 0) return 'Pas de connexion internet. Réessaie dans un moment.';
  return "Le serveur n'a pas répondu comme prévu. Réessaie dans un moment.";
}
