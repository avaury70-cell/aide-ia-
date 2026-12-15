import FamilyControls
import SwiftUI
import TGCore
import TGDesign
import TGScreenTime

/// Espace parent sur l'iPhone de l'enfant, protégé par le code parent.
struct EspaceParentEnfantVue: View {
    @Environment(EtatApp.self) private var etat
    @Environment(\.dismiss) private var fermer
    @State private var deverrouille = false

    var body: some View {
        NavigationStack {
            Group {
                if deverrouille {
                    ReglagesParentEnfant()
                } else {
                    ScrollView {
                        VerificationCodeParentVue {
                            withAnimation { deverrouille = true }
                        }
                        .padding(24)
                    }
                }
            }
            .fondTG(parent: true)
            .navigationTitle(deverrouille ? "Espace parent" : "")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Fermer") { fermer() }
                }
            }
        }
    }
}

private struct ReglagesParentEnfant: View {
    @Environment(EtatApp.self) private var etat

    @State private var selection = FamilyActivitySelection()
    @State private var choixOuvert = false
    @State private var confirmationReinitialiser = false
    @State private var renommer = false

    var body: some View {
        let profil = etat.profil
        List {
            Section("Enfant") {
                LabeledContent("Prénom", value: profil?.prenom ?? "—")
                LabeledContent("Âge", value: profil.map { "\($0.age) ans" } ?? "—")
                LabeledContent("Interface", value: profil?.tranche.nomInterface ?? "—")
                LabeledContent("Mascotte", value: profil?.nomMarmotteAffiche ?? "—")
                Button("Changer le nom de la mascotte") { renommer = true }
            }

            Section {
                Toggle("Apps en pause", isOn: Binding(
                    get: { etat.configuration.pauseActive },
                    set: { etat.activerPause($0) }
                ))
                LabeledContent("Apps choisies", value: ResumeSelection(selection).texte)
                Button("Modifier les apps en pause") { choixOuvert = true }
            } header: {
                Text("Pause")
            } footer: {
                Text("Suspendre la pause ouvre toutes les apps jusqu'à ce que tu la remettes.")
            }

            Section {
                Toggle("Empêcher de supprimer des apps", isOn: Binding(
                    get: { etat.configuration.interdireSuppressionApps },
                    set: { etat.interdireSuppressionApps($0) }
                ))
                LabeledContent("Date et heure", value: "Automatiques, non modifiables")
                LabeledContent("Autorisation Temps d'écran", value: etat.autorisation.statut == .accordee ? "Accordée" : "Retirée")
            } header: {
                Text("Protections")
            }

            Section("Journal") {
                let evenements = Array(etat.journal.prefix(20))
                if evenements.isEmpty {
                    Text("Rien pour le moment.").foregroundStyle(Color.tg.texteSecondaire)
                }
                ForEach(Array(evenements.enumerated()), id: \.offset) { _, evenement in
                    VStack(alignment: .leading, spacing: 2) {
                        Text(evenement.libelle).font(.tg(.corps))
                        Text(evenement.date.formatted(.dateTime.day().month().hour().minute()))
                            .font(.tg(.legende))
                            .foregroundStyle(Color.tg.texteSecondaire)
                    }
                    .accessibilityElement(children: .combine)
                }
            }

            Section {
                Button("Réinitialiser cet iPhone", role: .destructive) { confirmationReinitialiser = true }
            } footer: {
                Text("Lève la pause et les protections, efface le code parent et le profil.")
            }
        }
        .font(.tg(.corps))
        .scrollContentBackground(.hidden)
        .familyActivityPicker(isPresented: $choixOuvert, selection: $selection)
        .onChange(of: selection) { _, nouvelle in
            etat.enregistrerSelection(nouvelle)
        }
        .onAppear { selection = etat.selectionApps }
        .sheet(isPresented: $renommer) {
            ScrollView {
                NommerMascotteVue { renommer = false }
                    .padding(24)
            }
            .fondTG(profil?.tranche == .discussion ? nil : profil?.tranche)
            .environment(\.trancheAge, profil?.tranche)
            .environment(etat)
        }
        .confirmationDialog("Réinitialiser cet iPhone ?", isPresented: $confirmationReinitialiser, titleVisibility: .visible) {
            Button("Réinitialiser", role: .destructive) { etat.reinitialiser() }
            Button("Annuler", role: .cancel) {}
        } message: {
            Text("Les apps ne seront plus en pause. Il faudra tout reconfigurer.")
        }
    }
}

extension EvenementJournal {
    var libelle: String {
        switch genre {
        case .demandeGagnerDuTemps: "A touché « Gagner du temps » sur une app en pause"
        case .fermeturePause: "A fermé une app en pause"
        case .autorisationPerdue: "⚠️ Autorisation Temps d'écran retirée : le blocage ne fonctionne plus"
        case .autorisationRetrouvee: "Autorisation Temps d'écran rétablie"
        case .pauseActivee: "Pause activée ou apps modifiées"
        case .pauseSuspendue: "Pause suspendue par le parent"
        case .codeParentBloque: "Trop d'essais de code parent"
        }
    }
}
