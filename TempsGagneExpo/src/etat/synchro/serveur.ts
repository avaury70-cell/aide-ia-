import { Commande, GenreCommande } from '../../core/synchro';
import { Stockage } from '../stockage';
import { SUPABASE_CLE, SUPABASE_URL, liaisonConfiguree } from './config';

/**
 * Appels au serveur de liaison (Supabase), avec un simple `fetch` : pas de bibliothèque, pas de traceur.
 * Chaque iPhone a un compte anonyme (aucun e-mail) ; seules les fonctions de `supabase/installation.sql`
 * sont accessibles.
 */

type Session = { acces: string; renouvellement: string; expire: number };

let session: Session | null = null;
let enCours: Promise<Session> | null = null;

export class ErreurServeur extends Error {}

async function appeler(chemin: string, corps: unknown, jeton: string | null): Promise<unknown> {
  const entetes: Record<string, string> = { apikey: SUPABASE_CLE, 'Content-Type': 'application/json' };
  if (jeton) entetes.Authorization = `Bearer ${jeton}`;
  let reponse: Response;
  try {
    reponse = await fetch(`${SUPABASE_URL}${chemin}`, { method: 'POST', headers: entetes, body: JSON.stringify(corps) });
  } catch {
    throw new ErreurServeur('reseau');
  }
  const texte = await reponse.text();
  let donnees: unknown = null;
  try {
    donnees = texte ? JSON.parse(texte) : null;
  } catch {
    donnees = texte;
  }
  if (!reponse.ok) {
    const d = (donnees ?? {}) as { message?: string; msg?: string; error_description?: string; error?: string };
    throw new ErreurServeur(d.message ?? d.msg ?? d.error_description ?? d.error ?? `HTTP ${reponse.status}`);
  }
  return donnees;
}

function lireReponseSession(d: unknown): Session {
  const r = d as { access_token?: string; refresh_token?: string; expires_in?: number };
  if (!r.access_token || !r.refresh_token) throw new ErreurServeur('session');
  return { acces: r.access_token, renouvellement: r.refresh_token, expire: Date.now() + (r.expires_in ?? 3600) * 1000 };
}

async function garder(s: Session): Promise<Session> {
  session = s;
  await Stockage.ecrireSessionServeur(JSON.stringify(s));
  return s;
}

async function obtenirSession(): Promise<Session> {
  if (!session) {
    const brut = await Stockage.lireSessionServeur();
    if (brut) {
      try {
        session = JSON.parse(brut) as Session;
      } catch {
        session = null;
      }
    }
  }
  if (session && session.expire - Date.now() > 60000) return session;
  if (session) {
    // Jeton bientôt périmé : on le renouvelle.
    try {
      return await garder(lireReponseSession(await appeler('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.renouvellement }, null)));
    } catch (e) {
      if (e instanceof ErreurServeur && e.message === 'reseau') throw e;
      // Session refusée (trop ancienne) : nouveau compte anonyme, il faudra relier l'iPhone à nouveau.
    }
  }
  return garder(lireReponseSession(await appeler('/auth/v1/signup', { data: {} }, null)));
}

/** Session de cet iPhone (créée au premier appel). */
function sessionPartagee(): Promise<Session> {
  if (!enCours) enCours = obtenirSession().finally(() => (enCours = null));
  return enCours;
}

async function rpc(fonction: string, parametres: Record<string, unknown>): Promise<unknown> {
  if (!liaisonConfiguree()) throw new ErreurServeur('non_configure');
  const s = await sessionPartagee();
  return appeler(`/rest/v1/rpc/${fonction}`, parametres, s.acces);
}

/** Un enfant de la famille tel que le serveur le renvoie au parent. */
export type EnfantServeur = {
  id: string;
  prenom: string;
  age: number;
  tranche: string;
  etat: Record<string, unknown>;
  reglages: Record<string, unknown>;
  version: number;
  vu_le: number;
  commandes: Commande[];
};

type CommandeBrute = { id: number; genre: string; valeur: Record<string, unknown> | null };

function lireCommandes(liste: unknown): Commande[] {
  if (!Array.isArray(liste)) return [];
  return (liste as CommandeBrute[]).map((c) => ({ id: Number(c.id), genre: c.genre as GenreCommande, valeur: c.valeur ?? {} }));
}

export const Serveur = {
  // iPhone du parent
  creerFamille: async () => String(await rpc('creer_famille', {})),
  nouveauCode: async (pour: 'parent' | 'enfant') => String(await rpc('nouveau_code', { p_pour: pour })),
  async rejoindreCommeParent(code: string): Promise<string> {
    const r = (await rpc('rejoindre_comme_parent', { p_code: code })) as { famille?: string; erreur?: string };
    if (r.erreur || !r.famille) throw new ErreurServeur(r.erreur ?? 'code_invalide');
    return r.famille;
  },
  async listeEnfants(): Promise<EnfantServeur[]> {
    const r = await rpc('liste_enfants', {});
    if (!Array.isArray(r)) return [];
    return (r as EnfantServeur[]).map((e) => ({ ...e, vu_le: Number(e.vu_le), version: Number(e.version), commandes: lireCommandes(e.commandes) }));
  },
  majReglages: async (enfant: string, reglages: unknown) => Number(await rpc('maj_reglages', { p_enfant: enfant, p_reglages: reglages })),
  ajouterCommande: async (enfant: string, genre: string, valeur: unknown) =>
    Number(await rpc('ajouter_commande', { p_enfant: enfant, p_genre: genre, p_valeur: valeur })),
  supprimerEnfant: async (enfant: string) => {
    await rpc('supprimer_enfant', { p_enfant: enfant });
  },

  // iPhone de l'enfant
  async rejoindreFamille(code: string, prenom: string, age: number, tranche: string, etat: unknown, reglages: unknown) {
    const r = (await rpc('rejoindre_famille', {
      p_code: code, p_prenom: prenom, p_age: age, p_tranche: tranche, p_etat: etat, p_reglages: reglages,
    })) as { enfant?: string; famille?: string; version?: number; erreur?: string };
    if (r.erreur || !r.enfant || !r.famille) throw new ErreurServeur(r.erreur ?? 'code_invalide');
    return { enfant: r.enfant, famille: r.famille, version: Number(r.version ?? 1) };
  },
  async synchroEnfant(etat: unknown, faites: number[], reglages: unknown | null, versionBase: number) {
    const r = (await rpc('synchro_enfant', { p_etat: etat, p_faites: faites, p_reglages: reglages, p_version_base: versionBase })) as {
      reglages: Record<string, unknown>;
      version: number;
      commandes: unknown;
    };
    return { reglages: r.reglages, version: Number(r.version), commandes: lireCommandes(r.commandes) };
  },
  quitterFamille: async () => {
    await rpc('quitter_famille', {});
  },
};
