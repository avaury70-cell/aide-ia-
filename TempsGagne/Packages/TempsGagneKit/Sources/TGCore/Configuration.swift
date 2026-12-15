import Foundation

/// Ce que l'app sait de l'enfant : son prénom et son âge, rien d'autre.
/// (La position, si le parent l'active, arrivera à l'étape 6.)
public struct ProfilEnfant: Codable, Equatable, Sendable, Identifiable {
    public static let longueurPrenomMax = 20

    public var id: UUID
    public var prenom: String
    public var age: Int
    /// Interface affichée. Choisie d'après l'âge, mais ne change jamais sans l'accord du parent.
    public var tranche: TrancheAge
    public var nomMarmotte: NomMarmotte?

    public init(id: UUID = UUID(), prenom: String, age: Int, tranche: TrancheAge? = nil, nomMarmotte: NomMarmotte? = nil) {
        self.id = id
        self.prenom = prenom
        self.age = age
        self.tranche = tranche ?? TrancheAge(age: age) ?? (age < 3 ? .cabane : .discussion)
        self.nomMarmotte = nomMarmotte
    }

    /// Nom de la marmotte à afficher partout dans l'app.
    public var nomMarmotteAffiche: String {
        NomMarmotte.nomAffiche(nomMarmotte, tranche: tranche)
    }

    /// Les réseaux sociaux restent en pause avant 15 ans.
    public var reseauxSociauxInterdits: Bool { age < 15 }

    public enum ErreurPrenom: Error, Equatable, Sendable {
        case vide, tropLong, caracteresInterdits

        public var message: String {
            switch self {
            case .vide: "Indique le prénom de l'enfant."
            case .tropLong: "Le prénom est trop long (20 lettres maximum)."
            case .caracteresInterdits: "Le prénom ne doit contenir que des lettres."
            }
        }
    }

    /// Met en forme et vérifie le prénom saisi par le parent.
    public static func verifierPrenom(_ saisie: String) -> Result<String, ErreurPrenom> {
        let nettoye = saisie.split(whereSeparator: { $0.isWhitespace }).joined(separator: " ")
        guard !nettoye.isEmpty else { return .failure(.vide) }
        guard nettoye.count <= longueurPrenomMax else { return .failure(.tropLong) }
        let autorises: Set<Character> = [" ", "-", "'", "’"]
        guard nettoye.allSatisfy({ $0.isLetter || autorises.contains($0) }) else { return .failure(.caracteresInterdits) }
        return .success(nettoye.prefix(1).uppercased() + nettoye.dropFirst())
    }

    /// Âges proposés au parent.
    public static let agesPossibles = Array(3...14)
}

/// État de l'appareil, partagé avec les extensions (fichier JSON de l'App Group).
public struct ConfigurationAppareil: Codable, Equatable, Sendable {
    public var mode: ModeAppareil?
    /// Sur l'iPhone de l'enfant : son profil.
    public var enfant: ProfilEnfant?
    /// Configuration de l'iPhone de l'enfant terminée.
    public var configurationTerminee: Bool
    /// La pause des apps choisies est en place.
    public var pauseActive: Bool
    /// Empêche de supprimer des apps sur l'iPhone de l'enfant (option du parent).
    public var interdireSuppressionApps: Bool

    public init(mode: ModeAppareil? = nil, enfant: ProfilEnfant? = nil, configurationTerminee: Bool = false, pauseActive: Bool = false, interdireSuppressionApps: Bool = false) {
        self.mode = mode
        self.enfant = enfant
        self.configurationTerminee = configurationTerminee
        self.pauseActive = pauseActive
        self.interdireSuppressionApps = interdireSuppressionApps
    }
}

/// Les étapes de la configuration de l'iPhone de l'enfant (faite par le parent, téléphone en main).
public enum EtapeConfigurationEnfant: Int, CaseIterable, Comparable, Sendable {
    /// Explications.
    case bienvenue
    /// Prénom et âge.
    case profil
    /// Autorisation Family Controls (Partage familial).
    case autorisation
    /// Code parent.
    case codeParent
    /// Choix des apps à mettre en pause.
    case choixApps
    /// L'enfant donne un nom à sa marmotte.
    case nomMascotte
    /// Tout est prêt : la pause est activée.
    case termine

    public static func < (a: Self, b: Self) -> Bool { a.rawValue < b.rawValue }

    public var suivante: EtapeConfigurationEnfant? { Self(rawValue: rawValue + 1) }
    public var precedente: EtapeConfigurationEnfant? { Self(rawValue: rawValue - 1) }

    /// Étapes numérotées pour la barre de progression (« Étape 2 sur 5 »).
    public static let numerotees: [EtapeConfigurationEnfant] = [.profil, .autorisation, .codeParent, .choixApps, .nomMascotte]

    public var numero: Int? { Self.numerotees.firstIndex(of: self).map { $0 + 1 } }

    /// On ne peut pas revenir en arrière une fois l'autorisation donnée ou le code créé :
    /// le retour n'est permis que sur les écrans sans effet.
    public var retourPermis: Bool {
        switch self {
        case .profil, .autorisation: true
        default: false
        }
    }
}
