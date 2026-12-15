import { useEffect } from 'react';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEtat } from '../etat/EtatApp';
import { EspaceEnfant } from '../ecrans/enfant/EspaceEnfant';
import { AccueilParent } from '../ecrans/AccueilParent';
import { ChoixMode } from '../ecrans/ChoixMode';
import { ConfigurationEnfant } from '../ecrans/configuration/ConfigurationEnfant';

/** Aiguillage selon le mode de l'appareil. */
export default function Accueil() {
  const etat = useEtat();

  // Toucher une notification ramène à l'accueil.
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
      return etat.configuration.configurationTerminee ? <EspaceEnfant /> : <ConfigurationEnfant />;
  }
}
