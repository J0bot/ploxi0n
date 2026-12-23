// ⌚ L'APP DE LA MONTRE (2.2.0, RS-7 23.12 : « une app Apple Watch, ouais, il faut faire ça »). Trois pages, au poignet : le présent, dire un tsoin, la journée.
// Un tsoin dit ici part au téléphone par WatchConnectivity : gardé et livré même s'il est loin, dans l'ordre, une seule fois (il porte son id et son heure). Le clavier et la
// dictée sont ceux d'Apple. Rien d'autre ne sort de la montre. Ajoutée à l'app par fastlane (ajouter_montre), jamais à la main dans le projet.
import SwiftUI
import WatchConnectivity
import WatchKit

struct Rendezvous: Identifiable {
    let id: String, titre: String, lieu: String, debut: Date, fin: Date, journee: Bool
    init?(_ o: [String: Any]) {
        guard let d = o["debut"] as? Double else { return nil }
        id = o["id"] as? String ?? UUID().uuidString; titre = o["titre"] as? String ?? ""; lieu = o["lieu"] as? String ?? ""
        debut = Date(timeIntervalSince1970: d / 1000); fin = Date(timeIntervalSince1970: (o["fin"] as? Double ?? d + 3_600_000) / 1000); journee = o["journee"] as? Bool ?? false
    }
    func dansLaJournee(_ t: Date) -> Bool { debut <= t && t < fin }
}

/// le lien avec le téléphone : ce qu'il montre (le dernier état reçu survit à la fermeture), ce que la montre lui envoie
final class Lien: NSObject, ObservableObject, WCSessionDelegate {
    @Published var agenda: [Rendezvous] = []
    @Published var dernier = ""
    @Published var nombre = 0
    @Published var coucher: Date?
    @Published var attente = 0
    private let session = WCSession.default
    override init() { super.init(); session.delegate = self; session.activate() }
    private func lire(_ c: [String: Any]) {
        agenda = (c["agenda"] as? [[String: Any]] ?? []).compactMap { Rendezvous($0) }
        dernier = c["dernier"] as? String ?? ""
        let jour = Calendar.current.isDateInToday(Date(timeIntervalSince1970: (c["le"] as? Double ?? 0) / 1000))
        nombre = jour ? c["nombre"] as? Int ?? 0 : 0
        coucher = (c["coucher"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) }
    }
    func noter(_ texte: String, genre: String) {
        let t = texte.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return }
        session.transferUserInfo(["id": UUID().uuidString, "tsoin": String(t.prefix(1800)), "genre": genre, "le": Date().timeIntervalSince1970 * 1000])
        dernier = t; nombre += 1; attente = session.outstandingUserInfoTransfers.count
        WKInterfaceDevice.current().play(.success)
    }
    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        let c = session.receivedApplicationContext, n = session.outstandingUserInfoTransfers.count
        DispatchQueue.main.async { if !c.isEmpty { self.lire(c) }; self.attente = n }
    }
    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) { DispatchQueue.main.async { self.lire(applicationContext) } }
    func session(_ session: WCSession, didFinish userInfoTransfer: WCSessionUserInfoTransfer, error: Error?) { let n = session.outstandingUserInfoTransfers.count; DispatchQueue.main.async { self.attente = n } }
}

private let violet = Color(red: 0.70, green: 0.55, blue: 1.0), vert = Color(red: 0.44, green: 0.88, blue: 0.66)
private func heure(_ d: Date) -> String { d.formatted(date: .omitted, time: .shortened) }

/// ◌ le présent : ce qui se passe, ce qui vient, et ton dernier tsoin
struct Present: View {
    @EnvironmentObject var lien: Lien
    var body: some View {
        TimelineView(.everyMinute) { t in
            let ici = lien.agenda.first { $0.dansLaJournee(t.date) && !$0.journee }, suite = lien.agenda.first { $0.debut > t.date && !$0.journee }
            ScrollView {
                VStack(alignment: .leading, spacing: 8) {
                    if let e = ici { Text(e.titre).font(.title3.bold()); Text("jusqu'à " + heure(e.fin) + (e.lieu.isEmpty ? "" : " · " + e.lieu)).font(.footnote).foregroundStyle(.secondary) }
                    if let e = suite { Text(ici == nil ? e.titre : "puis " + e.titre).font(ici == nil ? .title3.bold() : .body); Text(heure(e.debut) + (e.lieu.isEmpty ? "" : " · " + e.lieu)).font(.footnote).foregroundStyle(violet) }
                    if ici == nil && suite == nil { Text("rien de prévu").font(.title3.bold()) }
                    if let c = lien.coucher, c > t.date { Text("le soleil se couche à " + heure(c)).font(.footnote).foregroundStyle(.secondary) }
                    Divider()
                    Text(lien.nombre == 0 ? "aucun tsoin aujourd'hui" : lien.nombre == 1 ? "1 tsoin aujourd'hui" : "\(lien.nombre) tsoins aujourd'hui").font(.footnote).foregroundStyle(vert)
                    if !lien.dernier.isEmpty { Text(lien.dernier).font(.footnote).lineLimit(3) }
                }.frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 4)
            }
        }
    }
}
/// ⧗ dire un tsoin : la dictée d'Apple, ou d'un toucher
struct Dire: View {
    @EnvironmentObject var lien: Lien
    @State private var genre = "fait"
    private struct Genre: Identifiable { let id: String, nom: String }
    private let genres = [Genre(id: "fait", nom: "fait"), Genre(id: "idee", nom: "idée"), Genre(id: "note", nom: "note"), Genre(id: "humeur", nom: "humeur")]
    var body: some View {
        ScrollView {
            VStack(spacing: 8) {
                TextFieldLink(prompt: Text("ce qui se passe…")) { Label("dire un tsoin", systemImage: "mic.fill").frame(maxWidth: .infinity) } onSubmit: { lien.noter($0, genre: genre) }
                    .buttonStyle(.borderedProminent).tint(violet)
                Picker("genre", selection: $genre) { ForEach(genres) { Text($0.nom).tag($0.id) } }.pickerStyle(.navigationLink)
                HStack { Button("dodo") { lien.noter("je vais dormir", genre: "dodo") }; Button("réveil") { lien.noter("je me lève", genre: "reveil") } }
                if lien.attente > 0 { Text(lien.attente == 1 ? "1 en route vers le téléphone" : "\(lien.attente) en route vers le téléphone").font(.footnote).foregroundStyle(.secondary) }
            }
        }
    }
}
/// ▦ la journée
struct Journee: View {
    @EnvironmentObject var lien: Lien
    var body: some View {
        List {
            if lien.agenda.isEmpty { Text("ouvre Agenda une fois sur le téléphone : il viendra ici").font(.footnote).foregroundStyle(.secondary) }
            ForEach(lien.agenda) { e in
                VStack(alignment: .leading, spacing: 2) {
                    Text(e.titre).lineLimit(2)
                    Text((Calendar.current.isDateInToday(e.debut) ? "" : e.debut.formatted(.dateTime.weekday(.abbreviated)) + " ") + (e.journee ? "la journée" : heure(e.debut)) + (e.lieu.isEmpty ? "" : " · " + e.lieu)).font(.footnote).foregroundStyle(violet)
                }
            }
        }
    }
}

@main
struct PloxionMontre: App {
    @StateObject private var lien = Lien()
    var body: some Scene {
        WindowGroup { TabView { Present(); NavigationStack { Dire() }; Journee() }.tabViewStyle(.verticalPage).environmentObject(lien) }
    }
}
