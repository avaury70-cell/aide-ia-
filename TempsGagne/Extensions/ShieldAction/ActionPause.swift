import ManagedSettings
import UserNotifications
import TGCore

/// Extension ShieldAction : réagit aux boutons de l'écran de pause.
///
/// Apple ne permet pas à un écran de pause d'ouvrir directement une app.
/// « Gagner du temps » ferme donc l'app en pause et envoie une notification :
/// en la touchant, l'enfant arrive sur ses défis.
final class ActionPause: ShieldActionDelegate {
    private let stockage = StockagePartage.appGroup()

    override func handle(action: ShieldAction, for application: ApplicationToken, completionHandler: @escaping (ShieldActionResponse) -> Void) {
        traiter(action, completionHandler)
    }

    override func handle(action: ShieldAction, for webDomain: WebDomainToken, completionHandler: @escaping (ShieldActionResponse) -> Void) {
        traiter(action, completionHandler)
    }

    override func handle(action: ShieldAction, for category: ActivityCategoryToken, completionHandler: @escaping (ShieldActionResponse) -> Void) {
        traiter(action, completionHandler)
    }

    private func traiter(_ action: ShieldAction, _ terminer: @escaping (ShieldActionResponse) -> Void) {
        switch action {
        case .primaryButtonPressed:
            stockage.noter(EvenementJournal(genre: .demandeGagnerDuTemps))
            envoyerNotificationDefis { terminer(.close) }
        case .secondaryButtonPressed:
            stockage.noter(EvenementJournal(genre: .fermeturePause))
            terminer(.close)
        @unknown default:
            terminer(.close)
        }
    }

    private func envoyerNotificationDefis(puis suite: @escaping () -> Void) {
        let contenu = UNMutableNotificationContent()
        contenu.title = "Prêt à gagner du temps ?"
        contenu.body = "Touche ici pour choisir un défi."
        contenu.sound = nil
        contenu.userInfo = ["destination": "defis"]
        let demande = UNNotificationRequest(identifier: Identifiants.Notification.gagnerDuTemps, content: contenu, trigger: nil)
        UNUserNotificationCenter.current().add(demande) { _ in suite() }
    }
}
