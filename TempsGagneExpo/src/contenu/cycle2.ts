import { Activite, Exercice } from '../core/exercices';
import { serie } from './outils';

/**
 * Cycle 2 (CP, CE1, CE2 — 6 à 8 ans). Niveau relevé (décembre 2026) : grammaire, conjugaison, calcul mental,
 * problèmes, mesures et « Questionner le monde », dans le cadre des programmes du cycle 2.
 */

export const ACTIVITES_CYCLE2: Activite[] = [
  { id: 'c2-calcul', cycle: 2, titre: 'Calcul mental', texte: 'Doubles, moitiés, tables', mascotte: 'pixel', emoji: '⚡', matiere: 'Mathématiques' },
  { id: 'c2-grammaire', cycle: 2, titre: 'La grammaire', texte: 'Nom, verbe, accords', mascotte: 'lumi', emoji: '🔤', matiere: 'Français' },
  { id: 'c2-problemes', cycle: 2, titre: 'Les problèmes', texte: 'Monnaie, heures, mesures', mascotte: 'marmotte', emoji: '🧮', matiere: 'Mathématiques' },
  { id: 'c2-conjugaison', cycle: 2, titre: 'Conjugue !', texte: 'Présent, futur, imparfait', mascotte: 'lumi', emoji: '✍️', matiere: 'Français' },
  { id: 'c2-monde', cycle: 2, titre: 'Questionner le monde', texte: 'Vivant, matière, temps', mascotte: 'lenti', emoji: '🌍', matiere: 'Questionner le monde' },
  { id: 'c2-dictee', cycle: 2, titre: 'La dictée', texte: 'Écoute et choisis le bon mot', mascotte: 'marmotte', emoji: '🔊', matiere: 'Français' },
  { id: 'c2-complements', cycle: 2, titre: 'Memory des calculs', texte: 'Retrouve les paires', mascotte: 'tic', emoji: '🧠', matiere: 'Mathématiques' },
  { id: 'c2-ordre', cycle: 2, titre: 'Range-les !', texte: 'Du plus petit au plus grand', mascotte: 'pixel', emoji: '📏', matiere: 'Mathématiques' },
];

const chrono = 20;
const dictee = 'Écoute le mot, puis choisis la bonne écriture';

