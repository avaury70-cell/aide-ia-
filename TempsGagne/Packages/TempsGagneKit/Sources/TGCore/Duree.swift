import Foundation

public enum Duree {
    /// Durée lisible en français : 30 → « 30 min », 60 → « 1 h », 90 → « 1 h 30 ».
    public static func texte(minutes total: Int) -> String {
        let total = max(0, total)
        let h = total / 60, m = total % 60
        switch (h, m) {
        case (0, _): return "\(m) min"
        case (_, 0): return "\(h) h"
        default: return "\(h) h \(m)"
        }
    }
}
