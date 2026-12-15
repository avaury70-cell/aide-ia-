import XCTest
@testable import TGCore

final class TrancheAgeTests: XCTestCase {
    func testTrancheSelonAge() {
        XCTAssertNil(TrancheAge(age: 2))
        XCTAssertEqual(TrancheAge(age: 3), .cabane)
        XCTAssertEqual(TrancheAge(age: 5), .cabane)
        XCTAssertEqual(TrancheAge(age: 6), .ile)
        XCTAssertEqual(TrancheAge(age: 8), .ile)
        XCTAssertEqual(TrancheAge(age: 9), .soleil)
        XCTAssertEqual(TrancheAge(age: 11), .soleil)
        XCTAssertEqual(TrancheAge(age: 12), .discussion)
        XCTAssertEqual(TrancheAge(age: 14), .discussion)
        XCTAssertNil(TrancheAge(age: 15))
    }

    func testPlafondsParDefaut() {
        XCTAssertEqual(TrancheAge.cabane.plafondParDefautMinutes, 30)
        XCTAssertEqual(TrancheAge.ile.plafondParDefautMinutes, 60)
        XCTAssertEqual(TrancheAge.soleil.plafondParDefautMinutes, 90)
        XCTAssertEqual(TrancheAge.discussion.plafondParDefautMinutes, 120)
    }

    func testNomsParDefautDeLaMarmotte() {
        XCTAssertEqual(TrancheAge.allCases.map(\.nomMarmotteParDefaut), ["Pompon", "Nino", "Chrono", "Zeph"])
    }

    func testClassesEtCycles() {
        XCTAssertEqual(TrancheAge.cabane.classes, [.ps, .ms, .gs])
        XCTAssertEqual(TrancheAge.ile.classes, [.cp, .ce1, .ce2])
        XCTAssertEqual(TrancheAge.soleil.classes, [.cm1, .cm2, .sixieme])
        XCTAssertEqual(TrancheAge.discussion.classes, [.cinquieme, .quatrieme, .troisieme])
    }

    func testTrancheSuivante() {
        XCTAssertEqual(TrancheAge.cabane.suivante, .ile)
        XCTAssertEqual(TrancheAge.soleil.suivante, .discussion)
        XCTAssertNil(TrancheAge.discussion.suivante)
    }

    func testLesPetitsNOntPasDeClavier() {
        XCTAssertFalse(TrancheAge.cabane.nomLibreAutorise)
        XCTAssertTrue(TrancheAge.ile.nomLibreAutorise)
    }
}

final class NomMarmotteTests: XCTestCase {
    func testNomValideEnAttenteDuParent() throws {
        let nom = try NomMarmotte.proposer("  biscuit  ").get()
        XCTAssertEqual(nom.valeur, "Biscuit")
        XCTAssertEqual(nom.etat, .enAttenteParent)
    }

    func testAccentsTiretsEtEspacesAcceptes() {
        XCTAssertNoThrow(try NomMarmotte.proposer("Élise-Rose").get())
        XCTAssertNoThrow(try NomMarmotte.proposer("Petit   Loup").get())
        XCTAssertEqual(try NomMarmotte.proposer("Petit   Loup").get().valeur, "Petit Loup")
    }

    func testLongueurMaximale() {
        XCTAssertNoThrow(try NomMarmotte.proposer("Abcdefghijkl").get())
        XCTAssertEqual(NomMarmotte.proposer("Abcdefghijklm").erreur, .tropLong)
    }

    func testVideEtCaracteresInterdits() {
        XCTAssertEqual(NomMarmotte.proposer("   ").erreur, .vide)
        XCTAssertEqual(NomMarmotte.proposer("Robot3000").erreur, .caracteresInterdits)
        XCTAssertEqual(NomMarmotte.proposer("Momo!").erreur, .caracteresInterdits)
        XCTAssertEqual(NomMarmotte.proposer("--").erreur, .caracteresInterdits)
    }

