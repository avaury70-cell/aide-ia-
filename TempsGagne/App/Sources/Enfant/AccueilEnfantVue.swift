import SwiftUI
import TGCore
import TGDesign

/// Accueil de l'enfant (provisoire). Les 4 interfaces par âge et les défis arrivent aux étapes 4 et 5.
struct AccueilEnfantVue: View {
    @Environment(EtatApp.self) private var etat
    @State private var espaceParentOuvert = false

    var body: some View {
        let profil = etat.profil
        let tranche = profil?.tranche ?? .ile
        let nom = profil?.nomMarmotteAffiche ?? tranche.nomMarmotteParDefaut
        let sombre = tranche == .discussion

        NavigationStack {
            ScrollView {
                VStack(spacing: 24) {
                    MascotteVue(.marmotte, pose: etat.demandeDefis ? .chrono : .repos, nomMarmotte: nom)
                        .frame(height: 170)

                    VStack(spacing: 8) {
                        Text("Salut \(profil?.prenom ?? "") !")
                            .font(.tg(.grandTitre))
                        Text(Gabarit.rendre("{marmotte} t'attend pour gagner du temps.", marmotte: nom))
                            .font(.tg(.corps))
                            .opacity(0.85)
                    }
                    .foregroundStyle(sombre ? Color.white : Color.tg.encre)
                    .multilineTextAlignment(.center)

                    if etat.autorisation.statut != .accordee {
                        alerteAutorisation
                    }

                    CartePate(couleur: etat.configuration.pauseActive ? Color.tg.carte : Color.tg.menthe) {
                        HStack(spacing: 14) {
                            MascotteVue(.lenti, pose: etat.configuration.pauseActive ? .dodo : .repos, anime: false)
                                .frame(width: 60, height: 60)
                                .accessibilityHidden(true)
                            VStack(alignment: .leading, spacing: 4) {
                                Text(etat.configuration.pauseActive ? "Tes apps sont en pause" : "Pause suspendue par ton parent")
                                    .font(.tg(.corpsFort))
                                Text(etat.configuration.pauseActive ? "Réussis des défis pour gagner du temps." : "Tes apps sont ouvertes pour le moment.")
                                    .font(.tg(.legende))
                            }
                            .foregroundStyle(Color.tg.encre)
                        }
                    }
                    .accessibilityElement(children: .combine)

                    CartePate(couleur: Color.tg.soleil) {
                        HStack(spacing: 14) {
                            MascotteVue(.pixel, anime: false).frame(width: 60, height: 60).accessibilityHidden(true)
                            VStack(alignment: .leading, spacing: 4) {
                                Pastille("Bientôt", couleur: Color.tg.carte)
                                Text("Les défis arrivent très vite avec Pixel !")
                                    .font(.tg(.corpsFort))
                                    .foregroundStyle(Color.tg.encre)
                            }
                        }
                    }
                    .accessibilityElement(children: .combine)
                }
                .padding(24)
            }
            .fondTG(tranche)
            .environment(\.trancheAge, tranche)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        espaceParentOuvert = true
                    } label: {
                        Image(systemName: "lock.fill")
                            .foregroundStyle(sombre ? Color.white : Color.tg.violet)
                            .frame(width: 44, height: 44)
                    }
                    .accessibilityLabel("Espace parent")
                }
            }
        }
        .sheet(isPresented: $espaceParentOuvert) {
            EspaceParentEnfantVue()
                .environment(etat)
        }
        .onChange(of: etat.demandeDefis) { _, demande in
            // Étape 4 : ouvrir directement les défis.
            if demande { etat.demandeDefis = false }
        }
    }

    private var alerteAutorisation: some View {
        CartePate(couleur: Color.tg.peche) {
            LigneInfo(symbole: "exclamationmark.triangle.fill", texte: "La pause ne fonctionne plus : l'autorisation Temps d'écran a été retirée. Demande à ton parent.")
        }
    }
}
