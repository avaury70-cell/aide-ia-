import { estLettre, longueur, majusculeInitiale, nettoyerEspaces } from './texte';
import { NomMarmotte, nomMarmotteAffiche, Resultat } from './nomMarmotte';
import { AGE_MAX, AGE_MIN, TrancheAge, estAgeValide, estTrancheValide, trancheDepuisAge } from './trancheAge';

/** Ce que l'app sait de l'enfant : son prénom et son âge, rien d'autre (et, plus tard, sa position si le parent l'active). */
export type ProfilEnfant = {
  id: string;
  prenom: string;
  age: number;
  /** Interface affichée. Choisie d'après l'âge, mais ne change jamais sans l'accord du parent. */
  tranche: TrancheAge;
  nomMarmotte: NomMarmotte | null;
};

export const AGES_POSSIBLES: number[] = Array.from({ length: AGE_MAX - AGE_MIN + 1 }, (_, i) => i + AGE_MIN);
export const LONGUEUR_PRENOM_MAX = 20;

export function nouveauProfil(prenom: string, age: number, tranche?: TrancheAge, id = identifiant()): ProfilEnfant {
  return {
    id,
    prenom,
    age,
    tranche: tranche ?? trancheDepuisAge(age) ?? (age < 3 ? 'cabane' : 'discussion'),
    nomMarmotte: null,
  };
}

/**
 * Vérifie un profil (par exemple relu depuis le téléphone) : prénom non vide,
 * âge entre 3 et 14 ans, tranche connue.
 */
export function profilValide(profil: ProfilEnfant): boolean {
  return typeof profil.prenom === 'string' && profil.prenom.length > 0 && estAgeValide(profil.age) && estTrancheValide(profil.tranche);
}

export function nomMarmotteDuProfil(profil: ProfilEnfant): string {
  return nomMarmotteAffiche(profil.nomMarmotte, profil.tranche);
}

/** Les réseaux sociaux restent en pause avant 15 ans. */
export function reseauxSociauxInterdits(profil: ProfilEnfant): boolean {
  return profil.age < 15;
}

export type ErreurPrenom = 'vide' | 'tropLong' | 'caracteresInterdits';

export const MESSAGE_ERREUR_PRENOM: Record<ErreurPrenom, string> = {
  vide: "Indique le prénom de l'enfant.",
  tropLong: 'Le prénom est trop long (20 lettres maximum).',
  caracteresInterdits: 'Le prénom ne doit contenir que des lettres.',
};

export function verifierPrenom(saisie: string): Resultat<string, ErreurPrenom> {
  const nettoye = nettoyerEspaces(saisie.normalize('NFC'));
  if (!nettoye) return { ok: false, erreur: 'vide' };
  if (longueur(nettoye) > LONGUEUR_PRENOM_MAX) return { ok: false, erreur: 'tropLong' };
  const autorises = new Set([' ', '-', "'", '’']);
  if (!Array.from(nettoye).every((c) => estLettre(c) || autorises.has(c))) return { ok: false, erreur: 'caracteresInterdits' };
  return { ok: true, valeur: majusculeInitiale(nettoye) };
}

function identifiant(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// ——— État de l'appareil ———

export type ModeAppareil = 'parent' | 'enfant';

export type ConfigurationAppareil = {
  mode: ModeAppareil | null;
  /** Sur l'iPhone de l'enfant : son profil. */
  enfant: ProfilEnfant | null;
  configurationTerminee: boolean;
  /** La pause des apps choisies est en place. */
  pauseActive: boolean;
  /** Empêche de supprimer des apps sur l'iPhone de l'enfant (option du parent). */
  interdireSuppressionApps: boolean;
};

export const CONFIGURATION_INITIALE: ConfigurationAppareil = {
  mode: null,
  enfant: null,
  configurationTerminee: false,
  pauseActive: false,
  interdireSuppressionApps: false,
};

// ——— Étapes de configuration de l'iPhone de l'enfant ———

export type EtapeConfiguration = 'bienvenue' | 'profil' | 'autorisation' | 'codeParent' | 'tempsEcran' | 'choixApps' | 'nomMascotte' | 'termine';

export const ETAPES_CONFIGURATION: EtapeConfiguration[] = ['bienvenue', 'profil', 'autorisation', 'codeParent', 'tempsEcran', 'choixApps', 'nomMascotte', 'termine'];

/** Étapes numérotées pour la barre de progression (« Étape 2 sur 5 »). */
export const ETAPES_NUMEROTEES: EtapeConfiguration[] = ['profil', 'autorisation', 'codeParent', 'tempsEcran', 'choixApps', 'nomMascotte'];

export function etapeSuivante(e: EtapeConfiguration): EtapeConfiguration {
  const i = ETAPES_CONFIGURATION.indexOf(e);
  return ETAPES_CONFIGURATION[Math.min(i + 1, ETAPES_CONFIGURATION.length - 1)];
}

export function etapePrecedente(e: EtapeConfiguration): EtapeConfiguration | null {
  const i = ETAPES_CONFIGURATION.indexOf(e);
  return i > 0 ? ETAPES_CONFIGURATION[i - 1] : null;
}

export function numeroEtape(e: EtapeConfiguration): number | null {
  const i = ETAPES_NUMEROTEES.indexOf(e);
  return i < 0 ? null : i + 1;
}

/** Retour permis seulement sur les écrans sans effet (pas après l'autorisation ou le code). */
export function retourPermis(e: EtapeConfiguration): boolean {
  return e === 'profil' || e === 'autorisation' || e === 'choixApps';
}