    func testFiltreDesMotsInappropries() {
        XCTAssertEqual(NomMarmotte.proposer("Merde").erreur, .inapproprie)
        XCTAssertEqual(NomMarmotte.proposer("MÈRRRDE").erreur, .inapproprie)
        XCTAssertEqual(NomMarmotte.proposer("Gros Connard").erreur, .inapproprie)
        XCTAssertEqual(NomMarmotte.proposer("con").erreur, .inapproprie)
        XCTAssertEqual(NomMarmotte.proposer("Petit con").erreur, .inapproprie)
    }

    func testPasDeFauxPositifsCourants() {
        for nom in ["Conan", "Constance", "Biscotte", "Culbuto", "Gros Câlin", "Bitoune", "Pompon"] {
            XCTAssertNoThrow(try NomMarmotte.proposer(nom).get(), nom)
        }
    }

    func testIdeesParTranche() {
        for tranche in TrancheAge.allCases {
            let idees = NomMarmotte.idees(pour: tranche)
            XCTAssertEqual(idees.count, 4)
            XCTAssertEqual(idees.first, tranche.nomMarmotteParDefaut)
            for idee in idees {
                XCTAssertNoThrow(try NomMarmotte.proposer(idee).get(), idee)
            }
        }
    }

    func testChoixDUneIdeeValideDOffice() {
        XCTAssertEqual(NomMarmotte.choisirIdee("Noisette", tranche: .cabane)?.etat, .valide)
        XCTAssertNil(NomMarmotte.choisirIdee("Noisette", tranche: .discussion))
    }

    func testNomAffiche() {
        XCTAssertEqual(NomMarmotte.nomAffiche(nil, tranche: .ile), "Nino")
        XCTAssertEqual(NomMarmotte.nomAffiche(NomMarmotte(valeur: "Biscuit", etat: .enAttenteParent), tranche: .ile), "Nino")
        XCTAssertEqual(NomMarmotte.nomAffiche(NomMarmotte(valeur: "Biscuit", etat: .refuse), tranche: .ile), "Nino")
        XCTAssertEqual(NomMarmotte.nomAffiche(NomMarmotte(valeur: "Biscuit", etat: .valide), tranche: .ile), "Biscuit")
    }
}

final class GabaritTests: XCTestCase {
    func testRemplacementSimple() {
        XCTAssertEqual(Gabarit.rendre("Compte avec {marmotte}", marmotte: "Nino"), "Compte avec Nino")
    }

    func testElision() {
        XCTAssertEqual(Gabarit.rendre("La dictée {de marmotte}", marmotte: "Nino"), "La dictée de Nino")
        XCTAssertEqual(Gabarit.rendre("La dictée {de marmotte}", marmotte: "Éclair"), "La dictée d'Éclair")
        XCTAssertEqual(Gabarit.rendre("Plus vite {que marmotte} !", marmotte: "Orion"), "Plus vite qu'Orion !")
        XCTAssertEqual(Gabarit.rendre("Plus vite {que marmotte} !", marmotte: "Zeph"), "Plus vite que Zeph !")
    }
}

final class MascotteTests: XCTestCase {
    func testNoms() {
        XCTAssertEqual(Mascotte.marmotte.nom(marmotte: "Biscuit"), "Biscuit")
        XCTAssertEqual(Mascotte.pixel.nom(marmotte: "Biscuit"), "Pixel")
        XCTAssertEqual(Mascotte.allCases.compactMap(\.nomFixe), ["Pixel", "Tic", "Lumi", "Lenti"])
    }
}

final class CharteTests: XCTestCase {
    func testLectureHex() {
        XCTAssertEqual(CouleurHex("#6A47F5").description, "#6A47F5")
        XCTAssertEqual(CouleurHex("2a2145").description, "#2A2145")
    }

