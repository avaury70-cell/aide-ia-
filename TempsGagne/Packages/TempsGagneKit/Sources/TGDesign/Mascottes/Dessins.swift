#if canImport(SwiftUI)
import SwiftUI
import TGCore

// Dessins PROVISOIRES des mascottes, tracés en vectoriel dans un carré de 100 × 100.
// Ils seront remplacés par les SVG du dossier design/ dès qu'ils seront fournis
// (Momo, Mascotte-Pixel, Mascotte-Tic, Mascotte-Lumi, Mascotte-Lenti).

/// Petite boîte à outils de dessin dans l'espace 100 × 100.
struct Crayon {
    var ctx: GraphicsContext

    func ovale(_ cx: CGFloat, _ cy: CGFloat, _ rx: CGFloat, _ ry: CGFloat, _ couleur: Color, rotation: Angle = .zero) {
        var c = ctx
        c.translateBy(x: cx, y: cy)
        c.rotate(by: rotation)
        c.fill(Path(ellipseIn: CGRect(x: -rx, y: -ry, width: rx * 2, height: ry * 2)), with: .color(couleur))
    }

    func rond(_ cx: CGFloat, _ cy: CGFloat, _ r: CGFloat, _ couleur: Color) {
        ovale(cx, cy, r, r, couleur)
    }

    func trait(_ points: [CGPoint], _ couleur: Color, epaisseur: CGFloat = 2.2) {
        var p = Path()
        p.addLines(points)
        ctx.stroke(p, with: .color(couleur), style: StrokeStyle(lineWidth: epaisseur, lineCap: .round, lineJoin: .round))
    }

    func arc(_ cx: CGFloat, _ cy: CGFloat, _ r: CGFloat, de debut: Double, a fin: Double, _ couleur: Color, epaisseur: CGFloat = 2.2) {
        var p = Path()
        p.addArc(center: CGPoint(x: cx, y: cy), radius: r, startAngle: .degrees(debut), endAngle: .degrees(fin), clockwise: false)
        ctx.stroke(p, with: .color(couleur), style: StrokeStyle(lineWidth: epaisseur, lineCap: .round))
    }

    func forme(_ couleur: Color, _ construire: (inout Path) -> Void) {
        var p = Path()
        construire(&p)
        ctx.fill(p, with: .color(couleur))
    }

    func rectangle(_ x: CGFloat, _ y: CGFloat, _ l: CGFloat, _ h: CGFloat, rayon: CGFloat, _ couleur: Color) {
        ctx.fill(Path(roundedRect: CGRect(x: x, y: y, width: l, height: h), cornerRadius: rayon), with: .color(couleur))
    }

    /// Œil ouvert avec reflet.
    func oeil(_ cx: CGFloat, _ cy: CGFloat, _ r: CGFloat = 3.4) {
        rond(cx, cy, r, Color.tg.encre)
        rond(cx + r * 0.35, cy - r * 0.35, r * 0.35, .white)
    }

    /// Œil rieur « ^ » (bravo) ou fermé « ‿ » (dodo).
    func oeilFerme(_ cx: CGFloat, _ cy: CGFloat, rieur: Bool) {
        if rieur {
            arc(cx, cy + 1.5, 3.5, de: 200, a: 340, Color.tg.encre, epaisseur: 2.4)
        } else {
            arc(cx, cy - 1.5, 3.5, de: 20, a: 160, Color.tg.encre, epaisseur: 2.4)
        }
    }

    func texte(_ s: String, _ x: CGFloat, _ y: CGFloat, taille: CGFloat, _ couleur: Color) {
        ctx.draw(Text(s).font(.system(size: taille, weight: .heavy, design: .rounded)).foregroundColor(couleur), at: CGPoint(x: x, y: y))
    }
}

/// Toile de 100 × 100 mise à l'échelle de la vue.
struct Toile100: View {
    let dessin: (Crayon) -> Void

    var body: some View {
        Canvas { ctx, taille in
            let cote = min(taille.width, taille.height)
            var c = ctx
            c.translateBy(x: (taille.width - cote) / 2, y: (taille.height - cote) / 2)
            c.scaleBy(x: cote / 100, y: cote / 100)
            dessin(Crayon(ctx: c))
        }
        .aspectRatio(1, contentMode: .fit)
    }
}

