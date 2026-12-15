import * as Notifications from 'expo-notifications';

/**
 * Alerte locale « Plus que 5 minutes » avant la fin du temps d'écran (aucun serveur : la notification est
 * programmée sur l'iPhone de l'enfant). Si les notifications sont refusées ou absentes (aperçu web), rien ne se passe.
 */

const AVANCE_MS = 5 * 60000;
let idAlerte: string | null = null;

export async function annulerAlerteFin(): Promise<void> {
  const id = idAlerte;
  idAlerte = null;
  if (id) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}

/** Programme l'alerte 5 minutes avant `fin` (horodatage), en remplaçant la précédente. */
export async function programmerAlerteFin(fin: number | null, maintenant: number): Promise<void> {
  await annulerAlerteFin();
  if (fin === null) return;
  const secondes = Math.floor((fin - AVANCE_MS - maintenant) / 1000);
  if (secondes < 5) return;
  try {
    idAlerte = await Notifications.scheduleNotificationAsync({
      content: { title: 'Plus que 5 minutes', body: "Ton temps d'écran se termine bientôt. Pense à finir ce que tu fais." },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: secondes },
    });
  } catch {
    idAlerte = null;
  }
}
