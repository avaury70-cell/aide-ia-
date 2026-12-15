#if canImport(SwiftUI)
import SwiftUI
import TGCore

public extension Color {
    init(_ hex: CouleurHex) {
        self.init(.sRGB, red: hex.rouge, green: hex.vert, blue: hex.bleu, opacity: 1)
    }

    /// Couleurs de la charte : `Color.tg.violet`, `Color.tg.encre`…
    static let tg = PaletteTG()
}

public struct PaletteTG {
    public let fond = Color(Charte.fond)
    public let fondParent = Color(Charte.fondParent)
    public let carte = Color(Charte.blanc)
    public let encre = Color(Charte.encre)
    public let texteSecondaire = Color(Charte.texteSecondaire)
    public let violet = Color(Charte.violet)
    public let violetPresse = Color(Charte.violetPresse)
    public let peche = Color(Charte.peche)
    public let menthe = Color(Charte.menthe)
    public let soleil = Color(Charte.soleil)
    public let ombreSombre = Color(Charte.ombreSombre)
    public let ombreClaire = Color(Charte.ombreClaire)

    public let cabane = Color(Charte.cabane)
    public let ile = Color(Charte.ile)
    public let soleilTranche = Color(Charte.soleilTranche)

    /// Fond sombre de l'interface « discussion » (12–14 ans).
    public let discussion = LinearGradient(
        colors: [Color(Charte.discussionHaut), Color(Charte.discussionBas)],
        startPoint: .top, endPoint: .bottom
    )
    /// Accent dégradé de l'interface « discussion ».
    public let accentDiscussion = LinearGradient(
        colors: [Color(Charte.discussionAccentDebut), Color(Charte.discussionAccentFin)],
        startPoint: .leading, endPoint: .trailing
    )

    /// Charte « orange » des écrans d'abonnement.
    public let abonnement = PaletteAbonnement()

    public func fond(de tranche: TrancheAge) -> Color { Color(Charte.fond(de: tranche)) }
}

public struct PaletteAbonnement {
    public let orange = Color(Charte.Abonnement.orange)
    public let orangeOmbre = Color(Charte.Abonnement.orangeOmbre)
    public let jaune = Color(Charte.Abonnement.jaune)
    public let bleuNuit = Color(Charte.Abonnement.bleuNuit)
    public let fond = Color(Charte.Abonnement.fond)
}

// MARK: - Tranche d'âge dans l'environnement SwiftUI

private struct CleTrancheAge: EnvironmentKey {
    static let defaultValue: TrancheAge? = nil
}

public extension EnvironmentValues {
    /// Tranche d'âge de l'interface affichée (`nil` côté parent). Règle la taille des boutons, etc.
    var trancheAge: TrancheAge? {
        get { self[CleTrancheAge.self] }
        set { self[CleTrancheAge.self] = newValue }
    }
}
#endif
