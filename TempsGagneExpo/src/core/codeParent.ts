import { hex, sha256, utf8 } from './sha256';
import { Resultat } from './nomMarmotte';

/**
 * Code parent à 4 chiffres : il protège l'espace parent sur l'iPhone de l'enfant.
 * Jamais stocké en clair : seule son empreinte (SHA-256 salée, étirée) est gardée.
 */
export type CodeParent = { sel: string; empreinte: string };

export const LONGUEUR_CODE = 4;
const ITERATIONS = 2000;

export type ErreurCode = 'format' | 'tropSimple' | 'confirmationDifferente';

export const MESSAGE_ERREUR_CODE: Record<ErreurCode, string> = {
  format: 'Le code doit faire 4 chiffres.',
  tropSimple: 'Ce code est trop facile à deviner. Choisis-en un autre.',
  confirmationDifferente: 'Les deux codes ne sont pas identiques.',
};

/** Sel aléatoire. `aleatoire` est remplaçable pour les tests. */
export function nouveauSel(aleatoire: () => number = Math.random): string {
  const octets = new Uint8Array(16);
  const crypto = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (crypto?.getRandomValues && aleatoire === Math.random) {
    crypto.getRandomValues(octets);
  } else {
    for (let i = 0; i < octets.length; i++) octets[i] = Math.floor(aleatoire() * 256);
  }
  return hex(octets);
}

export function empreinteCode(code: string, sel: string): string {
  const selOctets = utf8(sel);
  let octets = utf8(sel + code);
  for (let i = 0; i < ITERATIONS; i++) {
    const tampon = new Uint8Array(octets.length + selOctets.length);
    tampon.set(octets);
    tampon.set(selOctets, octets.length);
    octets = sha256(tampon);
  }
  return hex(octets);
}

/** Refuse les codes évidents : 4 chiffres identiques, suites (1234, 9876), 2 paires (1212). */
export function estTropSimple(code: string): boolean {
  const c = Array.from(code, Number);
  if (c.length !== LONGUEUR_CODE || c.some(Number.isNaN)) return true;
  if (new Set(c).size === 1) return true;
  const ecarts = c.slice(1).map((v, i) => v - c[i]);
  if (ecarts.every((e) => e === 1) || ecarts.every((e) => e === -1)) return true;
  return c[0] === c[2] && c[1] === c[3];
}

export function creerCode(code: string, confirmation: string, sel: string = nouveauSel()): Resultat<CodeParent, ErreurCode> {
  if (!/^[0-9]{4}$/.test(code)) return { ok: false, erreur: 'format' };
  if (estTropSimple(code)) return { ok: false, erreur: 'tropSimple' };
  if (code !== confirmation) return { ok: false, erreur: 'confirmationDifferente' };
  return { ok: true, valeur: { sel, empreinte: empreinteCode(code, sel) } };
}

export function verifierCode(code: string, codeParent: CodeParent): boolean {
  return empreinteCode(code, codeParent.sel) === codeParent.empreinte;
}

/**
 * Protection contre les essais au hasard : après 5 erreurs, attente de 30 s, puis 1 min, 2 min…
 * (jusqu'à 15 min). Une bonne saisie remet tout à zéro. Les dates sont en millisecondes.
 */
export type VerrouCode = { erreursConsecutives: number; blocages: number; debloqueA: number | null };

export const ESSAIS_AVANT_BLOCAGE = 5;
const ATTENTE_INITIALE_MS = 30_000;
const ATTENTE_MAX_MS = 15 * 60_000;

export const VERROU_INITIAL: VerrouCode = { erreursConsecutives: 0, blocages: 0, debloqueA: null };

export type ResultatEssai =
  | { type: 'bon' }
  | { type: 'mauvais'; essaisRestants: number }
  | { type: 'bloque'; jusqua: number };

export function attenteRestante(verrou: VerrouCode, maintenant = Date.now()): number {
  return verrou.debloqueA === null ? 0 : Math.max(0, verrou.debloqueA - maintenant);
}

/** Enregistre un essai. Pendant un blocage, le code n'est même pas vérifié. */
export function essayerCode(
  verrou: VerrouCode,
  saisie: string,
  codeParent: CodeParent,
  maintenant = Date.now(),
): { verrou: VerrouCode; resultat: ResultatEssai } {
  if (verrou.debloqueA !== null && verrou.debloqueA > maintenant) {
    return { verrou, resultat: { type: 'bloque', jusqua: verrou.debloqueA } };
  }
  if (verifierCode(saisie, codeParent)) {
    return { verrou: VERROU_INITIAL, resultat: { type: 'bon' } };
  }
  const erreurs = verrou.erreursConsecutives + 1;
  if (erreurs >= ESSAIS_AVANT_BLOCAGE) {
    const attente = Math.min(ATTENTE_MAX_MS, ATTENTE_INITIALE_MS * 2 ** verrou.blocages);
    const fin = maintenant + attente;
    return {
      verrou: { erreursConsecutives: 0, blocages: verrou.blocages + 1, debloqueA: fin },
      resultat: { type: 'bloque', jusqua: fin },
    };
  }
  return {
    verrou: { ...verrou, erreursConsecutives: erreurs },
    resultat: { type: 'mauvais', essaisRestants: ESSAIS_AVANT_BLOCAGE - erreurs },
  };
}
