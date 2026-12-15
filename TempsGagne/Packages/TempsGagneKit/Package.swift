// swift-tools-version: 5.9
import PackageDescription

// Paquet partagé par l'app et ses 3 extensions.
// - TGCore : logique pure (modèles, règles, textes). Aucune dépendance Apple : testable sur Linux.
// - TGDesign : charte graphique SwiftUI (couleurs, polices, composants, mascottes).
let package = Package(
    name: "TempsGagneKit",
    defaultLocalization: "fr",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [
        .library(name: "TGCore", targets: ["TGCore"]),
        .library(name: "TGDesign", targets: ["TGDesign"]),
    ],
    targets: [
        .target(name: "TGCore"),
        .target(
            name: "TGDesign",
            dependencies: ["TGCore"],
            resources: [.copy("Resources/Fonts")]
        ),
        .testTarget(name: "TGCoreTests", dependencies: ["TGCore"]),
    ]
)
