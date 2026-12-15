import Foundation

/// Identifiants partagés entre l'app, les extensions et la configuration Xcode (project.yml).
/// Toute modification ici doit être reportée dans project.yml et dans les fichiers .entitlements.
public enum Identifiants {
    public static let appGroup = "group.fr.tempsgagne.shared"
    public static let conteneurCloudKit = "iCloud.fr.tempsgagne"

    public enum Bundle {
        public static let app = "fr.tempsgagne.app"
        public static let moniteur = "fr.tempsgagne.app.monitor"
        public static let configurationPause = "fr.tempsgagne.app.shieldconfig"
        public static let actionPause = "fr.tempsgagne.app.shieldaction"
    }

    public enum Notification {
        /// Notification envoyée par l'écran de pause : la toucher ouvre l'app sur les défis.
        public static let gagnerDuTemps = "fr.tempsgagne.notification.gagner-du-temps"
    }
}
