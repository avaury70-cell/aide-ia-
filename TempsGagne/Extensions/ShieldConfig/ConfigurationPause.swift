import ManagedSettings
import ManagedSettingsUI
import SwiftUI
import UIKit
import TGCore
import TGDesign

/// Extension ShieldConfiguration : l'écran de pause qui s'affiche à la place d'une app en pause,
/// aux couleurs de Temps Gagné, avec Lenti le paresseux.
final class ConfigurationPause: ShieldConfigurationDataSource {
    override func configuration(shielding application: Application) -> ShieldConfiguration {
        ecranPause(nomApp: application.localizedDisplayName)
    }

    override func configuration(shielding application: Application, in category: ActivityCategory) -> ShieldConfiguration {
        ecranPause(nomApp: application.localizedDisplayName)
    }

    override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration {
        ecranPause(nomApp: webDomain.domain)
    }

    override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory) -> ShieldConfiguration {
        ecranPause(nomApp: webDomain.domain)
    }

    private func ecranPause(nomApp: String?) -> ShieldConfiguration {
        let titre = nomApp.map { "\($0) est en pause" } ?? "C'est la pause"
        return ShieldConfiguration(
            backgroundBlurStyle: .systemUltraThinMaterialLight,
            backgroundColor: UIColor(Color.tg.fond),
            icon: Self.iconeLenti,
            title: .init(text: titre, color: UIColor(Color.tg.encre)),
            subtitle: .init(text: "Lenti fait une sieste. Réussis un défi pour gagner du temps d'écran !", color: UIColor(Color.tg.texteSecondaire)),
            primaryButtonLabel: .init(text: "Gagner du temps", color: .white),
            primaryButtonBackgroundColor: UIColor(Color.tg.violet),
            secondaryButtonLabel: .init(text: "Plus tard", color: UIColor(Color.tg.violet))
        )
    }

    /// Lenti dessiné une seule fois. Le rendu SwiftUI doit se faire sur le fil principal :
    /// si ce n'est pas le cas, l'écran s'affiche sans icône plutôt que de risquer un plantage.
    private static let iconeLenti: UIImage? = {
        guard Thread.isMainThread else { return nil }
        return MainActor.assumeIsolated {
            let rendu = ImageRenderer(content: MascotteVue(.lenti, pose: .dodo, anime: false).frame(width: 120, height: 120))
            rendu.scale = 3
            return rendu.uiImage
        }
    }()
}
