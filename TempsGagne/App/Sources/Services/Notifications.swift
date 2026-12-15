import UIKit
import UserNotifications
import TGCore

/// Reçoit le toucher sur la notification « Gagner du temps » envoyée par l'écran de pause.
final class DelegueApp: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    /// Appelé quand l'enfant touche la notification : l'app doit ouvrir les défis.
    var surDemandeDefis: (() -> Void)?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        if response.notification.request.identifier == Identifiants.Notification.gagnerDuTemps {
            await MainActor.run { surDemandeDefis?() }
        }
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        [.banner, .list]
    }
}

enum Notifications {
    /// Demande l'accord pour afficher des notifications (sans son ni pastille).
    static func demanderAutorisation() async {
        _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert])
    }
}
