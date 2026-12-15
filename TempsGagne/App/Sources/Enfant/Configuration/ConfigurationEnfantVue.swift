import FamilyControls
import SwiftUI
import TGCore
import TGDesign
import TGScreenTime

/// Configuration de l'iPhone de l'enfant, faite par le parent, téléphone en main :
/// profil → autorisation → code parent → apps à mettre en pause → nom de la mascotte.
struct ConfigurationEnfantVue: View {
    @Environment(EtatApp.self) private var etat
    @State private var etape: EtapeConfigurationEnfant = .bienvenue

    var body: some View {
        VStack(spacing: 0) {
            if let numero = etape.numero {
                HStack(spacing: 12) {
                    if etape.retourPermis, let precedente = etape.precedente {
                        Button {
                            etape = precedente
                        } label: {
                            Image(systemName: "chevron.left")
                                .font(.system(size: 18, weight: .bold))
                                .frame(width: 44, height: 44)
                        }
                        .accessibilityLabel("Retour")
                    }
                    ProgressionEtapes(numero: numero, total: EtapeConfigurationEnfant.numerotees.count)
                }
                .padding(.horizontal, 24)
                .padding(.top, 8)
            }

            ScrollView {
                Group {
                    switch etape {
                    case .bienvenue: EtapeBienvenue(suivant: avancer)
                    case .profil: EtapeProfil(suivant: avancer)
                    case .autorisation: EtapeAutorisation(suivant: avancer)
                    case .codeParent: EtapeCodeParent(suivant: avancer)
                    case .choixApps: EtapeChoixApps(suivant: avancer)
                    case .nomMascotte: EtapeNomMascotte(suivant: avancer)
                    case .termine: EtapeTerminee()
                    }
                }
                .padding(24)
                .frame(maxWidth: .infinity)
            }
            .scrollDismissesKeyboard(.interactively)
        }
        .fondTG(fondEtape)
        .environment(\.trancheAge, etape == .nomMascotte ? etat.profil?.tranche : nil)
        .onAppear(perform: reprendre)
    }

    /// Les deux derniers écrans prennent la couleur de l'interface de l'enfant
    /// (sauf la discussion, sombre, réservée à l'interface des 12–14 ans).
    private var fondEtape: TrancheAge? {
        guard etape == .nomMascotte || etape == .termine, let tranche = etat.profil?.tranche, tranche != .discussion else { return nil }
        return tranche
    }

    private func avancer() {
        withAnimation(.easeInOut) {
            etape = etape.suivante ?? .termine
        }
    }

    /// Si l'app a été fermée en cours de route, reprendre à la bonne étape.
    private func reprendre() {
        guard etape == .bienvenue, etat.profil != nil else { return }
        if etat.autorisation.statut != .accordee {
            etape = .autorisation
        } else if !etat.codeParentExiste {
            etape = .codeParent
        } else {
            etape = .choixApps
        }
    }
}

// MARK: - Bienvenue

private struct EtapeBienvenue: View {
    let suivant: () -> Void

    var body: some View {
        VStack(spacing: 24) {
            EnTeteEtape(
                mascotte: .marmotte,
                pose: .chrono,
                titre: "Configurons l'iPhone de ton enfant",
                texte: "Compte 5 minutes. Garde l'iPhone de ton enfant en main : il te faudra ton identifiant Apple."
            )
            CartePate {
                VStack(alignment: .leading, spacing: 14) {
                    LigneInfo(symbole: "person.2.fill", texte: "Ton enfant doit faire partie de ton Partage familial, et cet iPhone doit être connecté à son compte Apple.")
                    LigneInfo(symbole: "lock.fill", texte: "Tu vas créer un code parent : il protège tes réglages sur cet iPhone.")
                    LigneInfo(symbole: "hand.raised.fill", texte: "Aucune photo, aucun micro, aucune publicité. Seuls le prénom et l'âge de ton enfant sont enregistrés.")
                }
            }
            Button("C'est parti", action: suivant)
                .buttonStyle(.principal)
        }
    }
}

// MARK: - Profil

private struct EtapeProfil: View {
    @Environment(EtatApp.self) private var etat
    let suivant: () -> Void

    @State private var prenom = ""
    @State private var age = 7
    @State private var erreur: String?
    @FocusState private var champActif: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            EnTeteEtape(mascotte: .lumi, titre: "Qui utilise cet iPhone ?", texte: "Le prénom et l'âge règlent l'interface et les exercices.")

            VStack(alignment: .leading, spacing: 8) {
                Text("Prénom").font(.tg(.corpsFort)).foregroundStyle(Color.tg.encre)
                TextField("Prénom de ton enfant", text: $prenom)
                    .font(.tg(.sousTitre))
                    .textContentType(.givenName)
                    .textInputAutocapitalization(.words)
                    .autocorrectionDisabled()
                    .focused($champActif)
                    .submitLabel(.done)
                    .padding(.horizontal, 18)
                    .frame(minHeight: 56)
                    .pate(rayon: Charte.rayonPetit, enfonce: true)
                if let erreur {
                    Text(erreur).font(.tg(.legende)).foregroundStyle(Color.tg.violetPresse)
                }
            }