private enum Teintes {
    static let brun = Color(red: 0.73, green: 0.48, blue: 0.30)
    static let brunFonce = Color(red: 0.45, green: 0.29, blue: 0.20)
    static let creme = Color(red: 0.96, green: 0.84, blue: 0.70)
    static let rose = Color(red: 1.0, green: 0.62, blue: 0.66)
    static let museau = Color(red: 0.29, green: 0.18, blue: 0.13)
}

// MARK: - La marmotte

struct DessinMarmotte: View {
    var pose: PoseMarmotte

    var body: some View {
        Toile100 { c in
            // Oreilles
            for x in [31.0, 69.0] {
                c.rond(x, 19, 7.5, Teintes.brun)
                c.rond(x, 19, 4, Teintes.rose.opacity(0.8))
            }
            // Bras levés pour « bravo »
            if pose == .bravo {
                c.ovale(20, 40, 6, 12, Teintes.brun, rotation: .degrees(-30))
                c.ovale(80, 40, 6, 12, Teintes.brun, rotation: .degrees(30))
            }
            // Corps et ventre
            c.ovale(50, 63, 30, 31, Teintes.brun)
            c.ovale(50, 69, 18, 20, Teintes.creme)
            // Pieds
            c.ovale(37, 94, 9, 4.5, Teintes.brunFonce)
            c.ovale(63, 94, 9, 4.5, Teintes.brunFonce)
            // Tête
            c.ovale(50, 36, 24, 21, Teintes.brun)
            c.ovale(50, 45, 12, 8.5, Teintes.creme)
            c.rond(35, 43, 4, Teintes.rose.opacity(0.55))
            c.rond(65, 43, 4, Teintes.rose.opacity(0.55))
            c.ovale(50, 40.5, 4.2, 3, Teintes.museau)
            c.rectangle(47.6, 46, 4.8, 5.5, rayon: 1.2, .white)
            // Yeux selon la pose
            switch pose {
            case .repos, .chrono:
                c.oeil(41, 33)
                c.oeil(59, 33)
            case .bravo:
                c.oeilFerme(41, 33, rieur: true)
                c.oeilFerme(59, 33, rieur: true)
            case .dodo:
                c.oeilFerme(41, 34, rieur: false)
                c.oeilFerme(59, 34, rieur: false)
            }
            // Bras au repos
            if pose != .bravo {
                c.ovale(25, 63, 6, 10, Teintes.brun, rotation: .degrees(15))
                c.ovale(75, 63, 6, 10, Teintes.brun, rotation: .degrees(-15))
            }
            // Accessoires
            switch pose {
            case .chrono:
                c.rectangle(74, 52, 4, 4, rayon: 1, Color.tg.violetPresse)
                c.rond(76, 66, 10.5, Color.tg.violet)
                c.rond(76, 66, 8, .white)
                c.trait([CGPoint(x: 76, y: 66), CGPoint(x: 76, y: 60)], Color.tg.encre, epaisseur: 1.8)
                c.trait([CGPoint(x: 76, y: 66), CGPoint(x: 80, y: 68)], Color.tg.violet, epaisseur: 1.8)
            case .dodo:
                c.texte("z", 78, 20, taille: 10, Color.tg.violet)
                c.texte("Z", 88, 9, taille: 14, Color.tg.violet)
            case .bravo:
                c.texte("✦", 12, 22, taille: 10, Color.tg.soleil)
                c.texte("✦", 88, 22, taille: 12, Color.tg.soleil)
            case .repos:
                break
            }
        }
    }
}

// MARK: - Pixel, le robot-sablier

