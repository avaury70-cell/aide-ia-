import SwiftUI
import TGCore
import TGDesign

@main
struct TempsGagneApp: App {
    @UIApplicationDelegateAdaptor(DelegueApp.self) private var delegue
    @State private var etat = EtatApp()

    init() {
        Polices.enregistrer()
    }

    var body: some Scene {
        WindowGroup {
            RacineVue()
                .environment(etat)
                .tint(Color.tg.violet)
                .onAppear {
                    delegue.surDemandeDefis = { [etat] in etat.demandeDefis = true }
                }
        }
    }
}
