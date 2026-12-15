#if canImport(SwiftUI)
import SwiftUI
import CoreText

/// Polices embarquées : Quicksand (500, 600, 700) pour l'app, Baloo 2 (500 à 800) pour l'abonnement.
/// Licence SIL Open Font License (fichiers OFL-*.txt à côté des polices).
public enum Polices {
    private static let enregistrement: Void = {
        let urls = Bundle.module.urls(forResourcesWithExtension: "ttf", subdirectory: "Fonts") ?? []
        for url in urls {
            CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
        }
    }()

    /// À appeler une fois au lancement (app et extensions). Sans effet aux appels suivants.
    public static func enregistrer() {
        _ = enregistrement
    }
}

/// Styles de texte de la charte. Chacun suit la taille de texte choisie par l'utilisateur (Dynamic Type).
public enum StyleTexte: Sendable {
    case grandTitre, titre, sousTitre, corps, corpsFort, legende, bouton, grandChiffre

    var police: String {
        switch self {
        case .grandTitre, .titre, .bouton, .grandChiffre: "Quicksand-Bold"
        case .sousTitre, .corpsFort: "Quicksand-SemiBold"
        case .corps, .legende: "Quicksand-Medium"
        }
    }

    var taille: CGFloat {
        switch self {
        case .grandTitre: 34
        case .titre: 26
        case .sousTitre: 20
        case .corps, .corpsFort: 17
        case .legende: 14
        case .bouton: 19
        case .grandChiffre: 56
        }
    }

    var reference: Font.TextStyle {
        switch self {
        case .grandTitre, .grandChiffre: .largeTitle
        case .titre: .title
        case .sousTitre: .title3
        case .corps, .corpsFort: .body
        case .legende: .footnote
        case .bouton: .headline
        }
    }
}

public enum PoidsBaloo: String, Sendable {
    case medium = "Baloo2-Medium"
    case semiBold = "Baloo2-SemiBold"
    case bold = "Baloo2-Bold"
    case extraBold = "Baloo2-ExtraBold"
}

public extension Font {
    /// Police Quicksand de la charte : `.font(.tg(.titre))`.
    static func tg(_ style: StyleTexte) -> Font {
        .custom(style.police, size: style.taille, relativeTo: style.reference)
    }

    /// Police Baloo 2 des écrans d'abonnement.
    static func baloo(_ taille: CGFloat, _ poids: PoidsBaloo = .bold, relativeTo reference: Font.TextStyle = .body) -> Font {
        .custom(poids.rawValue, size: taille, relativeTo: reference)
    }
}
#endif
