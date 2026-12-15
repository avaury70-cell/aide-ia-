import Foundation

/// Le nom que l'enfant donne à sa marmotte.
///
/// Règles : 12 caractères maximum, lettres (accents compris), espace, tiret ou apostrophe.
/// Un filtre écarte les mots inappropriés ; tout nom accepté par le filtre doit ensuite
/// être validé par le parent avant d'apparaître dans l'app.
public struct NomMarmotte: Codable, Equatable, Sendable {
    public enum Etat: String, Codable, Sendable {
        /// Proposé par l'enfant, en attente de l'accord du parent.
        case enAttenteParent
        /// Accepté par le parent : il remplace le nom par défaut partout.
        case valide
        /// Refusé par le parent.
        case refuse
    }

    public let valeur: String
    public var etat: Etat

    public init(valeur: String, etat: Etat) {
        self.valeur = valeur
        self.etat = etat
    }

    public static let longueurMax = 12

    public enum Erreur: Error, Equatable, Sendable {
        case vide
        case tropLong
        case caracteresInterdits
        case inapproprie

        /// Message montré à l'enfant (bienveillant, jamais culpabilisant).
        public var message: String {
            switch self {
            case .vide: "Écris un nom pour ta mascotte."
            case .tropLong: "C'est un peu long ! 12 lettres maximum."
            case .caracteresInterdits: "Utilise seulement des lettres."
            case .inapproprie: "Ce nom ne va pas. Essaie un autre nom !"
            }
        }
    }

    /// Vérifie et met en forme un nom saisi par l'enfant (espaces superflus retirés, majuscule initiale).
    /// Un nom accepté est renvoyé « en attente du parent ».
    public static func proposer(_ saisie: String) -> Result<NomMarmotte, Erreur> {
        let nettoye = saisie
            .split(whereSeparator: { $0.isWhitespace })
            .joined(separator: " ")
        guard !nettoye.isEmpty else { return .failure(.vide) }
        guard nettoye.count <= longueurMax else { return .failure(.tropLong) }
        let autorises: Set<Character> = [" ", "-", "'", "’"]
        guard nettoye.allSatisfy({ $0.isLetter || autorises.contains($0) }),
              nettoye.contains(where: { $0.isLetter }) else {
            return .failure(.caracteresInterdits)
        }
        guard !FiltreMots.estInapproprie(nettoye) else { return .failure(.inapproprie) }
        let enForme = nettoye.prefix(1).uppercased() + nettoye.dropFirst()
        return .success(NomMarmotte(valeur: enForme, etat: .enAttenteParent))
    }

    /// Idées proposées à l'enfant (les 3–5 ans choisissent uniquement parmi elles).
    /// Elles sont déjà sûres : le parent n'a pas besoin de les valider.
    public static func idees(pour tranche: TrancheAge) -> [String] {
        switch tranche {
        case .cabane: ["Pompon", "Noisette", "Câlin", "Biscotte"]
        case .ile: ["Nino", "Filou", "Caramel", "Galopin"]
        case .soleil: ["Chrono", "Éclair", "Comète", "Tornade"]
        case .discussion: ["Zeph", "Nova", "Orion", "Ziggy"]
        }
    }

    /// Choix d'une idée de la liste : validé d'office.
    public static func choisirIdee(_ idee: String, tranche: TrancheAge) -> NomMarmotte? {
        guard idees(pour: tranche).contains(idee) else { return nil }
        return NomMarmotte(valeur: idee, etat: .valide)
    }

    /// Nom à afficher dans l'app : le nom choisi s'il est validé, sinon le nom par défaut de la tranche.
    public static func nomAffiche(_ nom: NomMarmotte?, tranche: TrancheAge) -> String {
        if let nom, nom.etat == .valide { return nom.valeur }
        return tranche.nomMarmotteParDefaut
    }
}

/// Filtre simple des mots inappropriés (français et anglais courant).
/// Ce n'est qu'un premier barrage : le parent valide toujours le nom.
public enum FiltreMots {
    /// Racines bloquées même à l'intérieur d'un mot.
    static let racines: [String] = [
        "connard", "connasse", "salope", "salaud", "pute", "putain", "merde", "encul",
        "batard", "nique", "couille", "chier", "foutre", "branle", "bordel", "nazi",
        "hitler", "fuck", "shit", "bitch", "porn", "sexe", "penis", "vagin", "cocaine",
        "abruti", "debile", "cretin", "pouffiasse", "negro", "bougnoul", "pedale",
    ]

    /// Mots bloqués seulement quand ils forment un mot entier (trop courts pour une recherche interne).
    static let motsEntiers: Set<String> = [
        "con", "conne", "cul", "bite", "pd", "fdp", "ntm", "tg", "ta gueule", "sex",
        "idiot", "idiote", "kys",
    ]

    /// Ramène un texte à une forme comparable : minuscules, sans accents, chiffres « leet » remplacés,
    /// lettres répétées réduites (« merrrde » → « merde »).
    static func normaliser(_ texte: String) -> String {
        let sansAccents = texte.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr_FR"))
            .lowercased()
        let leet: [Character: Character] = ["0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s"]
        var resultat = ""
        var precedent: Character?
        for c in sansAccents {
            let lettre = leet[c] ?? c
            guard lettre.isLetter || lettre == " " else { continue }
            if lettre != precedent { resultat.append(lettre) }
            precedent = lettre
        }
        return resultat
    }

    public static func estInapproprie(_ texte: String) -> Bool {
        let normal = normaliser(texte)
        let colle = normal.replacingOccurrences(of: " ", with: "")
        if racines.contains(where: { colle.contains(reduire($0)) }) { return true }
        if motsEntiers.contains(where: { normal == reduire($0) }) { return true }
        let mots = normal.split(separator: " ").map(String.init)
        return mots.contains(where: { mot in motsEntiers.contains(where: { reduire($0) == mot }) })
    }

    /// Applique la même réduction des lettres répétées aux mots de la liste.
    private static func reduire(_ mot: String) -> String { normaliser(mot) }
}
