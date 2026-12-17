import { Activite, Exercice } from '../core/exercices';
import { serie } from './outils';

/**
 * Cycle 4 (5e, 4e, 3e — 12 à 14 ans) : jeux ajoutés le 17/12/2026 pour que la route de l'île se répète
 * moins. Dans le cadre des programmes du cycle 4. À relire par un enseignant.
 */

export const ACTIVITES_CYCLE4_SUITE: Activite[] = [
  { id: 'c4-calcul', cycle: 4, titre: 'Calcul rapide', texte: 'Relatifs, priorités, puissances', mascotte: 'marmotte', emoji: '✖️', matiere: 'Mathématiques' },
  { id: 'c4-orthographe', cycle: 4, titre: 'Orthographe', texte: 'Accords et terminaisons', mascotte: 'lumi', emoji: '✏️', matiere: 'Français' },
  { id: 'c4-numerique', cycle: 4, titre: 'Numérique malin', texte: 'Sécurité et vie privée en ligne', mascotte: 'pixel', emoji: '🔒', matiere: 'Éducation aux médias' },
  { id: 'c4-geometrie', cycle: 4, titre: 'Géométrie', texte: 'Triangles, angles, aires', mascotte: 'pixel', emoji: '📐', matiere: 'Mathématiques' },
  { id: 'c4-anglais', cycle: 4, titre: 'English challenge', texte: 'Grammaire et vocabulaire', mascotte: 'lumi', emoji: '🇬🇧', matiere: 'Anglais' },
  { id: 'c4-pourcentages', cycle: 4, titre: 'Pourcentages', texte: 'Soldes, proportions, échelles', mascotte: 'tic', emoji: '🏷️', matiere: 'Mathématiques' },
  { id: 'c4-citoyen', cycle: 4, titre: 'Citoyenneté', texte: 'Droits, devoirs, République', mascotte: 'lenti', emoji: '⚖️', matiere: 'Enseignement moral et civique' },
  { id: 'c4-litterature', cycle: 4, titre: 'Culture littéraire', texte: 'Auteurs et œuvres', mascotte: 'lumi', emoji: '📚', matiere: 'Français' },
];

