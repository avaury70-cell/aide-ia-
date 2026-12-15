import Foundation

/// Code parent à 4 chiffres : il protège l'espace parent sur l'iPhone de l'enfant.
/// Il n'est jamais stocké en clair : seule son empreinte (SHA-256 salée, étirée) est gardée.
public struct CodeParent: Codable, Equatable, Sendable {
    public static let longueur = 4
    static let iterations = 2_000

    public let sel: String
    public let empreinte: String

    public enum Erreur: Error, Equatable, Sendable {
        case format
        case tropSimple
        case confirmationDifferente

        public var message: String {
            switch self {
            case .format: "Le code doit faire 4 chiffres."
            case .tropSimple: "Ce code est trop facile à deviner. Choisis-en un autre."
            case .confirmationDifferente: "Les deux codes ne sont pas identiques."
            }
        }
    }

    /// Crée un code à partir de la saisie et de sa confirmation.
    public static func creer(_ code: String, confirmation: String, sel: String = CodeParent.nouveauSel()) -> Result<CodeParent, Erreur> {
        guard code.count == longueur, code.allSatisfy({ $0.isASCII && $0.isNumber }) else { return .failure(.format) }
        guard !estTropSimple(code) else { return .failure(.tropSimple) }
        guard code == confirmation else { return .failure(.confirmationDifferente) }
        return .success(CodeParent(sel: sel, empreinte: empreinte(code, sel: sel)))
    }

    public func verifier(_ code: String) -> Bool {
        Self.empreinte(code, sel: sel) == empreinte
    }

    /// Refuse les codes évidents : 4 chiffres identiques, suites (1234, 9876), 2 paires (1212).
    static func estTropSimple(_ code: String) -> Bool {
        let chiffres = code.compactMap { $0.wholeNumberValue }
        guard chiffres.count == longueur else { return true }
        if Set(chiffres).count == 1 { return true }
        let ecarts = zip(chiffres.dropFirst(), chiffres).map { $0 - $1 }
        if ecarts.allSatisfy({ $0 == 1 }) || ecarts.allSatisfy({ $0 == -1 }) { return true }
        if chiffres[0] == chiffres[2] && chiffres[1] == chiffres[3] { return true }
        return false
    }

    static func empreinte(_ code: String, sel: String) -> String {
        var octets = Array((sel + code).utf8)
        for _ in 0..<iterations { octets = SHA256.hash(octets + Array(sel.utf8)) }
        return octets.map { String(format: "%02x", $0) }.joined()
    }

    public static func nouveauSel() -> String {
        var generateur = SystemRandomNumberGenerator()
        return (0..<16).map { _ in String(format: "%02x", UInt8.random(in: 0...255, using: &generateur)) }.joined()
    }
}

/// Protection contre les essais au hasard : après 5 erreurs, attente de 30 s, puis 1 min, 2 min…
/// (jusqu'à 15 min). Une bonne saisie remet tout à zéro.
public struct VerrouCodeParent: Codable, Equatable, Sendable {
    public static let essaisAvantBlocage = 5
    static let attenteInitiale: TimeInterval = 30
    static let attenteMax: TimeInterval = 15 * 60

    public private(set) var erreursConsecutives = 0
    public private(set) var blocages = 0
    public private(set) var debloqueA: Date?

    public init() {}

    public enum Resultat: Equatable, Sendable {
        case bon
        case mauvais(essaisRestants: Int)
        /// Bloqué jusqu'à la date indiquée.
        case bloque(jusqua: Date)
    }

    public func attenteRestante(maintenant: Date = Date()) -> TimeInterval {
        guard let debloqueA else { return 0 }
        return max(0, debloqueA.timeIntervalSince(maintenant))
    }

    /// Enregistre un essai et renvoie le résultat. Pendant un blocage, le code n'est même pas vérifié.
    public mutating func essayer(_ code: String, avec codeParent: CodeParent, maintenant: Date = Date()) -> Resultat {
        if let debloqueA, debloqueA > maintenant { return .bloque(jusqua: debloqueA) }
        if codeParent.verifier(code) {
            self = VerrouCodeParent()
            return .bon
        }
        erreursConsecutives += 1
        if erreursConsecutives >= Self.essaisAvantBlocage {
            let attente = min(Self.attenteMax, Self.attenteInitiale * pow(2, Double(blocages)))
            blocages += 1
            erreursConsecutives = 0
            let fin = maintenant.addingTimeInterval(attente)
            debloqueA = fin
            return .bloque(jusqua: fin)
        }
        return .mauvais(essaisRestants: Self.essaisAvantBlocage - erreursConsecutives)
    }
}
