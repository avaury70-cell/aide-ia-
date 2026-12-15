import SwiftUI
import TGCore
import TGDesign

/// Pavé numérique pour saisir le code parent (4 chiffres, points de progression).
struct ClavierCode: View {
    let titre: String
    var message: String?
    var messageErreur: String?
    /// Appelé quand les 4 chiffres sont saisis. La saisie est ensuite effacée.
    let surCodeComplet: (String) -> Void

    @State private var saisie = ""

    private let touches = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"]

    var body: some View {
        VStack(spacing: 24) {
            VStack(spacing: 8) {
                Text(titre)
                    .font(.tg(.titre))
                    .foregroundStyle(Color.tg.encre)
                    .multilineTextAlignment(.center)
                    .accessibilityAddTraits(.isHeader)
                if let message {
                    Text(message)
                        .font(.tg(.corps))
                        .foregroundStyle(Color.tg.texteSecondaire)
                        .multilineTextAlignment(.center)
                }
            }

            HStack(spacing: 18) {
                ForEach(0..<CodeParent.longueur, id: \.self) { i in
                    Circle()
                        .fill(i < saisie.count ? Color.tg.violet : Color.tg.carte)
                        .frame(width: 18, height: 18)
                        .overlay(Circle().strokeBorder(Color.tg.violet, lineWidth: 2))
                }
            }
            .accessibilityElement()
            .accessibilityLabel("\(saisie.count) chiffre\(saisie.count > 1 ? "s" : "") sur 4 saisi\(saisie.count > 1 ? "s" : "")")

            if let messageErreur {
                Text(messageErreur)
                    .font(.tg(.corpsFort))
                    .foregroundStyle(Color.tg.violetPresse)
                    .multilineTextAlignment(.center)
                    .accessibilityAddTraits(.updatesFrequently)
            }

            LazyVGrid(columns: Array(repeating: GridItem(.fixed(78), spacing: 22), count: 3), spacing: 16) {
                ForEach(touches, id: \.self) { touche in
                    if touche.isEmpty {
                        Color.clear.frame(width: 78, height: 78)
                    } else {
                        Button {
                            appuyer(touche)
                        } label: {
                            Text(touche)
                                .font(.tg(.titre))
                                .foregroundStyle(Color.tg.encre)
                                .frame(width: 78, height: 78)
                                .pate(rayon: 39)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(touche == "⌫" ? "Effacer" : touche)
                    }
                }
            }
        }
    }

    private func appuyer(_ touche: String) {
        if touche == "⌫" {
            if !saisie.isEmpty { saisie.removeLast() }
            return
        }
        guard saisie.count < CodeParent.longueur else { return }
        saisie.append(touche)
        if saisie.count == CodeParent.longueur {
            let code = saisie
            Task { @MainActor in
                try? await Task.sleep(for: .milliseconds(150))
                saisie = ""
                surCodeComplet(code)
            }
        }
    }
}

/// Écran de vérification du code parent, avec blocage progressif.
struct VerificationCodeParentVue: View {
    @Environment(EtatApp.self) private var etat
    var titre = "Code parent"
    var message: String? = "Seul ton parent connaît ce code."
    let surSucces: () -> Void

    @State private var erreur: String?

    var body: some View {
        ClavierCode(titre: titre, message: message, messageErreur: erreur) { code in
            switch etat.verifierCodeParent(code) {
            case .bon:
                erreur = nil
                surSucces()
            case .mauvais(let restants):
                erreur = "Ce n'est pas le bon code. Encore \(restants) essai\(restants > 1 ? "s" : "")."
            case .bloque(let date):
                let secondes = max(1, Int(date.timeIntervalSinceNow.rounded(.up)))
                erreur = secondes >= 60
                    ? "Trop d'essais. Réessaie dans \(Int((Double(secondes) / 60).rounded(.up))) min."
                    : "Trop d'essais. Réessaie dans \(secondes) s."
            }
        }
    }
}
