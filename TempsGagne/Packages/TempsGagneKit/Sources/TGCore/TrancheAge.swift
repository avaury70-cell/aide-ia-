import Foundation

/// Les 4 tranches d'âge. Chacune a sa propre interface côté enfant.
public enum TrancheAge: String, CaseIterable, Codable, Sendable, Identifiable {
    /// 3–5 ans, maternelle (cycle 1) : la cabane.
    case cabane
    /// 6–8 ans, CP–CE2 (cycle 2) : l'île.
    case ile
    /// 9–11 ans, CM1–6e (cycle 3) : le soleil.
    case soleil
    /// 12–14 ans, 5e–3e (cycle 4) : la discussion.
    case discussion

    public var id: String { rawValue }

    /// Âges couverts (bornes incluses).
    public var ages: ClosedRange<Int> {
        switch self {
        case .cabane: 3...5
        case .ile: 6...8
        case .soleil: 9...11
        case .discussion: 12...14
        }
    }

    public var cycle: Int {
        switch self {
        case .cabane: 1
        case .ile: 2
        case .soleil: 3
        case .discussion: 4
        }
    }

    public var classes: [Classe] {
        Classe.allCases.filter { $0.cycle == cycle }
    }

    /// Nom de l'interface, tel qu'affiché au parent.
    public var nomInterface: String {
        switch self {
        case .cabane: "La cabane"
        case .ile: "L'île"
        case .soleil: "Le soleil"
        case .discussion: "La discussion"
        }
    }

    /// Libellé affiché au parent lors de l'inscription.
    public var libelle: String { "\(ages.lowerBound)–\(ages.upperBound) ans" }

    /// Plafond par défaut des minutes gagnables par jour (modifiable par le parent).
    public var plafondParDefautMinutes: Int {
        switch self {
        case .cabane: 30
        case .ile: 60
        case .soleil: 90
        case .discussion: 120
        }
    }

    /// Nom par défaut de la marmotte, avant que l'enfant ne la baptise.
    public var nomMarmotteParDefaut: String {
        switch self {
        case .cabane: "Pompon"
        case .ile: "Nino"
        case .soleil: "Chrono"
        case .discussion: "Zeph"
        }
    }

    /// Les 3–5 ans choisissent un nom parmi des idées, sans clavier.
    public var nomLibreAutorise: Bool { self != .cabane }

    /// Tranche correspondant à un âge, ou `nil` si l'âge est hors de l'app (moins de 3 ans, plus de 14 ans).
    public init?(age: Int) {
        guard let tranche = TrancheAge.allCases.first(where: { $0.ages.contains(age) }) else { return nil }
        self = tranche
    }

    /// Tranche suivante, proposée au parent à l'anniversaire. Rien ne change sans son accord.
    public var suivante: TrancheAge? {
        switch self {
        case .cabane: .ile
        case .ile: .soleil
        case .soleil: .discussion
        case .discussion: nil
        }
    }
}

/// Niveaux scolaires de l'Éducation nationale couverts par l'app.
public enum Classe: String, CaseIterable, Codable, Sendable {
    case ps = "PS", ms = "MS", gs = "GS"
    case cp = "CP", ce1 = "CE1", ce2 = "CE2"
    case cm1 = "CM1", cm2 = "CM2", sixieme = "6e"
    case cinquieme = "5e", quatrieme = "4e", troisieme = "3e"

    public var cycle: Int {
        switch self {
        case .ps, .ms, .gs: 1
        case .cp, .ce1, .ce2: 2
        case .cm1, .cm2, .sixieme: 3
        case .cinquieme, .quatrieme, .troisieme: 4
        }
    }
}
