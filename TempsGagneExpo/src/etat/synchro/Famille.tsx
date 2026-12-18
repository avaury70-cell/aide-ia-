import { ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { contexteDurable } from '../../ui/contexteDurable';
import { AppState } from 'react-native';
import { Commande, GenreCommande, ValeurCommande, texteErreurServeur } from '../../core/synchro';
import { useEtat } from '../EtatApp';
import { ReglagesJeu } from '../Progression';
import { CLES_JEU, Stockage } from '../stockage';
import { liaisonConfiguree } from './config';
import { EnfantServeur, Serveur } from './serveur';

/** Sur l'iPhone du parent : la famille à laquelle il appartient. */
export type LiaisonParent = { familleId: string };

type Famille = {
  configuree: boolean;
  pret: boolean;
  liaison: LiaisonParent | null;
  enfants: EnfantServeur[];
  /** Commandes envoyées depuis cet iPhone, pas encore vues sur le serveur (aperçu immédiat). */
  envois: Record<string, Commande[]>;
  derniereMaj: number | null;
  erreur: string | null;
  creerFamille(): Promise<string | null>;
  rejoindre(code: string): Promise<string | null>;
  nouveauCode(pour: 'parent' | 'enfant'): Promise<{ code: string | null; erreur: string | null }>;
  actualiser(): Promise<void>;
  envoyer(enfantId: string, genre: GenreCommande, valeur: ValeurCommande): void;
  changerReglages(enfantId: string, reglages: ReglagesJeu): void;
  retirerEnfant(enfantId: string): Promise<string | null>;
  quitter(): void;
};

const Contexte = contexteDurable<Famille | null>('famille', null);

export function useFamille(): Famille {
  const f = useContext(Contexte);
  if (!f) throw new Error('useFamille doit être utilisé dans <FournisseurFamille>');
  return f;
}

const INTERVALLE_MS = 10000;
const message = (x: unknown) => texteErreurServeur(x instanceof Error ? x.message : '');

export function FournisseurFamille({ children }: { children: ReactNode }) {
  const etat = useEtat();
  const configuree = liaisonConfiguree();
  const [pret, setPret] = useState(false);
  const [liaison, setLiaison] = useState<LiaisonParent | null>(null);
  const [enfants, setEnfants] = useState<EnfantServeur[]>([]);
  const [envois, setEnvois] = useState<Record<string, Commande[]>>({});
  const [derniereMaj, setDerniereMaj] = useState<number | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  /** Heure de la dernière écriture : une lecture commencée avant est ignorée (elle montrerait l'ancien état). */
  const derniereEcriture = useRef(0);
  const prochainEnvoi = useRef(-1);

  const changerLiaison = useCallback((l: LiaisonParent | null) => {
    setLiaison(l);
    Stockage.ecrireJeu(CLES_JEU.liaisonParent, l);
  }, []);

  useEffect(() => {
    Stockage.lireJeu<LiaisonParent | null>(CLES_JEU.liaisonParent, null).then((l) => {
      setLiaison(l);
      setPret(true);
    });
  }, []);

  // « Tout effacer sur cet iPhone » : la famille est oubliée ici aussi.
  const efface = etat.configuration.mode === null && !etat.profil;
  useEffect(() => {
    if (efface && pret) {
      setLiaison(null);
      setEnfants([]);
    }
  }, [efface, pret]);

  const actualiser = useCallback(async () => {
    if (!configuree) return;
    const debut = Date.now();
    try {
      const liste = await Serveur.listeEnfants();
      if (debut < derniereEcriture.current) return;
      setEnfants(liste);
      setDerniereMaj(Date.now());
      setErreur(null);
    } catch (x) {
      const m = x instanceof Error ? x.message : '';
      if (m.indexOf('pas_de_famille') >= 0) {
        changerLiaison(null);
        setEnfants([]);
      }
      setErreur(message(x));
    }
  }, [configuree, changerLiaison]);

  const actif = configuree && liaison !== null && etat.configuration.mode === 'parent';
  useEffect(() => {
    if (!actif) return;
    actualiser();
    const id = setInterval(actualiser, INTERVALLE_MS);
    const abonnement = AppState.addEventListener('change', (s) => {
      if (s === 'active') actualiser();
    });
    return () => {
      clearInterval(id);
      abonnement.remove();
    };
  }, [actif, actualiser]);

  const valeur: Famille = {
    configuree,
    pret,
    liaison,
    enfants,
    envois,
    derniereMaj,
    erreur,

    async creerFamille() {
      try {
        changerLiaison({ familleId: await Serveur.creerFamille() });
        return null;
      } catch (x) {
        return message(x);
      }
    },

    async rejoindre(code) {
      try {
        changerLiaison({ familleId: await Serveur.rejoindreCommeParent(code) });
        return null;
      } catch (x) {
        return message(x);
      }
    },

    async nouveauCode(pour) {
      try {
        return { code: await Serveur.nouveauCode(pour), erreur: null };
      } catch (x) {
        return { code: null, erreur: message(x) };
      }
    },

    actualiser,

    envoyer(enfantId, genre, valeur) {
      // Aperçu immédiat : la commande est montrée comme faite, en attendant l'iPhone de l'enfant.
      const local: Commande = { id: prochainEnvoi.current--, genre, valeur };
      setEnvois((e) => ({ ...e, [enfantId]: [...(e[enfantId] ?? []), local] }));
      derniereEcriture.current = Date.now();
      const retirerLocal = () => setEnvois((e) => ({ ...e, [enfantId]: (e[enfantId] ?? []).filter((c) => c.id !== local.id) }));
      Serveur.ajouterCommande(enfantId, genre, valeur)
        .then((id) => {
          // La commande est maintenant dans la liste du serveur (avec son vrai numéro).
          derniereEcriture.current = Date.now();
          setEnfants((l) => l.map((x) => (x.id === enfantId ? { ...x, commandes: [...x.commandes, { id, genre, valeur }] } : x)));
          retirerLocal();
          setErreur(null);
        })
        .catch((x) => {
          retirerLocal();
          setErreur(message(x));
        });
    },

    changerReglages(enfantId, reglages) {
      derniereEcriture.current = Date.now();
      setEnfants((l) => l.map((x) => (x.id === enfantId ? { ...x, reglages: reglages as unknown as Record<string, unknown> } : x)));
      Serveur.majReglages(enfantId, reglages)
        .then((version) => {
          derniereEcriture.current = Date.now();
          setEnfants((l) => l.map((x) => (x.id === enfantId ? { ...x, version } : x)));
          setErreur(null);
        })
        .catch((x) => {
          setErreur(message(x));
          actualiser();
        });
    },

    async retirerEnfant(enfantId) {
      try {
        await Serveur.supprimerEnfant(enfantId);
        setEnfants((l) => l.filter((x) => x.id !== enfantId));
        return null;
      } catch (x) {
        return message(x);
      }
    },

    quitter() {
      changerLiaison(null);
      setEnfants([]);
    },
  };

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}
