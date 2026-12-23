// Les WIDGETS de ploxi0n (RS-7 11.10.2026 : « je veux des widgets ploxion »). Une extension WidgetKit, ajoutée au projet par la CI
// (fastlane, ajouter_widgets ; interrupteur PLOXI0N_WIDGETS). Elle ne lit que l'App Group group.ch.j0bot.ploxi0n, que l'app remplit
// (AppDelegate : copie des Préférences ploxi0n.epingles et ploxi0n.valeurs, puis WidgetCenter.reloadAllTimelines) :
//   📌 Ploxions épinglés   les ploxions épinglés du HUD (⚙ → HUD), chacun ouvre ploxi0n://px/<id>
//   ◇ ploxi0n              une valeur : les tsoins du jour, le dernier tsoin, le compte ; aussi sur l'écran verrouillé
//   ◈ Cube (0.48)          six infos des bions (ploxi0n.cube) sur un cube penché comme le téléphone l'était ; ⟲ le tourne (iOS 17),
//                          et il tourne de lui-même toutes les 20 min. Le gyroscope EN DIRECT est impossible ici (ni capteurs ni
//                          animation continue pour un widget) : l'aperçu de l'app (⚙ › Widgets) le fait.
//   ♫ À l'écoute (0.48)    ce que jouent les ploxions (ploxi0n.lecture + la pochette lecture.jpg, copiées par l'app), ⏮ ⏯ ⏭
//   ✦ (0.99.97) l'écran d'accueil : Horloge (numérique, analogique, kion, en mots), Soleil, Météo, Tempion, Mappion, Tableau (grand) ;
//                          chacun réglable (appui long › Modifier) : son thème (ploxi0n, chill-tekk, néon, alien, braise, le trait, verre)
// Sinon aucune minuterie : la timeline ne se rafraîchit que quand l'app publie (policy .never).
import WidgetKit
import SwiftUI
import UIKit
import AppIntents
import ActivityKit
import MapKit   // 🗺 (0.99.59) la mini-carte de mappion

private let GROUPE = "group.ch.j0bot.ploxi0n"
private func lireJSON(_ cle: String) -> Any? {
    guard let s = UserDefaults(suiteName: GROUPE)?.string(forKey: cle), let d = s.data(using: .utf8) else { return nil }
    return try? JSONSerialization.jsonObject(with: d)
}

struct Px: Identifiable { let id: String; let nom: String; let icone: String; var img: UIImage? = nil }
struct Valeur: Identifiable { let id: String; let titre: String; let valeur: String; var le: Date? = nil }
struct Entree: TimelineEntry { let date: Date; let ploxions: [Px]; let valeurs: [Valeur] }

struct Fournisseur: TimelineProvider {
    func lire() -> Entree {
        let l = (lireJSON("ploxi0n.epingles") as? [[String: Any]] ?? []).compactMap { p -> Px? in
            guard let id = p["id"] as? String else { return nil }
            // (0.72) le glyphe du ploxion (le trait du xerboxion, rendu en PNG par l'app : raccourcis.js) ; l'emoji n'est plus qu'un repli
            let img = (p["g64"] as? String).flatMap { Data(base64Encoded: $0) }.flatMap { UIImage(data: $0) }
            return Px(id: id, nom: (p["nom"] as? String) ?? id, icone: (p["icone"] as? String) ?? "▣", img: img)
        }
        let o = lireJSON("ploxi0n.valeurs") as? [String: Any] ?? [:]
        // (0.72, RS-7 : « les widgets ne sont pas encore corrects ») les tsoins du jour en héros ; la musique n'est plus le titre coupé en 34 pt
        let v = ["tsoins-jour", "pas", "musique", "dernier-tsoin", "compte"].compactMap { k -> Valeur? in
            guard let x = o[k] as? [String: Any] else { return nil }
            let le = (x["le"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) }
            return Valeur(id: k, titre: (x["titre"] as? String) ?? k, valeur: (x["valeur"] as? String) ?? "", le: le)
        }
        return Entree(date: Date(), ploxions: l, valeurs: v)
    }
    func placeholder(in context: Context) -> Entree {
        Entree(date: Date(), ploxions: [Px(id: "bother", nom: "bother me", icone: "▣")], valeurs: [Valeur(id: "tsoins-jour", titre: "Tsoins aujourd'hui", valeur: "25"), Valeur(id: "pas", titre: "pas", valeur: "2 550")])
    }
    func getSnapshot(in context: Context, completion: @escaping (Entree) -> Void) { completion(context.isPreview ? placeholder(in: context) : lire()) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entree>) -> Void) { completion(Timeline(entries: [lire()], policy: .never)) }
}

// ---- LE KIT HUD (0.72) : la grammaire de docs/LOOK.md §2 (tête glyphe + TITRE espacé + étiquette, état à point, rangées libellé/valeur),
// dessinée avec les formes du lexique (le kion ◇, la portion ▣, le wormion ◎). Deux peaux : .chill (les jetons de l'app : dégradé, lueur —
// « plus stylés et futuristes », RS-7 14.10) et .mono (LE TRAIT, docs/LOOK.md §3 : sans dégradé ni lueur). Une constante les change.
struct Peau {
    let fond0: Color, fond1: Color, trait: Color, acc: Color, bio: Color, muet: Color, lueur: CGFloat
    static let chill = Peau(fond0: Color(red: 0.059, green: 0.043, blue: 0.094), fond1: Color(red: 0.027, green: 0.020, blue: 0.047),
                            trait: Color(red: 0.867, green: 0.839, blue: 0.918), acc: Color(red: 0.647, green: 0.592, blue: 0.812),
                            bio: Color(red: 0.475, green: 0.851, blue: 0.635), muet: Color(red: 0.498, green: 0.463, blue: 0.600), lueur: 5)
    static let mono = Peau(fond0: Color(red: 0.122, green: 0.122, blue: 0.114), fond1: Color(red: 0.122, green: 0.122, blue: 0.114),
                           trait: Color(red: 0.925, green: 0.922, blue: 0.914), acc: Color(red: 0.925, green: 0.922, blue: 0.914),
                           bio: Color(red: 0.93, green: 0.78, blue: 0.24), muet: Color(red: 0.55, green: 0.55, blue: 0.53), lueur: 0)
}
// ✦ (0.99.75, extrapolation 1 « le xer qui s'habille tout seul ») le THÈME VIVANT : l'app écrit « ploxi0n.theme » (des #rrggbb : --acc) ; les
// widgets prennent sa couleur d'accent. Sans thème choisi : la peau chill, comme avant.
private func couleurHex(_ s: String?) -> Color? {
    guard let s = s, s.count == 7, s.hasPrefix("#"), let v = UInt32(s.dropFirst(), radix: 16) else { return nil }
    return Color(red: Double((v >> 16) & 0xff) / 255, green: Double((v >> 8) & 0xff) / 255, blue: Double(v & 0xff) / 255)
}
extension Peau {
    static func vivante() -> Peau {
        let t = lireJSON("ploxi0n.theme") as? [String: Any]
        guard let acc = couleurHex(t?["--acc"] as? String) else { return .chill }
        let c = Peau.chill
        return Peau(fond0: c.fond0, fond1: c.fond1, trait: c.trait, acc: acc, bio: c.bio, muet: c.muet, lueur: c.lueur)
    }
}
private let PEAU = Peau.vivante()

/** la lueur, seulement en pleine couleur (teinté, StandBy, écran verrouillé : rien) */
struct Lueur: ViewModifier {
    @Environment(\.widgetRenderingMode) var mode
    let c: Color
    func body(content: Content) -> some View { content.shadow(color: mode == .fullColor ? c.opacity(0.6) : .clear, radius: PEAU.lueur) }
}
extension View { func lueur(_ c: Color) -> some View { modifier(Lueur(c: c)) } }

/** la grille HUD, tous les 12 pt */
struct Grille: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        var x = r.minX
        while x <= r.maxX { p.move(to: CGPoint(x: x, y: r.minY)); p.addLine(to: CGPoint(x: x, y: r.maxY)); x += 12 }
        var y = r.minY
        while y <= r.maxY { p.move(to: CGPoint(x: r.minX, y: y)); p.addLine(to: CGPoint(x: r.maxX, y: y)); y += 12 }
        return p
    }
}
/** les quatre crochets d'un viseur */
struct Crochets: Shape {
    func path(in r0: CGRect) -> Path {
        let r = r0.insetBy(dx: 9, dy: 9)
        let l: CGFloat = 8
        let coins: [(CGPoint, CGFloat, CGFloat)] = [(CGPoint(x: r.minX, y: r.minY), 1, 1), (CGPoint(x: r.maxX, y: r.minY), -1, 1),
                                                    (CGPoint(x: r.minX, y: r.maxY), 1, -1), (CGPoint(x: r.maxX, y: r.maxY), -1, -1)]
        var p = Path()
        for (c, sx, sy) in coins { p.move(to: CGPoint(x: c.x + l * sx, y: c.y)); p.addLine(to: c); p.addLine(to: CGPoint(x: c.x, y: c.y + l * sy)) }
        return p
    }
}
/** le kion : un losange et sa croix (la marque ◇ de ploxi0n) */
struct Kion: Shape {
    func path(in r: CGRect) -> Path {
        var p = polygone([CGPoint(x: r.midX, y: r.minY), CGPoint(x: r.maxX, y: r.midY), CGPoint(x: r.midX, y: r.maxY), CGPoint(x: r.minX, y: r.midY)])
        p.move(to: CGPoint(x: r.midX, y: r.minY)); p.addLine(to: CGPoint(x: r.midX, y: r.maxY))
        p.move(to: CGPoint(x: r.minX, y: r.midY)); p.addLine(to: CGPoint(x: r.maxX, y: r.midY))
        return p
    }
}
struct Losange: Shape {
    func path(in r: CGRect) -> Path { polygone([CGPoint(x: r.midX, y: r.minY), CGPoint(x: r.maxX, y: r.midY), CGPoint(x: r.midX, y: r.maxY), CGPoint(x: r.minX, y: r.midY)]) }
}
/** le fond : le dégradé, une lueur au coin, la grille, un cadre dans le cadre, les crochets ; la pochette floutée dessous si on en a une */
struct FondHUD: View {
    var image: UIImage? = nil
    var body: some View {
        ZStack {
            LinearGradient(colors: [PEAU.fond0, PEAU.fond1], startPoint: .top, endPoint: .bottom)
            if let img = image { Color.clear.overlay(Image(uiImage: img).resizable().scaledToFill().blur(radius: 22).opacity(0.45)).clipped() }
            RadialGradient(colors: [PEAU.acc.opacity(0.22), Color.clear], center: .topLeading, startRadius: 0, endRadius: 170)
            Grille().stroke(PEAU.trait.opacity(0.045), lineWidth: 0.5)
            ContainerRelativeShape().inset(by: 4).stroke(PEAU.trait.opacity(0.10), lineWidth: 1)
            Crochets().stroke(PEAU.acc.opacity(0.75), style: StrokeStyle(lineWidth: 1.5, lineCap: .round))
        }
    }
}
/** ◇ TITRE ········ ÉTIQUETTE */
struct Tete: View {
    let titre: String
    let etiquette: String
    var body: some View {
        HStack(spacing: 5) {
            Kion().stroke(PEAU.acc, lineWidth: 1).frame(width: 9, height: 9).widgetAccentable()
            Text(titre.uppercased()).font(.system(size: 9, weight: .bold, design: .monospaced)).tracking(1.4).foregroundColor(PEAU.trait).lineLimit(1)
            Spacer(minLength: 4)
            Text(etiquette.uppercased()).font(.system(size: 8, weight: .medium, design: .monospaced)).tracking(1).foregroundColor(PEAU.muet).lineLimit(1)
        }
    }
}
/** ● EN LECTURE / ● PAUSE */
struct Etat: View {
    let actif: Bool
    let texte: String
    var body: some View {
        HStack(spacing: 4) {
            Circle().fill(actif ? PEAU.bio : PEAU.muet).frame(width: 5, height: 5).lueur(actif ? PEAU.bio : Color.clear)
            Text(texte.uppercased()).font(.system(size: 8, weight: .semibold, design: .monospaced)).tracking(1.2).foregroundColor(actif ? PEAU.bio : PEAU.muet)
        }
    }
}
/** LIBELLÉ ········ valeur */
struct Ligne: View {
    let v: Valeur
    var body: some View {
        HStack(spacing: 4) {
            Text(v.titre.uppercased()).font(.system(size: 8, weight: .medium, design: .monospaced)).tracking(0.8).foregroundColor(PEAU.muet).lineLimit(1)
            Spacer(minLength: 4)
            Text(v.valeur).font(.system(size: 10, weight: .semibold, design: .monospaced)).foregroundColor(PEAU.trait).lineLimit(1)
        }
    }
}
/** un filet, sous le héros */
struct Filet: View { var body: some View { Rectangle().fill(PEAU.trait.opacity(0.14)).frame(height: 0.5) } }

// ---- 📌 LES ÉPINGLÉS : des glyphes dans des portions (plus d'emoji) ----
struct GlyphePx: View {
    let p: Px
    var body: some View {
        if let img = p.img {
            Image(uiImage: img).renderingMode(.template).resizable().scaledToFit().foregroundColor(PEAU.acc).widgetAccentable()
        } else {
            ZStack {
                Kion().stroke(PEAU.acc, lineWidth: 1.2)
                Text(String(p.nom.prefix(1)).uppercased()).font(.system(size: 11, weight: .bold, design: .monospaced)).foregroundColor(PEAU.trait)
            }
        }
    }
}
/** une portion : un carré dans un carré, le glyphe au centre */
struct Portion: View {
    let p: Px
    let cote: CGFloat
    var body: some View {
        ZStack {
            Rectangle().stroke(PEAU.trait.opacity(0.18), lineWidth: 1)
            Rectangle().stroke(PEAU.trait.opacity(0.10), lineWidth: 0.7).padding(cote * 0.12)
            GlyphePx(p: p).frame(width: cote * 0.46, height: cote * 0.46).lueur(PEAU.acc)
        }.frame(width: cote, height: cote)
    }
}

