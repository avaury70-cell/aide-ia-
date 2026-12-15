import Foundation

/// Mode choisi au premier lancement.
public enum ModeAppareil: String, Codable, Sendable {
    /// « Je suis le parent »
    case parent
    /// « C'est le téléphone de mon enfant »
    case enfant
}

/// Petit stockage de fichiers JSON dans le conteneur de l'App Group,
/// lisible par l'app et par ses extensions (qui ont très peu de mémoire : pas de base lourde).
public struct StockagePartage: Sendable {
    public let dossier: URL

    /// Stockage dans l'App Group. Hors appareil Apple (tests sur Linux) ou si l'App Group
    /// n'est pas configuré, un dossier temporaire est utilisé.
    public static func appGroup() -> StockagePartage {
        #if canImport(Darwin)
        if let url = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: Identifiants.appGroup) {
            return StockagePartage(dossier: url.appendingPathComponent("Donnees", isDirectory: true))
        }
        #endif
        return StockagePartage(dossier: FileManager.default.temporaryDirectory.appendingPathComponent("TempsGagne", isDirectory: true))
    }

    public init(dossier: URL) {
        self.dossier = dossier
    }

    private func url(_ cle: String) -> URL {
        dossier.appendingPathComponent(cle).appendingPathExtension("json")
    }

    public func lire<T: Decodable>(_ type: T.Type, cle: String) -> T? {
        guard let donnees = try? Data(contentsOf: url(cle)) else { return nil }
        return try? JSONDecoder.tempsGagne.decode(T.self, from: donnees)
    }

    public func ecrire<T: Encodable>(_ valeur: T, cle: String) throws {
        try FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true)
        let donnees = try JSONEncoder.tempsGagne.encode(valeur)
        try donnees.write(to: url(cle), options: [.atomic])
    }

    public func supprimer(cle: String) {
        try? FileManager.default.removeItem(at: url(cle))
    }
}

/// Clés des fichiers partagés.
public enum CleStockage {
    public static let mode = "mode"
    public static let journalPause = "journal-pause"
}

/// Événement noté par les extensions, relu par l'app (puis synchronisé vers le parent à l'étape 6).
public struct EvenementPause: Codable, Equatable, Sendable {
    public enum Genre: String, Codable, Sendable {
        /// L'enfant a touché « Gagner du temps » sur l'écran de pause.
        case demandeGagnerDuTemps
        /// L'enfant a fermé l'écran de pause.
        case fermeturePause
    }

    public let genre: Genre
    public let date: Date

    public init(genre: Genre, date: Date = Date()) {
        self.genre = genre
        self.date = date
    }
}

public extension StockagePartage {
    /// Ajoute un événement au journal de la pause (les 200 derniers sont gardés).
    func noter(_ evenement: EvenementPause) {
        var journal = lire([EvenementPause].self, cle: CleStockage.journalPause) ?? []
        journal.append(evenement)
        try? ecrire(Array(journal.suffix(200)), cle: CleStockage.journalPause)
    }
}

extension JSONEncoder {
    static var tempsGagne: JSONEncoder {
        let e = JSONEncoder()
        e.dateEncodingStrategy = .iso8601
        e.outputFormatting = [.sortedKeys]
        return e
    }
}

extension JSONDecoder {
    static var tempsGagne: JSONDecoder {
        let d = JSONDecoder()
        d.dateDecodingStrategy = .iso8601
        return d
    }
}