    func testContrasteExtremes() {
        XCTAssertEqual(CouleurHex("#000000").contraste(avec: CouleurHex("#FFFFFF")), 21, accuracy: 0.01)
        XCTAssertEqual(CouleurHex("#6A47F5").contraste(avec: CouleurHex("#6A47F5")), 1, accuracy: 0.001)
    }

    /// Accessibilité : contraste AA pour les associations de couleurs utilisées pour du texte.
    func testContrastesAADeLaCharte() {
        let texteCourant: [(String, CouleurHex, CouleurHex)] = [
            ("encre sur fond", Charte.encre, Charte.fond),
            ("encre sur fond parent", Charte.encre, Charte.fondParent),
            ("encre sur carte blanche", Charte.encre, Charte.blanc),
            ("texte secondaire sur fond", Charte.texteSecondaire, Charte.fond),
            ("texte secondaire sur carte blanche", Charte.texteSecondaire, Charte.blanc),
            ("blanc sur bouton violet", Charte.blanc, Charte.violet),
            ("blanc sur bouton violet pressé", Charte.blanc, Charte.violetPresse),
            ("encre sur pêche", Charte.encre, Charte.peche),
            ("encre sur menthe", Charte.encre, Charte.menthe),
            ("encre sur soleil", Charte.encre, Charte.soleil),
            ("encre sur cabane", Charte.encre, Charte.cabane),
            ("encre sur île", Charte.encre, Charte.ile),
            ("encre sur soleil (tranche)", Charte.encre, Charte.soleilTranche),
            ("blanc sur discussion", Charte.blanc, Charte.discussionHaut),
            ("blanc sur bleu nuit (abonnement)", Charte.blanc, Charte.Abonnement.bleuNuit),
            ("bleu nuit sur blanc (abonnement)", Charte.Abonnement.bleuNuit, Charte.Abonnement.fond),
        ]
        for (nom, texte, fond) in texteCourant {
            XCTAssertGreaterThanOrEqual(texte.contraste(avec: fond), ContrasteAA.texte, nom)
        }
    }

    /// Le bouton orange de l'abonnement n'atteint AA qu'en grand texte gras : on l'utilise uniquement ainsi.
    func testBoutonOrangeEnGrandTexte() {
        XCTAssertGreaterThanOrEqual(Charte.blanc.contraste(avec: Charte.Abonnement.orange), ContrasteAA.grandTexte)
    }

    func testHauteurDesBoutons() {
        XCTAssertEqual(Charte.hauteurBouton(pour: .cabane), 60)
        XCTAssertEqual(Charte.hauteurBouton(pour: .ile), 60)
        XCTAssertGreaterThanOrEqual(Charte.hauteurBouton(pour: .discussion), 44)
        XCTAssertGreaterThanOrEqual(Charte.hauteurBouton(pour: nil), 44)
    }
}

final class StockagePartageTests: XCTestCase {
    func testEcritureEtLecture() throws {
        let dossier = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: dossier) }
        let stockage = StockagePartage(dossier: dossier)

        XCTAssertNil(stockage.lire(ModeAppareil.self, cle: CleStockage.mode))
        try stockage.ecrire(ModeAppareil.enfant, cle: CleStockage.mode)
        XCTAssertEqual(stockage.lire(ModeAppareil.self, cle: CleStockage.mode), .enfant)
        stockage.supprimer(cle: CleStockage.mode)
        XCTAssertNil(stockage.lire(ModeAppareil.self, cle: CleStockage.mode))
    }

    func testJournalLimiteA200() {
        let dossier = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: dossier) }
        let stockage = StockagePartage(dossier: dossier)
        for _ in 0..<205 { stockage.noter(EvenementPause(genre: .demandeGagnerDuTemps)) }
        XCTAssertEqual(stockage.lire([EvenementPause].self, cle: CleStockage.journalPause)?.count, 200)
    }
}

private extension Result {
    var erreur: Failure? {
        if case .failure(let e) = self { return e }
        return nil
    }
}