struct VuePloxions: View {
    @Environment(\.widgetFamily) var famille
    let e: Entree
    var body: some View {
        if e.ploxions.isEmpty {
            VStack(alignment: .leading, spacing: 6) {
                Tete(titre: "épinglés", etiquette: "0 px")
                Spacer(minLength: 0)
                Text("Épingle des ploxions : ⚙ réglages → HUD").font(.system(size: 11, design: .monospaced)).foregroundColor(PEAU.muet)
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).widgetURL(URL(string: "ploxi0n://px/reglages-app"))
        } else if famille == .systemSmall {
            // un petit widget ne connaît qu'un seul geste : le premier épinglé, en grand ; les autres en dessous
            VStack(alignment: .leading, spacing: 6) {
                Tete(titre: "épinglés", etiquette: "\(e.ploxions.count) px")
                Spacer(minLength: 0)
                HStack(spacing: 8) {
                    Portion(p: e.ploxions[0], cote: 52)
                    Text(e.ploxions[0].nom.uppercased()).font(.system(size: 10, weight: .bold, design: .monospaced)).tracking(1).foregroundColor(PEAU.trait).lineLimit(2)
                }
                HStack(spacing: 6) { ForEach(e.ploxions.dropFirst().prefix(3)) { p in Portion(p: p, cote: 28) } }
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).widgetURL(URL(string: "ploxi0n://px/" + e.ploxions[0].id))
        } else {
            VStack(alignment: .leading, spacing: 8) {
                Tete(titre: "épinglés", etiquette: "\(e.ploxions.count) px")
                HStack(spacing: 0) {
                    ForEach(e.ploxions.prefix(4)) { p in
                        Link(destination: URL(string: "ploxi0n://px/" + p.id) ?? URL(string: "ploxi0n://")!) {
                            VStack(spacing: 5) {
                                Portion(p: p, cote: 52)
                                Text(p.nom.uppercased()).font(.system(size: 8, weight: .semibold, design: .monospaced)).tracking(0.8).foregroundColor(PEAU.trait).lineLimit(1)
                            }.frame(maxWidth: .infinity)
                        }
                    }
                }
            }
        }
    }
}

struct VueValeurs: View {
    @Environment(\.widgetFamily) var famille
    let e: Entree
    var body: some View {
        switch famille {
        case .accessoryInline:
            Text("◇ " + (e.valeurs.first.map { $0.titre + " : " + $0.valeur } ?? "ploxi0n"))
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                VStack(spacing: 1) {
                    Kion().stroke(lineWidth: 1).frame(width: 9, height: 9).widgetAccentable()
                    Text(e.valeurs.first?.valeur ?? "—").font(.system(size: 17, weight: .semibold, design: .monospaced)).lineLimit(1).minimumScaleFactor(0.5)
                }
            }
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 1) {
                Text("◇ PLOXI0N").font(.system(size: 13, weight: .bold, design: .monospaced))
                ForEach(e.valeurs.prefix(2)) { v in Text(v.titre + " : " + v.valeur).font(.system(size: 11, design: .monospaced)).lineLimit(1) }
            }
        case .systemMedium:
            VStack(alignment: .leading, spacing: 6) {
                Tete(titre: "ploxi0n", etiquette: "tsoins // jour")
                HStack(alignment: .top, spacing: 12) {
                    heros.frame(maxWidth: .infinity, alignment: .leading)
                    Rectangle().fill(PEAU.trait.opacity(0.14)).frame(width: 0.5)
                    VStack(alignment: .leading, spacing: 5) {
                        ForEach(e.valeurs.dropFirst().prefix(3)) { v in Ligne(v: v) }
                        Spacer(minLength: 0)
                    }.frame(maxWidth: .infinity)
                }
            }.widgetURL(URL(string: "ploxi0n://"))
        default:
            VStack(alignment: .leading, spacing: 5) {
                Tete(titre: "ploxi0n", etiquette: "tsoins // jour")
                heros
                Filet()
                ForEach(e.valeurs.dropFirst().prefix(2)) { v in Ligne(v: v) }
                Spacer(minLength: 0)
            }.frame(maxWidth: .infinity, alignment: .leading).widgetURL(URL(string: "ploxi0n://"))
        }
    }
    /** le héros : la première valeur, en grand et fin, qui luit ; quand elle a changé (l'ancienneté se met à jour toute seule) */
    @ViewBuilder var heros: some View {
        if let h = e.valeurs.first {
            VStack(alignment: .leading, spacing: 2) {
                Text(h.valeur).font(.system(size: 40, weight: .thin, design: .monospaced)).foregroundColor(PEAU.trait).lineLimit(1).minimumScaleFactor(0.4)
                    .contentTransition(.numericText()).lueur(PEAU.acc)
                Text(h.titre.uppercased()).font(.system(size: 8, weight: .semibold, design: .monospaced)).tracking(1).foregroundColor(PEAU.acc).lineLimit(1).widgetAccentable()
                if let le = h.le { Text("↻ \(Text(le, style: .relative))").font(.system(size: 7, design: .monospaced)).foregroundColor(PEAU.muet).lineLimit(1) }
            }
        } else {
            Text("—").font(.system(size: 40, weight: .thin, design: .monospaced)).foregroundColor(PEAU.muet)
        }
    }
}

struct WidgetPloxions: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "ploxions", provider: Fournisseur()) { e in
            VuePloxions(e: e).containerBackground(for: .widget) { FondHUD() }
        }
        .configurationDisplayName("Ploxions épinglés")
        .description("Les ploxions de ton HUD, d'un geste.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct WidgetValeurs: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "valeurs", provider: Fournisseur()) { e in
            VueValeurs(e: e).containerBackground(for: .widget) { FondHUD() }
        }
        .configurationDisplayName("ploxi0n")
        .description("Tes tsoins du jour, tes pas, ce qui joue, ton compte.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

// ---- ◈ LE CUBE DES BIONS ------------------------------------------------------------------------------------------------------------------
struct Face: Identifiable { let id: Int; let g: String; let t: String; let v: String }
struct CubeEntree: TimelineEntry { let date: Date; let faces: [Face]; let tour: Int; let ix: Double; let iy: Double }

/** ⟲ : tourne le cube d'un cran (dans l'extension, sans ouvrir l'app) ; le widget se redessine tout seul après */
struct TournerCube: AppIntent {
    static var title: LocalizedStringResource = "Tourner le cube"
    func perform() async throws -> some IntentResult {
        let d = UserDefaults(suiteName: GROUPE)
        d?.set((d?.integer(forKey: "cube.rotation") ?? 0) + 1, forKey: "cube.rotation")
        return .result()
    }
}

struct FournisseurCube: TimelineProvider {
    func lire(decalage: Int, date: Date) -> CubeEntree {
        let o = lireJSON("ploxi0n.cube") as? [String: Any] ?? [:]
        let lues = (o["faces"] as? [[String: Any]] ?? []).enumerated().map { (i, f) in
            Face(id: i, g: (f["g"] as? String) ?? "◆", t: (f["t"] as? String) ?? "", v: (f["v"] as? String) ?? "—")
        }
        let faces = lues.count == 6 ? lues : (0..<6).map { Face(id: $0, g: "◇", t: "ploxi0n", v: "—") }
        let incl = o["incl"] as? [String: Any] ?? [:]
        let tour = (UserDefaults(suiteName: GROUPE)?.integer(forKey: "cube.rotation") ?? 0) + decalage
        return CubeEntree(date: date, faces: faces, tour: tour, ix: (incl["x"] as? Double) ?? 0, iy: (incl["y"] as? Double) ?? 0)
    }
    func placeholder(in context: Context) -> CubeEntree {
        CubeEntree(date: Date(), faces: [Face(id: 0, g: "⧗", t: "tsoins", v: "25"), Face(id: 1, g: "♫", t: "à l'écoute", v: "Slow Stride"), Face(id: 2, g: "∷", t: "pas", v: "2 550"),
                                         Face(id: 3, g: "▣", t: "ploxions", v: "213"), Face(id: 4, g: "◇", t: "compte", v: "josion"), Face(id: 5, g: "✎", t: "dernier", v: "—")], tour: 0, ix: 0.3, iy: 0.1)
    }
    func getSnapshot(in context: Context, completion: @escaping (CubeEntree) -> Void) { completion(context.isPreview ? placeholder(in: context) : lire(decalage: 0, date: Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<CubeEntree>) -> Void) {
        // il tourne de lui-même : un cran toutes les 20 minutes pendant 3 heures, puis on recommence
        let maintenant = Date()
        let entrees = (0..<9).map { k in lire(decalage: k, date: maintenant.addingTimeInterval(Double(k) * 1200)) }
        completion(Timeline(entries: entrees, policy: .atEnd))
    }
}

private func polygone(_ pts: [CGPoint]) -> Path {
    var p = Path()
    guard let premier = pts.first else { return p }
    p.move(to: premier)
    for q in pts.dropFirst() { p.addLine(to: q) }
    p.closeSubpath()
    return p
}
private func centre(_ pts: [CGPoint]) -> CGPoint {
    let n = CGFloat(max(pts.count, 1))
    return CGPoint(x: pts.map { $0.x }.reduce(0, +) / n, y: pts.map { $0.y }.reduce(0, +) / n)
}
/** le carré 100×100 → la face (o, a, …, b) : le texte est IMPRIMÉ sur la face, en perspective (le sens de lecture est gardé) */
private func surFace(_ o: CGPoint, _ a: CGPoint, _ b: CGPoint) -> CGAffineTransform {
    CGAffineTransform(a: (a.x - o.x) / 100, b: (a.y - o.y) / 100, c: (b.x - o.x) / 100, d: (b.y - o.y) / 100, tx: o.x, ty: o.y)
}
private func reduit(_ pts: [CGPoint], _ k: CGFloat) -> [CGPoint] {
    let c = centre(pts)
    return pts.map { CGPoint(x: c.x + ($0.x - c.x) * k, y: c.y + ($0.y - c.y) * k) }
}

/** ce qu'une face porte : son glyphe, sa valeur, son titre */
struct EtiquetteFace: View {
    let f: Face
    var body: some View {
        VStack(spacing: 3) {
            Text(f.g).font(.system(size: 18)).foregroundColor(PEAU.acc)
            Text(f.v).font(.system(size: 22, weight: .bold, design: .monospaced)).foregroundColor(PEAU.trait).lineLimit(2).minimumScaleFactor(0.35).multilineTextAlignment(.center)
            Text(f.t.uppercased()).font(.system(size: 9, weight: .semibold, design: .monospaced)).tracking(1.2).foregroundColor(PEAU.muet).lineLimit(1).minimumScaleFactor(0.6)
        }.padding(10).frame(width: 100, height: 100)
    }
}

/** un cube isométrique : le dessus, la gauche, la droite ; penché comme le téléphone l'était (ix, iy) ; un socle de lumière dessous */
struct DessinCube: View {
    let e: CubeEntree
    var body: some View {
        GeometryReader { geo in
            let w = min(geo.size.width, geo.size.height)
            let s = w * 0.34
            let cx = geo.size.width / 2
            let cy = geo.size.height / 2 - w * 0.02
            let dx = CGFloat(max(-1, min(1, e.ix))) * s * 0.22
            let h = s * (0.56 + CGFloat(max(-1, min(1, e.iy))) * 0.14)
            let arete = s * 1.05
            let t0 = CGPoint(x: cx - dx, y: cy - h * 2 + arete * 0.45)
            let t1 = CGPoint(x: cx + s, y: cy - h + arete * 0.45)
            let t2 = CGPoint(x: cx + dx, y: cy + arete * 0.45)
            let t3 = CGPoint(x: cx - s, y: cy - h + arete * 0.45)
            let b1 = CGPoint(x: t1.x, y: t1.y + arete)
            let b2 = CGPoint(x: t2.x, y: t2.y + arete)
            let b3 = CGPoint(x: t3.x, y: t3.y + arete)
            let dessus = [t0, t1, t2, t3], gauche = [t3, t2, b2, b3], droite = [t2, t1, b1, b2]
            let n = e.faces.count
            let fd = e.faces[((e.tour % n) + n) % n], fg = e.faces[(((e.tour + 1) % n) + n) % n], fr = e.faces[(((e.tour + 2) % n) + n) % n]
            let ww = max(geo.size.width, 1), hh = max(geo.size.height, 1)
            let up = { (p: CGPoint) -> UnitPoint in UnitPoint(x: p.x / ww, y: p.y / hh) }
            ZStack(alignment: .topLeading) {
                Ellipse().fill(RadialGradient(colors: [PEAU.acc.opacity(0.35), Color.clear], center: .center, startRadius: 0, endRadius: s * 1.2))
                    .frame(width: s * 2.6, height: s * 0.7).position(x: cx, y: b2.y + s * 0.12)
                polygone(gauche).fill(LinearGradient(colors: [PEAU.acc.opacity(0.22), PEAU.fond1], startPoint: up(t3), endPoint: up(b2)))
                polygone(droite).fill(LinearGradient(colors: [PEAU.acc.opacity(0.10), PEAU.fond1], startPoint: up(t1), endPoint: up(b2)))
                polygone(dessus).fill(LinearGradient(colors: [PEAU.acc.opacity(0.45), PEAU.fond0], startPoint: up(t0), endPoint: up(t2)))
                polygone(reduit(dessus, 0.72)).stroke(PEAU.trait.opacity(0.10), lineWidth: 0.7)
                polygone(gauche).stroke(PEAU.trait.opacity(0.16), lineWidth: 1)
                polygone(droite).stroke(PEAU.trait.opacity(0.12), lineWidth: 1)
                polygone(dessus).stroke(PEAU.acc, lineWidth: 1.4).lueur(PEAU.acc)
                Group {
                    EtiquetteFace(f: fd).transformEffect(surFace(t3, t0, t2))
                    EtiquetteFace(f: fg).transformEffect(surFace(t3, t2, b3))
                    EtiquetteFace(f: fr).transformEffect(surFace(t2, t1, b2))
                }.id(e.tour).transition(.push(from: .trailing))
            }
        }
    }
}

/** ⟲ dans un losange */
struct BoutonTourner: View {
    var body: some View {
        Button(intent: TournerCube()) {
            Image(systemName: "arrow.triangle.2.circlepath").font(.system(size: 10, weight: .bold)).foregroundColor(PEAU.acc)
                .frame(width: 24, height: 24).overlay(Losange().stroke(PEAU.acc.opacity(0.6), lineWidth: 1))
        }.buttonStyle(.plain).widgetAccentable()
    }
}

struct VueCube: View {
    @Environment(\.widgetFamily) var famille
    let e: CubeEntree
    var body: some View {
        if famille == .systemMedium {
            HStack(spacing: 10) {
                DessinCube(e: e).frame(maxWidth: .infinity)
                VStack(alignment: .leading, spacing: 4) {
                    Tete(titre: "cube", etiquette: "bions // 6")
                    ForEach(e.faces) { f in
                        HStack(spacing: 5) {
                            Text(f.g).font(.system(size: 9)).foregroundColor(PEAU.acc).frame(width: 12)
                            Text(f.t.uppercased()).font(.system(size: 8, weight: .medium, design: .monospaced)).tracking(0.6).foregroundColor(PEAU.muet).lineLimit(1)
                            Spacer(minLength: 2)
                            Text(f.v).font(.system(size: 9, weight: .semibold, design: .monospaced)).foregroundColor(PEAU.trait).lineLimit(1)
                        }
                    }
                    Spacer(minLength: 0)
                    BoutonTourner()
                }.frame(maxWidth: .infinity, alignment: .leading)
            }.padding(12).widgetURL(URL(string: "ploxi0n://px/reglages-app"))
        } else {
            ZStack(alignment: .topTrailing) {
                DessinCube(e: e)
                BoutonTourner().padding(10)
            }.widgetURL(URL(string: "ploxi0n://px/reglages-app"))
        }
    }
}

struct WidgetCube: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "cube", provider: FournisseurCube()) { e in
            VueCube(e: e).containerBackground(for: .widget) { FondHUD() }
        }
        .configurationDisplayName("Cube")
        .description("Six infos de tes bions sur un cube ; ⟲ pour le tourner.")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

// ---- ♫ À L'ÉCOUTE -------------------------------------------------------------------------------------------------------------------------
struct LectureEntree: TimelineEntry { let date: Date; let titre: String; let artiste: String; let enLecture: Bool; let image: UIImage?; var source: String = "" }

struct FournisseurLecture: TimelineProvider {
    func lire() -> LectureEntree {
        guard let o = lireJSON("ploxi0n.lecture") as? [String: Any], let t = o["titre"] as? String, !t.isEmpty else {
            return LectureEntree(date: Date(), titre: "", artiste: "", enLecture: false, image: nil)
        }
        var img: UIImage? = nil
        if let adresse = o["image"] as? String, !adresse.isEmpty, UserDefaults(suiteName: GROUPE)?.string(forKey: "ploxi0n.lecture-pochette") == adresse,
           let dossier = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: GROUPE) {
            // (0.73) réduite : WidgetKit refuse une image plus grande que le widget (la pochette fait 900 px), et le widget restait vide
            img = UIImage(contentsOfFile: dossier.appendingPathComponent("lecture.jpg").path)?.preparingThumbnail(of: CGSize(width: 240, height: 240))
        }
        return LectureEntree(date: Date(), titre: t, artiste: (o["artiste"] as? String) ?? "", enLecture: (o["enLecture"] as? Bool) ?? false, image: img, source: (o["ploxion"] as? String) ?? "")
    }
    func placeholder(in context: Context) -> LectureEntree { LectureEntree(date: Date(), titre: "Slow Stride", artiste: "YOUTH 83", enLecture: true, image: nil, source: "spotify") }
    func getSnapshot(in context: Context, completion: @escaping (LectureEntree) -> Void) { completion(context.isPreview ? placeholder(in: context) : lire()) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<LectureEntree>) -> Void) { completion(Timeline(entries: [lire()], policy: .never)) }
}

