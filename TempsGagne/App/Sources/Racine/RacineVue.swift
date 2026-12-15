import SwiftUI
import TGCore
import TGDesign

/// Écran d'accueil provisoire (étape 1).
/// Le choix du mode parent / enfant et l'inscription arrivent à l'étape 2.
struct RacineVue: View {
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 28) {
                    MascotteVue(.marmotte, pose: .chrono, nomMarmotte: "Nino")
                        .frame(height: 180)
                        .padding(.top, 24)

                    VStack(spacing: 8) {
                        Text("Temps Gagné")
                            .font(.tg(.grandTitre))
                            .foregroundStyle(Color.tg.encre)
                            .accessibilityAddTraits(.isHeader)
                        Text("Les écrans en pause, les minutes se gagnent en apprenant.")
                            .font(.tg(.corps))
                            .foregroundStyle(Color.tg.texteSecondaire)
                            .multilineTextAlignment(.center)
                    }

                    CartePate {
                        VStack(alignment: .leading, spacing: 10) {
                            Pastille("Étape 1", couleur: Color.tg.soleil)
                            Text("Le choix « Je suis le parent » ou « C'est le téléphone de mon enfant » arrive à l'étape 2.")
                                .font(.tg(.corps))
                                .foregroundStyle(Color.tg.encre)
                        }
                    }

                    NavigationLink("Voir la charte et la bande") {
                        CatalogueCharteVue()
                    }
                    .buttonStyle(.principal)
                }
                .padding(24)
            }
            .fondTG()
        }
        .tint(Color.tg.violet)
    }
}

#Preview {
    RacineVue()
}
