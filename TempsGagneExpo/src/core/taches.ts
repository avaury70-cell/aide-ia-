import { TrancheAge } from './trancheAge';

/**
 * Tâches de la maison (Tic). L'enfant coche et appuie sur « J'ai fini » ; le parent vérifie EN PERSONNE
 * puis valide dans l'espace parent (code parent). Aucune photo, jamais.
 */

export type EtatTache = 'aFaire' | 'aValider' | 'validee';

export type Tache = {
  id: string;
  titre: string;
  emoji: string;
  /** Minutes gagnées quand le parent valide. */
  minutes: number;
  etat: EtatTache;
};

type ModeleTache = { id: string; titre: string; emoji: string; minutes: number };

const MODELES: Record<TrancheAge, ModeleTache[]> = {
  cabane: [
    { id: 'jouets', titre: 'Ranger mes jouets', emoji: '🧸', minutes: 5 },
    { id: 'chaussures', titre: 'Ranger mes chaussures', emoji: '👟', minutes: 3 },
    { id: 'dents', titre: 'Me brosser les dents', emoji: '🪥', minutes: 3 },
    { id: 'linge', titre: 'Mettre mon linge sale au panier', emoji: '🧺', minutes: 3 },
  ],
  ile: [
    { id: 'chambre', titre: 'Ranger ma chambre', emoji: '🛏️', minutes: 10 },
    { id: 'table', titre: 'Mettre la table', emoji: '🍽️', minutes: 5 },
    { id: 'cartable', titre: 'Préparer mon cartable', emoji: '🎒', minutes: 5 },
    { id: 'plantes', titre: 'Arroser les plantes', emoji: '🪴', minutes: 5 },
  ],
  soleil: [
    { id: 'chambre', titre: 'Ranger ma chambre', emoji: '🛏️', minutes: 10 },
    { id: 'lecture', titre: 'Lire 10 pages de mon livre', emoji: '📖', minutes: 15 },
    { id: 'vaisselle', titre: 'Vider le lave-vaisselle', emoji: '🍽️', minutes: 10 },
    { id: 'animal', titre: "M'occuper de l'animal", emoji: '🐱', minutes: 5 },
  ],
  discussion: [
    { id: 'chambre', titre: 'Ranger ma chambre', emoji: '🛏️', minutes: 10 },
    { id: 'repas', titre: 'Aider à préparer le repas', emoji: '🥗', minutes: 15 },
    { id: 'poubelles', titre: 'Sortir les poubelles', emoji: '🗑️', minutes: 5 },
    { id: 'projet', titre: 'Avancer mon projet perso', emoji: '🎨', minutes: 20 },
  ],
};

export function tachesParDefaut(tranche: TrancheAge): Tache[] {
  return MODELES[tranche].map((m) => ({ ...m, etat: 'aFaire' }));
}

/** L'enfant a fini : la tâche attend la vérification du parent. */
export function terminerTache(taches: Tache[], id: string): Tache[] {
  return taches.map((t) => (t.id === id && t.etat === 'aFaire' ? { ...t, etat: 'aValider' } : t));
}

/** L'enfant s'est trompé (18/12/2026) : il annule son « J'ai fini » tant que le parent n'a pas encore vérifié. */
export function annulerTache(taches: Tache[], id: string): Tache[] {
  return taches.map((t) => (t.id === id && t.etat === 'aValider' ? { ...t, etat: 'aFaire' } : t));
}

/** Le parent a vérifié en personne : la tâche est validée (les minutes sont ajoutées par l'appelant). */
export function validerTache(taches: Tache[], id: string): { taches: Tache[]; minutes: number } {
  const tache = taches.find((t) => t.id === id && t.etat === 'aValider');
  if (!tache) return { taches, minutes: 0 };
  return { taches: taches.map((t) => (t.id === id ? { ...t, etat: 'validee' } : t)), minutes: tache.minutes };
}

/** Le parent a vérifié : ce n'est pas encore fait, la tâche revient à faire. */
export function refuserTache(taches: Tache[], id: string): Tache[] {
  return taches.map((t) => (t.id === id && t.etat === 'aValider' ? { ...t, etat: 'aFaire' } : t));
}

/** Chaque nouveau jour, les tâches repartent à faire. */
export function remettreAZero(taches: Tache[]): Tache[] {
  return taches.map((t) => ({ ...t, etat: 'aFaire' }));
}

/** Emojis proposés pour une tâche ajoutée par le parent. */
export const EMOJIS_TACHE: string[] = ['⭐', '🧹', '🛏️', '🍽️', '🧺', '📚', '🪴', '🐶', '🎒', '🧸'];

/** Le parent ajoute une tâche (titre de 1 à 40 caractères, minutes de 1 à 60). Renvoie la liste inchangée si le titre est vide. */
export function ajouterTache(taches: Tache[], titre: string, minutes: number, emoji: string, id: string): Tache[] {
  const t = titre.trim().slice(0, 40);
  if (!t) return taches;
  const m = Math.max(1, Math.min(60, Math.round(minutes)));
  return [...taches, { id, titre: t, emoji: emoji || '⭐', minutes: m, etat: 'aFaire' }];
}

export function supprimerTache(taches: Tache[], id: string): Tache[] {
  return taches.filter((t) => t.id !== id);
}

/** Change les minutes d'une tâche (1 à 60). */
export function changerMinutesTache(taches: Tache[], id: string, minutes: number): Tache[] {
  const m = Math.max(1, Math.min(60, Math.round(minutes)));
  return taches.map((t) => (t.id === id ? { ...t, minutes: m } : t));
}