struct VuePochette: View {
    let e: LectureEntree
    var body: some View {
        if let img = e.image { Image(uiImage: img).resizable().scaledToFill() }
        else { ZStack { PEAU.fond1; Text("♫").font(.system(size: 26)).foregroundColor(PEAU.acc) } }
    }
}
/** la pochette en wormion : des cercles autour, le trou au centre, une lueur quand ça joue */
struct Disque: View {
    let e: LectureEntree
    var body: some View {
        ZStack {
            Circle().stroke(PEAU.acc.opacity(0.35), lineWidth: 1)
            Circle().stroke(PEAU.trait.opacity(0.15), lineWidth: 0.7).padding(4)
            Color.clear.overlay(VuePochette(e: e)).clipShape(Circle()).padding(8)
            Circle().fill(PEAU.fond1).frame(width: 7, height: 7)
        }.aspectRatio(1, contentMode: .fit).lueur(e.enLecture ? PEAU.bio : Color.clear)
    }
}

struct VueLecture: View {
    @Environment(\.widgetFamily) var famille
    let e: LectureEntree
    func bouton(_ symbole: String, _ commande: String, plein: Bool = false) -> some View {
        Link(destination: URL(string: "ploxi0n://lecture/" + commande) ?? URL(string: "ploxi0n://")!) {
            Image(systemName: symbole).font(.system(size: 13, weight: .bold)).foregroundColor(plein ? PEAU.fond1 : PEAU.trait)
                .frame(maxWidth: .infinity, minHeight: 28).background(plein ? PEAU.acc : Color.clear)
                .overlay(Rectangle().stroke(PEAU.trait.opacity(plein ? 0 : 0.25), lineWidth: 1))
        }
    }
    var body: some View {
        if e.titre.isEmpty {
            VStack(alignment: .leading, spacing: 6) {
                Tete(titre: "à l'écoute", etiquette: "—")
                Spacer(minLength: 0)
                Etat(actif: false, texte: "rien ne joue")
                Text("Lance de la musique dans un ploxion (Spotify…)").font(.system(size: 10, design: .monospaced)).foregroundColor(PEAU.muet)
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        } else {
            switch famille {
            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 1) {
                    Text((e.enLecture ? "♫ " : "⏸ ") + e.titre).font(.headline).lineLimit(1)
                    Text(e.artiste).font(.system(size: 11, design: .monospaced)).lineLimit(1)
                }
            case .systemMedium:
                HStack(spacing: 12) {
                    Disque(e: e).frame(width: 110, height: 110)
                    VStack(alignment: .leading, spacing: 4) {
                        Tete(titre: "à l'écoute", etiquette: e.source)
                        Etat(actif: e.enLecture, texte: e.enLecture ? "en lecture" : "pause")
                        Text(e.titre).font(.system(size: 15, weight: .semibold)).foregroundColor(PEAU.trait).lineLimit(2)
                        Text(e.artiste).font(.system(size: 10, design: .monospaced)).foregroundColor(PEAU.muet).lineLimit(1)
                        Spacer(minLength: 0)
                        HStack(spacing: 6) { bouton("backward.fill", "precedent"); bouton(e.enLecture ? "pause.fill" : "play.fill", "toggle", plein: true); bouton("forward.fill", "suivant") }
                    }
                }
            default:
                VStack(alignment: .leading, spacing: 4) {
                    HStack(alignment: .top) { Disque(e: e).frame(width: 62, height: 62); Spacer(minLength: 0); Etat(actif: e.enLecture, texte: e.enLecture ? "live" : "pause") }
                    Spacer(minLength: 0)
                    Text(e.titre).font(.system(size: 13, weight: .semibold)).foregroundColor(PEAU.trait).lineLimit(2)
                    Text(e.artiste.uppercased()).font(.system(size: 9, weight: .medium, design: .monospaced)).tracking(0.8).foregroundColor(PEAU.muet).lineLimit(1)
                }.frame(maxWidth: .infinity, alignment: .leading).widgetURL(URL(string: "ploxi0n://lecture/ouvrir"))
            }
        }
    }
}

struct WidgetLecture: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "lecture", provider: FournisseurLecture()) { e in
            VueLecture(e: e).containerBackground(for: .widget) { FondHUD(image: e.image) }
        }
        .configurationDisplayName("À l'écoute")
        .description("Ce que jouent tes ploxions, la pochette, ⏮ ⏯ ⏭.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}

// ---- ◌ LE WIDGET DU PRÉSENT (0.99.75, le septax : docs/SEPTAX.md, « le présent comme seule certitude ») -----------------------------------
// Ce que l'app prédit que tu vas ouvrir MAINTENANT (« ploxi0n.maintenant », écrit par le bion jOSPrediction) ; un toucher ouvre le ploxion.
struct MaintenantEntree: TimelineEntry { let date: Date; let ploxions: [Px] }
struct FournisseurMaintenant: TimelineProvider {
    func lire() -> MaintenantEntree {
        let o = lireJSON("ploxi0n.maintenant") as? [String: Any]
        let l = ((o?["ploxions"] as? [[String: Any]]) ?? []).prefix(4).compactMap { x -> Px? in
            guard let id = x["id"] as? String else { return nil }
            return Px(id: id, nom: (x["nom"] as? String) ?? id, icone: "◌")
        }
        return MaintenantEntree(date: Date(), ploxions: Array(l))
    }
    func placeholder(in context: Context) -> MaintenantEntree {
        MaintenantEntree(date: Date(), ploxions: [Px(id: "mappion", nom: "mappion", icone: "◌"), Px(id: "musique", nom: "musique", icone: "◌")])
    }
    func getSnapshot(in context: Context, completion: @escaping (MaintenantEntree) -> Void) { completion(context.isPreview ? placeholder(in: context) : lire()) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<MaintenantEntree>) -> Void) {
        completion(Timeline(entries: [lire()], policy: .after(Date().addingTimeInterval(30 * 60))))
    }
}
struct VueMaintenant: View {
    let e: MaintenantEntree
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Tete(titre: "maintenant", etiquette: "septax")
            if e.ploxions.isEmpty {
                Text("le septax apprend en te regardant faire").font(.system(size: 11)).foregroundColor(PEAU.muet).lineLimit(3)
            }
            ForEach(e.ploxions) { p in
                Link(destination: URL(string: "ploxi0n://px/" + p.id) ?? URL(string: "ploxi0n://")!) {
                    HStack(spacing: 6) {
                        Text("◌").font(.system(size: 13, weight: .bold)).foregroundColor(PEAU.acc)
                        Text(p.nom).font(.system(size: 13, weight: .semibold)).foregroundColor(PEAU.trait).lineLimit(1)
                        Spacer(minLength: 0)
                    }
                }
            }
            Spacer(minLength: 0)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}