            VStack(alignment: .leading, spacing: 12) {
                Text("Âge").font(.tg(.corpsFort)).foregroundStyle(Color.tg.encre)
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 4), spacing: 10) {
                    ForEach(ProfilEnfant.agesPossibles, id: \.self) { valeur in
                        Button {
                            age = valeur
                        } label: {
                            Text("\(valeur) ans")
                                .font(.tg(.corpsFort))
                                .foregroundStyle(age == valeur ? .white : Color.tg.encre)
                                .frame(maxWidth: .infinity, minHeight: 48)
                                .background(
                                    RoundedRectangle(cornerRadius: 16, style: .continuous)
                                        .fill(age == valeur ? Color.tg.violet : Color.tg.carte)
                                )
                        }
                        .buttonStyle(.plain)
                        .accessibilityAddTraits(age == valeur ? .isSelected : [])
                    }
                }
            }

            if let tranche = TrancheAge(age: age) {
                CartePate(couleur: tranche == .discussion ? Color.tg.peche : Color.tg.fond(de: tranche)) {
                    HStack(spacing: 14) {
                        MascotteVue(.marmotte, nomMarmotte: tranche.nomMarmotteParDefaut, anime: false)
                            .frame(width: 56, height: 56)
                        VStack(alignment: .leading, spacing: 4) {
                            Text("Interface : \(tranche.nomInterface)")
                                .font(.tg(.corpsFort))
                            Text("Classes : \(tranche.classes.map(\.rawValue).joined(separator: ", ")) · jusqu'à \(Duree.texte(minutes: tranche.plafondParDefautMinutes)) par jour")
                                .font(.tg(.legende))
                        }
                        .foregroundStyle(Color.tg.encre)
                    }
                }
                .accessibilityElement(children: .combine)
            }

            Button("Continuer", action: valider)
                .buttonStyle(.principal)
        }
        .onAppear {
            if let profil = etat.profil {
                prenom = profil.prenom
                age = profil.age
            }
        }
    }

    private func valider() {
        switch ProfilEnfant.verifierPrenom(prenom) {
        case .failure(let e):
            erreur = e.message
        case .success(let propre):
            erreur = nil
            champActif = false
            let tranche = TrancheAge(age: age) ?? .ile
            etat.enregistrerProfil(prenom: propre, age: age, tranche: tranche)
            suivant()
        }
    }
}

// MARK: - Autorisation

private struct EtapeAutorisation: View {
    @Environment(EtatApp.self) private var etat
    let suivant: () -> Void

    @State private var enCours = false
    @State private var erreur: ErreurAutorisation?

    var body: some View {
        VStack(spacing: 24) {
            EnTeteEtape(
                mascotte: .lenti,
                titre: "Autoriser Temps Gagné",
                texte: "iOS va te demander ton identifiant Apple de parent. C'est ce qui permet de mettre des apps en pause."
            )
            CartePate {
                VStack(alignment: .leading, spacing: 14) {
                    LigneInfo(symbole: "checkmark.shield.fill", texte: "Ton enfant ne pourra ni supprimer Temps Gagné ni retirer l'autorisation sans toi.")
                    LigneInfo(symbole: "eye.slash.fill", texte: "Apple ne nous montre jamais ce que fait ton enfant : seulement des apps qu'on ne peut pas identifier.")
                }
            }

            if let erreur {
                CartePate(couleur: Color.tg.peche) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text(erreur.titre).font(.tg(.corpsFort))
                        Text(erreur.message).font(.tg(.corps))
                    }
                    .foregroundStyle(Color.tg.encre)
                }
                .accessibilityElement(children: .combine)
            }

            if etat.autorisation.statut == .accordee {
                Pastille("Autorisation accordée", couleur: Color.tg.menthe)
                Button("Continuer", action: suivant).buttonStyle(.principal)
            } else {
                Button {
                    Task { await demander() }
                } label: {
                    if enCours {
                        ProgressView().tint(.white)
                    } else {
                        Text("Autoriser")
                    }
                }
                .buttonStyle(.principal)
                .disabled(enCours)

                #if targetEnvironment(simulator)
                Button("Continuer sans autorisation (simulateur)", action: suivant)
                    .buttonStyle(.secondaire)
                #endif
            }
        }
    }

    private func demander() async {
        enCours = true
        defer { enCours = false }
        do {
            try await etat.autorisation.demander()
            erreur = nil
            if etat.autorisation.statut == .accordee { suivant() }
        } catch let e as ErreurAutorisation {
            erreur = e
        } catch {
            erreur = .inconnue
        }
    }
}

// MARK: - Code parent

private struct EtapeCodeParent: View {
    @Environment(EtatApp.self) private var etat
    let suivant: () -> Void

    @State private var premier: String?
    @State private var erreur: String?

