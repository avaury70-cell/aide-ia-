import FamilyControls
import Foundation
import Observation
import TGCore
import TGScreenTime

/// État central de l'app : mode de l'appareil, profil de l'enfant, pause, code parent.
/// Tout est enregistré dans l'App Group pour que les extensions puissent le lire.
@MainActor
@Observable
final class EtatApp {
    private(set) var configuration: ConfigurationAppareil
    let autorisation = AutorisationFamille()

    /// L'enfant a touché la notification « Gagner du temps » (les défis arrivent à l'étape 4).
    var demandeDefis = false

    @ObservationIgnored private let stockage: StockagePartage
    @ObservationIgnored private let coffre = CoffreCodeParent()
    @ObservationIgnored private let pause = GestionnairePause()
    @ObservationIgnored private let protections = Protections()

    init(stockage: StockagePartage = .appGroup()) {
        self.stockage = stockage
        configuration = stockage.lire(ConfigurationAppareil.self, cle: CleStockage.configuration) ?? ConfigurationAppareil()
        surveillerAutorisation()
    }

    var profil: ProfilEnfant? { configuration.enfant }

    // MARK: Mode

    func choisirMode(_ mode: ModeAppareil) {
        configuration.mode = mode
        sauvegarder()
    }

    /// Revient au tout premier écran. Sur l'iPhone de l'enfant, la pause et les protections sont levées.
    func reinitialiser() {
        pause.liberer()
        protections.retirer()
        coffre.supprimer()
        stockage.supprimer(cle: CleStockage.selectionApps)
        stockage.supprimer(cle: CleStockage.verrouCodeParent)
        configuration = ConfigurationAppareil()
        sauvegarder()
    }

    // MARK: Profil

    func enregistrerProfil(prenom: String, age: Int, tranche: TrancheAge) {
        var profil = configuration.enfant ?? ProfilEnfant(prenom: prenom, age: age, tranche: tranche)
        profil.prenom = prenom
        profil.age = age
        profil.tranche = tranche
        configuration.enfant = profil
        sauvegarder()
    }

    func enregistrerNomMarmotte(_ nom: NomMarmotte) {
        configuration.enfant?.nomMarmotte = nom
        sauvegarder()
    }

    // MARK: Code parent

    var codeParentExiste: Bool { coffre.lire() != nil }

    func enregistrerCodeParent(_ code: CodeParent) throws {
        try coffre.enregistrer(code)
        stockage.supprimer(cle: CleStockage.verrouCodeParent)
    }

    /// Vérifie le code parent, avec blocage progressif après 5 erreurs.
    func verifierCodeParent(_ saisie: String) -> VerrouCodeParent.Resultat {
        guard let code = coffre.lire() else { return .bon }
        var verrou = stockage.lire(VerrouCodeParent.self, cle: CleStockage.verrouCodeParent) ?? VerrouCodeParent()
        let resultat = verrou.essayer(saisie, avec: code)
        try? stockage.ecrire(verrou, cle: CleStockage.verrouCodeParent)
        if case .bloque = resultat, verrou.erreursConsecutives == 0 {
            stockage.noter(EvenementJournal(genre: .codeParentBloque))
        }
        return resultat
    }

    func attenteCodeParent() -> TimeInterval {
        (stockage.lire(VerrouCodeParent.self, cle: CleStockage.verrouCodeParent) ?? VerrouCodeParent()).attenteRestante()
    }

    // MARK: Apps en pause

    var selectionApps: FamilyActivitySelection { stockage.selectionApps() }

    func enregistrerSelection(_ selection: FamilyActivitySelection) {
        try? stockage.enregistrer(selection)
        if configuration.pauseActive {
            pause.mettreEnPause(selection)
            stockage.noter(EvenementJournal(genre: .pauseActivee))
        }
    }

    func activerPause(_ active: Bool) {
        if active {
            pause.mettreEnPause(stockage.selectionApps())
        } else {
            pause.liberer()
        }
        configuration.pauseActive = active
        stockage.noter(EvenementJournal(genre: active ? .pauseActivee : .pauseSuspendue))
        sauvegarder()
    }

    func interdireSuppressionApps(_ interdire: Bool) {
        configuration.interdireSuppressionApps = interdire
        protections.appliquer(interdireSuppressionApps: interdire)
        sauvegarder()
    }

    /// Fin de la configuration de l'iPhone de l'enfant : pause et protections activées.
    func terminerConfiguration() {
        configuration.configurationTerminee = true
        protections.appliquer(interdireSuppressionApps: configuration.interdireSuppressionApps)
        activerPause(true)
    }

    // MARK: Journal

    var journal: [EvenementJournal] { stockage.journal().reversed() }

    // MARK: Interne

    private func sauvegarder() {
        try? stockage.ecrire(configuration, cle: CleStockage.configuration)
    }

    /// Note dans le journal quand l'autorisation disparaît ou revient (alerte parent à l'étape 6).
    private func surveillerAutorisation() {
        withObservationTracking {
            _ = autorisation.statut
        } onChange: { [weak self] in
            Task { @MainActor in
                guard let self else { return }
                if self.configuration.mode == .enfant, self.configuration.configurationTerminee {
                    let accordee = self.autorisation.statut == .accordee
                    self.stockage.noter(EvenementJournal(genre: accordee ? .autorisationRetrouvee : .autorisationPerdue))
                }
                self.surveillerAutorisation()
            }
        }
    }
}