struct WidgetMaintenant: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "maintenant", provider: FournisseurMaintenant()) { e in
            VueMaintenant(e: e).containerBackground(for: .widget) { FondHUD() }
        }
        .configurationDisplayName("Maintenant")
        .description("Ce que tu vas ouvrir maintenant, prédit par le septax de ploxi0n.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// ---- ▦ LE WIDGET AGENDA (0.99.78, RS-7 coord #2258 « un widget calendrier pour ploxi0n » ; le plan de RS-1, docs/LOT-DU-JOUR.md) -----------------
// Les prochains évènements du calendrier de l'app (« ploxi0n.agenda », écrit par src/natif/agenda.js) ; la timeline change à chaque début d'évènement.
struct Rdv: Identifiable { let id: String; let titre: String; let debut: Date; let lieu: String; let couleur: Color }
struct AgendaEntree: TimelineEntry { let date: Date; let rdv: [Rdv] }
struct FournisseurAgenda: TimelineProvider {
    func tous() -> [Rdv] {
        let o = lireJSON("ploxi0n.agenda") as? [String: Any]
        return ((o?["evenements"] as? [[String: Any]]) ?? []).compactMap { x -> Rdv? in
            guard let id = x["id"] as? String, let d = x["debut"] as? Double else { return nil }
            return Rdv(id: id, titre: (x["titre"] as? String) ?? "", debut: Date(timeIntervalSince1970: d / 1000), lieu: (x["lieu"] as? String) ?? "",
                       couleur: couleurHex(x["couleur"] as? String) ?? PEAU.acc)
        }
    }
    func placeholder(in context: Context) -> AgendaEntree {
        AgendaEntree(date: Date(), rdv: [Rdv(id: "a", titre: "train → Zurich", debut: Date().addingTimeInterval(3600), lieu: "voie 4", couleur: PEAU.acc)])
    }
    func getSnapshot(in context: Context, completion: @escaping (AgendaEntree) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : AgendaEntree(date: Date(), rdv: tous().filter { $0.debut > Date().addingTimeInterval(-3600) }))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<AgendaEntree>) -> Void) {
        let l = tous(), maintenant = Date()
        var entrees = [AgendaEntree(date: maintenant, rdv: l.filter { $0.debut > maintenant.addingTimeInterval(-3600) })]
        for r in l where r.debut > maintenant { entrees.append(AgendaEntree(date: r.debut, rdv: l.filter { $0.debut >= r.debut })) }
        completion(Timeline(entries: Array(entrees.prefix(12)), policy: .after(maintenant.addingTimeInterval(6 * 3600))))
    }
}
struct VueAgenda: View {
    @Environment(\.widgetFamily) var famille
    let e: AgendaEntree
    var body: some View {
        let n = famille == .systemSmall || famille == .accessoryRectangular ? 1 : 3
        VStack(alignment: .leading, spacing: 5) {
            if famille != .accessoryRectangular { Tete(titre: "agenda", etiquette: e.rdv.isEmpty ? "" : "\(e.rdv.count)") }
            if e.rdv.isEmpty {
                Text("rien à venir").font(.system(size: 12)).foregroundColor(PEAU.muet)
            }
            ForEach(e.rdv.prefix(n)) { r in
                Link(destination: URL(string: "ploxi0n://px/calendrier?ev=" + (r.id.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? "")) ?? URL(string: "ploxi0n://")!) {
                    HStack(alignment: .top, spacing: 6) {
                        RoundedRectangle(cornerRadius: 1.5).fill(r.couleur).frame(width: 3)
                        VStack(alignment: .leading, spacing: 1) {
                            Text(r.debut, style: .time).font(.system(size: 11, weight: .bold, design: .monospaced)).foregroundColor(PEAU.acc)
                            Text(r.titre).font(.system(size: 13, weight: .semibold)).foregroundColor(PEAU.trait).lineLimit(2)
                            if !r.lieu.isEmpty { Text(r.lieu).font(.system(size: 10)).foregroundColor(PEAU.muet).lineLimit(1) }
                        }
                        Spacer(minLength: 0)
                    }
                }
            }
            Spacer(minLength: 0)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}
struct WidgetAgenda: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "ploxi0n.agenda", provider: FournisseurAgenda()) { e in
            VueAgenda(e: e).containerBackground(for: .widget) { FondHUD() }
        }
        .configurationDisplayName("Agenda")
        .description("Tes prochains évènements, du calendrier de ploxi0n.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}

// ---- 🎛 LES CONTRÔLES (0.49, iOS 18 : Centre de contrôle, écran verrouillé, bouton Action) ---------------------------------------------------
// Chacun ouvre ploxi0n sur un geste (OpenURLIntent → ploxi0n://…, que l'app reçoit) : noter un tsoin, un vocal, la lampe, ploxi0n.
// (0.99.58, RS-7 : « les trucs dans ce panel marchent pas, soit ça s'ouvre pas, soit ça marche pas ») : un OpenURLIntent posé DIRECTEMENT
// sur le bouton s'exécute dans l'extension, et iOS n'y ouvre pas le schéma ploxi0n:// de l'app. Chaque bouton lance donc une intention qui
// OUVRE L'APP (openAppWhenRun) ; elle est déclarée ici ET dans l'app (Raccourcis.swift, le même nom au caractère près) : c'est la copie de
// l'app qui tourne, l'app au premier plan, et qui passe le lien au pont de Capacitor (appUrlOpen, gardé même si la page n'est pas prête).
// Celle-ci ne sert qu'à décrire le bouton (et, au pire, rouvre le lien depuis l'extension).
@available(iOS 18.0, *)
struct OuvrirLienPloxi0n: AppIntent {
    static var title: LocalizedStringResource = "Ouvrir ploxi0n"
    static var openAppWhenRun: Bool = true
    static var isDiscoverable: Bool = false
    @Parameter(title: "Lien") var lien: String
    init() {}
    init(_ lien: String) { self.lien = lien }
    func perform() async throws -> some IntentResult & OpensIntent {
        .result(opensIntent: OpenURLIntent(URL(string: lien) ?? URL(string: "ploxi0n://px/accueil")!))
    }
}
@available(iOS 18.0, *)
struct ControleTsoin: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "ch.j0bot.ploxi0n.controle.tsoin") {
            ControlWidgetButton(action: OuvrirLienPloxi0n("ploxi0n://tsoin")) { Label("Noter un tsoin", systemImage: "hourglass") }
        }
        .displayName("Noter un tsoin")
        .description("ploxi0n s'ouvre sur le composeur de tsoins.")
    }
}
@available(iOS 18.0, *)
struct ControleVocal: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "ch.j0bot.ploxi0n.controle.vocal") {
            ControlWidgetButton(action: OuvrirLienPloxi0n("ploxi0n://vocal")) { Label("Vocal ploxi0n", systemImage: "mic") }
        }
        .displayName("Vocal")
        .description("Un vocal, transcrit sur le téléphone.")
    }
}
@available(iOS 18.0, *)
struct ControleLampe: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "ch.j0bot.ploxi0n.controle.lampe") {
            ControlWidgetButton(action: OuvrirLienPloxi0n("ploxi0n://lampe")) { Label("Lampe ploxi0n", systemImage: "flashlight.on.fill") }
        }
        .displayName("Lampe")
        .description("La lampe de poche, par ploxi0n.")
    }
}
@available(iOS 18.0, *)
struct ControlePloxi0n: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "ch.j0bot.ploxi0n.controle.ouvrir") {
            ControlWidgetButton(action: OuvrirLienPloxi0n("ploxi0n://px/accueil")) { Label("ploxi0n", systemImage: "square.grid.2x2") }
        }
        .displayName("ploxi0n")
        .description("Tes ploxions.")
    }
}

// 🎛 (0.99.43, RS-7 : « des boutons que je peux presser comme le wifi ou le bluetooth ») Proche, la balade, les toilettes. L'état (allumé, en
// balade) vient de l'app : « ploxi0n.controles » dans l'App Group, rechargé par ControlCenter quand il change. Un bouton (pas un interrupteur) :
// allumer Proche ou lancer une balade demande l'app à l'écran (le maillage tourne dans l'app ; une Live Activity ne se lance qu'app ouverte).
@available(iOS 18.0, *)
struct EtatControle: ControlValueProvider {
    let cle: String
    var previewValue: Bool { false }
    func currentValue() async throws -> Bool { ((lireJSON("ploxi0n.controles") as? [String: Any])?[cle] as? Bool) ?? false }
}
@available(iOS 18.0, *)
struct ControleProche: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "ch.j0bot.ploxi0n.controle.proche", provider: EtatControle(cle: "proche")) { allume in
            ControlWidgetButton(action: OuvrirLienPloxi0n("ploxi0n://proche")) {
                Label(allume ? "Proche · allumé" : "Proche · éteint", systemImage: allume ? "antenna.radiowaves.left.and.right" : "antenna.radiowaves.left.and.right.slash")
            }
        }
        .displayName("Proche")
        .description("Le maillage sans réseau : l'allumer, l'éteindre.")
    }
}
@available(iOS 18.0, *)
struct ControleBalade: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "ch.j0bot.ploxi0n.controle.balade", provider: EtatControle(cle: "balade")) { enCours in
            ControlWidgetButton(action: OuvrirLienPloxi0n("ploxi0n://balade")) {
                Label(enCours ? "Finir la balade" : "Balade", systemImage: enCours ? "flag.checkered" : "figure.walk")
            }
        }
        .displayName("Balade")
        .description("Le chrono, la distance et ta cible sur l'écran verrouillé (mappion).")
    }
}
// 👣 (0.99.58, RS-7 : « un truc pour le mappion : activer la veille, ça me suit partout où je vais, mes pas, ma vitesse, le gyroscope,
// l'accéléromètre ») : allumer / éteindre la veille (PloxiVeille), l'état vient de l'app comme Proche et la balade.
@available(iOS 18.0, *)
struct ControleVeille: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "ch.j0bot.ploxi0n.controle.veille", provider: EtatControle(cle: "veille")) { allumee in
            ControlWidgetButton(action: OuvrirLienPloxi0n("ploxi0n://veille")) {
                Label(allumee ? "Veille · allumée" : "Veille · éteinte", systemImage: allumee ? "location.fill.viewfinder" : "location.slash")
            }
        }
        .displayName("Veille")
        .description("mappion te suit : tes lieux, tes pas, ta vitesse, ton allure.")
    }
}
@available(iOS 18.0, *)
struct ControleToilettes: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "ch.j0bot.ploxi0n.controle.toilettes") {
            ControlWidgetButton(action: OuvrirLienPloxi0n("ploxi0n://toilettes")) { Label("Toilettes", systemImage: "toilet") }
        }
        .displayName("Toilettes")
        .description("Les plus proches, guidées depuis l'écran verrouillé.")
    }
}

// ---- 🏝 LES LIVE ACTIVITIES (0.91) : écran verrouillé et Dynamic Island. L'app les lance (PloxiApple.activiteDebut, AppDelegate.swift) ;
// le MÊME type que dans l'app, au caractère près (ActivityKit les apparie par leur nom).
struct PloxiActivite: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var titre: String
        var sous: String
        var glyphe: String          // un symbole SF (hourglass, mic, timer, waveform…)
        var debut: Date?            // un chrono qui monte depuis
        var fin: Date?              // un compte à rebours jusqu'à
        var progression: Double?    // 0…1
        // 🏝 (0.99.43) la balade (PloxiVeille : mappion, Autour, la boussole des potes) ; absents = nil (les anciennes activités se lisent toujours)
        var metres: Double? = nil   // la distance parcourue
        var cible: String? = nil    // vers quoi : des toilettes, RS-3, le rendez-vous
        var cibleM: Double? = nil   // à combien de mètres
        var cibleCap: Double? = nil // dans quelle direction, en degrés depuis le nord
        var compte: Int? = nil      // un nombre à montrer dans la Dynamic Island (Proche : les voisins)
    }
    var genre: String               // tsoin, vocal, minuteur, ploxion, balade
    var ploxion: String             // le toucher ouvre ploxi0n://px/<ploxion>
}

/** le temps d'une activité : le compte à rebours s'il y a une fin, sinon le chrono depuis le début, sinon rien */
struct TempsActivite: View {
    let e: PloxiActivite.ContentState
    var taille: CGFloat = 26
    var body: some View {
        if let f = e.fin { Text(f, style: .timer).font(.system(size: taille, weight: .thin, design: .monospaced)).monospacedDigit().multilineTextAlignment(.trailing) }
        else if let d = e.debut { Text(d, style: .timer).font(.system(size: taille, weight: .thin, design: .monospaced)).monospacedDigit().multilineTextAlignment(.trailing) }
        else { EmptyView() }
    }
}

// 🏝 (0.99.43) la balade : la cible, sa distance, sa direction. La flèche est « nord en haut » (comme une carte) + le point cardinal écrit :
// l'écran verrouillé ne sait pas où le téléphone regarde, une flèche « relative à toi » mentirait.
func texteMetres(_ m: Double) -> String { m < 1000 ? "\(Int(m.rounded())) m" : String(format: "%.1f km", m / 1000) }
func pointCardinal(_ c: Double) -> String {
    let n = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"]
    let i = Int(((c.truncatingRemainder(dividingBy: 360) + 360 + 22.5).truncatingRemainder(dividingBy: 360)) / 45)
    return n[min(7, max(0, i))]
}
struct FlecheCible: View {
    let cap: Double
    var taille: CGFloat = 16
    var body: some View { Image(systemName: "location.north.fill").font(.system(size: taille, weight: .regular)).rotationEffect(.degrees(cap)) }
}
struct LigneCible: View {
    let e: PloxiActivite.ContentState
    var body: some View {
        if let nom = e.cible {
            HStack(spacing: 8) {
                if let c = e.cibleCap { FlecheCible(cap: c).foregroundColor(PEAU.acc) }
                Text(nom).font(.system(size: 13, weight: .medium)).foregroundColor(PEAU.trait).lineLimit(1)
                Spacer(minLength: 4)
                if let m = e.cibleM { Text(texteMetres(m)).font(.system(size: 15, weight: .light, design: .monospaced)).foregroundColor(PEAU.trait) }
                if let c = e.cibleCap { Text(pointCardinal(c)).font(.system(size: 11, weight: .semibold, design: .monospaced)).foregroundColor(PEAU.muet) }
            }
        }
    }
}

struct VueActivite: View {
    let ctx: ActivityViewContext<PloxiActivite>
    var body: some View {
        let e = ctx.state
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 10) {
                Image(systemName: e.glyphe).font(.system(size: 20, weight: .light)).foregroundColor(PEAU.acc).frame(width: 34, height: 34)
                    .overlay(Rectangle().stroke(PEAU.acc.opacity(0.7), lineWidth: 1))
                VStack(alignment: .leading, spacing: 2) {
                    Text(e.titre.uppercased()).font(.system(size: 12, weight: .semibold, design: .monospaced)).tracking(1.5).foregroundColor(PEAU.trait).lineLimit(1)
                    if !e.sous.isEmpty { Text(e.sous).font(.system(size: 12)).foregroundColor(PEAU.muet).lineLimit(1) }
                }
                Spacer(minLength: 6)
                TempsActivite(e: e).foregroundColor(PEAU.trait).frame(maxWidth: 120, alignment: .trailing)
            }
            if let p = e.progression { ProgressView(value: p).tint(PEAU.acc) }
            LigneCible(e: e)
        }
        .padding(14)
        .activityBackgroundTint(PEAU.fond0.opacity(0.92))
        .activitySystemActionForegroundColor(PEAU.trait)
        .widgetURL(URL(string: "ploxi0n://px/\(ctx.attributes.ploxion)"))
    }
}

