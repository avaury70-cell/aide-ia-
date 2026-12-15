#if canImport(SwiftUI)
import SwiftUI
import TGCore

// MARK: - Relief « pâte à modeler »

/// Relief doux de la charte : ombre sombre en bas à droite, ombre claire en haut à gauche.
public struct ReliefPate: ViewModifier {
    var rayon: CGFloat
    var couleur: Color
    var enfonce: Bool
    var surFondSombre: Bool

    public func body(content: Content) -> some View {
        let forme = RoundedRectangle(cornerRadius: rayon, style: .continuous)
        let d = enfonce ? Charte.ombreDecalage / 3 : Charte.ombreDecalage
        // Le flou CSS de 16 px correspond à un rayon SwiftUI de 8.
        let flou = (enfonce ? Charte.ombreFlou / 3 : Charte.ombreFlou) / 2
        content.background(
            forme
                .fill(couleur)
                .shadow(color: surFondSombre ? .black.opacity(0.45) : Color.tg.ombreSombre, radius: flou, x: d, y: d)
                .shadow(color: surFondSombre ? .white.opacity(0.06) : Color.tg.ombreClaire, radius: flou, x: -d, y: -d)
        )
    }
}

public extension View {
    /// Pose la vue sur une forme en relief « pâte à modeler ».
    func pate(rayon: CGFloat = Charte.rayonMoyen, couleur: Color = Color.tg.carte, enfonce: Bool = false, surFondSombre: Bool = false) -> some View {
        modifier(ReliefPate(rayon: rayon, couleur: couleur, enfonce: enfonce, surFondSombre: surFondSombre))
    }
}

// MARK: - Carte

/// Carte blanche en relief, utilisée partout (accueil parent, défis…).
public struct CartePate<Contenu: View>: View {
    private let couleur: Color
    private let rayon: CGFloat
    private let contenu: Contenu

    public init(couleur: Color = Color.tg.carte, rayon: CGFloat = Charte.rayonMoyen, @ViewBuilder contenu: () -> Contenu) {
        self.couleur = couleur
        self.rayon = rayon
        self.contenu = contenu()
    }

    public var body: some View {
        contenu
            .padding(20)
            .frame(maxWidth: .infinity, alignment: .leading)
            .pate(rayon: rayon, couleur: couleur)
    }
}

// MARK: - Boutons

/// Gros bouton violet. 60 pt de haut minimum chez les 3–8 ans.
public struct BoutonPrincipal: ButtonStyle {
    @Environment(\.trancheAge) private var tranche
    @Environment(\.isEnabled) private var actif

    public init() {}

    public func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.tg(.bouton))
            .foregroundStyle(.white)
            .multilineTextAlignment(.center)
            .padding(.horizontal, 24)
            .padding(.vertical, 12)
            .frame(maxWidth: .infinity, minHeight: Charte.hauteurBouton(pour: tranche))
            .background(
                Capsule(style: .continuous)
                    .fill(configuration.isPressed ? Color.tg.violetPresse : Color.tg.violet)
                    .shadow(color: Color.tg.violetPresse.opacity(configuration.isPressed ? 0.2 : 0.45), radius: 8, x: 0, y: configuration.isPressed ? 2 : 6)
            )
            .opacity(actif ? 1 : 0.45)
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.spring(response: 0.25, dampingFraction: 0.6), value: configuration.isPressed)
            .contentShape(Capsule())
    }
}

/// Bouton blanc en relief, texte violet.
public struct BoutonSecondaire: ButtonStyle {
    @Environment(\.trancheAge) private var tranche

    public init() {}

    public func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.tg(.bouton))
            .foregroundStyle(Color.tg.violet)
            .multilineTextAlignment(.center)
            .padding(.horizontal, 24)
            .padding(.vertical, 12)
            .frame(maxWidth: .infinity, minHeight: Charte.hauteurBouton(pour: tranche))
            .pate(rayon: Charte.hauteurBouton(pour: tranche) / 2, enfonce: configuration.isPressed)
            .scaleEffect(configuration.isPressed ? 0.98 : 1)
            .animation(.spring(response: 0.25, dampingFraction: 0.6), value: configuration.isPressed)
    }
}

public extension ButtonStyle where Self == BoutonPrincipal {
    static var principal: BoutonPrincipal { BoutonPrincipal() }
}

public extension ButtonStyle where Self == BoutonSecondaire {
    static var secondaire: BoutonSecondaire { BoutonSecondaire() }
}

// MARK: - Pastille

/// Petite étiquette colorée (« +20 min », « À valider »…).
public struct Pastille: View {
    private let texte: String
    private let couleur: Color

    public init(_ texte: String, couleur: Color = Color.tg.menthe) {
        self.texte = texte
        self.couleur = couleur
    }

    public var body: some View {
        Text(texte)
            .font(.tg(.legende).weight(.bold))
            .foregroundStyle(Color.tg.encre)
            .padding(.horizontal, 12)
            .padding(.vertical, 6)
            .background(Capsule().fill(couleur))
    }
}

// MARK: - Fond d'écran

public extension View {
    /// Fond pleine page de la charte (lavande par défaut, ou couleur de la tranche).
    func fondTG(_ tranche: TrancheAge? = nil, parent: Bool = false) -> some View {
        background {
            Group {
                if tranche == .discussion {
                    Rectangle().fill(Color.tg.discussion)
                } else if let tranche {
                    Color.tg.fond(de: tranche)
                } else {
                    parent ? Color.tg.fondParent : Color.tg.fond
                }
            }
            .ignoresSafeArea()
        }
    }
}
#endif
