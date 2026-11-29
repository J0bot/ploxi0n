import UIKit
import UniformTypeIdentifiers
import UserNotifications

// ⇪ (0.99.83, RS-7 : « avoir l'option partager avec ploxi0n ») L'EXTENSION DE PARTAGE : « ploxi0n » dans la feuille de partage d'iOS.
// Ce qu'on lui donne (des photos, des vidéos, des fichiers, un lien, du texte) est posé dans l'App Group : Partage/<id>/ (les fichiers, copiés
// tels quels), puis Partage/<id>/recu.json EN DERNIER (l'app ignore un dossier sans lui). L'app le relève quand elle revient au premier plan
// (PloxiPartage dans AppDelegate.swift, src/natif/partage-recu.js) ; une notification locale propose de l'ouvrir. Rien ne part sur le réseau.
class PartageViewController: UIViewController {
    private let groupe = "group.ch.j0bot.ploxi0n"
    private let message = UILabel()
    private let file = DispatchQueue(label: "ploxi0n.partage")
    private var liens: [String] = []
    private var textes: [String] = []
    private var fichiers: [[String: Any]] = []
    private var noms: Set<String> = ["recu.json"]

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.03, green: 0.02, blue: 0.05, alpha: 1)
        message.text = "ploxi0n reçoit…"
        message.textColor = UIColor(red: 0.87, green: 0.84, blue: 0.92, alpha: 1)
        message.font = UIFont.systemFont(ofSize: 18, weight: .semibold)
        message.textAlignment = .center
        message.numberOfLines = 0
        message.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(message)
        NSLayoutConstraint.activate([
            message.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            message.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            message.leadingAnchor.constraint(greaterThanOrEqualTo: view.leadingAnchor, constant: 24),
        ])
        recevoir()
    }

    private func recevoir() {
        guard let base = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: groupe) else { finir("ploxi0n n'a pas son groupe d'apps"); return }
        let id = String(Int64(Date().timeIntervalSince1970 * 1000)) + "-" + String(UUID().uuidString.prefix(6))
        let dossier = base.appendingPathComponent("Partage", isDirectory: true).appendingPathComponent(id, isDirectory: true)
        do { try FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true) } catch { finir("ploxi0n ne peut pas écrire"); return }
        let items = (extensionContext?.inputItems as? [NSExtensionItem]) ?? []
        let attente = DispatchGroup()
        for item in items {
            if let t = item.attributedContentText?.string, !t.isEmpty { file.sync { textes.append(t) } }
            for p in item.attachments ?? [] {
                attente.enter()
                prendre(p, dans: dossier) { attente.leave() }
            }
        }
        attente.notify(queue: .main) { [weak self] in self?.ecrire(dossier) }
    }

    private func prendre(_ p: NSItemProvider, dans dossier: URL, fin: @escaping () -> Void) {
        let lien = UTType.url.identifier, fichierURL = UTType.fileURL.identifier, texte = UTType.plainText.identifier
        let estFichier = [fichierURL, UTType.image.identifier, UTType.movie.identifier, UTType.audio.identifier, UTType.pdf.identifier].contains { p.hasItemConformingToTypeIdentifier($0) }
        if !estFichier && p.hasItemConformingToTypeIdentifier(lien) {
            p.loadItem(forTypeIdentifier: lien, options: nil) { [weak self] o, _ in
                if let u = o as? URL, !u.isFileURL { self?.file.sync { self?.liens.append(u.absoluteString) } }
                fin()
            }
            return
        }
        if !estFichier && p.hasItemConformingToTypeIdentifier(texte) {
            p.loadItem(forTypeIdentifier: texte, options: nil) { [weak self] o, _ in
                if let s = o as? String, !s.isEmpty { self?.file.sync { self?.textes.append(s) } }
                fin()
            }
            return
        }
        // un fichier (photo, vidéo, PDF, n'importe quoi) : sa représentation en fichier, copiée telle quelle (jamais chargée en mémoire)
        if let type = p.registeredTypeIdentifiers.first(where: { $0 != fichierURL && UTType($0)?.conforms(to: .data) == true }) {
            p.loadFileRepresentation(forTypeIdentifier: type) { [weak self] u, _ in
                if let self = self, let u = u { self.copier(u, propose: p.suggestedName, type: type, dans: dossier) }
                fin()
            }
            return
        }
        if p.hasItemConformingToTypeIdentifier(fichierURL) {
            p.loadItem(forTypeIdentifier: fichierURL, options: nil) { [weak self] o, _ in
                if let self = self, let u = o as? URL, u.isFileURL {
                    let acces = u.startAccessingSecurityScopedResource()
                    self.copier(u, propose: p.suggestedName, type: fichierURL, dans: dossier)
                    if acces { u.stopAccessingSecurityScopedResource() }
                }
                fin()
            }
            return
        }
        fin()
    }

    private func copier(_ u: URL, propose: String?, type: String, dans dossier: URL) {
        file.sync {
            let ext = u.pathExtension
            var base = (propose ?? "").isEmpty ? u.deletingPathExtension().lastPathComponent : (propose ?? "")
            base = base.replacingOccurrences(of: "/", with: "-").replacingOccurrences(of: ":", with: "-")
            if base.isEmpty || base.hasPrefix(".") { base = "fichier" + base }
            if base.count > 80 { base = String(base.prefix(80)) }
            var nom = (ext.isEmpty || base.lowercased().hasSuffix("." + ext.lowercased())) ? base : base + "." + ext
            var i = 2
            while noms.contains(nom) { nom = String(i) + "-" + nom; i += 1 }
            noms.insert(nom)
            let dest = dossier.appendingPathComponent(nom)
            if (try? FileManager.default.copyItem(at: u, to: dest)) != nil {
                let taille = ((try? FileManager.default.attributesOfItem(atPath: dest.path))?[.size] as? NSNumber)?.intValue ?? 0
                fichiers.append(["nom": nom, "type": type, "taille": taille])
            }
        }
    }

    private func ecrire(_ dossier: URL) {
        var recu: [String: Any] = [:]
        var vide = true
        file.sync {
            recu = ["le": Int64(Date().timeIntervalSince1970 * 1000), "liens": liens, "texte": textes.joined(separator: "\n"), "fichiers": fichiers]
            vide = liens.isEmpty && textes.isEmpty && fichiers.isEmpty
        }
        if vide { try? FileManager.default.removeItem(at: dossier); finir("rien à recevoir"); return }
        guard let data = try? JSONSerialization.data(withJSONObject: recu),
              (try? data.write(to: dossier.appendingPathComponent("recu.json"), options: .atomic)) != nil else { finir("ploxi0n ne peut pas écrire"); return }
        prevenir((recu["fichiers"] as? [[String: Any]])?.count ?? 0)
        finir("✓ dans ploxi0n\nouvre ploxi0n pour le ranger")
    }

    // une notification locale : la toucher ouvre ploxi0n, qui relève ce qui vient d'arriver
    private func prevenir(_ n: Int) {
        let c = UNMutableNotificationContent()
        c.title = "ploxi0n a reçu " + (n > 1 ? String(n) + " fichiers" : (n == 1 ? "un fichier" : "un partage"))
        c.body = "touche pour le ranger"
        c.userInfo = ["url": "ploxi0n://partage"]
        let r = UNNotificationRequest(identifier: "partage-" + UUID().uuidString, content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false))
        UNUserNotificationCenter.current().add(r, withCompletionHandler: nil)
    }

    private func finir(_ texte: String) {
        DispatchQueue.main.async { [weak self] in
            self?.message.text = texte
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.9) {
                self?.extensionContext?.completeRequest(returningItems: nil, completionHandler: nil)
            }
        }
    }
}
