/**
 * Compte rendu du jour pour le parent (demande du 17/12/2026) : ce que l'enfant a joué, ce qui va bien,
 * et les questions ratées à revoir ensemble, dit avec calme (jamais de reproche).
 * Gardé sur l'iPhone de l'enfant (aujourd'hui et hier) et partagé avec le parent par la liaison.
 */

export type ErreurNotee = {
  /** Jeu (titre affiché). */
  jeu: string;
  matiere: string;
  consigne: string;
  /** La bonne réponse, en texte. */
  bonneReponse: string;
  explication?: string;
};

export type ScoreMatiere = { bonnes: number; questions: number };

export type CompteRendu = {
  /** « 2026-12-17 » */
  jour: string;
  parties: number;
  bonnes: number;
  questions: number;
  minutesGagnees: number;
  parMatiere: Record<string, ScoreMatiere>;
  /** Les dernières questions ratées (15 au plus). */
  erreurs: ErreurNotee[];
};

export const ERREURS_GARDEES = 15;

export function compteRenduVide(jour: string): CompteRendu {
  return { jour, parties: 0, bonnes: 0, questions: 0, minutesGagnees: 0, parMatiere: {}, erreurs: [] };
}

export type PartieNotee = {
  matiere: string;
  bonnes: number;
  questions: number;
  minutes: number;
  erreurs: ErreurNotee[];
};

/** Ajoute une partie au compte rendu du jour (un nouveau jour repart de zéro). */
export function noterDansCompteRendu(cr: CompteRendu | undefined, jour: string, p: PartieNotee): CompteRendu {
  const base = cr && cr.jour === jour ? cr : compteRenduVide(jour);
  const avant = base.parMatiere[p.matiere] ?? { bonnes: 0, questions: 0 };
  return {
    jour,
    parties: base.parties + 1,
    bonnes: base.bonnes + p.bonnes,
    questions: base.questions + p.questions,
    minutesGagnees: base.minutesGagnees + p.minutes,
    parMatiere: { ...base.parMatiere, [p.matiere]: { bonnes: avant.bonnes + p.bonnes, questions: avant.questions + p.questions } },
    erreurs: [...base.erreurs, ...p.erreurs].slice(-ERREURS_GARDEES),
  };
}

/** Le compte rendu de ce jour-là (vide si l'enfant n'a pas joué). */
export function compteRenduDe(cr: CompteRendu | undefined, jour: string): CompteRendu {
  return cr && cr.jour === jour ? cr : compteRenduVide(jour);
}

export type Resume = {
  /** Phrase d'ensemble, calme et positive. */
  phrase: string;
  /** Matières qui vont bien (80 % ou plus). */
  pointsForts: string[];
  /** Matières à revoir (moins de 60 %, au moins 3 questions). */
  aRevoir: string[];
  /** Petit conseil pour en parler avec l'enfant. */
  conseil: string;
};

function pourcent(s: ScoreMatiere): number {
  return s.questions > 0 ? s.bonnes / s.questions : 0;
}

export function resumer(cr: CompteRendu, prenom: string): Resume {
  if (cr.parties === 0) {
    return {
      phrase: `${prenom} n'a pas encore joué aujourd'hui.`,
      pointsForts: [],
      aRevoir: [],
      conseil: "Aucun souci : ce n'est pas une obligation.",
    };
  }
  const matieres = Object.keys(cr.parMatiere);
  const pointsForts = matieres.filter((m) => cr.parMatiere[m].questions >= 3 && pourcent(cr.parMatiere[m]) >= 0.8);
  const aRevoir = matieres.filter((m) => cr.parMatiere[m].questions >= 3 && pourcent(cr.parMatiere[m]) < 0.6);
  const taux = cr.questions > 0 ? cr.bonnes / cr.questions : 0;
  const parties = `${cr.parties} partie${cr.parties > 1 ? 's' : ''}`;
  const phrase =
    taux >= 0.8
      ? `Belle journée : ${prenom} a joué ${parties} et a très bien réussi.`
      : taux >= 0.5
        ? `${prenom} a joué ${parties} et progresse bien.`
        : `${prenom} a joué ${parties}. Certaines questions étaient difficiles : c'est normal, c'est comme ça qu'on apprend.`;
  const conseil =
    cr.erreurs.length === 0
      ? 'Vous pouvez le féliciter pour ses efforts.'
      : aRevoir.length > 0
        ? `Si vous avez un moment, revoyez ensemble ${aRevoir.length > 1 ? 'ces matières' : 'cette matière'} : quelques minutes suffisent, sans pression.`
        : 'Vous pouvez regarder ensemble les questions ci-dessous, tranquillement, en le félicitant pour ce qui est réussi.';
  return { phrase, pointsForts, aRevoir, conseil };
}
