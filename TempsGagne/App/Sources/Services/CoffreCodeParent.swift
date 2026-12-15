import Foundation
import Security
import TGCore

/// Garde l'empreinte du code parent dans le trousseau d'iOS (jamais le code lui-même),
/// sur cet appareil uniquement (non sauvegardée, non synchronisée).
struct CoffreCodeParent {
    private let service = "fr.tempsgagne.code-parent"
    private let compte = "code"

    func lire() -> CodeParent? {
        let requete: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: compte,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var resultat: AnyObject?
        guard SecItemCopyMatching(requete as CFDictionary, &resultat) == errSecSuccess,
              let donnees = resultat as? Data else { return nil }
        return try? JSONDecoder().decode(CodeParent.self, from: donnees)
    }

    func enregistrer(_ code: CodeParent) throws {
        let donnees = try JSONEncoder().encode(code)
        supprimer()
        let ajout: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: compte,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
            kSecValueData as String: donnees,
        ]
        let statut = SecItemAdd(ajout as CFDictionary, nil)
        guard statut == errSecSuccess else { throw NSError(domain: NSOSStatusErrorDomain, code: Int(statut)) }
    }

    func supprimer() {
        let requete: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: compte,
        ]
        SecItemDelete(requete as CFDictionary)
    }
}
