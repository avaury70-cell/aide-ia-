import { Redirect } from 'expo-router';

/** Adresse inconnue (lien cassé, aperçu Snack…) : retour à l'accueil. */
export default function Introuvable() {
  return <Redirect href="/" />;
}
