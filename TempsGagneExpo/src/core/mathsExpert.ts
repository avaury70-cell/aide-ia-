import { Exercice, melanger } from './exercices';

/**
 * « Maths Expert » : 5 niveaux par cycle, des calculs tirés au hasard (jamais les mêmes), dans le cadre des
 * programmes de l'Éducation nationale. Un niveau est réussi avec 4 bonnes réponses sur 5 : il rapporte
 * sa médaille et ouvre le suivant. À faire relire par un enseignant, comme le reste du contenu.
 */

export const NIVEAUX_EXPERT = 5;

/** Classe indiquée sur les exercices générés (milieu du cycle). */
const CLASSE: Record<number, string> = { 1: 'MS', 2: 'CE1', 3: 'CM2', 4: '4e' };

export function estActiviteExpert(id: string): boolean {
  return /-expert$/.test(id);
}
export const BONNES_POUR_REUSSIR = 4;

export type InfoNiveauExpert = { niveau: number; titre: string; texte: string };

const TITRES: Record<number, string[][]> = {
  1: [['Compter jusqu’à 3', 'Combien en vois-tu ?'], ['Compter jusqu’à 5', 'Un peu plus !'], ['Compter jusqu’à 10', 'Les dix doigts'], ['Un de plus', 'Et si on en ajoute un ?'], ['Petites additions', 'Jusqu’à 5']],
  2: [['Additions', 'Jusqu’à 20'], ['Soustractions', 'Jusqu’à 50'], ['Tables de 2 à 5', 'Multiplications'], ['Tables de 6 à 9', 'Les plus dures'], ['Calcul champion', 'Additions et soustractions jusqu’à 100']],
  3: [['Tables en chrono', 'Toutes les tables'], ['Divisions', 'Divisions exactes'], ['Décimaux', 'Additions à virgule'], ['Fractions', 'Fraction d’un nombre'], ['Défi final', 'Priorités et pourcentages']],
  4: [['Nombres relatifs', 'Avec des négatifs'], ['Puissances', 'Carrés, cubes, puissances de 2'], ['Équations', 'Trouve x'], ['Racines carrées', 'Carrés parfaits'], ['Pythagore', 'L’hypoténuse']],
};

export function niveauxExpert(cycle: number): InfoNiveauExpert[] {
  const t = TITRES[cycle] ?? TITRES[2];
  return t.map(([titre, texte], i) => ({ niveau: i + 1, titre, texte }));
}

type Question = { consigne: string; reponse: number; illustration?: string; explication: string; decimales?: number };

/** Nombre entier entre a et b (compris). */
function entre(a: number, b: number, h: () => number): number {
  return a + Math.floor(h() * (b - a + 1));
}

function texteNombre(n: number, decimales = 0): string {
  const t = decimales > 0 ? n.toFixed(decimales).replace(/0+$/, '').replace(/\.$/, '') : String(n);
  return t.replace('.', ',').replace('-', '−');
}

const OBJETS = ['🍎', '⭐', '🐟', '🌸', '🚗', '🎈', '🐞', '🍓'];

