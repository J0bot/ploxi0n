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
rm -r "$T"