struct ActivitePloxi0n: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PloxiActivite.self) { ctx in
            VueActivite(ctx: ctx)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Image(systemName: ctx.state.glyphe).font(.system(size: 22, weight: .light)).foregroundColor(PEAU.acc).padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    TempsActivite(e: ctx.state, taille: 22).foregroundColor(PEAU.trait).frame(maxWidth: 100, alignment: .trailing)
                }
                DynamicIslandExpandedRegion(.center) {
                    Text(ctx.state.titre).font(.system(size: 14, weight: .semibold, design: .monospaced)).foregroundColor(PEAU.trait).lineLimit(1)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 6) {
                        if !ctx.state.sous.isEmpty { Text(ctx.state.sous).font(.system(size: 12)).foregroundColor(PEAU.muet).lineLimit(1) }
                        if let p = ctx.state.progression { ProgressView(value: p).tint(PEAU.acc) }
                        LigneCible(e: ctx.state)
                    }
                }
            } compactLeading: {
                Image(systemName: ctx.state.glyphe).foregroundColor(PEAU.acc)
            } compactTrailing: {
                if let m = ctx.state.cibleM { Text(texteMetres(m)).font(.system(size: 13, design: .monospaced)).foregroundColor(PEAU.trait).frame(maxWidth: 60) }
                else if let n = ctx.state.compte { HStack(spacing: 3) { Image(systemName: "person.2.fill").font(.system(size: 10)); Text("\(n)").font(.system(size: 13, design: .monospaced)) }.foregroundColor(PEAU.trait).frame(maxWidth: 52) }
                else { TempsActivite(e: ctx.state, taille: 13).foregroundColor(PEAU.trait).frame(maxWidth: 52) }
            } minimal: {
                if let c = ctx.state.cibleCap { FlecheCible(cap: c, taille: 13).foregroundColor(PEAU.acc) }
                else { Image(systemName: ctx.state.glyphe).foregroundColor(PEAU.acc) }
            }
            .widgetURL(URL(string: "ploxi0n://px/\(ctx.attributes.ploxion)"))
        }
    }
}

// ---- ▦ UN PLOXION (0.91, « un widget par ploxion ») : on choisit le ploxion dans la configuration du widget (appui long › Modifier) ;
// il montre ce que ce ploxion publie (jOSWidget.publier : une valeur, son unité, une ligne, une courbe, un bouton), sinon son glyphe et
// son nom. L'app écrit « ploxi0n.px-widgets » = { liste: [{ id, nom }], px: { id: { nom, valeur, unite, sous, serie, bouton, g64, le } } }.
struct PxWidgetEntite: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Ploxion"
    static var defaultQuery = PxWidgetRequete()
    var id: String
    var nom: String
    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(nom)") }
}
private func pxWidgetsTous() -> [PxWidgetEntite] {
    let o = lireJSON("ploxi0n.px-widgets") as? [String: Any] ?? [:]
    return (o["liste"] as? [[String: Any]] ?? []).compactMap { p in (p["id"] as? String).map { PxWidgetEntite(id: $0, nom: (p["nom"] as? String) ?? $0) } }
}
struct PxWidgetRequete: EntityQuery {
    func entities(for identifiers: [String]) async throws -> [PxWidgetEntite] { pxWidgetsTous().filter { identifiers.contains($0.id) } }
    func suggestedEntities() async throws -> [PxWidgetEntite] { pxWidgetsTous() }
    func defaultResult() async -> PxWidgetEntite? { pxWidgetsTous().first }
}
struct ChoisirPloxion: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Un ploxion"
    static var description = IntentDescription("Le ploxion que ce widget montre.")
    @Parameter(title: "Ploxion") var ploxion: PxWidgetEntite?
}
struct PxEntree: TimelineEntry {
    let date: Date; let id: String; let nom: String; let valeur: String; let unite: String; let sous: String
    let serie: [Double]; let boutonTitre: String?; let boutonUrl: URL?; let img: UIImage?; let le: Date?
    var fiche: String = ""; var ligne: String = ""   // ◈ (0.99.59) la fiche du xerploxion : sa description ; sa catégorie et ses bions
    var carte: UIImage? = nil; var carteSous: String = ""   // 🗺 (0.99.59) mappion : la mini-carte de tes zones
    var rdv: [Rdv] = []   // ▦ (0.99.97, RS-7 : « les widgets calendrier et autres ploxions marchent pas ») : un calendrier montre ton agenda
    var lien: URL? { id.hasPrefix("xer:") ? URL(string: "ploxi0n://xer/" + id.dropFirst(4)) : URL(string: "ploxi0n://px/\(id)") }
}

// 🗺 (0.99.59, RS-7 : « pour le mappion, je veux la mini map pour voir les zones autour ») : tes zones (« ploxi0n.carte », que l'app tire de
// la veille : src/bions/zones-veille.js) dessinées sur une vraie carte, sombre, sans lieux d'intérêt (MKMapSnapshotter, dans l'extension).
// Une zone = un disque, sa couleur dit son niveau (lieu, zone, zone habituelle, vraie zone) ; toi = un point blanc cerclé.
private func coordCarte(_ d: [String: Any]?) -> CLLocationCoordinate2D? {
    guard let d = d, let la = d["lat"] as? Double, let lo = d["lng"] as? Double else { return nil }
    return CLLocationCoordinate2D(latitude: la, longitude: lo)
}
func miniCarte(_ taille: CGSize) async -> (UIImage?, String) {
    guard let o = lireJSON("ploxi0n.carte") as? [String: Any] else { return (nil, "") }
    let zones = (o["zones"] as? [[String: Any]]) ?? []
    let moi = coordCarte(o["moi"] as? [String: Any])
    guard let centre = moi ?? coordCarte(zones.first) else { return (nil, "") }
    let ici = CLLocation(latitude: centre.latitude, longitude: centre.longitude)
    var rayon: Double = 600   // le cadre : les zones à moins de 3 km de toi, 600 m au moins
    for z in zones {
        guard let c = coordCarte(z) else { continue }
        let d = ici.distance(from: CLLocation(latitude: c.latitude, longitude: c.longitude)) + ((z["rayon"] as? Double) ?? 50)
        if d < 3000 { rayon = max(rayon, d * 1.15) }
    }
    let w = Double(max(taille.width, 120)), h = Double(max(taille.height, 120))
    let latM = h >= w ? rayon * 2 * h / w : rayon * 2, lonM = w > h ? rayon * 2 * w / h : rayon * 2
    let opts = MKMapSnapshotter.Options()
    opts.region = MKCoordinateRegion(center: centre, latitudinalMeters: latM, longitudinalMeters: lonM)
    opts.size = CGSize(width: w, height: h)
    opts.mapType = .mutedStandard
    opts.pointOfInterestFilter = .excludingAll
    opts.showsBuildings = false
    opts.traitCollection = UITraitCollection(userInterfaceStyle: .dark)
    let sn = MKMapSnapshotter(options: opts)   // gardé vivant par la fermeture jusqu'à la fin du dessin
    let snap: MKMapSnapshotter.Snapshot? = await withCheckedContinuation { k in
        sn.start { s, _ in _ = sn; k.resume(returning: s) }
    }
    guard let s = snap else { return (nil, "") }
    let mpp = latM / h   // mètres par point
    let couleurs: [UIColor] = [UIColor(red: 0.30, green: 0.55, blue: 1.0, alpha: 1), UIColor(red: 0.25, green: 0.88, blue: 0.82, alpha: 1),
                               UIColor(red: 1.0, green: 0.84, blue: 0.30, alpha: 1), UIColor(red: 1.0, green: 0.42, blue: 0.30, alpha: 1)]
    let format = UIGraphicsImageRendererFormat(); format.scale = s.image.scale
    let img = UIGraphicsImageRenderer(size: opts.size, format: format).image { _ in
        s.image.draw(at: .zero)
        for z in zones.reversed() {
            guard let c = coordCarte(z) else { continue }
            let p = s.point(for: c), r = CGFloat(max(4, ((z["rayon"] as? Double) ?? 50) / mpp))
            let col = couleurs[min(3, max(0, (z["niveau"] as? Int) ?? 0))]
            let disque = UIBezierPath(ovalIn: CGRect(x: p.x - r, y: p.y - r, width: 2 * r, height: 2 * r))
            col.withAlphaComponent(0.30).setFill(); disque.fill()
            col.withAlphaComponent(0.95).setStroke(); disque.lineWidth = 1.2; disque.stroke()
        }
        if let m = moi {
            let p = s.point(for: m)
            UIColor.white.setFill(); UIBezierPath(ovalIn: CGRect(x: p.x - 4, y: p.y - 4, width: 8, height: 8)).fill()
            let anneau = UIBezierPath(ovalIn: CGRect(x: p.x - 8, y: p.y - 8, width: 16, height: 16))
            couleurs[1].setStroke(); anneau.lineWidth = 1.5; anneau.stroke()
        }
    }
    let n = zones.count
    return (img, n == 0 ? "toi, ici" : "\(n) zone" + (n > 1 ? "s" : "") + " autour")
}
struct FournisseurPx: AppIntentTimelineProvider {
    func lire(_ id: String?) -> PxEntree {
        let o = lireJSON("ploxi0n.px-widgets") as? [String: Any] ?? [:]
        let px = o["px"] as? [String: Any] ?? [:]
        let ident = id ?? pxWidgetsTous().first?.id ?? "accueil"
        let d = px[ident] as? [String: Any] ?? [:]
        let nom = (d["nom"] as? String) ?? pxWidgetsTous().first(where: { $0.id == ident })?.nom ?? ident
        let b = d["bouton"] as? [String: Any]
        let lien = (b?["lien"] as? String).flatMap { URL(string: $0) }
        // (0.99.97) le glyphe de chaque ploxion, même s'il ne publie rien (« g » : l'app les rend tous)
        let g64 = (d["g64"] as? String) ?? ((o["g"] as? [String: Any])?[ident] as? String)
        let img = g64.flatMap { Data(base64Encoded: $0) }.flatMap { UIImage(data: $0) }
        var e = PxEntree(date: Date(), id: ident, nom: nom, valeur: (d["valeur"] as? String) ?? "", unite: (d["unite"] as? String) ?? "", sous: (d["sous"] as? String) ?? "",
                        serie: (d["serie"] as? [Double]) ?? [], boutonTitre: b?["titre"] as? String, boutonUrl: lien,
                        img: img, le: (d["le"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) })
        if let f = (o["fiche"] as? [String: Any])?[ident] as? [String: Any] {
            e.fiche = (f["d"] as? String) ?? ""
            e.ligne = ([(f["c"] as? String) ?? ""] + ((f["b"] as? [String]) ?? [])).filter { !$0.isEmpty }.joined(separator: " · ")
        }
        if ["calendar", "calendrier", "agenda", "taches", "unil"].contains(ident) && e.valeur.isEmpty {
            let maintenant = Date()
            e.rdv = FournisseurAgenda().tous().filter { $0.debut > maintenant.addingTimeInterval(-1800) }
        }
        return e
    }
    func placeholder(in context: Context) -> PxEntree {
        PxEntree(date: Date(), id: "systeme", nom: "Système", valeur: "60", unite: "img/s", sous: "la fluidité", serie: [40, 55, 60, 58, 60, 60, 52, 60], boutonTitre: nil, boutonUrl: nil, img: nil, le: nil)
    }
    func snapshot(for configuration: ChoisirPloxion, in context: Context) async -> PxEntree { context.isPreview ? placeholder(in: context) : lire(configuration.ploxion?.id) }
    func timeline(for configuration: ChoisirPloxion, in context: Context) async -> Timeline<PxEntree> {
        var e = lire(configuration.ploxion?.id)
        // 🗺 mappion : la mini-carte (sauf sur l'écran verrouillé), redessinée toutes les 30 min et quand l'app republie
        if ["mappion", "mapion"].contains(e.id) && context.family != .accessoryRectangular {
            let (img, sous) = await miniCarte(context.displaySize)
            e.carte = img; e.carteSous = sous
            if img != nil { return Timeline(entries: [e], policy: .after(Date().addingTimeInterval(1800))) }
        }
        return Timeline(entries: [e], policy: .never)
    }
}
/** une courbe au trait, à partir d'une série */
struct Courbe: Shape {
    let serie: [Double]
    func path(in r: CGRect) -> Path {
        var p = Path(); guard serie.count > 1, let lo = serie.min(), let hi = serie.max() else { return p }
        let e = hi - lo == 0 ? 1 : hi - lo
        for (i, v) in serie.enumerated() {
            let pt = CGPoint(x: r.minX + r.width * CGFloat(i) / CGFloat(serie.count - 1), y: r.maxY - r.height * CGFloat((v - lo) / e))
            if i == 0 { p.move(to: pt) } else { p.addLine(to: pt) }
        }
        return p
    }
}
struct VuePx: View {
    let e: PxEntree
    @Environment(\.widgetFamily) var famille
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 6) {
                if let i = e.img { Image(uiImage: i).resizable().scaledToFit().frame(width: 16, height: 16) } else { Image(systemName: "square.grid.2x2").font(.system(size: 12)).foregroundColor(PEAU.acc) }
                Text(e.nom.uppercased()).font(.system(size: 9, weight: .semibold, design: .monospaced)).tracking(1).foregroundColor(PEAU.acc).lineLimit(1)
            }
            Spacer(minLength: 0)
            if e.valeur.isEmpty {
                if !e.rdv.isEmpty {
                    ForEach(Array(e.rdv.prefix(famille == .systemMedium ? 2 : 1))) { r in
                        HStack(alignment: .top, spacing: 6) {
                            RoundedRectangle(cornerRadius: 1.5).fill(r.couleur).frame(width: 3)
                            VStack(alignment: .leading, spacing: 1) {
                                Text(r.debut, style: .time).font(.system(size: 11, weight: .bold, design: .monospaced)).foregroundColor(PEAU.acc)
                                Text(r.titre).font(.system(size: 12, weight: .semibold)).foregroundColor(PEAU.trait).lineLimit(1)
                            }
                        }
                    }
                } else if e.carte != nil {
                    Text(e.carteSous).font(.system(size: 10, design: .monospaced)).foregroundColor(PEAU.trait).shadow(color: .black, radius: 3)
                } else if !e.fiche.isEmpty {
                    Text(e.fiche).font(.system(size: famille == .accessoryRectangular ? 10 : 11)).foregroundColor(PEAU.trait.opacity(0.88))
                        .lineLimit(famille == .systemMedium ? 3 : 4).fixedSize(horizontal: false, vertical: true)
                    if !e.ligne.isEmpty && famille != .accessoryRectangular { Text(e.ligne).font(.system(size: 9, design: .monospaced)).foregroundColor(PEAU.muet).lineLimit(1) }
                } else {
                    HStack(spacing: 8) {
                        if let i = e.img { Image(uiImage: i).renderingMode(.template).resizable().scaledToFit().foregroundColor(PEAU.acc).frame(width: 40, height: 40).lueur(PEAU.acc) }
                        Text("ouvrir ›").font(.system(size: 13, design: .monospaced)).foregroundColor(PEAU.muet)
                    }
                }
            } else {
                HStack(alignment: .firstTextBaseline, spacing: 4) {
                    Text(e.valeur).font(.system(size: famille == .accessoryRectangular ? 20 : 34, weight: .thin, design: .monospaced)).foregroundColor(PEAU.trait).lineLimit(1).minimumScaleFactor(0.4)
                    if !e.unite.isEmpty { Text(e.unite).font(.system(size: 10, design: .monospaced)).foregroundColor(PEAU.muet) }
                }
            }
            if !e.sous.isEmpty { Text(e.sous).font(.system(size: 10)).foregroundColor(PEAU.muet).lineLimit(1) }
            if e.serie.count > 1 && famille != .accessoryRectangular { Courbe(serie: e.serie).stroke(PEAU.acc, lineWidth: 1.2).frame(height: famille == .systemSmall ? 18 : 26) }
            if famille == .systemMedium, let t = e.boutonTitre, let u = e.boutonUrl {
                Link(destination: u) { Text(t).font(.system(size: 11, weight: .semibold, design: .monospaced)).foregroundColor(PEAU.trait).padding(.horizontal, 10).padding(.vertical, 4).overlay(Rectangle().stroke(PEAU.acc, lineWidth: 1)) }
            }
        }
        .widgetURL(e.lien)
    }
}
/** le fond : la mini-carte de mappion (bord à bord, assombrie en haut et en bas pour le texte), sinon le HUD */
struct FondPx: View {
    let e: PxEntree
    var body: some View {
        if let c = e.carte {
            ZStack {
                Image(uiImage: c).resizable().scaledToFill()
                LinearGradient(colors: [Color.black.opacity(0.6), Color.clear, Color.black.opacity(0.55)], startPoint: .top, endPoint: .bottom)
            }
        } else { FondHUD() }
    }
}
struct WidgetUnPloxion: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "un-ploxion", intent: ChoisirPloxion.self, provider: FournisseurPx()) { e in
            VuePx(e: e).containerBackground(for: .widget) { FondPx(e: e) }
        }
        .configurationDisplayName("Un ploxion")
        .description("Ce qu'un ploxion publie, sinon sa fiche ; mappion : la carte de tes zones ; un xer. Appui long › Modifier pour le choisir.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}

// ---- ✦ L'ÉCRAN D'ACCUEIL EN WIDGETS (0.99.97, RS-7 : « j'aimerais remplacer tout mon écran par des widgets ploxi0n, je veux que tu les améliores
// au maximum, et pouvoir les customiser à fond, et avoir horloge, tempion, lever et coucher de soleil ; on a un ploxion météo aussi, on a le mappion »).
// Chacun se règle (appui long › Modifier le widget) : son THÈME (celui de ploxi0n, chill-tekk, néon, alien, braise, le trait, verre : sans fond) et ce
// qui lui est propre (le style de l'horloge, la date, le soleil). Les données, écrites par l'app (src/natif/accueil-widgets.js) : « ploxi0n.soleil »
// (calculé sur le téléphone, 14 jours), « ploxi0n.meteo » (WeatherKit), « ploxi0n.tempion » ; et celles d'avant (agenda, valeurs, lecture, carte).
enum PxTheme: String, AppEnum {
    case vivant, chill, neon, alien, braise, mono, verre
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Thème"
    static var caseDisplayRepresentations: [PxTheme: DisplayRepresentation] = [
        .vivant: "le thème de ploxi0n", .chill: "chill-tekk", .neon: "néon", .alien: "alien", .braise: "braise", .mono: "le trait", .verre: "verre (sans fond)"
    ]
}
func peauTheme(_ t: PxTheme) -> Peau {
    switch t {
    case .vivant: return PEAU
    case .chill: return Peau.chill
    case .mono: return Peau.mono
    case .neon: return Peau(fond0: Color(red: 0.02, green: 0.07, blue: 0.06), fond1: Color(red: 0.0, green: 0.02, blue: 0.02), trait: Color(red: 0.86, green: 1.0, blue: 0.93),
                            acc: Color(red: 0.43, green: 1.0, blue: 0.71), bio: Color(red: 0.43, green: 1.0, blue: 0.71), muet: Color(red: 0.42, green: 0.62, blue: 0.54), lueur: 6)
    case .alien: return Peau(fond0: Color(red: 0.07, green: 0.03, blue: 0.10), fond1: Color(red: 0.02, green: 0.0, blue: 0.04), trait: Color(red: 0.98, green: 0.95, blue: 0.97),
                             acc: Color(red: 0.71, green: 0.55, blue: 1.0), bio: Color(red: 1.0, green: 0.36, blue: 0.62), muet: Color(red: 0.58, green: 0.50, blue: 0.66), lueur: 6)
    case .braise: return Peau(fond0: Color(red: 0.10, green: 0.04, blue: 0.02), fond1: Color(red: 0.03, green: 0.01, blue: 0.0), trait: Color(red: 1.0, green: 0.93, blue: 0.86),
                              acc: Color(red: 1.0, green: 0.58, blue: 0.26), bio: Color(red: 1.0, green: 0.82, blue: 0.36), muet: Color(red: 0.62, green: 0.50, blue: 0.42), lueur: 5)
    case .verre: return Peau(fond0: Color.clear, fond1: Color.clear, trait: Color.white, acc: PEAU.acc, bio: PEAU.bio, muet: Color.white.opacity(0.62), lueur: 0)
    }
}
/** le fond d'un thème : le HUD à ses couleurs ; verre : rien */
struct FondTheme: View {
    let t: PxTheme
    var body: some View {
        let p = peauTheme(t)
        if t == .verre {
            Color.clear
        } else {
            ZStack {
                LinearGradient(colors: [p.fond0, p.fond1], startPoint: .top, endPoint: .bottom)
                RadialGradient(colors: [p.acc.opacity(0.22), Color.clear], center: .topLeading, startRadius: 0, endRadius: 170)
                Grille().stroke(p.trait.opacity(0.045), lineWidth: 0.5)
                ContainerRelativeShape().inset(by: 4).stroke(p.trait.opacity(0.10), lineWidth: 1)
                Crochets().stroke(p.acc.opacity(0.75), style: StrokeStyle(lineWidth: 1.5, lineCap: .round))
            }
        }
    }
}
/** ◇ TITRE ········ ÉTIQUETTE, aux couleurs d'un thème */
struct TeteT: View {
    let p: Peau
    let titre: String
    let etiquette: String
    var body: some View {
        HStack(spacing: 5) {
            Kion().stroke(p.acc, lineWidth: 1).frame(width: 9, height: 9).widgetAccentable()
            Text(titre.uppercased()).font(.system(size: 9, weight: .bold, design: .monospaced)).tracking(1.4).foregroundColor(p.trait).lineLimit(1)
            Spacer(minLength: 4)
            Text(etiquette.uppercased()).font(.system(size: 8, weight: .medium, design: .monospaced)).tracking(1).foregroundColor(p.muet).lineLimit(1)
        }
    }
}
/** une date en français, quelle que soit la langue de l'iPhone */
private func fr(_ format: String, _ d: Date) -> String {
    let f = DateFormatter()
    f.locale = Locale(identifier: "fr_CH")
    f.dateFormat = format
    return f.string(from: d)
}
private func dureeTexte(_ s: TimeInterval) -> String {
    let m = max(0, Int(s / 60))
    return "\(m / 60) h " + String(format: "%02d", m % 60)
}
struct ReglerTheme: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Thème"
    static var description = IntentDescription("Le thème de ce widget.")
    @Parameter(title: "Thème", default: .vivant) var theme: PxTheme
}

