#if canImport(SwiftUI)
import SwiftUI
import TGCore

/// Une mascotte de la bande, animée :
/// - respiration douce au repos ;
/// - petits sauts quand l'enfant réussit (pose « bravo »).
/// Les animations s'arrêtent si l'option « Réduire les animations » est activée.
public struct MascotteVue: View {
    private let mascotte: Mascotte
    private let pose: PoseMarmotte
    private let nomMarmotte: String
    private let lumiere: Double
    private let anime: Bool

    @Environment(\.accessibilityReduceMotion) private var reduireAnimations

    /// - Parameters:
    ///   - nomMarmotte: nom choisi par l'enfant (lu par VoiceOver).
    ///   - pose: pose de la marmotte ; « dodo » endort aussi Lenti.
    ///   - lumiere: lumière de Lumi, de 0 à 1.
    public init(_ mascotte: Mascotte, pose: PoseMarmotte = .repos, nomMarmotte: String = "Nino", lumiere: Double = 0.6, anime: Bool = true) {
        self.mascotte = mascotte
        self.pose = pose
        self.nomMarmotte = nomMarmotte
        self.lumiere = lumiere
        self.anime = anime
    }

    public var body: some View {
        dessin
            .modifier(AnimationMascotte(saut: pose == .bravo, actif: anime && !reduireAnimations))
            .accessibilityElement()
            .accessibilityLabel(Text(libelleAccessibilite))
            .accessibilityAddTraits(.isImage)
    }

    @ViewBuilder private var dessin: some View {
        switch mascotte {
        case .marmotte: DessinMarmotte(pose: pose)
        case .pixel: DessinPixel()
        case .tic: DessinTic()
        case .lumi: DessinLumi(lumiere: lumiere)
        case .lenti: DessinLenti(endormi: pose == .dodo)
        }
    }

    private var libelleAccessibilite: String {
        let nom = mascotte.nom(marmotte: nomMarmotte)
        let base = "\(nom), \(mascotte.espece)"
        guard mascotte == .marmotte else { return base }
        switch pose {
        case .repos: return base
        case .chrono: return "\(base), avec son chronomètre"
        case .bravo: return "\(base) saute de joie"
        case .dodo: return "\(base) dort"
        }
    }

    private struct AnimationMascotte: ViewModifier {
        let saut: Bool
        let actif: Bool

        @ViewBuilder
        func body(content: Content) -> some View {
            if !actif {
                content
            } else if saut {
                content.phaseAnimator([0.0, -1.0, 0.0, -0.6, 0.0]) { vue, phase in
                    vue.offset(y: phase * 18)
                        .scaleEffect(x: 1 - phase * 0.04, y: 1 + abs(phase) * 0.05, anchor: .bottom)
                } animation: { _ in
                    .spring(response: 0.28, dampingFraction: 0.55)
                }
            } else {
                content.phaseAnimator([false, true]) { vue, inspire in
                    vue.scaleEffect(x: inspire ? 1.015 : 1, y: inspire ? 1.035 : 1, anchor: .bottom)
                } animation: { _ in
                    .easeInOut(duration: 1.8)
                }
            }
        }
    }
}

#Preview("La bande") {
    ScrollView {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 120))], spacing: 24) {
            ForEach(PoseMarmotte.allCases, id: \.self) { pose in
                MascotteVue(.marmotte, pose: pose).frame(height: 120)
            }
            ForEach([Mascotte.pixel, .tic, .lumi, .lenti]) { m in
                MascotteVue(m).frame(height: 120)
            }
        }
        .padding()
    }
    .fondTG()
}
#endif
