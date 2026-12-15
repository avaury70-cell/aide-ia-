import Foundation

/// Couleur RVB définie par son code hexadécimal (« #6A47F5 »).
/// Sert de source unique pour la charte : TGDesign la convertit en `Color`,
/// et les tests vérifient les contrastes (accessibilité AA).
public struct CouleurHex: Equatable, Hashable, Sendable, CustomStringConvertible {
    public let rouge: Double
    public let vert: Double
    public let bleu: Double

    public init(_ hex: String) {
        let chiffres = hex.trimmingCharacters(in: CharacterSet(charactersIn: "# "))
        precondition(chiffres.count == 6, "Code couleur invalide : \(hex)")
        let valeur = UInt32(chiffres, radix: 16) ?? 0
        rouge = Double((valeur >> 16) & 0xFF) / 255
        vert = Double((valeur >> 8) & 0xFF) / 255
        bleu = Double(valeur & 0xFF) / 255
    }

    public var description: String {
        String(format: "#%02X%02X%02X", Int((rouge * 255).rounded()), Int((vert * 255).rounded()), Int((bleu * 255).rounded()))
    }

    /// Luminance relative (WCAG 2.x).
    public var luminance: Double {
        func canal(_ c: Double) -> Double {
            c <= 0.039_28 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * canal(rouge) + 0.7152 * canal(vert) + 0.0722 * canal(bleu)
    }

    /// Rapport de contraste WCAG entre deux couleurs (de 1 à 21).
    public func contraste(avec autre: CouleurHex) -> Double {
        let (clair, fonce) = luminance > autre.luminance ? (luminance, autre.luminance) : (autre.luminance, luminance)
        return (clair + 0.05) / (fonce + 0.05)
    }
}

/// Valeurs de la charte « Temps Gagné ».
public enum Charte {
    // Charte principale (« pâte à modeler »).
    public static let fond = CouleurHex("#EEE8FF")
    public static let fondParent = CouleurHex("#F6F3FF")
    public static let blanc = CouleurHex("#FFFFFF")
    public static let encre = CouleurHex("#2A2145")
    public static let texteSecondaire = CouleurHex("#5E5480")
    public static let violet = CouleurHex("#6A47F5")
    public static let violetPresse = CouleurHex("#4C2FD1")
    public static let peche = CouleurHex("#FFD7C2")
    public static let menthe = CouleurHex("#C9F0DE")
    public static let soleil = CouleurHex("#FFE69A")
    public static let ombreSombre = CouleurHex("#D2C8EE")
    public static let ombreClaire = CouleurHex("#FFFFFF")

    // Couleurs des tranches d'âge.
    public static let cabane = CouleurHex("#FFE0B8")
    public static let ile = CouleurHex("#CDEBFF")
    public static let soleilTranche = CouleurHex("#FFE6B0")
    public static let discussionHaut = CouleurHex("#241B45")
    public static let discussionBas = CouleurHex("#1A1433")
    public static let discussionAccentDebut = CouleurHex("#8B6BFF")
    public static let discussionAccentFin = CouleurHex("#FF8FB8")

    // Charte « orange » des écrans d'abonnement.
    public enum Abonnement {
        public static let orange = CouleurHex("#FF5A1F")
        public static let orangeOmbre = CouleurHex("#E8430A")
        public static let jaune = CouleurHex("#FFB21E")
        public static let bleuNuit = CouleurHex("#1E2A4A")
        public static let fond = CouleurHex("#FFFFFF")
    }

    // Formes.
    public static let rayonPetit: Double = 22
    public static let rayonMoyen: Double = 28
    public static let rayonGrand: Double = 36
    public static let ombreDecalage: Double = 8
    public static let ombreFlou: Double = 16
    /// Hauteur minimale des boutons chez les petits (3–8 ans).
    public static let hauteurBoutonPetits: Double = 60
    /// Hauteur minimale des boutons ailleurs (au-dessus des 44 pt recommandés par Apple).
    public static let hauteurBoutonStandard: Double = 52

    public static func fond(de tranche: TrancheAge) -> CouleurHex {
        switch tranche {
        case .cabane: cabane
        case .ile: ile
        case .soleil: soleilTranche
        case .discussion: discussionHaut
        }
    }

    public static func hauteurBouton(pour tranche: TrancheAge?) -> Double {
        switch tranche {
        case .cabane, .ile: hauteurBoutonPetits
        default: hauteurBoutonStandard
        }
    }
}

/// Seuils de contraste WCAG niveau AA.
public enum ContrasteAA {
    /// Texte courant.
    public static let texte: Double = 4.5
    /// Grand texte (≥ 18 pt, ou ≥ 14 pt en gras) et éléments graphiques.
    public static let grandTexte: Double = 3.0
}
