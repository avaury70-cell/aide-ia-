import Foundation

/// « La bande » : une mascotte par partie de l'app.
public enum Mascotte: String, CaseIterable, Codable, Sendable, Identifiable {
    /// Mascotte principale, guide du chemin du jour. L'enfant lui donne un nom.
    case marmotte
    /// Le robot-sablier : défis et quiz.
    case pixel
    /// Le hérisson : tâches de la maison.
    case tic
    /// La luciole : profil et badges.
    case lumi
    /// Le paresseux : pause et mode nuit.
    case lenti

    public var id: String { rawValue }

    /// Nom fixe des mascottes secondaires. Pour la marmotte, voir `nom(marmotte:)`.
    public var nomFixe: String? {
        switch self {
        case .marmotte: nil
        case .pixel: "Pixel"
        case .tic: "Tic"
        case .lumi: "Lumi"
        case .lenti: "Lenti"
        }
    }

    /// Nom affiché : pour la marmotte, le nom choisi par l'enfant.
    public func nom(marmotte: String) -> String {
        nomFixe ?? marmotte
    }

    public var espece: String {
        switch self {
        case .marmotte: "la marmotte"
        case .pixel: "le robot-sablier"
        case .tic: "le hérisson"
        case .lumi: "la luciole"
        case .lenti: "le paresseux"
        }
    }

    public var role: String {
        switch self {
        case .marmotte: "Guide du chemin du jour"
        case .pixel: "Les défis et les quiz"
        case .tic: "Les tâches de la maison"
        case .lumi: "Le profil et les badges"
        case .lenti: "La pause et le mode nuit"
        }
    }
}

/// Poses de la marmotte.
public enum PoseMarmotte: String, CaseIterable, Codable, Sendable {
    case repos, chrono, bravo, dodo
}