function question(cycle: number, niveau: number, h: () => number): Question {
  if (cycle === 1) {
    const objet = OBJETS[entre(0, OBJETS.length - 1, h)];
    if (niveau <= 3) {
      const n = entre(1, [3, 5, 10][niveau - 1], h);
      return { consigne: 'Combien y en a-t-il ?', illustration: objet.repeat(n), reponse: n, explication: `Il y en a ${n}.` };
    }
    if (niveau === 4) {
      const n = entre(1, 8, h);
      return { consigne: `Il y en a ${n}. On en ajoute 1. Combien maintenant ?`, illustration: `${objet.repeat(n)} ➕ ${objet}`, reponse: n + 1, explication: `${n} et encore 1, ça fait ${n + 1}.` };
    }
    const a = entre(1, 3, h);
    const b = entre(1, 5 - a, h);
    return { consigne: 'Combien en tout ?', illustration: `${objet.repeat(a)} ➕ ${objet.repeat(b)}`, reponse: a + b, explication: `${a} + ${b} = ${a + b}.` };
  }
  if (cycle === 2) {
    if (niveau === 1) {
      const a = entre(2, 15, h);
      const b = entre(2, 20 - a, h);
      return { consigne: `${a} + ${b} = ?`, reponse: a + b, explication: `${a} + ${b} = ${a + b}.` };
    }
    if (niveau === 2) {
      const a = entre(12, 50, h);
      const b = entre(3, a - 2, h);
      return { consigne: `${a} − ${b} = ?`, reponse: a - b, explication: `${a} − ${b} = ${a - b}.` };
    }
    if (niveau === 3 || niveau === 4) {
      const a = niveau === 3 ? entre(2, 5, h) : entre(6, 9, h);
      const b = entre(2, 10, h);
      return { consigne: `${a} × ${b} = ?`, reponse: a * b, explication: `${a} × ${b} = ${a * b}.` };
    }
    if (h() < 0.5) {
      const a = entre(25, 68, h);
      const b = entre(15, 99 - a, h);
      return { consigne: `${a} + ${b} = ?`, reponse: a + b, explication: `${a} + ${b} = ${a + b} (pense à la retenue).` };
    }
    const a = entre(50, 99, h);
    const b = entre(18, a - 10, h);
    return { consigne: `${a} − ${b} = ?`, reponse: a - b, explication: `${a} − ${b} = ${a - b}.` };
  }
  if (cycle === 3) {
    if (niveau === 1) {
      const a = entre(3, 12, h);
      const b = entre(3, 12, h);
      return { consigne: `${a} × ${b} = ?`, reponse: a * b, explication: `${a} × ${b} = ${a * b}.` };
    }
    if (niveau === 2) {
      const b = entre(3, 12, h);
      const q = entre(4, 15, h);
      return { consigne: `${b * q} ÷ ${b} = ?`, reponse: q, explication: `${b} × ${q} = ${b * q}, donc ${b * q} ÷ ${b} = ${q}.` };
    }
    if (niveau === 3) {
      const a = entre(5, 95, h) / 10;
      const b = entre(5, 195, h) / 100;
      const r = Math.round((a + b) * 100) / 100;
      return { consigne: `${texteNombre(a, 1)} + ${texteNombre(b, 2)} = ?`, reponse: r, decimales: 2, explication: `On aligne les virgules : ${texteNombre(r, 2)}.` };
    }
    if (niveau === 4) {
      const d = [2, 3, 4, 5, 10][entre(0, 4, h)];
      const n = entre(1, d - 1, h);
      const total = d * entre(2, 12, h);
      return { consigne: `Combien font ${n}/${d} de ${total} ?`, reponse: (total / d) * n, explication: `${total} ÷ ${d} = ${total / d}, puis × ${n} = ${(total / d) * n}.` };
    }
    if (h() < 0.5) {
      const a = entre(2, 20, h);
      const b = entre(2, 9, h);
      const c = entre(2, 9, h);
      return { consigne: `${a} + ${b} × ${c} = ?`, reponse: a + b * c, explication: `La multiplication d’abord : ${b} × ${c} = ${b * c}, puis + ${a} = ${a + b * c}.` };
    }
    const p = [10, 20, 25, 50, 75][entre(0, 4, h)];
    const n = entre(1, 12, h) * 20;
    return { consigne: `Combien font ${p} % de ${n} ?`, reponse: (p * n) / 100, explication: `${p} % de ${n}, c’est ${n} × ${p} ÷ 100 = ${(p * n) / 100}.` };
  }
  // Cycle 4
  if (niveau === 1) {
    const a = entre(-15, 15, h);
    const b = entre(-15, 15, h);
    const op = h() < 0.5 ? '+' : '×';
    const r = op === '+' ? a + b : a * b;
    const tb = b < 0 ? `(${texteNombre(b)})` : String(b);
    return { consigne: `${texteNombre(a)} ${op} ${tb} = ?`, reponse: r, explication: op === '×' ? `Règle des signes : ${texteNombre(r)}.` : `${texteNombre(a)} ${op} ${tb} = ${texteNombre(r)}.` };
  }
  if (niveau === 2) {
    const choix = h();
    if (choix < 0.4) {
      const n = entre(4, 10, h);
      return { consigne: `2 puissance ${n} = ?`, reponse: 2 ** n, explication: `2 multiplié ${n} fois par lui-même : ${2 ** n}.` };
    }
    if (choix < 0.7) {
      const a = entre(2, 6, h);
      return { consigne: `${a} au cube = ?`, reponse: a ** 3, explication: `${a} × ${a} × ${a} = ${a ** 3}.` };
    }
    const a = entre(11, 25, h);
    return { consigne: `${a} au carré = ?`, reponse: a * a, explication: `${a} × ${a} = ${a * a}.` };
  }
  if (niveau === 3) {
    const a = entre(2, 9, h);
    const x = entre(-6, 12, h);
    const b = entre(-20, 20, h);
    const c = a * x + b;
    const tb = b < 0 ? `− ${-b}` : `+ ${b}`;
    return { consigne: `${a}x ${tb} = ${texteNombre(c)}. Combien vaut x ?`, reponse: x, explication: `${a}x = ${texteNombre(c - b)}, donc x = ${texteNombre(x)}.` };
  }
  if (niveau === 4) {
    const r = entre(4, 20, h);
    return { consigne: `Racine carrée de ${r * r} = ?`, reponse: r, explication: `${r} × ${r} = ${r * r}.` };
  }
  const triplets = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [7, 24, 25], [9, 12, 15], [20, 21, 29]];
  const [a, b, c] = triplets[entre(0, triplets.length - 1, h)];
  return { consigne: `Triangle rectangle : côtés de l’angle droit ${a} et ${b}. Longueur de l’hypoténuse ?`, reponse: c, explication: `${a}² + ${b}² = ${a * a + b * b} = ${c}², donc ${c}.` };
}