struct DessinPixel: View {
    var body: some View {
        Toile100 { c in
            // Antenne
            c.trait([CGPoint(x: 50, y: 4), CGPoint(x: 50, y: 10)], Color.tg.violetPresse)
            c.rond(50, 4, 3, Color.tg.soleil)
            // Tête-écran
            c.rectangle(28, 9, 44, 26, rayon: 9, Color.tg.violet)
            c.rectangle(33, 13.5, 34, 17, rayon: 6, Color.tg.encre)
            c.rond(43, 21, 3, Color.tg.menthe)
            c.rond(57, 21, 3, Color.tg.menthe)
            c.arc(50, 23.5, 4, de: 20, a: 160, Color.tg.menthe, epaisseur: 1.8)
            // Sablier
            c.rectangle(30, 38, 40, 7, rayon: 3.5, Color.tg.violetPresse)
            c.rectangle(30, 87, 40, 7, rayon: 3.5, Color.tg.violetPresse)
            c.forme(Color.tg.ile) { p in
                p.move(to: CGPoint(x: 34, y: 45))
                p.addLine(to: CGPoint(x: 66, y: 45))
                p.addQuadCurve(to: CGPoint(x: 53, y: 66), control: CGPoint(x: 64, y: 60))
                p.addQuadCurve(to: CGPoint(x: 66, y: 87), control: CGPoint(x: 64, y: 72))
                p.addLine(to: CGPoint(x: 34, y: 87))
                p.addQuadCurve(to: CGPoint(x: 47, y: 66), control: CGPoint(x: 36, y: 72))
                p.addQuadCurve(to: CGPoint(x: 34, y: 45), control: CGPoint(x: 36, y: 60))
            }
            // Sable
            c.forme(Color.tg.soleil) { p in
                p.move(to: CGPoint(x: 40, y: 53))
                p.addLine(to: CGPoint(x: 60, y: 53))
                p.addLine(to: CGPoint(x: 51, y: 64))
                p.addLine(to: CGPoint(x: 49, y: 64))
                p.closeSubpath()
            }
            c.trait([CGPoint(x: 50, y: 66), CGPoint(x: 50, y: 78)], Color.tg.soleil, epaisseur: 1.4)
            c.forme(Color.tg.soleil) { p in
                p.move(to: CGPoint(x: 38, y: 87))
                p.addQuadCurve(to: CGPoint(x: 62, y: 87), control: CGPoint(x: 50, y: 72))
                p.closeSubpath()
            }
            // Bras
            c.trait([CGPoint(x: 30, y: 52), CGPoint(x: 20, y: 62), CGPoint(x: 22, y: 70)], Color.tg.violetPresse, epaisseur: 3)
            c.trait([CGPoint(x: 70, y: 52), CGPoint(x: 80, y: 62), CGPoint(x: 78, y: 70)], Color.tg.violetPresse, epaisseur: 3)
        }
    }
}

// MARK: - Tic, le hérisson

struct DessinTic: View {
    var body: some View {
        Toile100 { c in
            // Piquants : couronne en zigzag autour du dos
            c.forme(Teintes.brunFonce) { p in
                let centre = CGPoint(x: 55, y: 62)
                let nombre = 26
                for i in 0...nombre {
                    let angle = Double.pi * (0.95 + 1.15 * Double(i) / Double(nombre))
                    let r: (CGFloat, CGFloat) = i.isMultiple(of: 2) ? (34, 28) : (42, 36)
                    let pt = CGPoint(x: centre.x + CGFloat(cos(angle)) * r.0, y: centre.y + CGFloat(sin(angle)) * r.1)
                    i == 0 ? p.move(to: pt) : p.addLine(to: pt)
                }
                p.addLine(to: CGPoint(x: 88, y: 80))
                p.addLine(to: CGPoint(x: 30, y: 82))
                p.closeSubpath()
            }
            // Corps
            c.ovale(57, 66, 30, 22, Teintes.brun)
            // Visage
            c.ovale(32, 68, 19, 15, Teintes.creme)
            c.rond(14, 70, 4, Teintes.museau)
            c.oeil(29, 63, 3)
            c.rond(34, 74, 3.5, Teintes.rose.opacity(0.6))
            c.arc(20, 74, 4, de: 20, a: 120, Teintes.museau, epaisseur: 1.8)
            // Pattes
            c.ovale(40, 88, 7, 4, Teintes.brunFonce)
            c.ovale(70, 88, 7, 4, Teintes.brunFonce)
            // Petite feuille (les tâches de la maison)
            c.ovale(78, 30, 5, 9, Color.tg.menthe, rotation: .degrees(35))
        }
    }
}

// MARK: - Lumi, la luciole

struct DessinLumi: View {
    /// De 0 à 1 : la lumière grandit avec la progression de l'enfant.
    var lumiere: Double

