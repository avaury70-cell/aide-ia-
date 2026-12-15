import { useEffect } from 'react';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEtat } from '../etat/EtatApp';
import { AccueilEnfant } from '../ecrans/AccueilEnfant';
import { AccueilParent } from '../ecrans/AccueilParent';
import { ChoixMode } from '../ecrans/ChoixMode';
import { ConfigurationEnfant } from '../ecrans/configuration/ConfigurationEnfant';

/** Aiguillage selon le mode de l'appareil. */
export default function Accueil() {
  const etat = useEtat();

  // Toucher une notification ramène à l'accueil (les défis arrivent à l'étape 4).
  useEffect(() => {
    const abonnement = Notifications.addNotificationResponseReceivedListener(() => router.replace('/'));
    return () => abonnement.remove();
  }, []);

  if (!etat.pret) return null;
  switch (etat.configuration.mode) {
    case null:
      return <ChoixMode />;
    case 'parent':
      return <AccueilParent />;
    case 'enfant':
      return etat.configuration.configurationTerminee ? <AccueilEnfant /> : <ConfigurationEnfant />;
  }
}