    var body: some View {
        VStack(spacing: 20) {
            ClavierCode(
                titre: premier == nil ? "Crée ton code parent" : "Confirme ton code",
                message: premier == nil
                    ? "4 chiffres que ton enfant ne connaît pas. Il ouvre l'espace parent sur cet iPhone."
                    : "Tape le même code une deuxième fois.",
                messageErreur: erreur
            ) { code in
                if let premier {
                    switch CodeParent.creer(premier, confirmation: code) {
                    case .success(let codeParent):
                        do {
                            try etat.enregistrerCodeParent(codeParent)
                            suivant()
                        } catch {
                            erreur = "Le code n'a pas pu être enregistré. Réessaie."
                            self.premier = nil
                        }
                    case .failure(let e):
                        erreur = e.message
                        self.premier = nil
                    }
                } else {
                    if case .failure(let e) = CodeParent.creer(code, confirmation: code) {
                        erreur = e.message
                    } else {
                        erreur = nil
                        premier = code
                    }
                }
            }
        }
    }
}

// MARK: - Choix des apps

private struct EtapeChoixApps: View {
    @Environment(EtatApp.self) private var etat
    let suivant: () -> Void

    @State private var selection = FamilyActivitySelection()
    @State private var choixOuvert = false
    @State private var interdireSuppression = false

    var body: some View {
        let resume = ResumeSelection(selection)
        VStack(spacing: 24) {
            EnTeteEtape(
                mascotte: .lenti,
                pose: .dodo,
                titre: "Quelles apps mettre en pause ?",
                texte: "Choisis les jeux, les réseaux et les vidéos. Ils resteront en pause jusqu'à ce que \(etat.profil?.prenom ?? "ton enfant") gagne du temps."
            )

            if etat.profil?.reseauxSociauxInterdits == true {
                CartePate(couleur: Color.tg.soleil) {
                    LigneInfo(symbole: "exclamationmark.bubble.fill", texte: "Avant 15 ans, les réseaux sociaux restent en pause : coche la catégorie « Réseaux sociaux ».")
                }
            }

            CartePate {
                VStack(alignment: .leading, spacing: 12) {
                    Text(resume.texte)
                        .font(.tg(.sousTitre))
                        .foregroundStyle(Color.tg.encre)
                    if !selection.applicationTokens.isEmpty {
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 12) {
                                ForEach(Array(selection.applicationTokens), id: \.self) { jeton in
                                    Label(jeton)
                                        .labelStyle(.iconOnly)
                                        .scaleEffect(1.4)
                                        .frame(width: 44, height: 44)
                                }
                            }
                        }
                    }
                    Button(resume.estVide ? "Choisir les apps" : "Modifier le choix") { choixOuvert = true }
                        .buttonStyle(.secondaire)
                }
            }

            Toggle(isOn: $interdireSuppression) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Empêcher de supprimer des apps")
                        .font(.tg(.corpsFort))
                        .foregroundStyle(Color.tg.encre)
                    Text("Pour toutes les apps de cet iPhone. Modifiable plus tard dans l'espace parent.")
                        .font(.tg(.legende))
                        .foregroundStyle(Color.tg.texteSecondaire)
                }
            }
            .tint(Color.tg.violet)
            .padding(18)
            .pate(rayon: Charte.rayonPetit)

            Button("Continuer") {
                etat.enregistrerSelection(selection)
                etat.interdireSuppressionApps(interdireSuppression)
                suivant()
            }
            .buttonStyle(.principal)
            .disabled(resume.estVide)
        }
        .familyActivityPicker(
            headerText: "Apps à mettre en pause",
            footerText: "Elles resteront en pause jusqu'à ce que ton enfant gagne du temps.",
            isPresented: $choixOuvert,
            selection: $selection
        )
        .onAppear {
            selection = etat.selectionApps
            interdireSuppression = etat.configuration.interdireSuppressionApps
        }
    }
}

// MARK: - Nom de la mascotte

/// L'iPhone est maintenant tendu à l'enfant.
private struct EtapeNomMascotte: View {
    let suivant: () -> Void

    var body: some View {
        NommerMascotteVue(surTermine: suivant)
    }
}

// MARK: - Fin

private struct EtapeTerminee: View {
    @Environment(EtatApp.self) private var etat

    var body: some View {
        let profil = etat.profil
        VStack(spacing: 24) {
            EnTeteEtape(
                mascotte: .marmotte,
                pose: .bravo,
                nomMarmotte: profil?.nomMarmotteAffiche ?? "Nino",
                titre: "Tout est prêt !",
                texte: "Les apps choisies sont maintenant en pause. \(profil?.prenom ?? "Ton enfant") pourra gagner du temps en réussissant des défis."
            )
            CartePate {
                VStack(alignment: .leading, spacing: 14) {
                    LigneInfo(symbole: "bell.fill", texte: "Autorise les notifications : quand une app est en pause, « Gagner du temps » mène directement aux défis.")
                    LigneInfo(symbole: "lock.fill", texte: "Pour changer les réglages sur cet iPhone, touche le cadenas et tape ton code parent.")
                }
            }
            Button("Terminer") {
                Task {
                    await Notifications.demanderAutorisation()
                    etat.terminerConfiguration()
                }
            }
            .buttonStyle(.principal)
        }
    }
}