export const EXERCICES_CYCLE2: Exercice[] = [
  ...serie(2, 'c2-calcul', 'Mathématiques', 'Nombres et calculs : calcul mental', [
    { niveau: 'CP', difficulte: 1, minutes: 2, chrono, type: 'choix', consigne: '8 + 7 = ?', choix: ['14', '15', '16'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, chrono, type: 'choix', consigne: 'Le double de 9 ?', choix: ['18', '19', '16'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, chrono, type: 'choix', consigne: '35 + 20 = ?', choix: ['37', '55', '45'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, chrono, type: 'choix', consigne: '4 × 5 = ?', choix: ['20', '25', '9'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, chrono, type: 'choix', consigne: 'La moitié de 30 ?', choix: ['10', '16', '15'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, chrono, type: 'choix', consigne: '63 − 9 = ?', choix: ['54', '56', '52'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 2, minutes: 2, chrono, type: 'choix', consigne: '7 × 6 = ?', choix: ['36', '42', '48', '49'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, chrono, type: 'choix', consigne: '8 × 9 = ?', choix: ['72', '81', '64', '63'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, chrono, type: 'choix', consigne: '250 + 250 = ?', choix: ['400', '500', '5 000', '450'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, chrono, type: 'choix', consigne: '100 − 35 = ?', choix: ['75', '65', '35', '55'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, chrono, type: 'choix', consigne: 'Le double de 45 ?', choix: ['80', '85', '90', '95'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, chrono, type: 'choix', consigne: '1 000 − 1 = ?', choix: ['900', '990', '999', '1 001'], bonneReponse: 2 },
  ]),
  ...serie(2, 'c2-grammaire', 'Français', 'Étude de la langue : grammaire et orthographe', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Dans « le petit chat dort », quel mot est le verbe ?', choix: ['petit', 'dort', 'chat'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel mot est un nom ?', choix: ['jardin', 'manger', 'joli'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Les fleurs … belles.', choix: ['est', 'sont', 'et'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Le chien … le chat jouent ensemble.', choix: ['est', 'et'], bonneReponse: 1, explication: '« et » relie deux mots : on peut le remplacer par « et puis ».' },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quel est le pluriel de « un cheval » ?', choix: ['des chevals', 'des chevaux', 'des chevaus'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Trouve l’adjectif : « Le vent froid souffle. »', choix: ['vent', 'froid', 'souffle'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Accorde : des robes …', choix: ['bleu', 'bleus', 'bleues'], bonneReponse: 2, explication: '« robes » est féminin pluriel : bleu + e + s.' },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Dans « Léa mange une pomme », quel est le sujet ?', choix: ['Léa', 'mange', 'une pomme'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quel est le féminin de « un boulanger » ?', choix: ['une boulangère', 'une boulangeuse', 'une boulangerie'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Les élèves … leurs cahiers. (ranger, au présent)', choix: ['range', 'rangent', 'ranges'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quelle phrase est à la forme négative ?', choix: ['Il pleut beaucoup.', 'Il ne pleut pas.', 'Pleut-il ?'], bonneReponse: 1 },
  ]),
  ...serie(2, 'c2-problemes', 'Mathématiques', 'Résoudre des problèmes : monnaie, durées, mesures', [
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Tom a 12 billes. Il en gagne 9. Combien en a-t-il maintenant ?', choix: ['21', '3', '19'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Un bus a 30 places. 18 sont prises. Combien de places sont libres ?', illustration: '🚌', choix: ['48', '12', '22'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Un livre coûte 7 €. Combien coûtent 4 livres ?', illustration: '📚', choix: ['11 €', '28 €', '24 €'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de centimes y a-t-il dans 1 euro ?', choix: ['10', '100', '1 000'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Le film commence à 14 h et dure 2 heures. À quelle heure finit-il ?', illustration: '🎬', choix: ['15 h', '16 h', '12 h'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien de minutes y a-t-il dans 1 heure ?', choix: ['100', '60', '24'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: '24 bonbons sont partagés entre 4 enfants. Combien chacun ?', illustration: '🍬', choix: ['6', '8', '20', '28'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Léo a 50 €. Il achète un jeu à 32 €. Combien lui reste-t-il ?', choix: ['18 €', '22 €', '28 €', '82 €'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Une boîte contient 6 œufs. Combien d’œufs dans 5 boîtes ?', illustration: '🥚', choix: ['11', '30', '25', '35'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Combien de grammes y a-t-il dans 1 kilogramme ?', choix: ['100', '1 000', '10'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Il est 9 h 45. Quelle heure sera-t-il dans 30 minutes ?', illustration: '⏰', choix: ['10 h 15', '10 h 45', '10 h 05', '9 h 75'], bonneReponse: 0 },
  ]),
  ...serie(2, 'c2-conjugaison', 'Français', 'Étude de la langue : le verbe (présent, futur, imparfait, passé composé)', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: '« Demain, j’irai à la piscine. » Cette phrase parle…', choix: ['du passé', 'du présent', 'du futur'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Nous (chanter) au présent : nous …', choix: ['chantons', 'chantez', 'chante'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Ils (être) au présent : ils …', choix: ['ont', 'sont', 'est'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Vous (avoir) au présent : vous …', choix: ['avez', 'êtes', 'avons'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Je (aller) au présent : je …', choix: ['va', 'vais', 'allons'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Tu (finir) au présent : tu …', choix: ['finis', 'finit', 'finissez'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Elle (jouer) au futur : elle …', choix: ['jouait', 'jouera', 'a joué'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Nous (être) à l’imparfait : nous …', choix: ['étions', 'serons', 'sommes'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Ils (faire) au présent : ils …', choix: ['faisent', 'font', 'fond'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Je (dire) au futur : je …', choix: ['dirai', 'disais', 'dis'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Il (manger) au passé composé : il …', choix: ['mangeait', 'mangera', 'a mangé'], bonneReponse: 2 },
  ]),
  ...serie(2, 'c2-monde', 'Questionner le monde', 'Questionner le monde : le vivant, la matière, l’espace et le temps', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quelle saison vient après l’hiver ?', choix: ['le printemps', 'l’été', 'l’automne'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Combien de mois y a-t-il dans une année ?', choix: ['10', '12', '52'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Combien de pattes a un insecte ?', illustration: '🐞', choix: ['4', '6', '8'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'L’araignée est-elle un insecte ?', illustration: '🕷️', choix: ['Oui', 'Non'], bonneReponse: 1, explication: 'Elle a 8 pattes : ce n’est pas un insecte.' },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Que devient l’eau quand il fait moins de 0 °C ?', choix: ['de la vapeur', 'de la glace', 'du sable'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Quel animal est un mammifère ?', choix: ['le dauphin', 'le requin', 'la truite'], bonneReponse: 0, explication: 'Le dauphin respire de l’air et allaite ses petits.' },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'En grandissant, le têtard devient…', choix: ['un poisson', 'une grenouille', 'un lézard'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quel organe fait circuler le sang dans le corps ?', choix: ['les poumons', 'le cœur', 'l’estomac'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Combien de temps met la Terre pour faire le tour du Soleil ?', choix: ['un jour', 'un mois', 'un an'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quel est le point cardinal opposé au nord ?', choix: ['l’est', 'le sud', 'l’ouest'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Lequel laisse passer l’électricité ?', choix: ['un clou en métal', 'une gomme', 'un bouchon en liège'], bonneReponse: 0 },
  ]),
  ...serie(2, 'c2-dictee', 'Français', 'Étude de la langue : orthographe des mots fréquents', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'dictee', consigne: dictee, mot: 'toujours', choix: ['toujour', 'toujours', 'tojours'], bonneReponse: 1 },
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'dictee', consigne: dictee, mot: 'dimanche', choix: ['dimanche', 'dimenche', 'dimanch'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'dictee', consigne: dictee, mot: 'maintenant', choix: ['maintenan', 'mintenant', 'maintenant'], bonneReponse: 2 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'dictee', consigne: dictee, mot: 'beaucoup', choix: ['beaucoup', 'beaucou', 'bocoup'], bonneReponse: 0 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'dictee', consigne: dictee, mot: 'longtemps', choix: ['lontemps', 'longtemps', 'longtemp'], bonneReponse: 1 },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'dictee', consigne: dictee, mot: 'pendant', choix: ['pandant', 'pendent', 'pendant'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'dictee', consigne: dictee, mot: 'aujourd’hui', choix: ['aujourd’hui', 'aujourdui', 'ojourd’hui'], bonneReponse: 0 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'dictee', consigne: dictee, mot: 'printemps', choix: ['printemp', 'printemps', 'prinptemps'], bonneReponse: 1 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'dictee', consigne: dictee, mot: 'quelquefois', choix: ['quelquefoit', 'kelquefois', 'quelquefois'], bonneReponse: 2 },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'dictee', consigne: dictee, mot: 'doucement', choix: ['doucement', 'doucemant', 'dousement'], bonneReponse: 0 },
  ]),
  ...serie(2, 'c2-complements', 'Mathématiques', 'Nombres et calculs : calcul mental et grandeurs', [
    { niveau: 'CE1', difficulte: 1, minutes: 2, type: 'paires', consigne: 'Retrouve les nombres qui font 100 ensemble', paires: [['30', '70'], ['60', '40'], ['25', '75'], ['90', '10']] },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'paires', consigne: 'Retrouve chaque double', paires: [['Double de 6', '12'], ['Double de 15', '30'], ['Double de 25', '50'], ['Double de 40', '80']] },
    { niveau: 'CE2', difficulte: 2, minutes: 2, type: 'paires', consigne: 'Retrouve le résultat de chaque multiplication', paires: [['3 × 4', '12'], ['5 × 6', '30'], ['2 × 9', '18'], ['4 × 4', '16']] },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'paires', consigne: 'Retrouve le résultat de chaque multiplication', paires: [['6 × 7', '42'], ['8 × 6', '48'], ['9 × 4', '36'], ['7 × 7', '49']] },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'paires', consigne: 'Retrouve chaque moitié', paires: [['Moitié de 50', '25'], ['Moitié de 100', '50'], ['Moitié de 30', '15'], ['Moitié de 18', '9']] },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'paires', consigne: 'Retrouve les mesures égales', paires: [['1 m', '100 cm'], ['1 kg', '1 000 g'], ['1 h', '60 min'], ['1 €', '100 centimes']] },
  ]),
  ...serie(2, 'c2-ordre', 'Mathématiques', 'Nombres et grandeurs : comparer et ranger', [
    { niveau: 'CP', difficulte: 1, minutes: 2, type: 'ordre', consigne: 'Range du plus petit au plus grand', elements: ['12', '21', '35', '53'] },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'ordre', consigne: 'Range du plus petit au plus grand', elements: ['98', '189', '201', '210'] },
    { niveau: 'CE1', difficulte: 2, minutes: 2, type: 'ordre', consigne: 'Range de la durée la plus courte à la plus longue', elements: ['une seconde', 'une minute', 'une heure', 'un jour'] },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'ordre', consigne: 'Range du plus petit au plus grand', elements: ['1 009', '1 090', '1 900', '9 001'] },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'ordre', consigne: 'Range du plus léger au plus lourd', elements: ['50 g', '500 g', '1 kg', '2 kg'] },
    { niveau: 'CE2', difficulte: 3, minutes: 3, type: 'ordre', consigne: 'Range du plus court au plus long', elements: ['5 mm', '5 cm', '50 cm', '5 m'] },
  ]),
];