// ☀ le soleil (« ploxi0n.soleil » : { jours: [{ j, lever, coucher }] }, en millisecondes)
struct SoleilJour {
    let lever: Date?
    let coucher: Date?
}
private func soleilsLus() -> [SoleilJour] {
    let o = lireJSON("ploxi0n.soleil") as? [String: Any] ?? [:]
    let jours = o["jours"] as? [[String: Any]] ?? []
    return jours.map { j in
        SoleilJour(lever: (j["lever"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) }, coucher: (j["coucher"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) })
    }
}
private func soleilDuJour(_ d: Date, _ l: [SoleilJour]) -> SoleilJour? {
    return l.first(where: { (j: SoleilJour) -> Bool in
        guard let r = j.lever ?? j.coucher else { return false }
        return Calendar.current.isDate(r, inSameDayAs: d)
    })
}
/** le prochain lever ou coucher après d : (lever ?, quand) */
private func prochainSoleil(_ d: Date, _ l: [SoleilJour]) -> (Bool, Date)? {
    var ev: [(Bool, Date)] = []
    for j in l {
        if let a = j.lever { ev.append((true, a)) }
        if let b = j.coucher { ev.append((false, b)) }
    }
    return ev.filter { $0.1 > d }.min(by: { $0.1 < $1.1 })
}
private func fractionSoleil(_ d: Date, _ j: SoleilJour?) -> Double? {
    guard let l = j?.lever, let c = j?.coucher, d > l, d < c else { return nil }
    return d.timeIntervalSince(l) / c.timeIntervalSince(l)
}
private func longueurJour(_ j: SoleilJour?) -> String {
    guard let l = j?.lever, let c = j?.coucher else { return "" }
    return dureeTexte(c.timeIntervalSince(l)) + " de jour"
}
/** l'arc du jour : le soleil y est posé entre son lever et son coucher (la nuit : l'arc seul) */
struct ArcSoleil: View {
    let p: Peau
    let fraction: Double?
    var body: some View {
        GeometryReader { g in
            let w = g.size.width
            let h = g.size.height
            ZStack {
                Path { pa in
                    pa.move(to: CGPoint(x: 0, y: h))
                    pa.addQuadCurve(to: CGPoint(x: w, y: h), control: CGPoint(x: w / 2, y: -h * 0.9))
                }.stroke(p.trait.opacity(0.3), style: StrokeStyle(lineWidth: 1, dash: [3, 3]))
                Rectangle().fill(p.trait.opacity(0.2)).frame(width: w, height: 0.5).position(x: w / 2, y: h)
                if let f = fraction {
                    let t = CGFloat(f)
                    let u: CGFloat = 1 - t
                    let y: CGFloat = h * (u * u - 1.8 * u * t + t * t)   // la courbe de Bézier quadratique, son point de contrôle à -0,9 h
                    Circle().fill(p.bio).frame(width: 10, height: 10).lueur(p.bio).position(x: w * t, y: y)
                }
            }
        }
    }
}

