import SwiftUI
import TGCore
import TGDesign

/// « Donne un nom à ta mascotte » : l'enfant baptise sa marmotte.
/// - 3–5 ans : 4 idées en grandes images, sans clavier.
/// - à partir de 6 ans : 4 idées ou un nom tapé (12 lettres max), validé par le parent avec son code.
struct NommerMascotteVue: View {
    @Environment(EtatApp.self) private var etat
    /// Appelé quand le nom est validé.
    let surTermine: () -> Void

    @State private var saisie = ""
    @State private var erreur: String?
    @State private var nomAValider: NomMarmotte?
    @FocusState private var champActif: Bool

    private var tranche: TrancheAge { etat.profil?.tranche ?? .ile }
    private var idees: [String] { NomMarmotte.idees(pour: tranche) }

    /// Nom montré sous la mascotte pendant la saisie.
    private var apercu: String {
        let propre = saisie.trimmingCharacters(in: .whitespaces)
        return propre.isEmpty ? tranche.nomMarmotteParDefaut : String(propre.prefix(NomMarmotte.longueurMax))
    }

    var body: some View {
        VStack(spacing: 24) {
            VStack(spacing: 10) {
                MascotteVue(.marmotte, pose: .repos, nomMarmotte: apercu)
                    .frame(height: 150)
                Text("Donne un nom à ta mascotte")
                    .font(.tg(.titre))
                    .foregroundStyle(Color.tg.encre)
                    .multilineTextAlignment(.center)
                    .accessibilityAddTraits(.isHeader)
                if tranche.nomLibreAutorise {
                    Text("Choisis une idée ou invente son nom !")
                        .font(.tg(.corps))
                        .foregroundStyle(Color.tg.texteSecondaire)
                }
            }

            if tranche.nomLibreAutorise {
                choixAvecClavier
            } else {
                choixEnImages
            }
        }
        .sheet(item: $nomAValider) { nom in
            ValidationNomParentVue(nom: nom) { accepte in
                nomAValider = nil
                if accepte {
                    etat.enregistrerNomMarmotte(NomMarmotte(valeur: nom.valeur, etat: .valide))
                    surTermine()
                } else {
                    saisie = ""
                    erreur = "Choisis un autre nom !"
                }
            }
            .environment(etat)
        }
    }

    /// 3–5 ans : 4 grandes cartes, un seul toucher.
    private var choixEnImages: some View {
        LazyVGrid(columns: [GridItem(.flexible(), spacing: 16), GridItem(.flexible(), spacing: 16)], spacing: 16) {
            ForEach(idees, id: \.self) { idee in
                Button {
                    choisir(idee)
                } label: {
                    VStack(spacing: 8) {
                        MascotteVue(.marmotte, nomMarmotte: idee, anime: false)
                            .frame(height: 80)
                            .accessibilityHidden(true)
                        Text(idee)
                            .font(.tg(.sousTitre))
                            .foregroundStyle(Color.tg.encre)
                    }
                    .frame(maxWidth: .infinity, minHeight: 140)
                    .pate()
                }
                .buttonStyle(.plain)
                .accessibilityLabel(idee)
                .accessibilityHint("Choisir ce nom")
            }
        }
    }

    /// À partir de 6 ans : idées ou nom tapé.
    private var choixAvecClavier: some View {
        VStack(spacing: 20) {
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
                ForEach(idees, id: \.self) { idee in
                    Button(idee) { choisir(idee) }
                        .buttonStyle(.secondaire)
                }
            }

            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    TextField("Ou tape un nom", text: $saisie)
                        .font(.tg(.sousTitre))
                        .textInputAutocapitalization(.words)
                        .autocorrectionDisabled()
                        .focused($champActif)
                        .submitLabel(.done)
                        .onSubmit(proposer)
                        .onChange(of: saisie) { _, nouveau in
                            if nouveau.count > NomMarmotte.longueurMax {
                                saisie = String(nouveau.prefix(NomMarmotte.longueurMax))
                            }
                        }
                    Text("\(saisie.count)/\(NomMarmotte.longueurMax)")
                        .font(.tg(.legende))
                        .foregroundStyle(Color.tg.texteSecondaire)
                        .accessibilityLabel("\(saisie.count) lettres sur \(NomMarmotte.longueurMax)")
                }
                .padding(.horizontal, 18)
                .frame(minHeight: 56)
                .pate(rayon: Charte.rayonPetit, enfonce: true)

                if let erreur {
                    Text(erreur)
                        .font(.tg(.corpsFort))
                        .foregroundStyle(Color.tg.violetPresse)
                }
            }

            Button("C'est son nom !", action: proposer)
                .buttonStyle(.principal)
                .disabled(saisie.trimmingCharacters(in: .whitespaces).isEmpty)
        }
    }

    /// Une idée de la liste est sûre : validée d'office.
    private func choisir(_ idee: String) {
        guard let nom = NomMarmotte.choisirIdee(idee, tranche: tranche) else { return }
        etat.enregistrerNomMarmotte(nom)
        surTermine()
    }

    /// Un nom inventé passe le filtre, puis le parent le valide avec son code.
    private func proposer() {
        switch NomMarmotte.proposer(saisie) {
        case .failure(let e):
            erreur = e.message
        case .success(let nom):
            erreur = nil
            champActif = false
            nomAValider = nom
        }
    }
}

extension NomMarmotte: Identifiable {
    public var id: String { valeur }
}

/// Le parent valide (ou refuse) le nom tapé par l'enfant.
private struct ValidationNomParentVue: View {
    let nom: NomMarmotte
    let surDecision: (Bool) -> Void

    @State private var demandeCode = false

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                if demandeCode {
                    VerificationCodeParentVue(titre: "Code parent", message: "Pour valider le nom « \(nom.valeur) ».") {
                        surDecision(true)
                    }
                } else {
                    EnTeteEtape(
                        mascotte: .marmotte,
                        nomMarmotte: nom.valeur,
                        titre: "« \(nom.valeur) »",
                        texte: "Montre ce nom à ton parent : il doit le valider."
                    )
                    Button("Valider ce nom (parent)") { demandeCode = true }
                        .buttonStyle(.principal)
                    Button("Choisir un autre nom") { surDecision(false) }
                        .buttonStyle(.secondaire)
                }
            }
            .padding(24)
        }
        .fondTG()
        .presentationDetents([.large])
        .interactiveDismissDisabled()
    }
}
