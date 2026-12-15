import DeviceActivity
import ManagedSettings
import Foundation
import TGCore

/// Extension DeviceActivityMonitor : réveillée par le système au début et à la fin des horaires
/// (école, repas, nuit) et quand l'enfant a consommé ses minutes gagnées.
///
/// Étape 1 : squelette. Le moteur des minutes (étape 3) remettra la pause ici
/// quand les minutes gagnées sont écoulées, et gérera le mode nuit.
final class MoniteurActivite: DeviceActivityMonitor {
    private let magasin = ManagedSettingsStore()

    override func intervalDidStart(for activity: DeviceActivityName) {
        super.intervalDidStart(for: activity)
        // Étape 3 : appliquer les règles de l'horaire qui commence (école, repas, nuit).
    }

    override func intervalDidEnd(for activity: DeviceActivityName) {
        super.intervalDidEnd(for: activity)
        // Étape 3 : lever les règles de l'horaire qui se termine.
    }

    override func eventDidReachThreshold(_ event: DeviceActivityEvent.Name, activity: DeviceActivityName) {
        super.eventDidReachThreshold(event, activity: activity)
        // Étape 3 : les minutes gagnées sont écoulées → remettre la pause sur les apps choisies.
    }
}