    var body: some View {
        Toile100 { c in
            let l = max(0, min(1, lumiere))
            // Halo
            let rayonHalo = 14 + 22 * l
            c.ctx.fill(
                Path(ellipseIn: CGRect(x: 50 - rayonHalo, y: 70 - rayonHalo, width: rayonHalo * 2, height: rayonHalo * 2)),
                with: .radialGradient(
                    Gradient(colors: [Color.tg.soleil.opacity(0.35 + 0.6 * l), Color.tg.soleil.opacity(0)]),
                    center: CGPoint(x: 50, y: 70), startRadius: 0, endRadius: rayonHalo
                )
            )
            // Ailes
            c.ovale(33, 44, 12, 18, Color.white.opacity(0.85), rotation: .degrees(-35))
            c.ovale(67, 44, 12, 18, Color.white.opacity(0.85), rotation: .degrees(35))
            // Abdomen lumineux
            c.ovale(50, 68, 13, 15, Color.tg.soleil)
            c.ovale(50, 72, 8, 9, Color.white.opacity(0.4 + 0.5 * l))
            // Corps et tête
            c.ovale(50, 50, 11, 10, Color.tg.violet)
            c.rond(50, 32, 14, Color.tg.violet)
            // Antennes
            c.trait([CGPoint(x: 44, y: 20), CGPoint(x: 38, y: 8)], Color.tg.violetPresse, epaisseur: 2)
            c.trait([CGPoint(x: 56, y: 20), CGPoint(x: 62, y: 8)], Color.tg.violetPresse, epaisseur: 2)
            c.rond(38, 8, 3, Color.tg.soleil)
            c.rond(62, 8, 3, Color.tg.soleil)
            // Visage
            c.rond(44.5, 31, 4.5, .white)
            c.rond(55.5, 31, 4.5, .white)
            c.oeil(45, 31.5, 2.6)
            c.oeil(56, 31.5, 2.6)
            c.arc(50, 36, 3.5, de: 20, a: 160, .white, epaisseur: 1.8)
        }
    }
}

// MARK: - Lenti, le paresseux

struct DessinLenti: View {
    var endormi: Bool

    var body: some View {
        Toile100 { c in
            let pelage = Color(red: 0.72, green: 0.58, blue: 0.45)
            let masque = Color(red: 0.95, green: 0.88, blue: 0.78)
            // Branche
            c.rectangle(0, 12, 100, 8, rayon: 4, Color(red: 0.55, green: 0.40, blue: 0.30))
            c.ovale(84, 10, 5, 3, Color.tg.menthe, rotation: .degrees(-20))
            // Bras accrochés
            c.ovale(28, 26, 7, 14, pelage, rotation: .degrees(15))
            c.ovale(72, 26, 7, 14, pelage, rotation: .degrees(-15))
            // Tête
            c.rond(50, 58, 33, pelage)
            c.ovale(50, 62, 26, 21, masque)
            // Taches des yeux
            c.ovale(38, 58, 9.5, 6, Teintes.brunFonce, rotation: .degrees(-20))
            c.ovale(62, 58, 9.5, 6, Teintes.brunFonce, rotation: .degrees(20))
            if endormi {
                c.arc(38, 56.5, 3.5, de: 20, a: 160, .white, epaisseur: 2.2)
                c.arc(62, 56.5, 3.5, de: 20, a: 160, .white, epaisseur: 2.2)
                c.texte("z", 85, 40, taille: 9, Color.tg.violet)
                c.texte("Z", 93, 30, taille: 12, Color.tg.violet)
            } else {
                c.rond(38, 58, 3.4, .white)
                c.rond(62, 58, 3.4, .white)
                c.oeil(38, 58, 2.3)
                c.oeil(62, 58, 2.3)
            }
            // Nez et sourire
            c.ovale(50, 67, 5, 3.5, Teintes.museau)
            c.arc(50, 70, 6, de: 30, a: 150, Teintes.museau, epaisseur: 2)
            c.rond(32, 70, 3.5, Teintes.rose.opacity(0.5))
            c.rond(68, 70, 3.5, Teintes.rose.opacity(0.5))
        }
    }
}
#endif