// ◷ l'horloge
enum StyleHorloge: String, AppEnum {
    case numerique, analogique, kion, mots
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Style"
    static var caseDisplayRepresentations: [StyleHorloge: DisplayRepresentation] = [
        .numerique: "numérique", .analogique: "analogique", .kion: "kion (des carrés qui tournent)", .mots: "en mots"
    ]
}
struct ReglerHorloge: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Horloge"
    static var description = IntentDescription("L'heure, à ta façon : numérique, analogique, kion, en mots.")
    @Parameter(title: "Style", default: .numerique) var style: StyleHorloge
    @Parameter(title: "Thème", default: .vivant) var theme: PxTheme
    @Parameter(title: "La date", default: true) var avecDate: Bool
    @Parameter(title: "Le soleil", default: true) var avecSoleil: Bool
}
private let UNITES = ["zéro", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"]
private func nombreFr(_ n: Int) -> String {
    if n >= 0 && n <= 16 { return UNITES[n] }
    if n < 20 { return "dix-" + UNITES[n - 10] }
    let dizaines = ["", "", "vingt", "trente", "quarante", "cinquante"]
    let d = dizaines[min(5, n / 10)]
    let u = n % 10
    if u == 0 { return d }
    if u == 1 { return d + " et une" }
    return d + "-" + UNITES[u]
}
/** l'heure en mots : « sept heures et quart », « midi vingt-trois » */
func heureEnMots(_ d: Date) -> String {
    let c = Calendar.current
    let h = c.component(.hour, from: d)
    let m = c.component(.minute, from: d)
    let hs = h == 0 ? "minuit" : (h == 12 ? "midi" : nombreFr(h) + (h == 1 ? " heure" : " heures"))
    if m == 0 { return hs + " pile" }
    if m == 15 { return hs + " et quart" }
    if m == 30 { return hs + " et demie" }
    return hs + " " + nombreFr(m)
}
struct HorlogeEntree: TimelineEntry {
    let date: Date
    let style: StyleHorloge
    let theme: PxTheme
    let avecDate: Bool
    let prochain: (Bool, Date)?
}
struct FournisseurHorloge: AppIntentTimelineProvider {
    func entree(_ d: Date, _ c: ReglerHorloge, _ l: [SoleilJour]) -> HorlogeEntree {
        return HorlogeEntree(date: d, style: c.style, theme: c.theme, avecDate: c.avecDate, prochain: c.avecSoleil ? prochainSoleil(d, l) : nil)
    }
    func placeholder(in context: Context) -> HorlogeEntree { HorlogeEntree(date: Date(), style: .numerique, theme: .vivant, avecDate: true, prochain: nil) }
    func snapshot(for configuration: ReglerHorloge, in context: Context) async -> HorlogeEntree { entree(Date(), configuration, soleilsLus()) }
    func timeline(for configuration: ReglerHorloge, in context: Context) async -> Timeline<HorlogeEntree> {
        let l = soleilsLus()
        let maintenant = Date()
        let debut = Calendar.current.dateInterval(of: .minute, for: maintenant)?.start ?? maintenant
        var entrees: [HorlogeEntree] = []
        for i in 0..<120 { entrees.append(entree(debut.addingTimeInterval(Double(i) * 60), configuration, l)) }
        return Timeline(entries: entrees, policy: .atEnd)
    }
}
/** le cadran : analogique (douze traits, deux aiguilles) ou kion (des carrés emboîtés qui tournent avec l'heure) */
struct Cadran: View {
    let date: Date
    let p: Peau
    let kion: Bool
    var body: some View {
        GeometryReader { g in
            let r = min(g.size.width, g.size.height) / 2
            let h = Double(Calendar.current.component(.hour, from: date) % 12)
            let m = Double(Calendar.current.component(.minute, from: date))
            ZStack {
                if kion {
                    ForEach(0..<4, id: \.self) { i in
                        Rectangle().stroke(p.trait.opacity(0.2 + 0.15 * Double(i)), lineWidth: 1)
                            .frame(width: r * 1.6 * CGFloat(1 - 0.22 * Double(i)), height: r * 1.6 * CGFloat(1 - 0.22 * Double(i)))
                            .rotationEffect(.degrees((h * 30 + m * 0.5) * Double(i + 1) / 4))
                    }
                } else {
                    Circle().stroke(p.trait.opacity(0.25), lineWidth: 1).frame(width: r * 2, height: r * 2)
                    ForEach(0..<12, id: \.self) { i in
                        Rectangle().fill(i % 3 == 0 ? p.acc : p.trait.opacity(0.5))
                            .frame(width: i % 3 == 0 ? 2 : 1, height: i % 3 == 0 ? r * 0.16 : r * 0.08)
                            .offset(y: -r * (i % 3 == 0 ? 0.84 : 0.88))
                            .rotationEffect(.degrees(Double(i) * 30))
                    }
                }
                Capsule().fill(p.trait).frame(width: 3, height: r * 0.52).offset(y: -r * 0.26).rotationEffect(.degrees(h * 30 + m * 0.5))
                Capsule().fill(p.acc).frame(width: 2, height: r * 0.78).offset(y: -r * 0.39).rotationEffect(.degrees(m * 6)).lueur(p.acc)
                Circle().fill(p.acc).frame(width: 6, height: 6)
            }.frame(width: g.size.width, height: g.size.height)
        }
    }
}
struct VueHorloge: View {
    @Environment(\.widgetFamily) var famille
    let e: HorlogeEntree
    var body: some View {
        let p = peauTheme(e.theme)
        VStack(alignment: .leading, spacing: 4) {
            if e.style == .analogique || e.style == .kion {
                HStack(spacing: 12) {
                    Cadran(date: e.date, p: p, kion: e.style == .kion).frame(maxWidth: .infinity, maxHeight: .infinity)
                    if famille != .systemSmall {
                        VStack(alignment: .leading, spacing: 4) {
                            heureTexte(p, 30)
                            infos(p)
                        }.frame(maxWidth: .infinity, alignment: .leading)
                    }
                }
            } else if e.style == .mots {
                Text(heureEnMots(e.date)).font(.system(size: famille == .systemSmall ? 20 : 28, weight: .light)).foregroundColor(p.trait).lineLimit(4).minimumScaleFactor(0.5)
                Spacer(minLength: 0)
                infos(p)
            } else {
                Spacer(minLength: 0)
                heureTexte(p, famille == .systemSmall ? 46 : (famille == .systemLarge ? 96 : 64))
                infos(p)
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .widgetURL(URL(string: "ploxi0n://px/horloge"))
    }
    func heureTexte(_ p: Peau, _ taille: CGFloat) -> some View {
        Text(fr("HH:mm", e.date)).font(.system(size: taille, weight: .thin, design: .monospaced)).foregroundColor(p.trait).lineLimit(1).minimumScaleFactor(0.4).lueur(p.acc)
    }
    @ViewBuilder func infos(_ p: Peau) -> some View {
        if e.avecDate {
            Text(fr("EEEE d MMMM", e.date)).font(.system(size: 11, weight: .medium, design: .monospaced)).foregroundColor(p.acc).lineLimit(1).minimumScaleFactor(0.6)
        }
        if let s = e.prochain {
            HStack(spacing: 4) {
                Image(systemName: s.0 ? "sunrise" : "sunset").font(.system(size: 10))
                Text(fr("HH:mm", s.1)).font(.system(size: 10, design: .monospaced))
            }.foregroundColor(p.muet)
        }
    }
}
struct WidgetHorloge: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "ploxi0n.horloge", intent: ReglerHorloge.self, provider: FournisseurHorloge()) { e in
            VueHorloge(e: e).containerBackground(for: .widget) { FondTheme(t: e.theme) }
        }
        .configurationDisplayName("Horloge")
        .description("L'heure à ta façon (numérique, analogique, kion, en mots), la date, le prochain lever ou coucher. Appui long › Modifier.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

// ☀ le soleil : le prochain lever ou coucher, l'arc du jour
struct SoleilEntree: TimelineEntry {
    let date: Date
    let theme: PxTheme
    let jour: SoleilJour?
    let prochain: (Bool, Date)?
}
struct FournisseurSoleil: AppIntentTimelineProvider {
    func entree(_ d: Date, _ t: PxTheme, _ l: [SoleilJour]) -> SoleilEntree {
        return SoleilEntree(date: d, theme: t, jour: soleilDuJour(d, l), prochain: prochainSoleil(d, l))
    }
    func placeholder(in context: Context) -> SoleilEntree {
        SoleilEntree(date: Date(), theme: .vivant, jour: SoleilJour(lever: Date().addingTimeInterval(-10800), coucher: Date().addingTimeInterval(18000)), prochain: (false, Date().addingTimeInterval(18000)))
    }
    func snapshot(for configuration: ReglerTheme, in context: Context) async -> SoleilEntree { context.isPreview ? placeholder(in: context) : entree(Date(), configuration.theme, soleilsLus()) }
    func timeline(for configuration: ReglerTheme, in context: Context) async -> Timeline<SoleilEntree> {
        let l = soleilsLus()
        let maintenant = Date()
        var entrees: [SoleilEntree] = []
        for i in 0..<48 { entrees.append(entree(maintenant.addingTimeInterval(Double(i) * 900), configuration.theme, l)) }
        return Timeline(entries: entrees, policy: .atEnd)
    }
}
struct VueSoleil: View {
    @Environment(\.widgetFamily) var famille
    let e: SoleilEntree
    var body: some View {
        let p = peauTheme(e.theme)
        VStack(alignment: .leading, spacing: 5) {
            TeteT(p: p, titre: "soleil", etiquette: longueurJour(e.jour))
            if let pr = e.prochain {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Image(systemName: pr.0 ? "sunrise.fill" : "sunset.fill").font(.system(size: famille == .systemSmall ? 18 : 22)).foregroundColor(p.bio)
                    Text(fr("HH:mm", pr.1)).font(.system(size: famille == .systemSmall ? 34 : 40, weight: .thin, design: .monospaced)).foregroundColor(p.trait).lineLimit(1).minimumScaleFactor(0.5).lueur(p.acc)
                }
                Text((pr.0 ? "lever" : "coucher") + " · dans " + dureeTexte(pr.1.timeIntervalSince(e.date))).font(.system(size: 9, weight: .medium, design: .monospaced)).foregroundColor(p.acc).lineLimit(1)
            } else {
                Text("ouvre ploxi0n une fois : il calcule le soleil de là où tu es").font(.system(size: 11)).foregroundColor(p.muet)
            }
            if famille != .systemSmall {
                ArcSoleil(p: p, fraction: fractionSoleil(e.date, e.jour)).frame(height: 34).padding(.horizontal, 4)
                HStack {
                    ligneSoleil(p, "sunrise", e.jour?.lever)
                    Spacer()
                    ligneSoleil(p, "sunset", e.jour?.coucher)
                }
            }
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(URL(string: "ploxi0n://px/meteo"))
    }
    func ligneSoleil(_ p: Peau, _ symbole: String, _ d: Date?) -> some View {
        HStack(spacing: 3) {
            Image(systemName: symbole).font(.system(size: 9))
            Text(d.map { fr("HH:mm", $0) } ?? "—").font(.system(size: 10, design: .monospaced))
        }.foregroundColor(p.muet)
    }
}
struct WidgetSoleil: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "ploxi0n.soleil", intent: ReglerTheme.self, provider: FournisseurSoleil()) { e in
            VueSoleil(e: e).containerBackground(for: .widget) { FondTheme(t: e.theme) }
        }
        .configurationDisplayName("Soleil")
        .description("Le prochain lever ou coucher du soleil, là où tu es, et l'arc du jour.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// ☼ la météo (« ploxi0n.meteo », WeatherKit par l'app)
struct MeteoJour: Identifiable {
    let id: Int
    let j: String
    let max: Int?
    let symbole: String
}
struct MeteoLue {
    let temp: Int?
    let ciel: String
    let symbole: String
    let min: Int?
    let max: Int?
    let pluie: Int?
    let lieu: String
    let jours: [MeteoJour]
}
private func meteoLue() -> MeteoLue? {
    guard let o = lireJSON("ploxi0n.meteo") as? [String: Any] else { return nil }
    let brut = o["jours"] as? [[String: Any]] ?? []
    var jours: [MeteoJour] = []
    for (i, j) in brut.enumerated() { jours.append(MeteoJour(id: i, j: (j["j"] as? String) ?? "", max: j["max"] as? Int, symbole: (j["symbole"] as? String) ?? "cloud")) }
    return MeteoLue(temp: o["temp"] as? Int, ciel: (o["ciel"] as? String) ?? "", symbole: (o["symbole"] as? String) ?? "cloud", min: o["min"] as? Int, max: o["max"] as? Int,
                    pluie: o["pluie"] as? Int, lieu: (o["lieu"] as? String) ?? "", jours: jours)
}
private func degres(_ v: Int?) -> String { v.map { "\($0)°" } ?? "—" }
private func resumeMeteo(_ m: MeteoLue) -> String {
    var s = "↓ " + degres(m.min)
    s += "  ↑ " + degres(m.max)
    if let pl = m.pluie { s += "  ☂ \(pl) %" }
    return s
}
struct MeteoEntree: TimelineEntry {
    let date: Date
    let theme: PxTheme
    let m: MeteoLue?
}
struct FournisseurMeteo: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> MeteoEntree {
        MeteoEntree(date: Date(), theme: .vivant, m: MeteoLue(temp: 4, ciel: "nuageux", symbole: "cloud.sun.fill", min: 0, max: 5, pluie: 10, lieu: "", jours: []))
    }
    func snapshot(for configuration: ReglerTheme, in context: Context) async -> MeteoEntree {
        context.isPreview ? placeholder(in: context) : MeteoEntree(date: Date(), theme: configuration.theme, m: meteoLue())
    }
    func timeline(for configuration: ReglerTheme, in context: Context) async -> Timeline<MeteoEntree> {
        return Timeline(entries: [MeteoEntree(date: Date(), theme: configuration.theme, m: meteoLue())], policy: .after(Date().addingTimeInterval(3600)))
    }
}
struct VueMeteo: View {
    @Environment(\.widgetFamily) var famille
    let e: MeteoEntree
    var body: some View {
        let p = peauTheme(e.theme)
        VStack(alignment: .leading, spacing: 4) {
            TeteT(p: p, titre: "météo", etiquette: e.m?.lieu ?? "")
            if let m = e.m {
                HStack(alignment: .center, spacing: 8) {
                    Image(systemName: m.symbole).symbolRenderingMode(.multicolor).font(.system(size: famille == .systemSmall ? 26 : 32))
                    Text(degres(m.temp)).font(.system(size: famille == .systemSmall ? 38 : 46, weight: .thin, design: .monospaced)).foregroundColor(p.trait).lineLimit(1).minimumScaleFactor(0.5).lueur(p.acc)
                }
                Text(m.ciel).font(.system(size: 11)).foregroundColor(p.trait.opacity(0.85)).lineLimit(1)
                Text(resumeMeteo(m)).font(.system(size: 10, design: .monospaced)).foregroundColor(p.muet).lineLimit(1)
                if famille != .systemSmall && m.jours.count > 1 {
                    HStack(spacing: 0) {
                        ForEach(Array(m.jours.dropFirst().prefix(5))) { j in
                            VStack(spacing: 2) {
                                Text(j.j).font(.system(size: 8, weight: .semibold, design: .monospaced)).foregroundColor(p.acc)
                                Image(systemName: j.symbole).symbolRenderingMode(.multicolor).font(.system(size: 12))
                                Text(degres(j.max)).font(.system(size: 9, design: .monospaced)).foregroundColor(p.trait)
                            }.frame(maxWidth: .infinity)
                        }
                    }
                }
                Spacer(minLength: 0)
                Text("\u{F8FF} Weather").font(.system(size: 7)).foregroundColor(p.muet)
            } else {
                Spacer(minLength: 0)
                Text("ouvre ploxi0n une fois : la météo de là où tu es").font(.system(size: 11)).foregroundColor(p.muet)
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(URL(string: "ploxi0n://px/meteo"))
    }
}
struct WidgetMeteo: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "ploxi0n.meteo", intent: ReglerTheme.self, provider: FournisseurMeteo()) { e in
            VueMeteo(e: e).containerBackground(for: .widget) { FondTheme(t: e.theme) }
        }
        .configurationDisplayName("Météo")
        .description("Le temps qu'il fait là où tu es, et les jours qui viennent.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// ◷ le tempion : l'heure en grand, et le temps tel que tu le vis (◁ ralentit, ▷ accélère, ▢ s'arrête, ↻ boucle : un tsoin)
struct Ressenti: Identifiable {
    let id: String
    let nom: String
    let g: String
}
private let RESSENTIS_W: [Ressenti] = [Ressenti(id: "ralentit", nom: "ralentit", g: "◁"), Ressenti(id: "accelere", nom: "accélère", g: "▷"),
                                       Ressenti(id: "arrete", nom: "s'arrête", g: "▢"), Ressenti(id: "boucle", nom: "boucle", g: "↻")]
struct TempionEntree: TimelineEntry {
    let date: Date
    let theme: PxTheme
    let texte: String
    let glyphe: String
    let le: Date?
}
struct FournisseurTempion: AppIntentTimelineProvider {
    func entree(_ d: Date, _ t: PxTheme) -> TempionEntree {
        let o = lireJSON("ploxi0n.tempion") as? [String: Any] ?? [:]
        return TempionEntree(date: d, theme: t, texte: (o["texte"] as? String) ?? "", glyphe: (o["glyphe"] as? String) ?? "◷", le: (o["le"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) })
    }
    func placeholder(in context: Context) -> TempionEntree { TempionEntree(date: Date(), theme: .vivant, texte: "le temps ralentit", glyphe: "◁", le: nil) }
    func snapshot(for configuration: ReglerTheme, in context: Context) async -> TempionEntree { entree(Date(), configuration.theme) }
    func timeline(for configuration: ReglerTheme, in context: Context) async -> Timeline<TempionEntree> {
        let maintenant = Date()
        let debut = Calendar.current.dateInterval(of: .minute, for: maintenant)?.start ?? maintenant
        var entrees: [TempionEntree] = []
        for i in 0..<120 { entrees.append(entree(debut.addingTimeInterval(Double(i) * 60), configuration.theme)) }
        return Timeline(entries: entrees, policy: .atEnd)
    }
}
struct VueTempion: View {
    @Environment(\.widgetFamily) var famille
    let e: TempionEntree
    var body: some View {
        let p = peauTheme(e.theme)
        VStack(alignment: .leading, spacing: 4) {
            TeteT(p: p, titre: "tempion", etiquette: "le temps vécu")
            Text(fr("HH:mm", e.date)).font(.system(size: famille == .systemSmall ? 44 : 52, weight: .thin, design: .monospaced)).foregroundColor(p.trait).lineLimit(1).minimumScaleFactor(0.4).lueur(p.acc)
            if e.texte.isEmpty {
                Text("comment passe le temps ?").font(.system(size: 11)).foregroundColor(p.muet)
            } else {
                HStack(spacing: 4) {
                    Text(e.glyphe + " " + e.texte).font(.system(size: 11, weight: .medium)).foregroundColor(p.acc).lineLimit(1)
                    if let le = e.le { Text(le, style: .relative).font(.system(size: 9, design: .monospaced)).foregroundColor(p.muet).lineLimit(1) }
                }
            }
            Spacer(minLength: 0)
            if famille != .systemSmall {
                HStack(spacing: 6) {
                    ForEach(RESSENTIS_W) { r in
                        Link(destination: URL(string: "ploxi0n://tempion/" + r.id) ?? URL(string: "ploxi0n://")!) {
                            VStack(spacing: 1) {
                                Text(r.g).font(.system(size: 14))
                                Text(r.nom).font(.system(size: 7, weight: .semibold, design: .monospaced)).lineLimit(1).minimumScaleFactor(0.6)
                            }
                            .foregroundColor(p.trait)
                            .frame(maxWidth: .infinity, minHeight: 34)
                            .overlay(Rectangle().stroke(p.acc.opacity(0.6), lineWidth: 1))
                        }
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(URL(string: "ploxi0n://px/tempion"))
    }
}
struct WidgetTempion: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "ploxi0n.tempion", intent: ReglerTheme.self, provider: FournisseurTempion()) { e in
            VueTempion(e: e).containerBackground(for: .widget) { FondTheme(t: e.theme) }
        }
        .configurationDisplayName("Tempion")
        .description("L'heure en grand, et le temps tel que tu le vis : ralentit, accélère, s'arrête, boucle (un tsoin à chaque toucher).")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// 🗺 mappion : la carte de tes zones, bord à bord, en petit, moyen ou grand
struct MappionEntree: TimelineEntry {
    let date: Date
    let theme: PxTheme
    let carte: UIImage?
    let sous: String
}
struct FournisseurMappion: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> MappionEntree { MappionEntree(date: Date(), theme: .vivant, carte: nil, sous: "tes zones") }
    func snapshot(for configuration: ReglerTheme, in context: Context) async -> MappionEntree {
        if context.isPreview { return placeholder(in: context) }
        let (img, sous) = await miniCarte(context.displaySize)
        return MappionEntree(date: Date(), theme: configuration.theme, carte: img, sous: sous)
    }
    func timeline(for configuration: ReglerTheme, in context: Context) async -> Timeline<MappionEntree> {
        let (img, sous) = await miniCarte(context.displaySize)
        return Timeline(entries: [MappionEntree(date: Date(), theme: configuration.theme, carte: img, sous: sous)], policy: .after(Date().addingTimeInterval(1800)))
    }
}
struct VueMappion: View {
    let e: MappionEntree
    var body: some View {
        let p = peauTheme(e.theme)
        VStack(alignment: .leading, spacing: 4) {
            TeteT(p: p, titre: "mappion", etiquette: e.sous)
            Spacer(minLength: 0)
            if e.carte == nil {
                Text("la veille de ploxi0n dessine tes zones ici").font(.system(size: 11)).foregroundColor(p.muet)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(URL(string: "ploxi0n://px/mappion"))
    }
}
struct FondMappion: View {
    let e: MappionEntree
    var body: some View {
        if let c = e.carte {
            ZStack {
                Image(uiImage: c).resizable().scaledToFill()
                LinearGradient(colors: [Color.black.opacity(0.6), Color.clear, Color.black.opacity(0.4)], startPoint: .top, endPoint: .bottom)
            }
        } else {
            FondTheme(t: e.theme)
        }
    }
}
struct WidgetMappion: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "ploxi0n.mappion", intent: ReglerTheme.self, provider: FournisseurMappion()) { e in
            VueMappion(e: e).containerBackground(for: .widget) { FondMappion(e: e) }
        }
        .configurationDisplayName("Mappion")
        .description("La carte de tes zones autour de toi (la veille de ploxi0n).")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

// ▦ le tableau : tout l'écran en un grand widget (l'heure, la météo, le soleil, l'agenda, tes tsoins, ce qui joue)
struct TableauEntree: TimelineEntry {
    let date: Date
    let theme: PxTheme
    let jour: SoleilJour?
    let prochain: (Bool, Date)?
    let m: MeteoLue?
    let rdv: [Rdv]
    let valeurs: [Valeur]
    let ecoute: String
}
struct FournisseurTableau: AppIntentTimelineProvider {
    func ecoute() -> String {
        let o = lireJSON("ploxi0n.lecture") as? [String: Any] ?? [:]
        let t = (o["titre"] as? String) ?? ""
        let a = (o["artiste"] as? String) ?? ""
        if t.isEmpty { return "" }
        return a.isEmpty ? t : t + " — " + a
    }
    func entrees(_ t: PxTheme, _ n: Int) -> [TableauEntree] {
        let l = soleilsLus()
        let m = meteoLue()
        let tous = FournisseurAgenda().tous()
        let valeurs = Fournisseur().lire().valeurs.filter { $0.id == "tsoins-jour" || $0.id == "pas" || $0.id == "compte" }
        let ec = ecoute()
        let maintenant = Date()
        let debut = Calendar.current.dateInterval(of: .minute, for: maintenant)?.start ?? maintenant
        var out: [TableauEntree] = []
        for i in 0..<n {
            let d = debut.addingTimeInterval(Double(i) * 60)
            out.append(TableauEntree(date: d, theme: t, jour: soleilDuJour(d, l), prochain: prochainSoleil(d, l), m: m, rdv: tous.filter { $0.debut > d.addingTimeInterval(-1800) }, valeurs: valeurs, ecoute: ec))
        }
        return out
    }
    func placeholder(in context: Context) -> TableauEntree { TableauEntree(date: Date(), theme: .vivant, jour: nil, prochain: nil, m: nil, rdv: [], valeurs: [], ecoute: "") }
    func snapshot(for configuration: ReglerTheme, in context: Context) async -> TableauEntree { entrees(configuration.theme, 1).first ?? placeholder(in: context) }
    func timeline(for configuration: ReglerTheme, in context: Context) async -> Timeline<TableauEntree> {
        return Timeline(entries: entrees(configuration.theme, 60), policy: .atEnd)
    }
}
struct VueTableau: View {
    let e: TableauEntree
    var body: some View {
        let p = peauTheme(e.theme)
        VStack(alignment: .leading, spacing: 8) {
            TeteT(p: p, titre: "ploxi0n", etiquette: fr("EEEE d MMMM", e.date))
            HStack(alignment: .center) {
                Text(fr("HH:mm", e.date)).font(.system(size: 64, weight: .thin, design: .monospaced)).foregroundColor(p.trait).lineLimit(1).minimumScaleFactor(0.5).lueur(p.acc)
                Spacer(minLength: 6)
                if let m = e.m {
                    VStack(alignment: .trailing, spacing: 2) {
                        HStack(spacing: 4) {
                            Image(systemName: m.symbole).symbolRenderingMode(.multicolor).font(.system(size: 20))
                            Text(degres(m.temp)).font(.system(size: 26, weight: .light, design: .monospaced)).foregroundColor(p.trait)
                        }
                        Text(m.ciel).font(.system(size: 10)).foregroundColor(p.muet).lineLimit(1)
                    }
                }
            }
            HStack(spacing: 8) {
                ArcSoleil(p: p, fraction: fractionSoleil(e.date, e.jour)).frame(width: 90, height: 26)
                VStack(alignment: .leading, spacing: 1) {
                    if let pr = e.prochain {
                        Text((pr.0 ? "↑ lever " : "↓ coucher ") + fr("HH:mm", pr.1)).font(.system(size: 11, weight: .semibold, design: .monospaced)).foregroundColor(p.bio)
                    }
                    Text(longueurJour(e.jour)).font(.system(size: 9, design: .monospaced)).foregroundColor(p.muet)
                }
                Spacer(minLength: 0)
            }
            Rectangle().fill(p.trait.opacity(0.14)).frame(height: 0.5)
            if e.rdv.isEmpty {
                Text("rien à l'agenda").font(.system(size: 11)).foregroundColor(p.muet)
            }
            ForEach(Array(e.rdv.prefix(3))) { r in
                HStack(spacing: 6) {
                    RoundedRectangle(cornerRadius: 1.5).fill(r.couleur).frame(width: 3, height: 26)
                    Text(fr("HH:mm", r.debut)).font(.system(size: 11, weight: .bold, design: .monospaced)).foregroundColor(p.acc)
                    VStack(alignment: .leading, spacing: 0) {
                        Text(r.titre).font(.system(size: 12, weight: .semibold)).foregroundColor(p.trait).lineLimit(1)
                        if !r.lieu.isEmpty { Text(r.lieu).font(.system(size: 9)).foregroundColor(p.muet).lineLimit(1) }
                    }
                    Spacer(minLength: 0)
                }
            }
            Spacer(minLength: 0)
            Rectangle().fill(p.trait.opacity(0.14)).frame(height: 0.5)
            HStack(spacing: 10) {
                ForEach(Array(e.valeurs.prefix(3))) { v in
                    VStack(alignment: .leading, spacing: 1) {
                        Text(v.valeur).font(.system(size: 15, weight: .light, design: .monospaced)).foregroundColor(p.trait).lineLimit(1).minimumScaleFactor(0.5)
                        Text(v.titre.uppercased()).font(.system(size: 7, weight: .semibold, design: .monospaced)).foregroundColor(p.muet).lineLimit(1)
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            if !e.ecoute.isEmpty {
                HStack(spacing: 4) {
                    Image(systemName: "music.note").font(.system(size: 9))
                    Text(e.ecoute).font(.system(size: 10)).lineLimit(1)
                }.foregroundColor(p.acc)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetURL(URL(string: "ploxi0n://"))
    }
}
struct WidgetTableau: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "ploxi0n.tableau", intent: ReglerTheme.self, provider: FournisseurTableau()) { e in
            VueTableau(e: e).containerBackground(for: .widget) { FondTheme(t: e.theme) }
        }
        .configurationDisplayName("Tableau")
        .description("Tout l'écran en un : l'heure, la météo, le soleil, l'agenda, tes tsoins, ce qui joue.")
        .supportedFamilies([.systemLarge])
    }
}
/** les widgets de l'écran d'accueil, dans leur propre paquet (un WidgetBundle en tient dix au plus) */
struct PloxionWidgetsAccueil: WidgetBundle {
    var body: some Widget {
        WidgetHorloge()
        WidgetSoleil()
        WidgetMeteo()
        WidgetTempion()
        #if !PLOXI0N_MAGASIN
        WidgetMappion()
        #endif
        WidgetTableau()
    }
}

@main
struct PloxionWidgets: WidgetBundle {
    var body: some Widget {
        WidgetPloxions()
        WidgetValeurs()
        WidgetCube()
        WidgetLecture()
        WidgetMaintenant()   // ◌ (0.99.75) le widget du présent
        // ⬡ (2.0.11) la version App Store n'a ni le calendrier du labo, ni la veille : ces widgets y resteraient vides
        #if !PLOXI0N_MAGASIN
        WidgetAgenda()       // ▦ (0.99.78) l'agenda
        #endif
        WidgetUnPloxion()
        ActivitePloxi0n()
        PloxionWidgetsAccueil().body   // ✦ (0.99.97) horloge, soleil, météo, tempion, mappion, tableau
        if #available(iOS 18.0, *) {
            ControleTsoin()
            ControleVocal()
            ControleLampe()
            ControlePloxi0n()
            ControleProche()
            #if !PLOXI0N_MAGASIN
            ControleBalade()
            ControleVeille()
            #endif
            ControleToilettes()
        }
    }
}
