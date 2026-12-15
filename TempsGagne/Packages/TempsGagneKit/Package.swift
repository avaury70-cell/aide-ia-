// swift-tools-version: 5.9
import PackageDescription

// Paquet partagé par l'app et ses 3 extensions.
// - TGCore : logique pure (modèles, règles, textes). Aucune dépendance Apple : testable sur Linux.
// - TGDesign : charte graphique SwiftUI (couleurs, polices, composants, mascottes).
// - TGScreenTime : autorisation Family Controls, mise en pause des apps, protections.
let package = Package(
    name: "TempsGagneKit",
    defaultLocalization: "fr",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [
        .library(name: "TGCore", targets: ["TGCore"]),
        .library(name: "TGDesign", targets: ["TGDesign"]),
        .library(name: "TGScreenTime", targets: ["TGScreenTime"]),
    ],
    targets: [
        .target(name: "TGCore"),
        .target(
            name: "TGDesign",
            dependencies: ["TGCore"],
            resources: [.copy("Resources/Fonts")]
        ),
        // Screen Time (FamilyControls, ManagedSettings) : iPhone uniquement, vide ailleurs.
        .target(name: "TGScreenTime", dependencies: ["TGCore"]),
        .testTarget(name: "TGCoreTests", dependencies: ["TGCore"]),
    ]
)
