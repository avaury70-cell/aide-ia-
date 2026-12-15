import SwiftUI
import TGCore
import TGDesign

/// Espace parent sur l'iPhone du parent (provisoire).
/// L'inscription complète, la liaison avec l'iPhone de l'enfant (CloudKit) et le suivi
/// arrivent aux étapes 3, 6 et 8.
struct AccueilParentVue: View {
    @Environment(EtatApp.self) private var etat
    @State private var confirmationChangement = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    EnTeteEtape(
                        mascotte: .lumi,
                        titre: "Bienvenue !",
                        texte: "Pour commencer, configure l'iPhone de ton enfant."
                    )

                    CartePate {
                        VStack(alignment: .leading, spacing: 14) {
                            Text("Configurer l'iPhone de ton enfant")
                                .font(.tg(.sousTitre))
                                .foregroundStyle(Color.tg.encre)
                            LigneInfo(symbole: "1.circle.fill", texte: "Vérifie que ton enfant fait partie de ton Partage familial (Réglages > ton nom > Famille).")
                            LigneInfo(symbole: "2.circle.fill", texte: "Sur son iPhone, installe Temps Gagné et choisis « C'est le téléphone de mon enfant ».")
                            LigneInfo(symbole: "3.circle.fill", texte: "Laisse-toi guider : autorisation, code parent, choix des apps à mettre en pause.")
                        }
                    }

                    CartePate(couleur: Color.tg.soleil) {
                        VStack(alignment: .leading, spacing: 8) {
                            Pastille("Bientôt", couleur: Color.tg.carte)
                            Text("Ici, tu suivras le temps gagné, valideras les tâches et régleras les horaires de tes enfants.")
                                .font(.tg(.corps))
                                .foregroundStyle(Color.tg.encre)
                        }
                    }

                    NavigationLink("Voir la charte et la bande") { CatalogueCharteVue() }
                        .buttonStyle(.secondaire)

                    Button("Ce n'est pas mon iPhone") { confirmationChangement = true }
                        .font(.tg(.corpsFort))
                        .frame(maxWidth: .infinity)
                }
                .padding(24)
            }
            .fondTG(parent: true)
            .navigationTitle("Temps Gagné")
            .confirmationDialog("Revenir au choix de l'iPhone ?", isPresented: $confirmationChangement, titleVisibility: .visible) {
                Button("Revenir au choix", role: .destructive) { etat.reinitialiser() }
                Button("Annuler", role: .cancel) {}
            }
        }
    }
}
