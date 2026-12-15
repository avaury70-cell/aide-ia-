import Foundation

/// Textes de l'app où le nom de la marmotte est remplacé par celui choisi par l'enfant.
///
/// Balises reconnues :
/// - `{marmotte}` → « Nino »
/// - `{de marmotte}` → « de Nino » ou « d'Éclair » (élision devant une voyelle)
/// - `{que marmotte}` → « que Nino » ou « qu'Orion »
public enum Gabarit {
    public static func rendre(_ texte: String, marmotte nom: String) -> String {
        let elide = commenceParVoyelle(nom)
        return texte
            .replacingOccurrences(of: "{de marmotte}", with: elide ? "d'\(nom)" : "de \(nom)")
            .replacingOccurrences(of: "{que marmotte}", with: elide ? "qu'\(nom)" : "que \(nom)")
            .replacingOccurrences(of: "{marmotte}", with: nom)
    }

    static func commenceParVoyelle(_ mot: String) -> Bool {
        guard let premiere = mot.first else { return false }
        let base = String(premiere).folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr_FR"))
        return ["a", "e", "i", "o", "u", "y"].contains(base.lowercased())
    }
}
