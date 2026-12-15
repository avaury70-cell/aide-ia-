import SwiftUI
import TGCore
import TGDesign

/// En-tête d'un écran de configuration : mascotte, titre et explication.
struct EnTeteEtape: View {
    let mascotte: Mascotte
    var pose: PoseMarmotte = .repos
    var nomMarmotte = "Nino"
    let titre: String
    var texte: String?

    var body: some View {
        VStack(spacing: 14) {
            MascotteVue(mascotte, pose: pose, nomMarmotte: nomMarmotte)
                .frame(height: 130)
            Text(titre)
                .font(.tg(.titre))
                .foregroundStyle(Color.tg.encre)
                .multilineTextAlignment(.center)
                .accessibilityAddTraits(.isHeader)
            if let texte {
                Text(texte)
                    .font(.tg(.corps))
                    .foregroundStyle(Color.tg.texteSecondaire)
                    .multilineTextAlignment(.center)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: .infinity)
    }
}

/// Barre de progression « Étape 2 sur 5 ».
struct ProgressionEtapes: View {
    let numero: Int
    let total: Int

    var body: some View {
        VStack(spacing: 6) {
            HStack(spacing: 6) {
                ForEach(1...total, id: \.self) { i in
                    Capsule()
                        .fill(i <= numero ? Color.tg.violet : Color.tg.ombreSombre)
                        .frame(height: 6)
                }
            }
            Text("Étape \(numero) sur \(total)")
                .font(.tg(.legende))
                .foregroundStyle(Color.tg.texteSecondaire)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Étape \(numero) sur \(total)")
    }
}

/// Ligne d'explication avec une puce.
struct LigneInfo: View {
    let symbole: String
    let texte: String

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: symbole)
                .font(.system(size: 18, weight: .semibold))
                .foregroundStyle(Color.tg.violet)
                .frame(width: 26)
                .accessibilityHidden(true)
            Text(texte)
                .font(.tg(.corps))
                .foregroundStyle(Color.tg.encre)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
