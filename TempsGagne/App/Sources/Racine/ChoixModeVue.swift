import SwiftUI
import TGCore
import TGDesign

/// Premier lancement : « Je suis le parent » ou « C'est le téléphone de mon enfant ».
struct ChoixModeVue: View {
    @Environment(EtatApp.self) private var etat
    @State private var confirmationEnfant = false

    var body: some View {
        ScrollView {
            VStack(spacing: 28) {
                EnTeteEtape(
                    mascotte: .marmotte,
                    pose: .chrono,
                    titre: "Bienvenue dans Temps Gagné",
                    texte: "Les jeux et les réseaux sont en pause. Ton enfant gagne des minutes d'écran en réussissant des défis."
                )
                .padding(.top, 20)

                Text("Sur quel iPhone es-tu ?")
                    .font(.tg(.sousTitre))
                    .foregroundStyle(Color.tg.encre)

                VStack(spacing: 18) {
                    carteChoix(
                        mascotte: .lumi,
                        titre: "Je suis le parent",
                        texte: "Sur ton iPhone : suivre le temps gagné, valider les tâches, régler les horaires."
                    ) {
                        etat.choisirMode(.parent)
                    }
                    carteChoix(
                        mascotte: .marmotte,
                        titre: "C'est le téléphone de mon enfant",
                        texte: "À configurer par toi, avec l'iPhone de ton enfant en main."
                    ) {
                        confirmationEnfant = true
                    }
                }
            }
            .padding(24)
        }
        .fondTG()
        .confirmationDialog("Configurer cet iPhone pour ton enfant ?", isPresented: $confirmationEnfant, titleVisibility: .visible) {
            Button("Oui, c'est l'iPhone de mon enfant") { etat.choisirMode(.enfant) }
            Button("Annuler", role: .cancel) {}
        } message: {
            Text("Cet iPhone doit être connecté au compte Apple de ton enfant, membre de ton Partage familial.")
        }
    }

    private func carteChoix(mascotte: Mascotte, titre: String, texte: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 16) {
                MascotteVue(mascotte, anime: false)
                    .frame(width: 64, height: 64)
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 6) {
                    Text(titre)
                        .font(.tg(.sousTitre))
                        .foregroundStyle(Color.tg.encre)
                    Text(texte)
                        .font(.tg(.legende))
                        .foregroundStyle(Color.tg.texteSecondaire)
                        .fixedSize(horizontal: false, vertical: true)
                }
                Spacer(minLength: 0)
                Image(systemName: "chevron.right")
                    .foregroundStyle(Color.tg.violet)
                    .accessibilityHidden(true)
            }
            .multilineTextAlignment(.leading)
            .padding(20)
            .pate()
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
    }
}
