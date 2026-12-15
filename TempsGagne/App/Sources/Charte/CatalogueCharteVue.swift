import SwiftUI
import TGCore
import TGDesign

/// Catalogue de la charte : couleurs, textes, boutons, cartes, fonds des tranches et mascottes.
/// Sert à vérifier le rendu sur iPhone (et avec les grandes tailles de texte / VoiceOver).
struct CatalogueCharteVue: View {
    @State private var lumiere = 0.6
    @State private var pose: PoseMarmotte = .repos
    @State private var nomMarmotte = "Nino"

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 32) {
                section("La bande") { bande }
                section("Couleurs") { couleurs }
                section("Textes") { textes }
                section("Boutons") { boutons }
                section("Cartes et pastilles") { cartes }
                section("Les 4 interfaces") { tranches }
                section("Abonnement") { abonnement }
            }
            .padding(24)
        }
        .fondTG()
        .navigationTitle("Charte")
        .navigationBarTitleDisplayMode(.inline)
    }

    // MARK: Sections

    private var bande: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .bottom, spacing: 16) {
                MascotteVue(.marmotte, pose: pose, nomMarmotte: nomMarmotte)
                    .frame(width: 140, height: 140)
                VStack(alignment: .leading, spacing: 8) {
                    Text(nomMarmotte).font(.tg(.titre)).foregroundStyle(Color.tg.encre)
                    Text(Mascotte.marmotte.role).font(.tg(.legende)).foregroundStyle(Color.tg.texteSecondaire)
                    Picker("Pose", selection: $pose) {
                        Text("Repos").tag(PoseMarmotte.repos)
                        Text("Chrono").tag(PoseMarmotte.chrono)
                        Text("Bravo").tag(PoseMarmotte.bravo)
                        Text("Dodo").tag(PoseMarmotte.dodo)
                    }
                    .pickerStyle(.menu)
                }
            }
            Text("Nom par défaut selon l'âge")
                .font(.tg(.corpsFort)).foregroundStyle(Color.tg.encre)
            ScrollView(.horizontal, showsIndicators: false) {
                HStack {
                    ForEach(TrancheAge.allCases) { tranche in
                        Button {
                            nomMarmotte = tranche.nomMarmotteParDefaut
                        } label: {
                            Pastille("\(tranche.nomMarmotteParDefaut) · \(tranche.libelle)", couleur: tranche == .discussion ? Color.tg.peche : Color.tg.fond(de: tranche))
                        }
                        .accessibilityHint("Utilise ce nom dans le catalogue")
                    }
                }
            }
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 140), spacing: 16)], spacing: 16) {
                ForEach([Mascotte.pixel, .tic, .lumi, .lenti]) { mascotte in
                    CartePate {
                        VStack(spacing: 8) {
                            MascotteVue(mascotte, pose: mascotte == .lenti ? .dodo : .repos, lumiere: lumiere)
                                .frame(height: 100)
                            Text(mascotte.nom(marmotte: nomMarmotte)).font(.tg(.corpsFort)).foregroundStyle(Color.tg.encre)
                            Text(mascotte.role).font(.tg(.legende)).foregroundStyle(Color.tg.texteSecondaire)
                                .multilineTextAlignment(.center)
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
            }
            VStack(alignment: .leading) {
                Text("Lumière de Lumi : \(Int(lumiere * 100)) %")
                    .font(.tg(.legende)).foregroundStyle(Color.tg.texteSecondaire)
                Slider(value: $lumiere, in: 0...1)
                    .accessibilityLabel("Lumière de Lumi")
            }
        }
    }

    private var couleurs: some View {
        let nuancier: [(String, CouleurHex)] = [
            ("Fond", Charte.fond), ("Encre", Charte.encre), ("Texte secondaire", Charte.texteSecondaire),
            ("Violet", Charte.violet), ("Violet pressé", Charte.violetPresse), ("Pêche", Charte.peche),
            ("Menthe", Charte.menthe), ("Soleil", Charte.soleil), ("Fond parent", Charte.fondParent),
        ]
        return LazyVGrid(columns: [GridItem(.adaptive(minimum: 96), spacing: 14)], spacing: 14) {
            ForEach(nuancier, id: \.0) { nom, hex in
                VStack(spacing: 6) {
                    RoundedRectangle(cornerRadius: Charte.rayonPetit, style: .continuous)
                        .fill(Color(hex))
                        .frame(height: 64)
                        .pate(rayon: Charte.rayonPetit, couleur: Color(hex))
                    Text(nom).font(.tg(.legende)).foregroundStyle(Color.tg.encre)
                    Text(hex.description).font(.tg(.legende)).foregroundStyle(Color.tg.texteSecondaire)
                }
                .accessibilityElement(children: .combine)
            }
        }
    }

    private var textes: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Grand titre").font(.tg(.grandTitre))
            Text("Titre").font(.tg(.titre))
            Text("Sous-titre").font(.tg(.sousTitre))
            Text("Texte courant : bravo, tu as gagné 20 minutes !").font(.tg(.corps))
            Text("Légende").font(.tg(.legende)).foregroundStyle(Color.tg.texteSecondaire)
            Text("45 min").font(.tg(.grandChiffre)).foregroundStyle(Color.tg.violet)
        }
        .foregroundStyle(Color.tg.encre)
    }

    private var boutons: some View {
        VStack(spacing: 18) {
            Button("Gagner du temps") {}.buttonStyle(.principal)
            Button("Pas encore") {}.buttonStyle(.secondaire)
            Button("Bouton désactivé") {}.buttonStyle(.principal).disabled(true)
            Text("Chez les 3–8 ans, les boutons font 60 pt de haut minimum :")
                .font(.tg(.legende)).foregroundStyle(Color.tg.texteSecondaire)
            Button("J'ai fini !") {}.buttonStyle(.principal)
                .environment(\.trancheAge, .cabane)
        }
    }

    private var cartes: some View {
        VStack(spacing: 18) {
            CartePate {
                HStack(spacing: 14) {
                    MascotteVue(.tic, anime: false).frame(width: 56, height: 56)
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Ranger sa chambre").font(.tg(.corpsFort)).foregroundStyle(Color.tg.encre)
                        HStack {
                            Pastille("À valider", couleur: Color.tg.peche)
                            Pastille("+20 min")
                        }
                    }
                }
            }
            CartePate(couleur: Color.tg.soleil) {
                Text("Aujourd'hui : 35 min gagnées sur 60")
                    .font(.tg(.corpsFort)).foregroundStyle(Color.tg.encre)
            }
        }
    }

    private var tranches: some View {
        VStack(spacing: 14) {
            ForEach(TrancheAge.allCases) { tranche in
                HStack {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(tranche.nomInterface).font(.tg(.sousTitre))
                        Text("\(tranche.libelle) · cycle \(tranche.cycle) · \(tranche.plafondParDefautMinutes) min/jour")
                            .font(.tg(.legende))
                            .opacity(0.85)
                    }
                    Spacer()
                    MascotteVue(.marmotte, nomMarmotte: tranche.nomMarmotteParDefaut, anime: false)
                        .frame(width: 54, height: 54)
                }
                .foregroundStyle(tranche == .discussion ? Color.white : Color.tg.encre)
                .padding(18)
                .background {
                    let forme = RoundedRectangle(cornerRadius: Charte.rayonMoyen, style: .continuous)
                    if tranche == .discussion {
                        forme.fill(Color.tg.discussion)
                            .overlay(forme.strokeBorder(Color.tg.accentDiscussion, lineWidth: 3))
                    } else {
                        forme.fill(Color.tg.fond(de: tranche))
                    }
                }
                .accessibilityElement(children: .combine)
            }
        }
    }

    private var abonnement: some View {
        let orange = Color.tg.abonnement
        return VStack(alignment: .leading, spacing: 12) {
            Text("14 jours gratuits")
                .font(.baloo(30, .extraBold, relativeTo: .title))
                .foregroundStyle(orange.bleuNuit)
            Text("Puis 3,99 € par mois, ou 29,99 € par an (2,50 € par mois).")
                .font(.baloo(17, .medium))
                .foregroundStyle(orange.bleuNuit)
            Text("Commencer l'essai")
                .font(.baloo(20, .extraBold, relativeTo: .headline))
                .foregroundStyle(.white)
                .frame(maxWidth: .infinity, minHeight: 56)
                .background(
                    Capsule().fill(orange.orange)
                        .shadow(color: orange.orangeOmbre, radius: 0, x: 0, y: 5)
                )
                .accessibilityAddTraits(.isButton)
        }
        .padding(20)
        .background(RoundedRectangle(cornerRadius: Charte.rayonMoyen, style: .continuous).fill(orange.fond))
    }

    private func section<Contenu: View>(_ titre: String, @ViewBuilder contenu: () -> Contenu) -> some View {
        VStack(alignment: .leading, spacing: 16) {
            Text(titre)
                .font(.tg(.titre))
                .foregroundStyle(Color.tg.encre)
                .accessibilityAddTraits(.isHeader)
            contenu()
        }
    }
}

#Preview {
    NavigationStack { CatalogueCharteVue() }
}
