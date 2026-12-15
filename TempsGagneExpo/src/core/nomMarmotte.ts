import { estLettre, longueur, majusculeInitiale, nettoyerEspaces, sansAccents } from './texte';
import { INFO_TRANCHE, TrancheAge } from './trancheAge';

/**
 * Le nom que l'enfant donne à sa marmotte.
 * 12 caractères maximum, lettres (accents compris), espace, tiret ou apostrophe.
 * Un filtre écarte les mots inappropriés ; un nom inventé doit ensuite être validé par le parent.
 */
export type EtatNom = 'enAttenteParent' | 'valide' | 'refuse';

export type NomMarmotte = { valeur: string; etat: EtatNom };

export const LONGUEUR_MAX_NOM = 12;

export type ErreurNom = 'vide' | 'tropLong' | 'caracteresInterdits' | 'inapproprie';

/** Messages montrés à l'enfant (bienveillants, jamais culpabilisants). */
export const MESSAGE_ERREUR_NOM: Record<ErreurNom, string> = {
  vide: 'Écris un nom pour ta mascotte.',
  tropLong: "C'est un peu long ! 12 lettres maximum.",
  caracteresInterdits: 'Utilise seulement des lettres.',
  inapproprie: 'Ce nom ne va pas. Essaie un autre nom !',
};

export type Resultat<T, E> = { ok: true; valeur: T } | { ok: false; erreur: E };

const SEPARATEURS = new Set([' ', '-', "'", '’']);

/** Vérifie et met en forme un nom saisi par l'enfant. Un nom accepté est « en attente du parent ». */
export function proposerNom(saisie: string): Resultat<NomMarmotte, ErreurNom> {
  const nettoye = nettoyerEspaces(saisie.normalize('NFC'));
  if (!nettoye) return { ok: false, erreur: 'vide' };
  if (longueur(nettoye) > LONGUEUR_MAX_NOM) return { ok: false, erreur: 'tropLong' };
  const caracteres = Array.from(nettoye);
  if (!caracteres.every((c) => estLettre(c) || SEPARATEURS.has(c)) || !caracteres.some(estLettre)) {
    return { ok: false, erreur: 'caracteresInterdits' };
  }
  if (estInapproprie(nettoye)) return { ok: false, erreur: 'inapproprie' };
  return { ok: true, valeur: { valeur: majusculeInitiale(nettoye), etat: 'enAttenteParent' } };
}

/** Idées proposées (les 3–5 ans choisissent uniquement parmi elles). Déjà sûres : validées d'office. */
export function ideesNoms(tranche: TrancheAge): string[] {
  switch (tranche) {
    case 'cabane': return ['Pompon', 'Noisette', 'Câlin', 'Biscotte'];
    case 'ile': return ['Nino', 'Filou', 'Caramel', 'Galopin'];
    case 'soleil': return ['Chrono', 'Éclair', 'Comète', 'Tornade'];
    case 'discussion': return ['Zeph', 'Nova', 'Orion', 'Ziggy'];
  }
}

export function choisirIdee(idee: string, tranche: TrancheAge): NomMarmotte | null {
  return ideesNoms(tranche).includes(idee) ? { valeur: idee, etat: 'valide' } : null;
}

/** Nom à afficher : le nom choisi s'il est validé, sinon le nom par défaut de la tranche. */
export function nomMarmotteAffiche(nom: NomMarmotte | null | undefined, tranche: TrancheAge): string {
  return nom && nom.etat === 'valide' ? nom.valeur : INFO_TRANCHE[tranche].nomMarmotteParDefaut;
}

// ——— Filtre des mots inappropriés (premier barrage : le parent valide toujours) ———

/** Racines bloquées même à l'intérieur d'un mot. */
const RACINES = [
  'connard', 'connasse', 'salope', 'salaud', 'pute', 'putain', 'merde', 'encul',
  'batard', 'nique', 'couille', 'chier', 'foutre', 'branle', 'bordel', 'nazi',
  'hitler', 'fuck', 'shit', 'bitch', 'porn', 'sexe', 'penis', 'vagin', 'cocaine',
  'abruti', 'debile', 'cretin', 'pouffiasse', 'negro', 'bougnoul', 'pedale',
];

/** Mots bloqués seulement quand ils forment un mot entier (trop courts pour une recherche interne). */
const MOTS_ENTIERS = ['con', 'conne', 'cul', 'bite', 'pd', 'fdp', 'ntm', 'tg', 'ta gueule', 'sex', 'idiot', 'idiote', 'kys'];

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's' };

/** Minuscules, sans accents, « leet » remplacé, lettres répétées réduites (« merrrde » → « merde »). */
export function normaliserPourFiltre(texte: string): string {
  let resultat = '';
  let precedent = '';
  for (const brut of Array.from(sansAccents(texte))) {
    const c = LEET[brut] ?? brut;
    if (!(estLettre(c) || c === ' ')) continue;
    if (c !== precedent) resultat += c;
    precedent = c;
  }
  return resultat;
}

const RACINES_NORMALISEES = RACINES.map(normaliserPourFiltre);
const MOTS_NORMALISES = new Set(MOTS_ENTIERS.map(normaliserPourFiltre));

export function estInapproprie(texte: string): boolean {
  const normal = normaliserPourFiltre(texte);
  const colle = normal.replace(/ /g, '');
  if (RACINES_NORMALISEES.some((r) => colle.includes(r))) return true;
  if (MOTS_NORMALISES.has(normal)) return true;
  return normal.split(' ').some((mot) => MOTS_NORMALISES.has(mot));
}