/** Mauvaises réponses plausibles (erreurs courantes : ±1, ±10, signe, chiffre voisin). */
function leurres(q: Question, cycle: number, h: () => number): number[] {
  const r = q.reponse;
  const pas = q.decimales ? 0.1 : 1;
  const candidats = [r + pas, r - pas, r + 10 * pas, r - 10 * pas, r + 2 * pas, -r, r * 2, r + 5 * pas]
    .map((x) => Math.round(x * 100) / 100)
    .filter((x) => x !== r && (cycle >= 4 || x >= 0) && (cycle > 1 || x >= 1));
  const uniques = candidats.filter((x, i) => candidats.indexOf(x) === i);
  return melanger(uniques, h).slice(0, cycle === 1 ? 2 : 3);
}

/** Les 5 exercices d'une partie de Maths Expert. */
export function exercicesExpert(cycle: number, niveau: number, nombre = 5, hasard: () => number = Math.random): Exercice[] {
  const liste: Exercice[] = [];
  const vus: string[] = [];
  for (let k = 0; liste.length < nombre && k < nombre * 10; k++) {
    const q = question(cycle, niveau, hasard);
    if (vus.indexOf(q.consigne + (q.illustration ?? '')) >= 0) continue;
    vus.push(q.consigne + (q.illustration ?? ''));
    const valeurs = melanger([q.reponse, ...leurres(q, cycle, hasard)], hasard);
    const choix = valeurs.map((v) => texteNombre(v, q.decimales ?? 0));
    liste.push({
      id: `expert-c${cycle}-n${niveau}-${liste.length}`,
      cycle,
      niveau: CLASSE[cycle] ?? 'CE1',
      matiere: 'Mathématiques',
      domaine: 'Nombres et calculs',
      activite: `c${cycle}-expert`,
      difficulte: Math.min(3, Math.ceil(niveau / 2)),
      minutes: 1,
      aRelire: true,
      type: 'choix',
      consigne: q.consigne,
      illustration: q.illustration,
      choix,
      bonneReponse: valeurs.indexOf(q.reponse),
      explication: q.explication,
      // Chrono à partir du niveau 3 (sauf chez les 3–5 ans).
      chrono: cycle > 1 && niveau >= 3 ? 25 + 5 * (5 - niveau) : undefined,
    });
  }
  return liste;
}

/** Niveau réussi : 4 bonnes réponses sur 5 (3–5 ans : il suffit de finir). */
export function niveauReussi(bonnes: number, cycle: number): boolean {
  return cycle === 1 || bonnes >= BONNES_POUR_REUSSIR;
}

/** Plus haut niveau ouvert : le suivant du meilleur niveau réussi. */
export function niveauOuvert(meilleur: number): number {
  return Math.min(NIVEAUX_EXPERT, Math.max(1, meilleur + 1));
}
