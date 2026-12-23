#!/bin/sh
# VÉRIFIER LE SWIFT SANS MAC (2.0.9). La syntaxe de tous les fichiers de l'app, puis les types des plugins qui n'ont pas encore vu Xcode (PloxiReseau, PloxiOeil),
# contre des copies minimales des modules d'Apple (*.swift.txt, ici) : écrites d'après leur documentation, donc ça rassure, ça ne remplace pas un build.
#   SWIFT=<dossier d'une chaîne Swift Linux>/usr/bin sh tools/swift/verifier.sh       (essayé avec swiftwasm 5.10.0, ubuntu22.04)
set -e
: "${SWIFT:?SWIFT = le dossier bin d'une chaîne Swift}"
D=$(cd "$(dirname "$0")/../.." && pwd); T=$(mktemp -d); A="$D/ios/App/App/AppDelegate.swift"
for f in "$D"/ios/App/App/*.swift "$D"/ios/App/Ploxion*/*.swift; do [ -f "$f" ] && "$SWIFT/swiftc" -frontend -parse -swift-version 5 "$f"; done
for m in Network Capacitor UIKit Vision; do cp "$D/tools/swift/$m.swift.txt" "$T/$m.swift"; "$SWIFT/swiftc" -emit-module -parse-as-library -module-name $m -o "$T/$m.swiftmodule" -I "$T" "$T/$m.swift"; done
{ for m in Foundation Network Capacitor UIKit Vision; do echo "import $m"; done
  for c in 'final class BoiteReseau' 'final class DemandeHTTP' 'public class PloxiOeil' 'public class PloxiReseau'; do awk -v c="$c" 'index($0,c)==1{p=1} p{print} p&&/^}/{exit}' "$A"; done
} | sed -E 's/@objc(\([A-Za-z]+\))? ?//; s/a\.pointee\.sa_len/UInt8(16)/; s/\(f & IFF_UP\)/(f \& Int32(IFF_UP.rawValue))/; s/\(f & IFF_LOOPBACK\)/(f \& Int32(IFF_LOOPBACK.rawValue))/' > "$T/a.swift"
sed -i 's/Int32(IFF_UP.rawValue)/Int32(1)/; s/Int32(IFF_LOOPBACK.rawValue)/Int32(8)/' "$T/a.swift"
"$SWIFT/swiftc" -typecheck -swift-version 5 -I "$T" "$T/a.swift" && echo "✓ la syntaxe de tout, les types de PloxiReseau et PloxiOeil"
# ◈ (2.1.0) les plugions, contre une seule copie minimale (la traduction et le modèle du téléphone, eux, ne sont vus que par Xcode)
cp "$D/tools/swift/Plugions.swift.txt" "$T/Apple.swift"; "$SWIFT/swiftc" -suppress-warnings -emit-module -parse-as-library -module-name Apple -o "$T/Apple.swiftmodule" "$T/Apple.swift"
{ echo 'import Foundation'; echo '#if canImport(FoundationNetworking)'; echo 'import FoundationNetworking'; echo '#endif'; echo 'import Apple'; grep -v '^import ' "$D/ios/App/App/Plugions.swift"; } | sed -E 's/@objc(\([A-Za-z]+\))? ?//; s/Unmanaged<CFString>\?/Nom?/; s/ as CFString//; s/canImport\(JournalingSuggestions\)/true/' > "$T/p.swift"
echo 'struct Nom { func takeRetainedValue() -> String { "" } }; func MIDIObjectGetStringProperty(_ o: UInt32, _ p: String, _ v: UnsafeMutablePointer<Nom?>) {}; typealias CGFloat = Double; typealias CGRect = Apple.CGRect; typealias CGSize = Apple.CGSize; typealias CGPoint = Apple.CGPoint; typealias NSUserActivity = Apple.NSUserActivity' >> "$T/p.swift"
"$SWIFT/swiftc" -typecheck -swift-version 5 -D PLOXI0N_PLUGIONS -I "$T" "$T/p.swift" && "$SWIFT/swiftc" -typecheck -swift-version 5 -D PLOXI0N_PLUGIONS -D PLOXI0N_ENSEMBLE -D PLOXI0N_JOURNAL -I "$T" "$T/p.swift" && echo "✓ les types des plugions, avec et sans SharePlay et le Journal"
# ⌚ (2.2.0) l'app de la montre
echo 'public protocol ObservableObject: AnyObject {}; @propertyWrapper public struct Published<T> { public var wrappedValue: T; public init(wrappedValue: T) { self.wrappedValue = wrappedValue } }' > "$T/Combine0.swift"; "$SWIFT/swiftc" -emit-module -parse-as-library -module-name Combine0 -o "$T/Combine0.swiftmodule" "$T/Combine0.swift"
{ sed 's/^@_exported.*/import Combine0/' "$D/tools/swift/Montre.swift.txt"; sed -n '/^\/\/ WatchConnectivity/,$p' "$D/tools/swift/Plugions.swift.txt"; } > "$T/Montre.swift"; "$SWIFT/swiftc" -suppress-warnings -emit-module -parse-as-library -module-name Montre -I "$T" -o "$T/Montre.swiftmodule" "$T/Montre.swift"
{ echo 'import Foundation'; echo 'import Montre'; echo 'import Combine0'; echo 'extension Date { func formatted(date: A, time: B) -> String { "" }; enum A { case omitted }; enum B { case shortened }; struct F { static let dateTime = F(); enum W { case abbreviated }; func weekday(_ w: W) -> F { self } }; func formatted(_ f: F) -> String { "" } }'; grep -v '^import ' "$D/ios/App/PloxionMontre/PloxionMontre.swift"; } | sed 's/\.infinity/9.0/' > "$T/montre-app.swift"
"$SWIFT/swiftc" -typecheck -parse-as-library -swift-version 5 -I "$T" "$T/montre-app.swift" && echo "✓ les types de l'app de la montre"
rm -r "$T"
