import SwiftUI
import TGCore
import TGDesign

/// Aiguillage selon le mode de l'appareil.
struct RacineVue: View {
    @Environment(EtatApp.self) private var etat

    var body: some View {
        Group {
            switch etat.configuration.mode {
            case nil:
                ChoixModeVue()
            case .parent:
                AccueilParentVue()
            case .enfant:
                if etat.configuration.configurationTerminee {
                    AccueilEnfantVue()
                } else {
                    ConfigurationEnfantVue()
                }
            }
        }
        .animation(.easeInOut(duration: 0.3), value: etat.configuration.mode)
        .animation(.easeInOut(duration: 0.3), value: etat.configuration.configurationTerminee)
    }
}