export const EXERCICES_CYCLE4_SUITE: Exercice[] = [
  ...serie(4, 'c4-calcul', 'Mathématiques', 'Nombres et calculs', [
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: '−5 + 8 = ?', choix: ['3', '−3', '13'], bonneReponse: 0 },
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: '2 + 3 × 4 = ?', choix: ['20', '14', '24'], bonneReponse: 1, explication: 'La multiplication passe avant l’addition : 2 + 12 = 14.' },
    { niveau: '5e', difficulte: 2, minutes: 2, type: 'choix', consigne: '−3 − 4 = ?', choix: ['1', '7', '−7'], bonneReponse: 2 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: '(−2) × (−6) = ?', choix: ['−12', '12', '−8'], bonneReponse: 1 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: '10³ = ?', choix: ['1 000', '30', '100'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: '2⁵ = ?', choix: ['10', '25', '32'], bonneReponse: 2 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Développe : 3(x + 2)', choix: ['3x + 2', '3x + 6', 'x + 6'], bonneReponse: 1 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Résous : 2x + 1 = 9', choix: ['x = 4', 'x = 5', 'x = 3,5'], bonneReponse: 0 },
  ]),
  ...serie(4, 'c4-orthographe', 'Français', 'Étude de la langue : orthographe grammaticale', [
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Il faut … ses devoirs avant de jouer.', choix: ['fini', 'finir', 'finit'], bonneReponse: 1 },
    { niveau: '5e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Elles sont … hier soir. (partir)', choix: ['parti', 'partis', 'parties'], bonneReponse: 2, explication: 'Avec « être », le participe passé s’accorde avec le sujet (elles : féminin pluriel).' },
    { niveau: '5e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Ils ont … leurs amis. (inviter)', choix: ['invité', 'invités', 'inviter'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Les fleurs que j’ai … sont belles. (cueillir)', choix: ['cueilli', 'cueillies', 'cueillis'], bonneReponse: 1, explication: 'Avec « avoir », on accorde avec le complément placé avant : « que » remplace « les fleurs ».' },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Je … venu si j’avais su.', choix: ['serais', 'serai'], bonneReponse: 0, explication: 'Avec « si j’avais su », on emploie le conditionnel : « je serais ».' },
    { niveau: '4e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Des chaussures … (marron)', choix: ['marrons', 'marron'], bonneReponse: 1, explication: 'Un nom utilisé comme couleur (marron, orange…) reste invariable.' },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Quoi qu’il …, je viendrai. (arriver)', choix: ['arrive', 'arrivent', 'arrivera'], bonneReponse: 0 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Elle s’est … les mains. (laver)', choix: ['lavée', 'lavé', 'lavées'], bonneReponse: 1, explication: 'Le complément « les mains » est placé après le verbe : pas d’accord.' },
  ]),
  ...serie(4, 'c4-numerique', 'Éducation aux médias', 'Éducation aux médias et à l’information : sécurité en ligne', [
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quel mot de passe est le plus sûr ?', choix: ['123456', 'monprenom', 'Lune!Velo7-Tigre'], bonneReponse: 2 },
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Un inconnu te demande ton adresse en ligne. Que fais-tu ?', choix: ['Je la donne', 'Je ne réponds pas et j’en parle à un adulte', 'Je lui donne mon numéro'], bonneReponse: 1 },
    { niveau: '5e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Ce que tu publies en ligne…', choix: ['peut rester longtemps et être copié', 'disparaît toujours au bout d’un jour', 'n’est vu que par toi'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: '« Tu as gagné un téléphone, clique vite ! » Ce message est sans doute…', choix: ['un vrai cadeau', 'un message de l’école', 'une arnaque'], bonneReponse: 2 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Face au cyberharcèlement, que faire ?', choix: ['Répondre par des insultes', 'En parler à un adulte de confiance, appeler le 3018', 'Ne rien dire'], bonneReponse: 1 },
    { niveau: '4e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Le « s » de « https » indique…', choix: ['une connexion chiffrée', 'un site gratuit', 'un site sans publicité'], bonneReponse: 0 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Sur un site, un cookie sert souvent à…', choix: ['protéger contre les virus', 'accélérer Internet', 'retenir des informations sur ta visite'], bonneReponse: 2 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'La double authentification, c’est…', choix: ['deux mots de passe identiques', 'un mot de passe plus un code reçu à part', 'se connecter deux fois'], bonneReponse: 1 },
  ]),
  ...serie(4, 'c4-geometrie', 'Mathématiques', 'Espace et géométrie ; grandeurs et mesures', [
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Dans un triangle, la somme des angles vaut…', choix: ['90°', '180°', '360°'], bonneReponse: 1 },
    { niveau: '5e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Un triangle a deux angles de 50° et 60°. Combien mesure le troisième ?', choix: ['70°', '80°', '90°'], bonneReponse: 0 },
    { niveau: '5e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Aire d’un triangle de base 8 cm et de hauteur 5 cm ?', choix: ['40 cm²', '13 cm²', '20 cm²'], bonneReponse: 2 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Triangle rectangle : les côtés de l’angle droit mesurent 6 et 8. L’hypoténuse mesure…', choix: ['14', '10', '12'], bonneReponse: 1, explication: 'Pythagore : 6² + 8² = 36 + 64 = 100, et √100 = 10.' },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Le périmètre d’un cercle de rayon r est…', choix: ['2 × π × r', 'π × r²', 'π × r'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Aire d’un disque de rayon 3 cm (π ≈ 3,14) ?', choix: ['18,84 cm²', '9,42 cm²', '28,26 cm²'], bonneReponse: 2 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Un agrandissement de rapport 2 multiplie les aires par…', choix: ['2', '4', '8'], bonneReponse: 1 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Volume d’un cube de 3 cm d’arête ?', choix: ['27 cm³', '9 cm³', '18 cm³'], bonneReponse: 0 },
  ]),
  ...serie(4, 'c4-anglais', 'Anglais', 'Langues vivantes : anglais', [
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Complète : « Yesterday, I … to the cinema. »', choix: ['go', 'went', 'going'], bonneReponse: 1 },
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Le comparatif de « big » est…', choix: ['bigger', 'more big', 'biggest'], bonneReponse: 0 },
    { niveau: '5e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Le pluriel de « child » est…', choix: ['childs', 'childrens', 'children'], bonneReponse: 2 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: '« Although » veut dire…', choix: ['parce que', 'bien que', 'donc'], bonneReponse: 1 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Complète : « If it rains, we … stay at home. »', choix: ['will', 'did', 'were'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: '« I have been waiting for an hour » veut dire…', choix: ['J’attendrai une heure', 'J’ai attendu hier', 'J’attends depuis une heure'], bonneReponse: 2 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Complète : « She has lived here … 2020. »', choix: ['for', 'since', 'during'], bonneReponse: 1, explication: '« since » + un point de départ (2020) ; « for » + une durée (3 years).' },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: '« I wish I could fly » exprime…', choix: ['un souhait', 'un ordre', 'une certitude'], bonneReponse: 0 },
  ]),
  ...serie(4, 'c4-pourcentages', 'Mathématiques', 'Nombres et calculs : proportionnalité', [
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Combien font 10 % de 50 € ?', choix: ['10 €', '5 €', '0,5 €'], bonneReponse: 1 },
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Combien font 50 % de 36 ?', choix: ['18', '12', '72'], bonneReponse: 0 },
    { niveau: '5e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Combien font les ¾ de 20 ?', choix: ['5', '12', '15'], bonneReponse: 2 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Un jean à 40 € est soldé à −25 %. Quel est son nouveau prix ?', choix: ['35 €', '30 €', '15 €'], bonneReponse: 1 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: '3 cahiers coûtent 6 €. Combien coûtent 7 cahiers ?', choix: ['14 €', '12 €', '21 €'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Dans une classe de 25 élèves, 20 % ont un chat. Combien d’élèves ?', choix: ['4', '20', '5'], bonneReponse: 2 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Un prix augmente de 10 %, puis baisse de 10 %. Au final, il est…', choix: ['revenu au départ', 'plus bas qu’au départ', 'plus haut qu’au départ'], bonneReponse: 1, explication: '100 € → 110 € → 99 € : il a un peu baissé.' },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Sur une carte à l’échelle 1/100 000, 1 cm représente…', choix: ['1 km', '100 m', '10 km'], bonneReponse: 0 },
  ]),
  ...serie(4, 'c4-citoyen', 'Enseignement moral et civique', 'EMC : la République et ses valeurs', [
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Quelle est la devise de la République française ?', choix: ['Paix, Union, Force', 'Liberté, Égalité, Fraternité', 'Honneur et Patrie'], bonneReponse: 1 },
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'À partir de quel âge peut-on voter en France ?', choix: ['18 ans', '16 ans', '21 ans'], bonneReponse: 0 },
    { niveau: '5e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Qui vote les lois en France ?', choix: ['le maire', 'le préfet', 'le Parlement'], bonneReponse: 2 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'La Convention internationale des droits de l’enfant a été adoptée en…', choix: ['1789', '1989', '2009'], bonneReponse: 1 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'L’hymne national français s’appelle…', choix: ['La Marseillaise', 'Le Chant du départ', 'L’Internationale'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'La laïcité, c’est…', choix: ['l’interdiction de toute religion', 'une religion d’État', 'la liberté de croire ou de ne pas croire, avec un État neutre'], bonneReponse: 2 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Combien de temps dure le mandat du président de la République ?', choix: ['4 ans', '5 ans', '7 ans'], bonneReponse: 1 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Le Parlement est formé de…', choix: ['l’Assemblée nationale et du Sénat', 'du gouvernement et du président', 'de tous les maires'], bonneReponse: 0 },
  ]),
  ...serie(4, 'c4-litterature', 'Français', 'Culture littéraire et artistique', [
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Qui a écrit « Le Bourgeois gentilhomme » ?', choix: ['Victor Hugo', 'Molière', 'Jules Verne'], bonneReponse: 1 },
    { niveau: '5e', difficulte: 1, minutes: 2, type: 'choix', consigne: 'Les chevaliers de la Table ronde servent le roi…', choix: ['Arthur', 'Louis XIV', 'Charlemagne'], bonneReponse: 0 },
    { niveau: '5e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Qui a écrit « Vingt mille lieues sous les mers » ?', choix: ['Molière', 'Émile Zola', 'Jules Verne'], bonneReponse: 2 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Qui a écrit « Les Misérables » ?', choix: ['Émile Zola', 'Victor Hugo', 'Honoré de Balzac'], bonneReponse: 1 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Un texte écrit pour être joué sur scène est…', choix: ['une pièce de théâtre', 'un roman', 'un poème'], bonneReponse: 0 },
    { niveau: '4e', difficulte: 2, minutes: 2, type: 'choix', consigne: 'Une comparaison utilise souvent le mot…', choix: ['donc', 'mais', 'comme'], bonneReponse: 2 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Qui a écrit « Le Petit Prince » ?', choix: ['Albert Camus', 'Antoine de Saint-Exupéry', 'Victor Hugo'], bonneReponse: 1 },
    { niveau: '3e', difficulte: 3, minutes: 3, type: 'choix', consigne: 'Un récit où l’auteur raconte sa propre vie est…', choix: ['une autobiographie', 'une fable', 'une épopée'], bonneReponse: 0 },
  ]),
];
