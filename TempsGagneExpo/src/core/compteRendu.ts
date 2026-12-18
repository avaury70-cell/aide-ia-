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

/** Nombre de jours gardés pour le compte rendu (demande du 18/12/2026 : « chaque jour sur une semaine »). */
export const JOURS_COMPTE_RENDU = 7;

/** Range le compte rendu d'un jour dans la liste : remplace celui du même jour, garde les 7 derniers jours. */
export function rangerCompteRendu(liste: CompteRendu[], cr: CompteRendu): CompteRendu[] {
  const autres = liste.filter((c) => c.jour !== cr.jour);
  return [...autres, cr].sort((a, b) => (a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : 0)).slice(-JOURS_COMPTE_RENDU);
}

/**
 * Tous les comptes rendus gardés (7 jours au plus). Les anciennes versions ne gardaient que deux jours
 * (`compteRendu` et `compteRenduAvant`) : ils sont repris s'ils manquent dans la liste.
 */
export function comptesRendusGardes(s: { comptesRendus?: CompteRendu[]; compteRendu?: CompteRendu; compteRenduAvant?: CompteRendu }): CompteRendu[] {
  let liste = s.comptesRendus ?? [];
  for (const ancien of [s.compteRenduAvant, s.compteRendu]) {
    if (ancien && !liste.some((c) => c.jour === ancien.jour)) liste = rangerCompteRendu(liste, ancien);
  }
  return liste;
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

/** `quand` : « aujourd'hui », « hier » ou « ce jour-là » (pour les autres jours de la semaine). */
export function resumer(cr: CompteRendu, prenom: string, quand: string = "aujourd'hui"): Resume {
  if (cr.parties === 0) {
    return {
      phrase: quand === "aujourd'hui" ? `${prenom} n'a pas encore joué aujourd'hui.` : `${prenom} n'a pas joué ${quand}.`,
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

export type JourDeLaSemaine = {
  /** « 2026-12-18 » */
  cle: string;
  /** « Auj. », « Hier », « Lun »… */
  court: string;
  /** Numéro du jour dans le mois (« 18 »). */
  numero: string;
  /** Pour les phrases : « aujourd'hui », « hier », « lundi 14 ». */
  quand: string;
};

const JOURS_COURTS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const JOURS_LONGS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

/** Les 7 derniers jours, du plus ancien à aujourd'hui (pour choisir un jour de l'historique). */
export function joursDeLaSemaine(maintenant: number): JourDeLaSemaine[] {
  const jours: JourDeLaSemaine[] = [];
  const auj = new Date(maintenant);
  for (let i = 6; i >= 0; i--) {
    // Midi : pas de souci au changement d'heure.
    const d = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() - i, 12);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const jj = String(d.getDate()).padStart(2, '0');
    jours.push({
      cle: `${d.getFullYear()}-${mm}-${jj}`,
      court: i === 0 ? 'Auj.' : i === 1 ? 'Hier' : JOURS_COURTS[d.getDay()],
      numero: String(d.getDate()),
      quand: i === 0 ? "aujourd'hui" : i === 1 ? 'hier' : `${JOURS_LONGS[d.getDay()]} ${d.getDate()}`,
    });
  }
  return jours;
}
