import SwiftUI
import TGCore
import TGDesign

@main
struct TempsGagneApp: App {
    init() {
        Polices.enregistrer()
    }

    var body: some Scene {
        WindowGroup {
            RacineVue()
        }
    }
}
