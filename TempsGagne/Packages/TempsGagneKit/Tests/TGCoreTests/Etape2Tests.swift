import XCTest
@testable import TGCore

final class SHA256Tests: XCTestCase {
    func testVecteursOfficiels() {
        XCTAssertEqual(SHA256.hex(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855")
        XCTAssertEqual(SHA256.hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
        XCTAssertEqual(
            SHA256.hex("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"),
            "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1"
        )
        XCTAssertEqual(SHA256.hex(String(repeating: "a", count: 1000)).count, 64)
    }
}

final class CodeParentTests: XCTestCase {
    func testCreationEtVerification() throws {
        let code = try CodeParent.creer("2580", confirmation: "2580").get()
        XCTAssertTrue(code.verifier("2580"))
        XCTAssertFalse(code.verifier("2581"))
        XCTAssertFalse(code.empreinte.contains("2580"))
    }

    func testDeuxCodesIdentiquesOntDesEmpreintesDifferentes() throws {
        let a = try CodeParent.creer("2580", confirmation: "2580").get()
        let b = try CodeParent.creer("2580", confirmation: "2580").get()
        XCTAssertNotEqual(a.empreinte, b.empreinte)
    }

    func testFormat() {
        XCTAssertEqual(CodeParent.creer("258", confirmation: "258").erreur, .format)
        XCTAssertEqual(CodeParent.creer("25801", confirmation: "25801").erreur, .format)
        XCTAssertEqual(CodeParent.creer("25a0", confirmation: "25a0").erreur, .format)
        XCTAssertEqual(CodeParent.creer("٢٥٨٠", confirmation: "٢٥٨٠").erreur, .format)
    }

    func testCodesTropSimples() {
        for code in ["0000", "7777", "1234", "6789", "4321", "1212", "0909"] {
            XCTAssertEqual(CodeParent.creer(code, confirmation: code).erreur, .tropSimple, code)
        }
        for code in ["2580", "1357", "8024"] {
            XCTAssertNil(CodeParent.creer(code, confirmation: code).erreur, code)
        }
    }

    func testConfirmation() {
        XCTAssertEqual(CodeParent.creer("2580", confirmation: "2581").erreur, .confirmationDifferente)
    }
}

final class VerrouCodeParentTests: XCTestCase {
    private let code = try! CodeParent.creer("2580", confirmation: "2580", sel: "sel-test").get()

    func testBonCode() {
        var verrou = VerrouCodeParent()
        XCTAssertEqual(verrou.essayer("2580", avec: code), .bon)
    }

    func testBlocageProgressif() {
        var verrou = VerrouCodeParent()
        let t0 = Date(timeIntervalSince1970: 1_000_000)
        for restants in (1...4).reversed() {
            XCTAssertEqual(verrou.essayer("0000", avec: code, maintenant: t0), .mauvais(essaisRestants: restants))
        }
        XCTAssertEqual(verrou.essayer("0000", avec: code, maintenant: t0), .bloque(jusqua: t0.addingTimeInterval(30)))
        // Pendant le blocage, même le bon code est refusé.
        XCTAssertEqual(verrou.essayer("2580", avec: code, maintenant: t0.addingTimeInterval(10)), .bloque(jusqua: t0.addingTimeInterval(30)))
        XCTAssertEqual(verrou.attenteRestante(maintenant: t0.addingTimeInterval(10)), 20, accuracy: 0.001)

        // Deuxième série d'erreurs : attente doublée.
        let t1 = t0.addingTimeInterval(31)
        for _ in 0..<4 { _ = verrou.essayer("0000", avec: code, maintenant: t1) }
        XCTAssertEqual(verrou.essayer("0000", avec: code, maintenant: t1), .bloque(jusqua: t1.addingTimeInterval(60)))

        // Le bon code remet tout à zéro.
        let t2 = t1.addingTimeInterval(61)
        XCTAssertEqual(verrou.essayer("2580", avec: code, maintenant: t2), .bon)
        XCTAssertEqual(verrou, VerrouCodeParent())
    }

    func testAttentePlafonnee() {
        var verrou = VerrouCodeParent()
        var t = Date(timeIntervalSince1970: 0)
        var derniereAttente: TimeInterval = 0
        for _ in 0..<10 {
            for _ in 0..<5 { _ = verrou.essayer("0000", avec: code, maintenant: t) }
            derniereAttente = verrou.attenteRestante(maintenant: t)
            t = t.addingTimeInterval(derniereAttente + 1)
        }
        XCTAssertEqual(derniereAttente, 15 * 60)
    }
}

final class ProfilEnfantTests: XCTestCase {
    func testTrancheSelonAge() {
        XCTAssertEqual(ProfilEnfant(prenom: "Léo", age: 7).tranche, .ile)
        XCTAssertEqual(ProfilEnfant(prenom: "Léo", age: 7, tranche: .soleil).tranche, .soleil)
    }

    func testNomMarmotteAffiche() {
        var profil = ProfilEnfant(prenom: "Léo", age: 10)
        XCTAssertEqual(profil.nomMarmotteAffiche, "Chrono")
        profil.nomMarmotte = NomMarmotte(valeur: "Biscuit", etat: .valide)
        XCTAssertEqual(profil.nomMarmotteAffiche, "Biscuit")
    }

    func testReseauxSociaux() {
        XCTAssertTrue(ProfilEnfant(prenom: "Léo", age: 14).reseauxSociauxInterdits)
    }

    func testPrenom() {
        XCTAssertEqual(try ProfilEnfant.verifierPrenom("  léo ").get(), "Léo")
        XCTAssertEqual(try ProfilEnfant.verifierPrenom("Marie-Ève").get(), "Marie-Ève")
        XCTAssertEqual(ProfilEnfant.verifierPrenom(" ").erreur, .vide)
        XCTAssertEqual(ProfilEnfant.verifierPrenom("Léo2").erreur, .caracteresInterdits)
        XCTAssertEqual(ProfilEnfant.verifierPrenom(String(repeating: "a", count: 21)).erreur, .tropLong)
    }

    func testConfigurationEnregistree() throws {
        let dossier = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: dossier) }
        let stockage = StockagePartage(dossier: dossier)
        let config = ConfigurationAppareil(mode: .enfant, enfant: ProfilEnfant(prenom: "Léo", age: 7), configurationTerminee: true, pauseActive: true)
        try stockage.ecrire(config, cle: CleStockage.configuration)
        XCTAssertEqual(stockage.lire(ConfigurationAppareil.self, cle: CleStockage.configuration), config)
    }
}

final class EtapesConfigurationTests: XCTestCase {
    func testOrdre() {
        XCTAssertEqual(EtapeConfigurationEnfant.bienvenue.suivante, .profil)
        XCTAssertEqual(EtapeConfigurationEnfant.nomMascotte.suivante, .termine)
        XCTAssertNil(EtapeConfigurationEnfant.termine.suivante)
        XCTAssertEqual(EtapeConfigurationEnfant.choixApps.numero, 4)
        XCTAssertNil(EtapeConfigurationEnfant.bienvenue.numero)
    }

    func testRetour() {
        XCTAssertTrue(EtapeConfigurationEnfant.profil.retourPermis)
        XCTAssertFalse(EtapeConfigurationEnfant.codeParent.retourPermis)
        XCTAssertFalse(EtapeConfigurationEnfant.termine.retourPermis)
    }
}

extension Result {
    var erreur: Failure? {
        if case .failure(let e) = self { return e }
        return nil
    }
}

final class DureeTests: XCTestCase {
    func testTexte() {
        XCTAssertEqual(Duree.texte(minutes: 0), "0 min")
        XCTAssertEqual(Duree.texte(minutes: 30), "30 min")
        XCTAssertEqual(Duree.texte(minutes: 60), "1 h")
        XCTAssertEqual(Duree.texte(minutes: 90), "1 h 30")
        XCTAssertEqual(Duree.texte(minutes: 125), "2 h 5")
        XCTAssertEqual(Duree.texte(minutes: -5), "0 min")
    }
}
