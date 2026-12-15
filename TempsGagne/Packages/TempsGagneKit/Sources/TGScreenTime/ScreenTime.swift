#if os(iOS)
import Combine
import FamilyControls
import Foundation
import ManagedSettings
import Observation
import TGCore

// MARK: - Magasins de réglages

public extension ManagedSettingsStore.Name {
    /// Pause des apps choisies par le parent.
    static let pause = Self("fr.tempsgagne.pause")
    /// Protections de l'appareil (suppression d'apps, date et heure).
    static let protections = Self("fr.tempsgagne.protections")
}

// MARK: - Autorisation

/// Autorisation Family Controls en mode enfant (Partage familial).
///
/// D'après la documentation Apple : « A parent or guardian must authenticate a child's account ».
/// L'état peut changer hors de l'app (enfant devenu adulte, parent qui modifie les Réglages) :
/// il est donc observé en continu.
@MainActor
@Observable
public final class AutorisationFamille {
    public enum Statut: Equatable, Sendable {
        case nonDemandee
        case refusee
        case accordee
    }

    public private(set) var statut: Statut
    @ObservationIgnored private var abonnement: AnyCancellable?

    public init() {
        statut = Self.convertir(AuthorizationCenter.shared.authorizationStatus)
        abonnement = AuthorizationCenter.shared.$authorizationStatus
            .receive(on: DispatchQueue.main)
            .sink { [weak self] nouveau in
                MainActor.assumeIsolated {
                    self?.statut = Self.convertir(nouveau)
                }
            }
    }

    /// Demande l'autorisation en mode enfant. Le système affiche une alerte puis demande
    /// l'identifiant Apple du parent.
    public func demander() async throws {
        do {
            try await AuthorizationCenter.shared.requestAuthorization(for: .child)
            statut = Self.convertir(AuthorizationCenter.shared.authorizationStatus)
        } catch let erreur as FamilyControlsError {
            throw ErreurAutorisation(erreur)
        } catch {
            throw ErreurAutorisation.inconnue
        }
    }

    private static func convertir(_ statut: AuthorizationStatus) -> Statut {
        switch statut {
        case .approved: .accordee
        case .denied: .refusee
        case .notDetermined: .nonDemandee
        @unknown default: .nonDemandee
        }
    }
}

/// Erreurs d'autorisation, expliquées au parent en français.
public enum ErreurAutorisation: Error, Equatable, Sendable {
    case annulee
    case pasUnCompteEnfant
    case autreAppAutorisee
    case restreinte
    case indisponible
    case inconnue

    init(_ erreur: FamilyControlsError) {
        switch erreur {
        case .authorizationCanceled: self = .annulee
        case .invalidAccountType: self = .pasUnCompteEnfant
        case .authorizationConflict: self = .autreAppAutorisee
        case .restricted: self = .restreinte
        case .unavailable, .networkError: self = .indisponible
        default: self = .inconnue
        }
    }

    public var titre: String {
        switch self {
        case .annulee: "Autorisation annulée"
        case .pasUnCompteEnfant: "Ce n'est pas un compte enfant"
        case .autreAppAutorisee: "Une autre app est déjà autorisée"
        case .restreinte: "Autorisation impossible"
        case .indisponible: "Service indisponible"
        case .inconnue: "Autorisation impossible"
        }
    }

    public var message: String {
        switch self {
        case .annulee:
            "L'autorisation n'a pas été donnée. Tu peux réessayer quand tu veux."
        case .pasUnCompteEnfant:
            "Cet iPhone doit être connecté au compte Apple de l'enfant, et l'enfant doit faire partie de ton Partage familial (Réglages > ton nom > Famille)."
        case .autreAppAutorisee:
            "Une autre app de contrôle parental gère déjà cet iPhone. Retire-lui l'autorisation dans Réglages > Temps d'écran, puis réessaie."
        case .restreinte:
            "Les restrictions de cet iPhone empêchent de donner l'autorisation. Vérifie les réglages de Temps d'écran."
        case .indisponible:
            "Le service d'Apple ne répond pas. Vérifie la connexion Internet et réessaie."
        case .inconnue:
            "Une erreur inattendue est survenue. Réessaie dans un instant."
        }
    }
}

// MARK: - Sélection des apps

/// Résumé lisible de ce que le parent a choisi.
public struct ResumeSelection: Equatable, Sendable {
    public let apps: Int
    public let categories: Int
    public let sites: Int

    public init(_ selection: FamilyActivitySelection) {
        apps = selection.applicationTokens.count
        categories = selection.categoryTokens.count
        sites = selection.webDomainTokens.count
    }

    public var estVide: Bool { apps + categories + sites == 0 }

    /// « 3 apps, 2 catégories et 1 site »
    public var texte: String {
        func pluriel(_ n: Int, _ singulier: String, _ plurielMot: String) -> String? {
            n == 0 ? nil : "\(n) \(n > 1 ? plurielMot : singulier)"
        }
        let morceaux = [
            pluriel(apps, "app", "apps"),
            pluriel(categories, "catégorie", "catégories"),
            pluriel(sites, "site", "sites"),
        ].compactMap { $0 }
        switch morceaux.count {
        case 0: return "Rien de choisi"
        case 1: return morceaux[0]
        default: return morceaux.dropLast().joined(separator: ", ") + " et " + morceaux.last!
        }
    }
}

public extension StockagePartage {
    func selectionApps() -> FamilyActivitySelection {
        lire(FamilyActivitySelection.self, cle: CleStockage.selectionApps) ?? FamilyActivitySelection()
    }

    func enregistrer(_ selection: FamilyActivitySelection) throws {
        try ecrire(selection, cle: CleStockage.selectionApps)
    }
}

// MARK: - Pause

/// Met en pause (ou libère) les apps, catégories et sites choisis.
public struct GestionnairePause {
    private let magasin = ManagedSettingsStore(named: .pause)

    public init() {}

    public func mettreEnPause(_ selection: FamilyActivitySelection) {
        let apps = selection.applicationTokens
        let categories = selection.categoryTokens
        let sites = selection.webDomainTokens
        magasin.shield.applications = apps.isEmpty ? nil : apps
        magasin.shield.applicationCategories = categories.isEmpty ? nil : .specific(categories)
        magasin.shield.webDomains = sites.isEmpty ? nil : sites
        magasin.shield.webDomainCategories = categories.isEmpty ? nil : .specific(categories)
    }

    public func liberer() {
        magasin.clearAllSettings()
    }
}

// MARK: - Protections de l'appareil

public struct Protections {
    private let magasin = ManagedSettingsStore(named: .protections)

    public init() {}

    /// - Parameters:
    ///   - interdireSuppressionApps: empêche de supprimer des apps (toutes les apps de l'iPhone).
    ///   - heureAutomatique: empêche de changer la date et l'heure (évite de tricher sur les horaires).
    public func appliquer(interdireSuppressionApps: Bool, heureAutomatique: Bool = true) {
        magasin.application.denyAppRemoval = interdireSuppressionApps ? true : nil
        magasin.dateAndTime.requireAutomaticDateAndTime = heureAutomatique ? true : nil
    }

    public func retirer() {
        magasin.clearAllSettings()
    }
}
#endif
