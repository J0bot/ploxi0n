// ◈ LES PLUGIONS (2.1.0, RS-7 : « finir de faire des plugions pour toutes les features apple ») : ce que l'iPhone sait faire et que ploxi0n n'avait pas
// encore branché. Un fichier à part, ajouté à l'app par fastlane (ajouter_plugions, option PLOXI0N_PLUGIONS) : sans elle, le build est celui d'avant.
// Rien ne part du téléphone, sauf PloxiLieux (les serveurs de Plans d'Apple), et seulement quand on cherche ou qu'on demande un chemin.
//   PloxiAgenda     le calendrier et les rappels            PloxiDocument   scanner du papier, PDF, imprimer, détourer
//   PloxiLangue     reconnaître, analyser, traduire, demander  PloxiCapteurs   baromètre, écouteurs, proximité, concentration
//   PloxiEcoute     nommer les sons autour                  PloxiToucher    l'haptique fine
//   PloxiMidi       les instruments                         PloxiDistance   la distance au centimètre (UWB)
//   PloxiDessin     le crayon                               PloxiSpotlight  la recherche de l'iPhone
//   PloxiMaj        une nouvelle version de la partie web, sans nouveau build
//   PloxiEcran      filmer l'écran, AirPlay                 PloxiLieux      chercher, un chemin, prévenir en arrivant
//   PloxiSonnette   un appel de ploxi0n à ploxi0n qui sonne app fermée (PushKit, CallKit), par ton boxion
//   PloxiMontre     l'app de la montre : ses tsoins arrivent ici, le présent y part (WatchConnectivity)
//   PloxiEnsemble   SharePlay (option PLOXI0N_ENSEMBLE)     PloxiJournal    les suggestions du Journal (option PLOXI0N_JOURNAL)
#if PLOXI0N_PLUGIONS
import UIKit
import SwiftUI
import Capacitor
import EventKit
import NaturalLanguage
import Vision
import VisionKit
import CoreImage
import CoreMotion
import Intents
import AVFoundation
import AVKit
import SoundAnalysis
import Speech
import Photos
import CoreHaptics
import CoreMIDI
import CoreAudioKit
import NearbyInteraction
import PencilKit
import CoreSpotlight
import ReplayKit
import MapKit
import CoreLocation
import CryptoKit
import UserNotifications
import PushKit
import CallKit
import Security
import WatchConnectivity
#if canImport(Translation)
import Translation
#endif
#if canImport(FoundationModels)
import FoundationModels
#endif
#if PLOXI0N_ENSEMBLE
import GroupActivities
import Combine
#endif
#if PLOXI0N_JOURNAL && canImport(JournalingSuggestions)
import JournalingSuggestions
#endif

private func methodes(_ noms: String...) -> [CAPPluginMethod] { noms.map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) } }
private func date(_ call: CAPPluginCall, _ cle: String) -> Date? { call.getDouble(cle).map { Date(timeIntervalSince1970: $0 / 1000) } }
private func ms(_ d: Date?) -> Double? { d.map { $0.timeIntervalSince1970 * 1000 } }
private func image(_ b64: String?) -> UIImage? { guard let b = b64, b.count < 24_000_000, let d = Data(base64Encoded: b.components(separatedBy: ",").last ?? "") else { return nil }; return UIImage(data: d) }
private func nouveauFichier(_ dossier: String, _ ext: String) -> URL {
    let d = FileManager.default.temporaryDirectory.appendingPathComponent(dossier, isDirectory: true)
    try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
    return d.appendingPathComponent(UUID().uuidString + "." + ext)
}
/// tous les plugions, pour PloxionVC.capacitorDidLoad
func ploxiPlugions() -> [CAPPlugin & CAPBridgedPlugin] {
    var l: [CAPPlugin & CAPBridgedPlugin] = [PloxiAgenda(), PloxiLangue(), PloxiDocument(), PloxiCapteurs(), PloxiEcoute(), PloxiToucher(), PloxiMidi(), PloxiDistance(), PloxiDessin(), PloxiSpotlight(), PloxiEcran(), PloxiLieux(), PloxiMaj(), PloxiSonnette(), PloxiMontre()]
    #if PLOXI0N_ENSEMBLE
    l.append(PloxiEnsemble())
    #endif
    #if PLOXI0N_JOURNAL && canImport(JournalingSuggestions)
    if #available(iOS 17.2, *) { l.append(PloxiJournal()) }
    #endif
    return l
}

// ---- ▦ L'AGENDA ET LES RAPPELS ----
@objc(PloxiAgenda)
public class PloxiAgenda: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiAgenda", jsName = "PloxiAgenda"
    public let pluginMethods: [CAPPluginMethod] = methodes("evenements", "ajouter", "retirer", "rappels", "rappelAjouter", "rappelFait")
    private let store = EKEventStore()
    private static let marque = "ploxi0n://px/agenda"   // ce que ploxi0n a créé ; lui seul peut l'enlever
    private func ouvrir(_ type: EKEntityType, _ call: CAPPluginCall, _ suite: @escaping () -> Void) {
        let fin: (Bool, Error?) -> Void = { ok, _ in
            DispatchQueue.main.async { if ok { suite() } else { call.reject(type == .event ? "accès au Calendrier refusé" : "accès aux Rappels refusé") } }
        }
        if #available(iOS 17.0, *) {
            if type == .event { store.requestFullAccessToEvents(completion: fin) } else { store.requestFullAccessToReminders(completion: fin) }
        } else { store.requestAccess(to: type, completion: fin) }
    }
    @objc func evenements(_ call: CAPPluginCall) {
        let debut = date(call, "debut") ?? Calendar.current.startOfDay(for: Date()), fin = date(call, "fin") ?? debut.addingTimeInterval(14 * 86400)
        ouvrir(.event, call) {
            let l = self.store.events(matching: self.store.predicateForEvents(withStart: debut, end: fin, calendars: nil))
            call.resolve(["evenements": l.prefix(2000).map { e -> [String: Any] in
                var o: [String: Any] = ["id": e.eventIdentifier ?? "", "titre": e.title ?? "", "lieu": e.location ?? "", "journee": e.isAllDay, "agenda": e.calendar?.title ?? "", "ploxi0n": e.url?.absoluteString == PloxiAgenda.marque]
                if let d = ms(e.startDate) { o["debut"] = d }
                if let f = ms(e.endDate) { o["fin"] = f }
                return o
            }])
        }
    }
    @objc func ajouter(_ call: CAPPluginCall) {
        guard let titre = call.getString("titre"), !titre.isEmpty, let debut = date(call, "debut") else { call.reject("ajouter : un titre et un début"); return }
        ouvrir(.event, call) {
            let e = EKEvent(eventStore: self.store)
            e.title = titre; e.startDate = debut; e.endDate = date(call, "fin") ?? debut.addingTimeInterval(3600)
            e.isAllDay = call.getBool("journee") ?? false; e.location = call.getString("lieu"); e.notes = call.getString("notes")
            e.url = URL(string: PloxiAgenda.marque); e.calendar = self.store.defaultCalendarForNewEvents
            if let m = call.getDouble("rappelMin") { e.addAlarm(EKAlarm(relativeOffset: -m * 60)) }
            do { try self.store.save(e, span: .thisEvent, commit: true); call.resolve(["id": e.eventIdentifier ?? ""]) } catch { call.reject("l'agenda : " + error.localizedDescription) }
        }
    }
    @objc func retirer(_ call: CAPPluginCall) {
        ouvrir(.event, call) {
            guard let id = call.getString("id"), let e = self.store.event(withIdentifier: id) else { call.reject("événement introuvable"); return }
            guard e.url?.absoluteString == PloxiAgenda.marque else { call.reject("ploxi0n n'enlève que ce qu'il a ajouté"); return }
            do { try self.store.remove(e, span: .thisEvent, commit: true); call.resolve() } catch { call.reject("l'agenda : " + error.localizedDescription) }
        }
    }
    @objc func rappels(_ call: CAPPluginCall) {
        ouvrir(.reminder, call) {
            self.store.fetchReminders(matching: self.store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: nil)) { l in
                call.resolve(["rappels": (l ?? []).prefix(2000).map { r -> [String: Any] in
                    var o: [String: Any] = ["id": r.calendarItemIdentifier, "titre": r.title ?? "", "fait": r.isCompleted, "liste": r.calendar?.title ?? "", "priorite": r.priority]
                    if let c = r.dueDateComponents, let d = ms(Calendar.current.date(from: c)) { o["echeance"] = d }
                    return o
                }])
            }
        }
    }
    @objc func rappelAjouter(_ call: CAPPluginCall) {
        guard let titre = call.getString("titre"), !titre.isEmpty else { call.reject("rappel : un titre"); return }
        ouvrir(.reminder, call) {
            let r = EKReminder(eventStore: self.store)
            r.title = titre; r.notes = call.getString("notes"); r.calendar = self.store.defaultCalendarForNewReminders()
            if let d = date(call, "echeance") { r.dueDateComponents = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: d); r.addAlarm(EKAlarm(absoluteDate: d)) }
            do { try self.store.save(r, commit: true); call.resolve(["id": r.calendarItemIdentifier]) } catch { call.reject("les rappels : " + error.localizedDescription) }
        }
    }
    @objc func rappelFait(_ call: CAPPluginCall) {
        ouvrir(.reminder, call) {
            guard let id = call.getString("id"), let r = self.store.calendarItem(withIdentifier: id) as? EKReminder else { call.reject("rappel introuvable"); return }
            r.isCompleted = call.getBool("fait") ?? true
            do { try self.store.save(r, commit: true); call.resolve() } catch { call.reject("les rappels : " + error.localizedDescription) }
        }
    }
}

// ---- あ LA LANGUE : reconnaître, analyser, traduire (iOS 18), demander au modèle du téléphone (iOS 26) ----
private final class EtatTraduction: @unchecked Sendable { var page: UIViewController?; var fini = false }
#if canImport(Translation)
@available(iOS 18.0, *)
private struct VueTraduction: View {
    let de: Locale.Language?
    let vers: Locale.Language
    let faire: (TranslationSession) async -> Void
    @State private var reglage: TranslationSession.Configuration?
    var body: some View {
        Color.clear.frame(width: 1, height: 1)
            .onAppear { reglage = TranslationSession.Configuration(source: de, target: vers) }
            .translationTask(reglage) { session in await faire(session) }
    }
}
#endif
@objc(PloxiLangue)
public class PloxiLangue: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiLangue", jsName = "PloxiLangue"
    public let pluginMethods: [CAPPluginMethod] = methodes("capacites", "detecter", "analyser", "traduire", "demander")
    @objc func capacites(_ call: CAPPluginCall) {
        var traduire = false, demander = "ios-26"
        #if canImport(Translation)
        if #available(iOS 18.0, *) { traduire = true }
        #endif
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            switch SystemLanguageModel.default.availability {
            case .available: demander = "oui"
            case .unavailable(let raison): demander = "\(raison)"
            }
        }
        #endif
        call.resolve(["detecter": true, "analyser": true, "traduire": traduire, "demander": demander])
    }
    @objc func detecter(_ call: CAPPluginCall) {
        let r = NLLanguageRecognizer(); r.processString(call.getString("texte") ?? "")
        let l = r.languageHypotheses(withMaximum: 3).sorted { $0.value > $1.value }.map { ["langue": $0.key.rawValue, "sur": $0.value] as [String: Any] }
        call.resolve(["langue": r.dominantLanguage?.rawValue ?? "", "hypotheses": l])
    }
    @objc func analyser(_ call: CAPPluginCall) {
        let texte = String((call.getString("texte") ?? "").prefix(100_000))
        DispatchQueue.global(qos: .userInitiated).async {
            let tout = texte.startIndex..<texte.endIndex
            var noms: [[String: Any]] = [], mots: [String: Int] = [:]
            let t = NLTagger(tagSchemes: [.nameType, .lemma, .lexicalClass, .sentimentScore]); t.string = texte
            t.enumerateTags(in: tout, unit: .word, scheme: .nameType, options: [.omitPunctuation, .omitWhitespace, .joinNames]) { tag, r in
                if let g = tag, let sorte = [NLTag.personalName: "personne", .placeName: "lieu", .organizationName: "organisation"][g] { noms.append(["n": String(texte[r]), "sorte": sorte]) }
                return noms.count < 500
            }
            t.enumerateTags(in: tout, unit: .word, scheme: .lexicalClass, options: [.omitPunctuation, .omitWhitespace]) { tag, r in
                if tag == .noun || tag == .verb || tag == .adjective {
                    let base = t.tag(at: r.lowerBound, unit: .word, scheme: .lemma).0?.rawValue ?? String(texte[r]).lowercased()
                    if base.count > 2 { mots[base, default: 0] += 1 }
                }
                return true
            }
            let humeur = texte.isEmpty ? nil : t.tag(at: texte.startIndex, unit: .paragraph, scheme: .sentimentScore).0.flatMap { Double($0.rawValue) }
            var o: [String: Any] = ["noms": noms, "mots": mots.sorted { $0.value > $1.value }.prefix(40).map { ["n": $0.key, "x": $0.value] as [String: Any] }]
            if let h = humeur { o["humeur"] = h }
            call.resolve(o)
        }
    }
    @objc func traduire(_ call: CAPPluginCall) {
        let textes = Array((call.getArray("textes", String.self) ?? [call.getString("texte") ?? ""]).filter { !$0.isEmpty }.prefix(200))
        guard !textes.isEmpty else { call.reject("traduire : un texte"); return }
        #if canImport(Translation)
        if #available(iOS 18.0, *) {
            let de = call.getString("de").map { Locale.Language(identifier: $0) }, vers = Locale.Language(identifier: call.getString("vers") ?? "fr")
            DispatchQueue.main.async {
                guard let hote = self.bridge?.viewController else { call.reject("traduire : pas d'écran"); return }
                let etat = EtatTraduction()
                let finir: (Result<[String], Error>) -> Void = { r in
                    DispatchQueue.main.async {
                        if etat.fini { return }
                        etat.fini = true
                        etat.page?.willMove(toParent: nil); etat.page?.view.removeFromSuperview(); etat.page?.removeFromParent()
                        switch r { case .success(let l): call.resolve(["textes": l]); case .failure(let e): call.reject("traduire : " + e.localizedDescription) }
                    }
                }
                // la vue d'une ligne : c'est elle qui montre la fenêtre d'iOS « télécharger la langue ? » si elle manque
                let vue = VueTraduction(de: de, vers: vers) { session in
                    do {
                        let demandes = textes.enumerated().map { TranslationSession.Request(sourceText: $0.element, clientIdentifier: String($0.offset)) }
                        var l = textes
                        for r in try await session.translations(from: demandes) { if let i = Int(r.clientIdentifier ?? ""), i < l.count { l[i] = r.targetText } }
                        finir(.success(l))
                    } catch { finir(.failure(error)) }
                }
                let h = UIHostingController(rootView: vue)
                h.view.backgroundColor = .clear; h.view.isUserInteractionEnabled = false; h.view.frame = CGRect(x: 0, y: 0, width: 1, height: 1)
                hote.addChild(h); hote.view.addSubview(h.view); h.didMove(toParent: hote)
                etat.page = h
            }
            return
        }
        #endif
        call.reject("traduire sur le téléphone demande iOS 18")
    }
    @objc func demander(_ call: CAPPluginCall) {
        guard let texte = call.getString("texte"), !texte.isEmpty else { call.reject("demander : un texte"); return }
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            guard case .available = SystemLanguageModel.default.availability else { call.reject("Apple Intelligence n'est pas prête sur cet iPhone (Réglages › Apple Intelligence)"); return }
            let consigne = call.getString("consigne") ?? "Réponds en français, court et simple."
            Task {
                do { let s = LanguageModelSession(instructions: consigne); let r = try await s.respond(to: texte); call.resolve(["texte": r.content]) }
                catch { call.reject("demander : " + error.localizedDescription) }
            }
            return
        }
        #endif
        call.reject("le modèle du téléphone demande iOS 26 et Apple Intelligence")
    }
}

// ---- ▤ LE PAPIER : scanner, PDF, imprimer ; ✂ détourer ----
@objc(PloxiDocument)
public class PloxiDocument: CAPPlugin, CAPBridgedPlugin, VNDocumentCameraViewControllerDelegate {
    public let identifier = "PloxiDocument", jsName = "PloxiDocument"
    public let pluginMethods: [CAPPluginMethod] = methodes("scanner", "pdf", "imprimer", "detourer", "garder")
    private var attente: CAPPluginCall?
    @objc func scanner(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard VNDocumentCameraViewController.isSupported else { call.reject("pas de scanner de documents sur cet appareil"); return }
            if let a = self.attente { a.reject("scanner : un autre a commencé") }
            self.attente = call
            let vc = VNDocumentCameraViewController(); vc.delegate = self
            self.bridge?.viewController?.present(vc, animated: true)
        }
    }
    private func finir(_ vc: UIViewController, _ suite: @escaping (CAPPluginCall) -> Void) { vc.dismiss(animated: true); if let c = attente { attente = nil; suite(c) } }
    public func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
        let pages = (0..<scan.pageCount).map { scan.imageOfPage(at: $0) }
        finir(controller) { call in
            DispatchQueue.global(qos: .userInitiated).async {
                var l: [[String: Any]] = []
                for p in pages {
                    guard let j = p.jpegData(compressionQuality: 0.85) else { continue }
                    let u = nouveauFichier("documents", "jpg"); guard (try? j.write(to: u)) != nil else { continue }
                    var texte = ""
                    if let cg = p.cgImage {
                        let r = VNRecognizeTextRequest(); r.recognitionLevel = .accurate; r.recognitionLanguages = ["fr-FR", "en-US", "de-DE", "it-IT"]
                        try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([r])
                        texte = (r.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
                    }
                    l.append(["chemin": u.path, "l": Int(p.size.width), "h": Int(p.size.height), "texte": texte])
                }
                call.resolve(["pages": l])
            }
        }
    }
    public func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) { finir(controller) { $0.resolve(["pages": [[String: Any]](), "annule": true]) } }
    public func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: Error) { finir(controller) { $0.reject("scanner : " + error.localizedDescription) } }
    /// pdf({ images: [base64 ou chemin] }) → { chemin } : une page par image, à sa taille
    @objc func pdf(_ call: CAPPluginCall) {
        let l = call.getArray("images", String.self) ?? []
        DispatchQueue.global(qos: .userInitiated).async {
            let images = l.prefix(200).compactMap { $0.hasPrefix("/") ? UIImage(contentsOfFile: $0) : image($0) }
            guard let une = images.first else { call.reject("pdf : des images"); return }
            let u = nouveauFichier("documents", "pdf")
            do {
                try UIGraphicsPDFRenderer(bounds: CGRect(origin: .zero, size: une.size)).writePDF(to: u) { c in
                    for i in images { c.beginPage(withBounds: CGRect(origin: .zero, size: i.size), pageInfo: [:]); i.draw(at: .zero) }
                }
                call.resolve(["chemin": u.path, "pages": images.count])
            } catch { call.reject("pdf : " + error.localizedDescription) }
        }
    }
    /// imprimer({ chemin | html }) ; sans rien : la page qu'on voit
    @objc func imprimer(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let c = UIPrintInteractionController.shared, info = UIPrintInfo(dictionary: nil)
            info.jobName = call.getString("nom") ?? "ploxi0n"; info.outputType = .general; c.printInfo = info; c.printFormatter = nil; c.printingItem = nil
            if let p = call.getString("chemin") { c.printingItem = URL(fileURLWithPath: p) }
            else if let h = call.getString("html") { c.printFormatter = UIMarkupTextPrintFormatter(markupText: h) }
            else { c.printFormatter = self.bridge?.webView?.viewPrintFormatter() }
            c.present(animated: true) { _, ok, e in if let e = e { call.reject("imprimer : " + e.localizedDescription) } else { call.resolve(["imprime": ok]) } }
        }
    }
    /// garder({ chemin | image, video }) : une image ou un film, dans Photos
    @objc func garder(_ call: CAPPluginCall) {
        let chemin = call.getString("chemin").map { URL(fileURLWithPath: $0) }, img = image(call.getString("image"))
        guard chemin != nil || img != nil else { call.reject("garder : une image ou un film"); return }
        let film = call.getBool("video") ?? ["mp4", "mov"].contains(chemin?.pathExtension.lowercased() ?? "")
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { s in
            guard s == .authorized || s == .limited else { call.reject("ajouter à Photos est refusé"); return }
            PHPhotoLibrary.shared().performChanges({
                if let u = chemin { if film { _ = PHAssetChangeRequest.creationRequestForAssetFromVideo(atFileURL: u) } else { _ = PHAssetChangeRequest.creationRequestForAssetFromImage(atFileURL: u) } }
                else if let i = img { _ = PHAssetChangeRequest.creationRequestForAsset(from: i) }
            }) { ok, e in if ok { call.resolve() } else { call.reject("garder : " + (e?.localizedDescription ?? "Photos a refusé")) } }
        }
    }
    /// detourer({ image }) → { base64 (PNG, le sujet seul), l, h }
    @objc func detourer(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else { call.reject("détourer demande iOS 17"); return }
        guard let brut = image(call.getString("image")) else { call.reject("détourer : une image"); return }
        DispatchQueue.global(qos: .userInitiated).async {
            let droit = UIGraphicsImageRenderer(size: brut.size).image { _ in brut.draw(at: .zero) }   // l'orientation remise dans les pixels
            guard let cg = droit.cgImage else { call.reject("détourer : une image"); return }
            let r = VNGenerateForegroundInstanceMaskRequest(), h = VNImageRequestHandler(cgImage: cg, options: [:])
            do {
                try h.perform([r])
                guard let o = r.results?.first else { call.reject("je ne vois pas de sujet"); return }
                let ci = CIImage(cvPixelBuffer: try o.generateMaskedImage(ofInstances: o.allInstances, from: h, croppedToInstancesExtent: true))
                guard let s = CIContext().createCGImage(ci, from: ci.extent), let png = UIImage(cgImage: s).pngData() else { call.reject("détourer : rendu"); return }
                call.resolve(["base64": png.base64EncodedString(), "l": s.width, "h": s.height])
            } catch { call.reject("détourer : " + error.localizedDescription) }
        }
    }
}

// ---- ⌇ LES CAPTEURS : debut({ quoi: ["barometre", "ecouteurs", "proximite"] }) → l'événement « mesure » { quoi, … } ----
@objc(PloxiCapteurs)
public class PloxiCapteurs: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiCapteurs", jsName = "PloxiCapteurs"
    public let pluginMethods: [CAPPluginMethod] = methodes("disponibles", "debut", "fin", "concentration")
    private let baro = CMAltimeter(), tete = CMHeadphoneMotionManager()
    private var pres: NSObjectProtocol?
    @objc func disponibles(_ call: CAPPluginCall) {
        call.resolve(["capteurs": (CMAltimeter.isRelativeAltitudeAvailable() ? ["barometre"] : []) + (tete.isDeviceMotionAvailable ? ["ecouteurs"] : []) + ["proximite"]])
    }
    @objc func debut(_ call: CAPPluginCall) {
        let quoi = Set(call.getArray("quoi", String.self) ?? [])
        DispatchQueue.main.async {
            if quoi.contains("barometre"), CMAltimeter.isRelativeAltitudeAvailable() {
                self.baro.startRelativeAltitudeUpdates(to: .main) { [weak self] d, _ in
                    guard let d = d else { return }
                    self?.notifyListeners("mesure", data: ["quoi": "barometre", "hPa": d.pressure.doubleValue * 10, "monte": d.relativeAltitude.doubleValue])
                }
            }
            if quoi.contains("ecouteurs"), self.tete.isDeviceMotionAvailable {
                self.tete.startDeviceMotionUpdates(to: .main) { [weak self] m, _ in
                    guard let m = m else { return }
                    self?.notifyListeners("mesure", data: ["quoi": "ecouteurs", "roll": m.attitude.roll, "pitch": m.attitude.pitch, "yaw": m.attitude.yaw, "ax": m.userAcceleration.x, "ay": m.userAcceleration.y, "az": m.userAcceleration.z])
                }
            }
            if quoi.contains("proximite"), self.pres == nil {
                UIDevice.current.isProximityMonitoringEnabled = true
                self.pres = NotificationCenter.default.addObserver(forName: UIDevice.proximityStateDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
                    self?.notifyListeners("mesure", data: ["quoi": "proximite", "pres": UIDevice.current.proximityState])
                }
            }
            call.resolve()
        }
    }
    @objc func fin(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.baro.stopRelativeAltitudeUpdates(); self.tete.stopDeviceMotionUpdates()
            if let p = self.pres { NotificationCenter.default.removeObserver(p); self.pres = nil; UIDevice.current.isProximityMonitoringEnabled = false }
            call.resolve()
        }
    }
    /// un mode Concentration est-il allumé ? (jamais lequel : iOS ne le dit pas)
    @objc func concentration(_ call: CAPPluginCall) {
        INFocusStatusCenter.default.requestAuthorization { s in
            guard s == .authorized else { call.reject("l'état de Concentration est refusé"); return }
            call.resolve(["active": INFocusStatusCenter.default.focusStatus.isFocused ?? false])
        }
    }
}

// ---- 〰 NOMMER LES SONS : debut({ seuil }) → l'événement « son » { n, s } ; DICTER : dicter({ langue, mots }) → « texte » { texte, fini }, mot après mot ; rien n'est enregistré ----
@objc(PloxiEcoute)
public class PloxiEcoute: CAPPlugin, CAPBridgedPlugin, SNResultsObserving {
    public let identifier = "PloxiEcoute", jsName = "PloxiEcoute"
    public let pluginMethods: [CAPPluginMethod] = methodes("sons", "debut", "fin", "dicter")
    private let moteur = AVAudioEngine(), file = DispatchQueue(label: "ploxi0n.ecoute")
    private var analyse: SNAudioStreamAnalyzer?
    private var seuil = 0.5
    private var dictee: SFSpeechAudioBufferRecognitionRequest?
    private var tache: SFSpeechRecognitionTask?
    /// le micro, une fois pour les deux ; f reçoit chaque morceau
    private func brancher(_ format: AVAudioFormat, _ f: @escaping (AVAudioPCMBuffer, AVAudioTime) -> Void) throws {
        moteur.inputNode.installTap(onBus: 0, bufferSize: 8192, format: format, block: f)
        moteur.prepare(); try moteur.start()
    }
    private func micro() throws -> AVAudioFormat {
        try AVAudioSession.sharedInstance().setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .mixWithOthers])
        try AVAudioSession.sharedInstance().setActive(true)
        let f = moteur.inputNode.outputFormat(forBus: 0)
        if f.sampleRate <= 0 || f.channelCount == 0 { throw NSError(domain: "ploxi0n", code: 1, userInfo: [NSLocalizedDescriptionKey: "pas de micro"]) }
        return f
    }
    @objc func dicter(_ call: CAPPluginCall) {
        let langue = call.getString("langue") ?? Locale.current.identifier, mots = call.getArray("mots", String.self) ?? []
        SFSpeechRecognizer.requestAuthorization { s in
            guard s == .authorized else { call.reject("reconnaissance vocale refusée : Réglages iOS › ploxi0n"); return }
            AVAudioSession.sharedInstance().requestRecordPermission { ok in
                guard ok else { call.reject("micro refusé : Réglages iOS › ploxi0n › Micro"); return }
                DispatchQueue.main.async {
                    if self.moteur.isRunning { call.reject("le micro sert déjà"); return }
                    guard let r = SFSpeechRecognizer(locale: Locale(identifier: langue)), r.isAvailable else { call.reject("reconnaissance vocale indisponible pour " + langue); return }
                    let q = SFSpeechAudioBufferRecognitionRequest()
                    q.shouldReportPartialResults = true; q.contextualStrings = Array(mots.prefix(100))
                    if r.supportsOnDeviceRecognition { q.requiresOnDeviceRecognition = true }
                    do {
                        let f = try self.micro()
                        self.dictee = q
                        self.tache = r.recognitionTask(with: q) { [weak self] res, e in
                            let fini = res?.isFinal ?? false
                            if let t = res?.bestTranscription.formattedString { self?.notifyListeners("texte", data: ["texte": t, "fini": fini]) }
                            if e != nil || fini { DispatchQueue.main.async { if e != nil && !fini { self?.notifyListeners("texte", data: ["texte": "", "fini": true]) }; if self?.dictee != nil { self?.couper() } } }
                        }
                        try self.brancher(f) { b, _ in q.append(b) }
                        call.resolve(["surLeTelephone": q.requiresOnDeviceRecognition])
                    } catch { self.couper(); call.reject("dicter : " + error.localizedDescription) }
                }
            }
        }
    }
    @objc func sons(_ call: CAPPluginCall) {
        guard let r = try? SNClassifySoundRequest(classifierIdentifier: .version1) else { call.reject("écouter : le classeur d'iOS manque"); return }
        call.resolve(["sons": r.knownClassifications])
    }
    @objc func debut(_ call: CAPPluginCall) {
        seuil = min(0.95, max(0.1, call.getDouble("seuil") ?? 0.5))
        AVAudioSession.sharedInstance().requestRecordPermission { ok in
            guard ok else { call.reject("micro refusé : Réglages iOS › ploxi0n › Micro"); return }
            DispatchQueue.main.async {
                if self.moteur.isRunning { call.resolve(); return }
                do {
                    let format = try self.micro()
                    let a = SNAudioStreamAnalyzer(format: format), r = try SNClassifySoundRequest(classifierIdentifier: .version1)
                    r.overlapFactor = 0.5
                    try a.add(r, withObserver: self); self.analyse = a
                    try self.brancher(format) { [weak self] b, t in self?.file.async { self?.analyse?.analyze(b, atAudioFramePosition: t.sampleTime) } }
                    call.resolve()
                } catch { self.couper(); call.reject("écouter : " + error.localizedDescription) }
            }
        }
    }
    private func couper() {
        moteur.inputNode.removeTap(onBus: 0); moteur.stop(); dictee?.endAudio(); dictee = nil; tache = nil; file.sync { analyse?.removeAllRequests(); analyse = nil }
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers, .allowAirPlay])
    }
    @objc func fin(_ call: CAPPluginCall) { DispatchQueue.main.async { if self.moteur.isRunning { self.couper() }; call.resolve() } }
    public func request(_ request: SNRequest, didProduce result: SNResult) {
        guard let r = result as? SNClassificationResult else { return }
        for c in r.classifications.prefix(3) where c.confidence >= seuil { notifyListeners("son", data: ["n": c.identifier, "s": c.confidence]) }
    }
}

// ---- ▓ L'HAPTIQUE FINE : jouer({ motif: [{ t, d, force, nettete }] }), en secondes ; d = 0 : un coup ----
@objc(PloxiToucher)
public class PloxiToucher: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiToucher", jsName = "PloxiToucher"
    public let pluginMethods: [CAPPluginMethod] = methodes("disponible", "jouer", "arreter")
    private var moteur: CHHapticEngine?
    private var joueur: CHHapticPatternPlayer?
    @objc func disponible(_ call: CAPPluginCall) { call.resolve(["disponible": CHHapticEngine.capabilitiesForHardware().supportsHaptics]) }
    @objc func jouer(_ call: CAPPluginCall) {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { call.reject("pas d'haptique fine sur cet appareil"); return }
        let nombre: (JSObject, String, Double) -> Double = { o, k, d in (o[k] as? NSNumber)?.doubleValue ?? d }
        let coups = (call.getArray("motif") ?? []).compactMap { $0 as? JSObject }.prefix(256).map { o -> CHHapticEvent in
            let d = min(30, max(0, nombre(o, "d", 0)))
            return CHHapticEvent(eventType: d > 0 ? .hapticContinuous : .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: Float(min(1, max(0, nombre(o, "force", 0.6))))),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: Float(min(1, max(0, nombre(o, "nettete", 0.5))))),
            ], relativeTime: max(0, nombre(o, "t", 0)), duration: d)
        }
        guard !coups.isEmpty else { call.reject("jouer : un motif"); return }
        DispatchQueue.main.async {
            do {
                let m: CHHapticEngine
                if let deja = self.moteur { m = deja } else {
                    m = try CHHapticEngine(); m.isAutoShutdownEnabled = true
                    m.resetHandler = { [weak self] in self?.moteur = nil }
                    self.moteur = m
                }
                try m.start()
                let j = try m.makePlayer(with: CHHapticPattern(events: Array(coups), parameters: []))
                try j.start(atTime: CHHapticTimeImmediate); self.joueur = j; call.resolve()
            } catch { self.moteur = nil; call.reject("haptique : " + error.localizedDescription) }
        }
    }
    @objc func arreter(_ call: CAPPluginCall) { DispatchQueue.main.async { try? self.joueur?.stop(atTime: CHHapticTimeImmediate); self.joueur = nil; call.resolve() } }
}

// ---- ♪ LE MIDI : appareils() ; ecouter() → « note » { id, octets } ; envoyer({ id, octets }) ; bluetooth() ----
@objc(PloxiMidi)
public class PloxiMidi: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiMidi", jsName = "PloxiMidi"
    public let pluginMethods: [CAPPluginMethod] = methodes("appareils", "ecouter", "arreter", "envoyer", "bluetooth")
    private var client = MIDIClientRef(), entree = MIDIPortRef(), sortie = MIDIPortRef(), branches = Set<MIDIEndpointRef>()
    private func ouvrir() -> Bool {
        if client != 0 { return true }
        guard MIDIClientCreateWithBlock("ploxi0n" as CFString, &client, { [weak self] n in
            if n.pointee.messageID == .msgSetupChanged { DispatchQueue.main.async { self?.notifyListeners("appareils", data: [:]); if !(self?.branches.isEmpty ?? true) { self?.brancher() } } }
        }) == noErr else { return false }
        MIDIOutputPortCreate(client, "sortie" as CFString, &sortie)
        MIDIInputPortCreateWithBlock(client, "entree" as CFString, &entree) { [weak self] liste, source in
            let id = source.map { Int(bitPattern: $0) } ?? 0
            for p in liste.unsafeSequence() {
                let n = min(256, Int(p.pointee.length))
                let octets = withUnsafeBytes(of: p.pointee.data) { Array($0.prefix(n)) }.map { Int($0) }
                if octets.first == 0xFE || octets.first == 0xF8 { continue }   // l'horloge et « je suis là » : trop bavards
                self?.notifyListeners("note", data: ["id": id, "octets": octets])
            }
        }
        return true
    }
    private func decrire(_ e: MIDIEndpointRef) -> [String: Any] {
        var nom: Unmanaged<CFString>?, id: Int32 = 0
        MIDIObjectGetStringProperty(e, kMIDIPropertyDisplayName, &nom); MIDIObjectGetIntegerProperty(e, kMIDIPropertyUniqueID, &id)
        return ["id": Int(id), "nom": (nom?.takeRetainedValue() as String?) ?? "MIDI"]
    }
    @objc func appareils(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.ouvrir() else { call.reject("MIDI indisponible"); return }
            call.resolve(["entrees": (0..<MIDIGetNumberOfSources()).map { self.decrire(MIDIGetSource($0)) }, "sorties": (0..<MIDIGetNumberOfDestinations()).map { self.decrire(MIDIGetDestination($0)) }])
        }
    }
    private func brancher() {
        for i in 0..<MIDIGetNumberOfSources() {
            let s = MIDIGetSource(i); if s == 0 || branches.contains(s) { continue }
            var id: Int32 = 0; MIDIObjectGetIntegerProperty(s, kMIDIPropertyUniqueID, &id)
            if MIDIPortConnectSource(entree, s, UnsafeMutableRawPointer(bitPattern: Int(id))) == noErr { branches.insert(s) }
        }
    }
    @objc func ecouter(_ call: CAPPluginCall) { DispatchQueue.main.async { guard self.ouvrir() else { call.reject("MIDI indisponible"); return }; self.brancher(); call.resolve(["entrees": self.branches.count]) } }
    @objc func arreter(_ call: CAPPluginCall) { DispatchQueue.main.async { for s in self.branches { MIDIPortDisconnectSource(self.entree, s) }; self.branches = []; call.resolve() } }
    @objc func envoyer(_ call: CAPPluginCall) {
        let octets = (call.getArray("octets") ?? []).compactMap { ($0 as? NSNumber).map { UInt8(truncatingIfNeeded: $0.intValue) } }, voulu = call.getInt("id")
        guard !octets.isEmpty, octets.count <= 200 else { call.reject("envoyer : 1 à 200 octets"); return }
        DispatchQueue.main.async {
            guard self.ouvrir() else { call.reject("MIDI indisponible"); return }
            var liste = MIDIPacketList(), n = 0
            let p = MIDIPacketListInit(&liste); _ = MIDIPacketListAdd(&liste, MemoryLayout<MIDIPacketList>.size, p, 0, octets.count, octets)
            for i in 0..<MIDIGetNumberOfDestinations() {
                let d = MIDIGetDestination(i); var id: Int32 = 0; MIDIObjectGetIntegerProperty(d, kMIDIPropertyUniqueID, &id)
                if voulu == nil || voulu == Int(id), MIDISend(self.sortie, d, &liste) == noErr { n += 1 }
            }
            call.resolve(["envoye": n])
        }
    }
    /// la fenêtre d'iOS pour relier un clavier Bluetooth
    @objc func bluetooth(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let vc = CABTMIDICentralViewController(), nav = UINavigationController(rootViewController: vc)
            vc.navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { _ in nav.dismiss(animated: true) })
            self.bridge?.viewController?.present(nav, animated: true); call.resolve()
        }
    }
}

// ---- ⟷ LA DISTANCE AU CENTIMÈTRE (UWB) : jeton({ qui }) → { jeton } à donner à l'autre par Proche ; suivre({ qui, jeton }) → « distance » ----
@objc(PloxiDistance)
public class PloxiDistance: CAPPlugin, CAPBridgedPlugin, NISessionDelegate {
    public let identifier = "PloxiDistance", jsName = "PloxiDistance"
    public let pluginMethods: [CAPPluginMethod] = methodes("disponible", "jeton", "suivre", "fin")
    private var sessions: [String: NISession] = [:]
    private var possible: Bool { if #available(iOS 16.0, *) { return NISession.deviceCapabilities.supportsPreciseDistanceMeasurement }; return NISession.isSupported }
    @objc func disponible(_ call: CAPPluginCall) { call.resolve(["disponible": possible]) }
    @objc func jeton(_ call: CAPPluginCall) {
        let qui = call.getString("qui") ?? ""
        DispatchQueue.main.async {
            guard self.possible else { call.reject("pas de puce UWB sur cet iPhone"); return }
            let s = self.sessions[qui] ?? NISession(); s.delegate = self; self.sessions[qui] = s
            guard let j = s.discoveryToken, let d = try? NSKeyedArchiver.archivedData(withRootObject: j, requiringSecureCoding: true) else { call.reject("distance : pas de jeton"); return }
            call.resolve(["jeton": d.base64EncodedString()])
        }
    }
    @objc func suivre(_ call: CAPPluginCall) {
        let qui = call.getString("qui") ?? ""
        DispatchQueue.main.async {
            guard let s = self.sessions[qui], let d = Data(base64Encoded: call.getString("jeton") ?? ""), let j = try? NSKeyedUnarchiver.unarchivedObject(ofClass: NIDiscoveryToken.self, from: d) else { call.reject("suivre : son jeton"); return }
            s.run(NINearbyPeerConfiguration(peerToken: j)); call.resolve()
        }
    }
    @objc func fin(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let q = call.getString("qui") { self.sessions.removeValue(forKey: q)?.invalidate() } else { for s in self.sessions.values { s.invalidate() }; self.sessions = [:] }
            call.resolve()
        }
    }
    private func nom(_ s: NISession) -> String? { sessions.first { $0.value === s }?.key }
    public func session(_ session: NISession, didUpdate nearbyObjects: [NINearbyObject]) {
        guard let qui = nom(session), let o = nearbyObjects.first else { return }
        var d: [String: Any] = ["qui": qui]
        if let m = o.distance { d["metres"] = Double(m) }
        if let v = o.direction { d["x"] = Double(v.x); d["y"] = Double(v.y); d["z"] = Double(v.z) }
        if #available(iOS 16.0, *), let a = o.horizontalAngle { d["angle"] = Double(a) * 180 / Double.pi }
        notifyListeners("distance", data: d)
    }
    public func session(_ session: NISession, didRemove nearbyObjects: [NINearbyObject], reason: NINearbyObject.RemovalReason) { if let q = nom(session) { notifyListeners("perdu", data: ["qui": q]) } }
    public func session(_ session: NISession, didInvalidateWith error: Error) { if let q = nom(session) { sessions[q] = nil; notifyListeners("perdu", data: ["qui": q, "raison": error.localizedDescription]) } }
}

// ---- 🔔 LA SONNETTE (2.2.0, docs/SONNETTE.md) : ton boxion réveille ce téléphone par Apple (un push « voip »), et iOS sonne comme pour un vrai appel (CallKit). iOS EXIGE qu'un push
// d'appel montre un appel, tout de suite, même app fermée : le centre vit donc dès le lancement (AppDelegate), sans attendre la page. Rien ne s'inscrit tant que la personne n'a pas
// dit « être joignable » (activer). La clé du boxion est au trousseau de ce téléphone seulement.
final class SonnetteCentre: NSObject, PKPushRegistryDelegate, CXProviderDelegate {
    static let commun = SonnetteCentre()
    private struct Appel { let de: String, nom: String, video: Bool; var repondu = false, sortant = false }
    private var registre: PKPushRegistry?, appels: [UUID: Appel] = [:], finis: [UUID] = [], attente: [(String, [String: Any])] = []
    private let commande = CXCallController()
    private lazy var reseau = URLSession(configuration: .ephemeral, delegate: SansRedirection(), delegateQueue: nil)   // la clé du boxion ne suit jamais une redirection
    weak var plugin: PloxiSonnette? { didSet { let l = attente; attente = []; for (e, d) in l { plugin?.notifyListeners(e, data: d, retainUntilConsumed: true) } } }
    private lazy var fournisseur: CXProvider = {
        let c = CXProviderConfiguration(); c.supportsVideo = true; c.maximumCallsPerCallGroup = 1; c.maximumCallGroups = 1; c.supportedHandleTypes = [.generic]; c.includesCallsInRecents = false   // l'app Téléphone n'en garde pas la liste
        let f = CXProvider(configuration: c); f.setDelegate(self, queue: .main); return f
    }()
    /// active = le trousseau a un boxion. JAMAIS les préférences : l'app est en protection « complète », elles sont illisibles téléphone verrouillé, et un push d'appel sans écran d'appel tue l'app
    static var active: Bool { Coffret.lire() != nil }
    /// au lancement de l'app (même réveillée en arrière-plan) et quand on l'active
    func demarrer() {
        guard SonnetteCentre.active, registre == nil else { return }
        _ = fournisseur; let r = PKPushRegistry(queue: .main); r.delegate = self; r.desiredPushTypes = [.voIP]; registre = r
    }
    func arreter() { registre?.desiredPushTypes = []; registre = nil; Coffret.garder(nil) }
    var jeton: String { registre?.pushToken(for: .voIP).map { $0.map { String(format: "%02x", $0) }.joined() } ?? "" }
    private func dire(_ e: String, _ d: [String: Any]) { if let p = plugin { p.notifyListeners(e, data: d, retainUntilConsumed: true) } else { attente = (attente + [(e, d)]).suffix(20).map { $0 } } }

    func pushRegistry(_ registry: PKPushRegistry, didUpdate pushCredentials: PKPushCredentials, for type: PKPushType) { dire("jeton", ["voip": pushCredentials.token.map { String(format: "%02x", $0) }.joined()]) }
    func pushRegistry(_ registry: PKPushRegistry, didInvalidatePushTokenFor type: PKPushType) { dire("jeton", ["voip": ""]) }
    func pushRegistry(_ registry: PKPushRegistry, didReceiveIncomingPushWith payload: PKPushPayload, for type: PKPushType, completion: @escaping () -> Void) {
        let d = payload.dictionaryPayload, id = UUID(uuidString: d["appel"] as? String ?? "")
        sonner(id ?? UUID(), de: d["de"] as? String ?? "", nom: d["nom"] as? String ?? "ploxi0n", video: d["video"] as? Bool ?? false) { completion() }
        if let i = id { veiller(i, depuis: d["n"] as? Int ?? 0, tours: 2) } else { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.appels.keys.forEach { self.fini($0, .failed) } } }
    }
    /// la vidéo est toujours annoncée : iOS demande alors de déverrouiller et ouvre l'app en répondant (le micro de la page ne s'ouvre qu'à l'écran)
    func sonner(_ id: UUID, de: String, nom: String, video: Bool, _ fait: @escaping () -> Void = {}) {
        let connu = appels[id] != nil, fini = finis.contains(id)   // un push en double, ou en retard : iOS veut quand même qu'on lui déclare un appel
        if !connu && !fini { appels[id] = Appel(de: de, nom: nom, video: video) }
        let m = CXCallUpdate(); m.remoteHandle = CXHandle(type: .generic, value: nom); m.localizedCallerName = nom; m.hasVideo = true; m.supportsHolding = false; m.supportsGrouping = false; m.supportsDTMF = false
        fournisseur.reportNewIncomingCall(with: id, update: m) { e in
            if fini { self.fournisseur.reportCall(with: id, endedAt: Date(), reason: .remoteEnded) } else if e != nil && !connu { self.appels[id] = nil }
            fait()
        }
        if connu || fini { return }   // refusé par iOS : « ne pas déranger », ou un contact bloqué
        DispatchQueue.main.asyncAfter(deadline: .now() + 45) { if let a = self.appels[id], !a.repondu, !a.sortant { self.fini(id, .unanswered) } }
    }
    func depart(_ id: UUID, nom: String, video: Bool) {
        appels[id] = Appel(de: "", nom: nom, video: video, repondu: true, sortant: true)
        let a = CXStartCallAction(call: id, handle: CXHandle(type: .generic, value: nom)); a.isVideo = video; commande.request(CXTransaction(action: a)) { _ in }
    }
    func relie(_ id: UUID) { if appels[id]?.sortant == true { fournisseur.reportOutgoingCall(with: id, connectedAt: Date()) } }
    private func retenir(_ id: UUID) { finis = Array((finis + [id]).suffix(50)) }
    func fini(_ id: UUID, _ raison: CXCallEndedReason = .remoteEnded) { retenir(id); if appels.removeValue(forKey: id) != nil { fournisseur.reportCall(with: id, endedAt: Date(), reason: raison) } }
    /// est-ce bien LUI ? En https, le certificat le dit. En http, 192.168.1.20 existe dans toutes les maisons : la preuve de docs/BOXION-V1.md d'abord, sans la clé
    private func estLui(_ c: Coffret.Lien, _ suite: @escaping () -> Void) {
        if c.url.hasPrefix("https://") { suite(); return }
        func sha(_ s: String) -> String { SHA256.hash(data: Data(s.utf8)).map { String(format: "%02x", $0) }.joined() }
        let e = sha(c.cle), q = String(sha("ploxi-qui|" + e).prefix(12)), d = (0..<16).map { _ in String(format: "%02x", Int.random(in: 0...255)) }.joined(), hote = String(c.url.dropFirst(7))
        guard let u = URL(string: c.url + "/healthz?qui=" + q + "&defi=" + d) else { return }
        reseau.dataTask(with: URLRequest(url: u, timeoutInterval: 6)) { b, _, _ in
            let o = b.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
            if o?["preuve"] as? String == sha(sha("ploxi-chemin|" + e + "|" + d + "|" + hote)) { suite() }
        }.resume()
    }
    /// l'autre a pu raccrocher avant qu'on réponde, app fermée : une question au boxion, sans attendre la page
    private func veiller(_ id: UUID, depuis n: Int, tours: Int) {
        guard tours > 0, let c = Coffret.lire(), var u = URLComponents(string: c.url + "/px/boxion/sonnette/ecoute") else { return }
        u.queryItems = [URLQueryItem(name: "id", value: c.id), URLQueryItem(name: "de", value: String(n)), URLQueryItem(name: "attente", value: "20")]
        guard let url = u.url else { return }
        var q = URLRequest(url: url, timeoutInterval: 28); q.setValue("Bearer " + c.cle, forHTTPHeaderField: "Authorization"); q.setValue("1", forHTTPHeaderField: "X-Ploxi0n")
        estLui(c) { self.reseau.dataTask(with: q) { d, _, _ in
            let o = d.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any], l = o?["l"] as? [[String: Any]] ?? []
            DispatchQueue.main.async {
                guard let a = self.appels[id], !a.repondu else { return }
                if l.contains(where: { $0["type"] as? String == "fin" && ($0["appel"] as? String)?.lowercased() == id.uuidString.lowercased() }) { self.fini(id) } else { self.veiller(id, depuis: o?["n"] as? Int ?? n, tours: tours - 1) }
            }
        }.resume() }
    }
    private func refuser(_ id: UUID, _ a: Appel) {   // la page dort peut-être : c'est le téléphone qui le dit à l'autre
        guard let c = Coffret.lire(), let url = URL(string: c.url + "/px/boxion/sonnette/envoyer") else { return }
        var q = URLRequest(url: url, timeoutInterval: 10); q.httpMethod = "POST"; q.setValue("Bearer " + c.cle, forHTTPHeaderField: "Authorization"); q.setValue("application/json", forHTTPHeaderField: "Content-Type"); q.setValue("1", forHTTPHeaderField: "X-Ploxi0n")
        q.httpBody = try? JSONSerialization.data(withJSONObject: ["a": a.de, "de": c.id, "type": "fin", "appel": id.uuidString.lowercased(), "raison": "refusé"])
        let r = q; estLui(c) { self.reseau.dataTask(with: r).resume() }
    }
    func providerDidReset(_ provider: CXProvider) { for id in appels.keys { dire("raccroche", ["appel": id.uuidString.lowercased()]) }; appels = [:] }
    func provider(_ provider: CXProvider, perform action: CXStartCallAction) { action.fulfill(); provider.reportOutgoingCall(with: action.callUUID, startedConnectingAt: Date()) }
    func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
        guard var a = appels[action.callUUID] else { action.fail(); return }
        a.repondu = true; appels[action.callUUID] = a
        try? AVAudioSession.sharedInstance().setCategory(.playAndRecord, mode: .voiceChat, options: [.allowBluetooth, .defaultToSpeaker])
        dire("repondu", ["appel": action.callUUID.uuidString.lowercased(), "de": a.de, "nom": a.nom, "video": a.video]); action.fulfill()
    }
    func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
        retenir(action.callUUID)
        if let a = appels.removeValue(forKey: action.callUUID) { if !a.repondu { refuser(action.callUUID, a) }; dire("raccroche", ["appel": action.callUUID.uuidString.lowercased()]) }
        action.fulfill()
    }
    func provider(_ provider: CXProvider, perform action: CXSetMutedCallAction) { dire("muet", ["appel": action.callUUID.uuidString.lowercased(), "muet": action.isMuted]); action.fulfill() }
}
private final class SansRedirection: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) { completionHandler(nil) }
}
/// l'adresse et la clé du boxion qui sonne, au trousseau : lisibles téléphone verrouillé (après le premier déverrouillage), jamais sauvegardées ailleurs
enum Coffret {
    struct Lien: Codable { let url: String, cle: String, id: String }
    private static let base: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "ploxi0n.sonnette", kSecAttrAccount as String: "boxion"]
    static func garder(_ l: Lien?) {
        SecItemDelete(base as CFDictionary)
        guard let l = l, let d = try? JSONEncoder().encode(l) else { return }
        var q = base; q[kSecValueData as String] = d; q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly; SecItemAdd(q as CFDictionary, nil)
    }
    static func lire() -> Lien? {
        var q = base; q[kSecReturnData as String] = true; var r: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess, let d = r as? Data else { return nil }
        return try? JSONDecoder().decode(Lien.self, from: d)
    }
}
@objc(PloxiSonnette)
public class PloxiSonnette: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiSonnette", jsName = "PloxiSonnette"
    public let pluginMethods: [CAPPluginMethod] = methodes("etat", "activer", "arreter", "sonner", "depart", "relie", "fin")
    override public func load() { DispatchQueue.main.async { SonnetteCentre.commun.plugin = self } }
    private func appel(_ call: CAPPluginCall) -> UUID? { let u = UUID(uuidString: call.getString("appel") ?? ""); if u == nil { call.reject("sonnette : quel appel ?") }; return u }
    @objc func etat(_ call: CAPPluginCall) { DispatchQueue.main.async { call.resolve(["active": SonnetteCentre.active, "voip": SonnetteCentre.commun.jeton]) } }
    @objc func activer(_ call: CAPPluginCall) {
        guard let url = call.getString("url"), url.hasPrefix("http"), let cle = call.getString("cle"), !cle.isEmpty, let id = call.getString("id"), !id.isEmpty else { call.reject("sonnette : l'adresse, la clé et l'id"); return }
        DispatchQueue.main.async { Coffret.garder(.init(url: url, cle: cle, id: id)); SonnetteCentre.commun.demarrer(); call.resolve(["voip": SonnetteCentre.commun.jeton]) }
    }
    @objc func arreter(_ call: CAPPluginCall) { DispatchQueue.main.async { SonnetteCentre.commun.arreter(); call.resolve() } }
    @objc func sonner(_ call: CAPPluginCall) { guard let id = appel(call) else { return }; DispatchQueue.main.async { SonnetteCentre.commun.sonner(id, de: call.getString("de") ?? "", nom: call.getString("nom") ?? "ploxi0n", video: call.getBool("video") ?? false) { call.resolve() } } }
    @objc func depart(_ call: CAPPluginCall) { guard let id = appel(call) else { return }; DispatchQueue.main.async { SonnetteCentre.commun.depart(id, nom: call.getString("nom") ?? "ploxi0n", video: call.getBool("video") ?? false); call.resolve() } }
    @objc func relie(_ call: CAPPluginCall) { guard let id = appel(call) else { return }; DispatchQueue.main.async { SonnetteCentre.commun.relie(id); call.resolve() } }
    @objc func fin(_ call: CAPPluginCall) { guard let id = appel(call) else { return }; DispatchQueue.main.async { SonnetteCentre.commun.fini(id); call.resolve() } }
}

// ---- ⌚ LA MONTRE (2.2.0) : ios/App/PloxionMontre. Ce qu'elle envoie est gardé ici jusqu'à ce que la page l'ait vraiment rangé : lire() → { file: [{ id, tsoin, genre, le }] }, puis
// vu({ ids }). poser({ donnees }) : ce que la montre montre (elle garde le dernier). « arrive » : quelque chose attend.
@objc(PloxiMontre)
public class PloxiMontre: CAPPlugin, CAPBridgedPlugin, WCSessionDelegate {
    public let identifier = "PloxiMontre", jsName = "PloxiMontre"
    public let pluginMethods: [CAPPluginMethod] = methodes("etat", "poser", "lire", "vu")
    // un fichier par tsoin, lisible après le premier déverrouillage : la montre livre souvent téléphone verrouillé, et une liste illisible à ce moment-là se serait réécrite vide
    private let dossier: URL = { let d = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("montre", isDirectory: true); try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]); return d }()
    private func fichier(_ id: String) -> URL { dossier.appendingPathComponent(id.filter { $0.isLetter || $0.isNumber || $0 == "-" }.prefix(64) + ".json") }
    override public func load() { if WCSession.isSupported() { WCSession.default.delegate = self; WCSession.default.activate() } }
    @objc func etat(_ call: CAPPluginCall) { let s = WCSession.default; call.resolve(["la": WCSession.isSupported() && s.activationState == .activated && s.isPaired, "app": WCSession.isSupported() && s.activationState == .activated && s.isWatchAppInstalled]) }
    @objc func poser(_ call: CAPPluginCall) {
        guard WCSession.isSupported(), WCSession.default.activationState == .activated, WCSession.default.isWatchAppInstalled, let d = call.getString("donnees")?.data(using: .utf8), d.count < 60_000, let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { call.resolve(["pose": false]); return }
        do { try WCSession.default.updateApplicationContext(o); call.resolve(["pose": true]) } catch { call.reject("la montre : " + error.localizedDescription) }
    }
    @objc func lire(_ call: CAPPluginCall) {
        let l = ((try? FileManager.default.contentsOfDirectory(at: dossier, includingPropertiesForKeys: nil)) ?? []).compactMap { (try? Data(contentsOf: $0)).flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any] }
        call.resolve(["file": l.sorted { ($0["le"] as? Double ?? 0) < ($1["le"] as? Double ?? 0) }])
    }
    @objc func vu(_ call: CAPPluginCall) { for id in call.getArray("ids", String.self) ?? [] { try? FileManager.default.removeItem(at: fichier(id)) }; call.resolve() }
    public func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
        guard let id = userInfo["id"] as? String, let t = userInfo["tsoin"] as? String else { return }
        let o: [String: Any] = ["id": id, "tsoin": t, "genre": userInfo["genre"] as? String ?? "fait", "le": userInfo["le"] as? Double ?? Date().timeIntervalSince1970 * 1000]
        if let d = try? JSONSerialization.data(withJSONObject: o) { try? d.write(to: fichier(id), options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]) }
        notifyListeners("arrive", data: [:], retainUntilConsumed: true)
    }
    public func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) { notifyListeners("arrive", data: [:], retainUntilConsumed: true) }
    public func sessionDidBecomeInactive(_ session: WCSession) {}
    public func sessionDidDeactivate(_ session: WCSession) { session.activate() }   // une autre montre
}

// ---- ◈ ENSEMBLE (2.2.0) : SharePlay. Le même tuyau que Proche, mais pour des amis loin : un appel FaceTime, et les paquets passent (chiffrés par Apple, de bout en bout).
// commencer({ titre }) : en appel, il propose l'activité ; sinon, la feuille d'Apple pour appeler quelqu'un. « pair », « message », comme PloxiProche ; « etat » { actif, monde }.
#if PLOXI0N_ENSEMBLE
struct EnsembleXerboxion: GroupActivity {
    static let activityIdentifier = "ch.j0bot.ploxi0n.ensemble"
    let titre: String
    var metadata: GroupActivityMetadata { var m = GroupActivityMetadata(); m.title = titre; m.subtitle = "ploxi0n"; m.type = .generic; return m }
}
struct PaquetEnsemble: Codable { let d: String }
@objc(PloxiEnsemble)
public class PloxiEnsemble: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiEnsemble", jsName = "PloxiEnsemble"
    public let pluginMethods: [CAPPluginMethod] = methodes("etat", "commencer", "envoyer", "quitter")
    private var session: GroupSession<EnsembleXerboxion>?, messager: GroupSessionMessenger?, abos: Set<AnyCancellable> = [], taches: [Task<Void, Never>] = [], la: [String: Participant] = [:]
    private let observateur = GroupStateObserver()
    override public func load() {
        Task { @MainActor [weak self] in for await s in EnsembleXerboxion.sessions() { self?.entrer(s) } }   // un ami lance l'activité : Apple a déjà demandé « rejoindre ? »
    }
    private func nom(_ p: Participant) -> String { "s:" + p.id.uuidString.lowercased() }
    @MainActor private func dire() { notifyListeners("etat", data: ["actif": session != nil, "monde": la.count, "titre": session?.activity.titre ?? ""], retainUntilConsumed: true) }
    @MainActor private func entrer(_ s: GroupSession<EnsembleXerboxion>) {
        sortir(); session = s
        let m = GroupSessionMessenger(session: s); messager = m
        s.$activeParticipants.sink { [weak self] l in Task { @MainActor in self?.monde(l, moi: s.localParticipant) } }.store(in: &abos)
        s.$state.sink { [weak self] e in if case .invalidated = e { Task { @MainActor in if self?.session?.id == s.id { self?.sortir(); self?.dire() } } } }.store(in: &abos)
        taches.append(Task { @MainActor [weak self] in for await (p, c) in m.messages(of: PaquetEnsemble.self) { if let ici = self { ici.notifyListeners("message", data: ["de": ici.nom(c.source), "donnees": p.d]) } } })
        s.join(); dire()
    }
    @MainActor private func monde(_ l: Set<Participant>, moi: Participant) {
        var n: [String: Participant] = [:]
        for p in l where p != moi { n[nom(p)] = p }
        for k in la.keys where n[k] == nil { notifyListeners("pair", data: ["id": k, "etat": "perdu"]) }
        for k in n.keys where la[k] == nil { notifyListeners("pair", data: ["id": k, "etat": "connecte"]) }
        la = n; dire()
    }
    @MainActor private func sortir() {
        for t in taches { t.cancel() }
        taches = []; abos = []; messager = nil
        for k in la.keys { notifyListeners("pair", data: ["id": k, "etat": "perdu"]) }
        la = [:]; session?.leave(); session = nil
    }
    @objc func etat(_ call: CAPPluginCall) { Task { @MainActor in call.resolve(["actif": session != nil, "monde": la.count, "enAppel": observateur.isEligibleForGroupSession]) } }
    @objc func commencer(_ call: CAPPluginCall) {
        let a = EnsembleXerboxion(titre: call.getString("titre") ?? "ploxi0n, ensemble")
        Task { @MainActor in
            if session != nil { call.resolve(["commence": true]); return }
            do {
                if observateur.isEligibleForGroupSession {
                    switch await a.prepareForActivation() {
                    case .activationPreferred: call.resolve(["commence": try await a.activate()])
                    case .activationDisabled: call.reject("SharePlay est coupé pour cet appel (dans FaceTime, touche SharePlay)")
                    default: call.resolve(["commence": false, "annule": true])
                    }
                } else if #available(iOS 15.4, *) {
                    self.bridge?.viewController?.present(try GroupActivitySharingController(a), animated: true); call.resolve(["commence": false, "invite": true])
                } else { call.reject("appelle quelqu'un en FaceTime d'abord") }
            } catch { call.reject("SharePlay : " + error.localizedDescription) }
        }
    }
    @objc func envoyer(_ call: CAPPluginCall) {
        guard let d = call.getString("donnees"), d.utf8.count < 60_000 else { call.reject("ensemble : un paquet, plus petit"); return }
        let a = call.getArray("a", String.self)
        Task { @MainActor in
            guard let m = messager else { call.resolve(["envoyes": 0]); return }
            let vers = a.map { l in Set(l.compactMap { la[$0] }) }
            if let v = vers, v.isEmpty { call.resolve(["envoyes": 0]); return }
            do { try await m.send(PaquetEnsemble(d: d), to: vers.map { .only($0) } ?? .all); call.resolve(["envoyes": vers?.count ?? la.count]) } catch { call.reject("ensemble : " + error.localizedDescription) }
        }
    }
    @objc func quitter(_ call: CAPPluginCall) { Task { @MainActor in sortir(); dire(); call.resolve() } }
}
#endif

// ---- ◉ UN MOMENT (2.2.0) : les suggestions du Journal d'Apple. choisir() → { titre, debut, fin, lieux, chansons, photos, episodes, question, seance } ou { annule }. Apple n'ouvre sa
// liste que sur un vrai toucher de SON bouton : une petite feuille le porte. L'app ne voit que le moment choisi, jamais la liste.
#if PLOXI0N_JOURNAL && canImport(JournalingSuggestions)
@available(iOS 17.2, *)
struct FeuilleMoment: View {
    let rendre: (JournalingSuggestion?) async -> Void
    var body: some View {
        VStack(spacing: 20) {
            Text("un moment").font(.title2.bold())
            Text("L'iPhone te propose les tiens : un lieu, une musique, des photos. ploxi0n ne voit que celui que tu choisis.").multilineTextAlignment(.center).foregroundStyle(.secondary)
            JournalingSuggestionsPicker { Text("choisir un moment").font(.headline).padding() } onCompletion: { s in await rendre(s) }
            Button("annuler") { Task { await rendre(nil) } }
        }.padding(28)
    }
}
@available(iOS 17.2, *)
@objc(PloxiJournal)
public class PloxiJournal: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiJournal", jsName = "PloxiJournal"
    public let pluginMethods: [CAPPluginMethod] = methodes("choisir")
    private func copie(_ u: URL) -> String? { let v = nouveauFichier("moments", u.pathExtension.isEmpty ? "jpg" : u.pathExtension); return (try? FileManager.default.copyItem(at: u, to: v)) == nil ? nil : v.path }
    private func lieu(_ l: JournalingSuggestion.Location) -> [String: Any] {
        var o: [String: Any] = ["nom": l.place ?? "", "ville": l.city ?? ""]
        if let c = l.location { o["lat"] = c.coordinate.latitude; o["lng"] = c.coordinate.longitude }
        if let d = ms(l.date) { o["quand"] = d }
        return o
    }
    private func lire(_ s: JournalingSuggestion) async -> [String: Any] {
        var o: [String: Any] = ["titre": s.title]
        if let d = s.date { o["debut"] = d.start.timeIntervalSince1970 * 1000; o["fin"] = d.end.timeIntervalSince1970 * 1000 }
        let seuls = await s.content(forType: JournalingSuggestion.Location.self), groupes = await s.content(forType: JournalingSuggestion.LocationGroup.self)
        o["lieux"] = (seuls + groupes.flatMap { $0.locations }).prefix(20).map { lieu($0) }
        let photos = await s.content(forType: JournalingSuggestion.Photo.self), vivantes = await s.content(forType: JournalingSuggestion.LivePhoto.self)
        o["photos"] = (photos.map { $0.photo } + vivantes.map { $0.image }).prefix(6).compactMap { copie($0) }
        o["chansons"] = (await s.content(forType: JournalingSuggestion.Song.self)).prefix(12).map { ["titre": $0.song ?? "", "artiste": $0.artist ?? "", "album": $0.album ?? ""] }
        o["episodes"] = (await s.content(forType: JournalingSuggestion.Podcast.self)).prefix(6).map { ["titre": $0.episode ?? "", "emission": $0.show ?? ""] }
        o["avec"] = (await s.content(forType: JournalingSuggestion.Contact.self)).prefix(12).map { $0.name }
        o["seance"] = (await s.content(forType: JournalingSuggestion.Workout.self)).compactMap { $0.details?.localizedName }.first ?? ""
        if #available(iOS 18.0, *) { o["question"] = (await s.content(forType: JournalingSuggestion.Reflection.self)).first?.prompt ?? "" }
        return o
    }
    @objc func choisir(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let hote = self.bridge?.viewController else { call.reject("le Journal : pas d'écran"); return }
            var fait = false
            let feuille = UIHostingController(rootView: FeuilleMoment { s in
                if fait { return }
                fait = true
                let o: [String: Any]
                if let s = s { o = await self.lire(s) } else { o = ["annule": true] }
                await MainActor.run { hote.dismiss(animated: true) { call.resolve(o) } }
            })
            feuille.isModalInPresentation = true   // pas de glissé pour fermer : « annuler » répond, la page n'attend jamais pour rien
            feuille.sheetPresentationController?.detents = [.medium()]
            hote.present(feuille, animated: true)
        }
    }
}
#endif

// ---- ✎ LE CRAYON : ouvrir({ dessin? }) → { image (PNG base64), dessin (à redonner pour continuer) } ----
private final class PageDessin: UIViewController {
    let toile = PKCanvasView(), outils = PKToolPicker()
    var rendre: ((PKDrawing?) -> Void)?
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        toile.frame = view.bounds; toile.autoresizingMask = [.flexibleWidth, .flexibleHeight]; toile.drawingPolicy = .anyInput; toile.backgroundColor = .clear
        view.addSubview(toile)
        navigationItem.leftBarButtonItem = UIBarButtonItem(systemItem: .cancel, primaryAction: UIAction { [weak self] _ in self?.finir(false) })
        navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { [weak self] _ in self?.finir(true) })
    }
    override func viewDidAppear(_ animated: Bool) { super.viewDidAppear(animated); outils.setVisible(true, forFirstResponder: toile); outils.addObserver(toile); toile.becomeFirstResponder() }
    private func finir(_ garder: Bool) { let r = rendre, d = garder ? toile.drawing : nil; rendre = nil; dismiss(animated: true) { r?(d) } }
}
@objc(PloxiDessin)
public class PloxiDessin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiDessin", jsName = "PloxiDessin"
    public let pluginMethods: [CAPPluginMethod] = methodes("ouvrir")
    @objc func ouvrir(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let p = PageDessin(), nav = UINavigationController(rootViewController: p); nav.modalPresentationStyle = .fullScreen
            if let b = call.getString("dessin"), let d = Data(base64Encoded: b), let dessin = try? PKDrawing(data: d) { p.toile.drawing = dessin }
            p.rendre = { dessin in
                guard let d = dessin, !d.bounds.isEmpty else { call.resolve(["annule": true]); return }
                let cadre = d.bounds.insetBy(dx: -12, dy: -12)
                var png: Data?
                UITraitCollection(userInterfaceStyle: .light).performAsCurrent { png = d.image(from: cadre, scale: 2).pngData() }
                call.resolve(["image": png?.base64EncodedString() ?? "", "dessin": d.dataRepresentation().base64EncodedString(), "l": Double(cadre.width), "h": Double(cadre.height)])
            }
            self.bridge?.viewController?.present(nav, animated: true)
        }
    }
}

// ---- ⌕ LA RECHERCHE DE L'IPHONE (Spotlight) : indexer({ choses: [{ id, titre, texte, mots }] }) ; toucher un résultat ouvre ploxi0n://px/<id> ----
@objc(PloxiSpotlight)
public class PloxiSpotlight: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiSpotlight", jsName = "PloxiSpotlight"
    public let pluginMethods: [CAPPluginMethod] = methodes("indexer", "vider")
    private static let domaine = "ploxi0n"
    @objc func indexer(_ call: CAPPluginCall) {
        let l = (call.getArray("choses") ?? []).compactMap { $0 as? JSObject }.prefix(2000).compactMap { o -> CSSearchableItem? in
            guard let id = o["id"] as? String, let titre = o["titre"] as? String, !id.isEmpty else { return nil }
            let a = CSSearchableItemAttributeSet(contentType: .content)
            a.title = titre; a.contentDescription = o["texte"] as? String; a.keywords = o["mots"] as? [String]
            return CSSearchableItem(uniqueIdentifier: id, domainIdentifier: PloxiSpotlight.domaine, attributeSet: a)
        }
        let index = CSSearchableIndex.default()
        index.deleteSearchableItems(withDomainIdentifiers: [PloxiSpotlight.domaine]) { _ in
            index.indexSearchableItems(Array(l)) { e in if let e = e { call.reject("Spotlight : " + e.localizedDescription) } else { call.resolve(["n": l.count]) } }
        }
    }
    @objc func vider(_ call: CAPPluginCall) { CSSearchableIndex.default().deleteSearchableItems(withDomainIdentifiers: [PloxiSpotlight.domaine]) { _ in call.resolve() } }
    /// AppDelegate : ce que Spotlight rouvre, traduit en lien de ploxi0n
    static func lien(_ activite: NSUserActivity) -> URL? {
        guard activite.activityType == CSSearchableItemActionType, let id = activite.userInfo?[CSSearchableItemActivityIdentifier] as? String, let e = id.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) else { return nil }
        return URL(string: "ploxi0n://px/" + e)
    }
}

// ---- ▣ L'ÉCRAN : filmer({ micro }) puis arreter() → { chemin } ; airplay() ----
@objc(PloxiEcran)
public class PloxiEcran: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiEcran", jsName = "PloxiEcran"
    public let pluginMethods: [CAPPluginMethod] = methodes("filmer", "arreter", "airplay")
    @objc func filmer(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let r = RPScreenRecorder.shared(); guard r.isAvailable, !r.isRecording else { call.reject(r.isRecording ? "ça filme déjà" : "filmer l'écran n'est pas possible maintenant"); return }
            r.isMicrophoneEnabled = call.getBool("micro") ?? false
            r.startRecording { e in if let e = e { call.reject("filmer : " + e.localizedDescription) } else { call.resolve() } }
        }
    }
    @objc func arreter(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let r = RPScreenRecorder.shared(); guard r.isRecording else { call.reject("rien ne filme"); return }
            let u = nouveauFichier("films", "mp4")
            r.stopRecording(withOutput: u) { e in if let e = e { call.reject("filmer : " + e.localizedDescription) } else { call.resolve(["chemin": u.path]) } }
        }
    }
    @objc func airplay(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let v = AVRoutePickerView(frame: CGRect(x: -100, y: -100, width: 40, height: 40)); v.prioritizesVideoDevices = call.getBool("video") ?? false
            self.bridge?.viewController?.view.addSubview(v)
            guard let b = v.subviews.compactMap({ $0 as? UIButton }).first else { v.removeFromSuperview(); call.reject("AirPlay : la fenêtre ne s'ouvre pas"); return }
            b.sendActions(for: .touchUpInside); DispatchQueue.main.asyncAfter(deadline: .now() + 60) { v.removeFromSuperview() }; call.resolve()
        }
    }
}

// ---- ◎ LES LIEUX : chercher, un chemin (Plans d'Apple) ; prévenir en arrivant ou en partant, app fermée ----
@objc(PloxiLieux)
public class PloxiLieux: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiLieux", jsName = "PloxiLieux"
    public let pluginMethods: [CAPPluginMethod] = methodes("chercher", "chemin", "prevenir", "prevus", "oublier")
    private let lm = CLLocationManager()
    private func point(_ o: JSObject?) -> CLLocationCoordinate2D? {
        guard let a = (o?["lat"] as? NSNumber)?.doubleValue, let b = (o?["lng"] as? NSNumber)?.doubleValue else { return nil }
        let c = CLLocationCoordinate2D(latitude: a, longitude: b); return CLLocationCoordinate2DIsValid(c) ? c : nil
    }
    @objc func chercher(_ call: CAPPluginCall) {
        guard let q = call.getString("q"), !q.isEmpty else { call.reject("chercher : quoi ?"); return }
        let r = MKLocalSearch.Request(); r.naturalLanguageQuery = q
        if let c = point(call.getObject("autour")) { let d = min(100_000, max(200, call.getDouble("rayon") ?? 3000)) * 2; r.region = MKCoordinateRegion(center: c, latitudinalMeters: d, longitudinalMeters: d) }
        MKLocalSearch(request: r).start { rep, e in
            guard let rep = rep else { call.reject("chercher : " + (e?.localizedDescription ?? "rien")); return }
            call.resolve(["lieux": rep.mapItems.prefix(50).map { m -> [String: Any] in
                let c = m.placemark.coordinate
                return ["nom": m.name ?? "", "adresse": m.placemark.title ?? "", "tel": m.phoneNumber ?? "", "site": m.url?.absoluteString ?? "", "lat": c.latitude, "lng": c.longitude]
            }])
        }
    }
    /// chemin({ de, vers, mode: "pied" | "voiture" }) → { metres, secondes, points: [[lat, lng]], etapes: [{ texte, metres }] }
    @objc func chemin(_ call: CAPPluginCall) {
        guard let vers = point(call.getObject("vers")) else { call.reject("chemin : vers où ?"); return }
        let r = MKDirections.Request(); r.destination = MKMapItem(placemark: MKPlacemark(coordinate: vers)); r.transportType = call.getString("mode") == "voiture" ? .automobile : .walking
        if let de = point(call.getObject("de")) { r.source = MKMapItem(placemark: MKPlacemark(coordinate: de)) } else { r.source = MKMapItem.forCurrentLocation() }
        MKDirections(request: r).calculate { rep, e in
            guard let t = rep?.routes.first else { call.reject("chemin : " + (e?.localizedDescription ?? "aucun")); return }
            var c = [CLLocationCoordinate2D](repeating: kCLLocationCoordinate2DInvalid, count: t.polyline.pointCount)
            t.polyline.getCoordinates(&c, range: NSRange(location: 0, length: c.count))
            call.resolve(["metres": t.distance, "secondes": t.expectedTravelTime, "points": c.map { [$0.latitude, $0.longitude] }, "etapes": t.steps.filter { !$0.instructions.isEmpty }.map { ["texte": $0.instructions, "metres": $0.distance] as [String: Any] }])
        }
    }
    /// prevenir({ id, lat, lng, rayon, titre, texte, partant, ploxion }) : une notification d'iOS, app fermée ; 20 lieux au plus (la limite d'iOS)
    @objc func prevenir(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty, let lat = call.getDouble("lat"), let lng = call.getDouble("lng") else { call.reject("prevenir : id, lat, lng"); return }
        let partant = call.getBool("partant") ?? false, centre = CLLocationCoordinate2D(latitude: lat, longitude: lng)
        guard CLLocationCoordinate2DIsValid(centre) else { call.reject("prevenir : un lieu"); return }
        DispatchQueue.main.async {
            if self.lm.authorizationStatus == .notDetermined { self.lm.requestWhenInUseAuthorization() }
            UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { ok, _ in
                guard ok else { call.reject("notifications refusées"); return }
                let z = CLCircularRegion(center: centre, radius: min(5000, max(100, call.getDouble("rayon") ?? 150)), identifier: "lieu." + id); z.notifyOnEntry = !partant; z.notifyOnExit = partant
                let c = UNMutableNotificationContent(); c.title = call.getString("titre") ?? "tu y es"; c.body = call.getString("texte") ?? ""; c.sound = .default
                UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "lieu." + id, content: c, trigger: UNLocationNotificationTrigger(region: z, repeats: call.getBool("toujours") ?? false))) { e in
                    if let e = e { call.reject("prevenir : " + e.localizedDescription) } else { call.resolve(["id": id]) }
                }
            }
        }
    }
    @objc func prevus(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getPendingNotificationRequests { l in
            call.resolve(["lieux": l.filter { $0.identifier.hasPrefix("lieu.") }.map { r -> [String: Any] in
                var o: [String: Any] = ["id": String(r.identifier.dropFirst(5)), "titre": r.content.title]
                if let z = (r.trigger as? UNLocationNotificationTrigger)?.region as? CLCircularRegion { o["lat"] = z.center.latitude; o["lng"] = z.center.longitude; o["rayon"] = z.radius; o["partant"] = z.notifyOnExit }
                return o
            }])
        }
    }
    @objc func oublier(_ call: CAPPluginCall) { UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ["lieu." + (call.getString("id") ?? "")]); call.resolve() }
}

// ---- ⟳ LA PARTIE WEB, SANS NOUVEAU BUILD : ce que le build contient de natif ne change pas ; ses pages, si. La page (src/natif/maj.js) prend une version chez TON boxion,
// prouvée par sa clé, et seulement quand tu le demandes ; ici, chaque fichier est vérifié (sha256) avant d'être gardé. Une version qui ne démarre pas deux fois de
// suite s'en va toute seule : l'app revient à celle du build. Un nouveau build remplace toujours la version reçue (Capacitor, isNewBinary). ----
@objc(PloxiMaj)
public class PloxiMaj: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiMaj", jsName = "PloxiMaj"
    public let pluginMethods: [CAPPluginMethod] = methodes("etat", "preparer", "ecrire", "activer", "confirmer", "revenir")
    static let natif = 1   // ce que la page peut attendre du natif de ce build ; à augmenter quand un plugion change
    private let file = DispatchQueue(label: "ploxi0n.maj", qos: .userInitiated)
    private static var base: URL { FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask)[0].appendingPathComponent("NoCloud/ionic_built_snapshots", isDirectory: true) }
    private static func retour() { KeyValueStore.standard["serverBasePath"] = nil as String?; UserDefaults.standard.removeObject(forKey: "ploxi.maj.id") }
    /// avant que la page se charge (PloxionVC.instanceDescriptor)
    static func garde() {
        let d = UserDefaults.standard
        guard let p = KeyValueStore.standard["serverBasePath", as: String.self], !p.isEmpty else { return }
        let nom = URL(fileURLWithPath: p).lastPathComponent
        if !FileManager.default.fileExists(atPath: base.appendingPathComponent(nom).appendingPathComponent("index.html").path) { retour(); return }
        if d.bool(forKey: "ploxi.maj.confirme") { return }
        let n = d.integer(forKey: "ploxi.maj.lancements") + 1
        d.set(n, forKey: "ploxi.maj.lancements")
        if n >= 2 { d.set(nom, forKey: "ploxi.maj.ratee"); retour() }
    }
    private static func sha(_ u: URL) -> String? { guard let d = try? Data(contentsOf: u, options: .mappedIfSafe) else { return nil }; return SHA256.hash(data: d).map { String(format: "%02x", $0) }.joined() }
    private static func bon(_ id: String?) -> String? { guard let i = id, i.range(of: "^[A-Za-z0-9_-][A-Za-z0-9._-]{0,39}$", options: .regularExpression) != nil else { return nil }; return i }
    /// un chemin dans le dossier, jamais dehors
    private static func dans(_ d: URL, _ n: String) -> URL? { guard !n.isEmpty, n.count < 240, !n.hasPrefix("/"), !n.contains("\\"), !n.split(separator: "/", omittingEmptySubsequences: false).contains(where: { $0 == ".." || $0 == "." || $0.isEmpty }) else { return nil }; return d.appendingPathComponent(n) }
    private func manifeste(_ id: String) -> [String: String] { guard let d = try? Data(contentsOf: PloxiMaj.base.appendingPathComponent(id + ".json")) else { return [:] }; return (try? JSONDecoder().decode([String: String].self, from: d)) ?? [:] }
    private func ecran() -> CAPBridgeViewController? { bridge?.viewController as? CAPBridgeViewController }

    @objc func etat(_ call: CAPPluginCall) {
        let d = UserDefaults.standard
        call.resolve(["natif": PloxiMaj.natif, "id": d.string(forKey: "ploxi.maj.id") ?? "", "confirme": d.bool(forKey: "ploxi.maj.confirme"), "ratee": d.string(forKey: "ploxi.maj.ratee") ?? ""])
    }
    /// preparer({ id, fichiers: { nom: sha256 } }) → { manquants } : ce qui n'a pas changé est recopié de la version en cours
    @objc func preparer(_ call: CAPPluginCall) {
        guard let id = PloxiMaj.bon(call.getString("id")), let f = call.getObject("fichiers") as? [String: String], f["index.html"] != nil, f.count < 5000 else { call.reject("préparer : une version et ses fichiers"); return }
        DispatchQueue.main.async {
            let avant = URL(fileURLWithPath: self.ecran()?.getServerBasePath() ?? "")
            self.file.async {
                let fm = FileManager.default, d = PloxiMaj.base.appendingPathComponent(id, isDirectory: true)
                do {
                    try fm.createDirectory(at: d, withIntermediateDirectories: true)
                    var manquants: [String] = []
                    for (n, h) in f {
                        guard let u = PloxiMaj.dans(d, n), let v = PloxiMaj.dans(avant, n) else { call.reject("préparer : un nom de fichier refusé"); return }
                        if PloxiMaj.sha(u) == h { continue }
                        if PloxiMaj.sha(v) == h {
                            try fm.createDirectory(at: u.deletingLastPathComponent(), withIntermediateDirectories: true)
                            if fm.fileExists(atPath: u.path) { try fm.removeItem(at: u) }
                            try fm.copyItem(at: v, to: u)
                        } else { manquants.append(n) }
                    }
                    try JSONEncoder().encode(f).write(to: PloxiMaj.base.appendingPathComponent(id + ".json"), options: .atomic)
                    call.resolve(["manquants": manquants.sorted()])
                } catch { call.reject("préparer : " + error.localizedDescription) }
            }
        }
    }
    @objc func ecrire(_ call: CAPPluginCall) {
        guard let id = PloxiMaj.bon(call.getString("id")), let n = call.getString("nom"), let o = Data(base64Encoded: call.getString("base64") ?? "") else { call.reject("écrire : un fichier"); return }
        file.async {
            guard let u = PloxiMaj.dans(PloxiMaj.base.appendingPathComponent(id, isDirectory: true), n), let h = self.manifeste(id)[n] else { call.reject("écrire : ce fichier n'est pas dans la version"); return }
            guard SHA256.hash(data: o).map({ String(format: "%02x", $0) }).joined() == h else { call.reject("ce fichier n'est pas celui annoncé : " + n); return }
            do { try FileManager.default.createDirectory(at: u.deletingLastPathComponent(), withIntermediateDirectories: true); try o.write(to: u, options: .atomic); call.resolve() } catch { call.reject("écrire : " + error.localizedDescription) }
        }
    }
    @objc func activer(_ call: CAPPluginCall) {
        guard let id = PloxiMaj.bon(call.getString("id")) else { call.reject("activer : une version"); return }
        file.async {
            let d = PloxiMaj.base.appendingPathComponent(id, isDirectory: true), f = self.manifeste(id)
            guard f["index.html"] != nil, f.allSatisfy({ n, h in PloxiMaj.dans(d, n).flatMap { PloxiMaj.sha($0) } == h }) else { call.reject("cette version n'est pas complète"); return }
            DispatchQueue.main.async {
                guard let e = self.ecran() else { call.reject("activer : pas d'écran"); return }
                let u = UserDefaults.standard
                u.set(id, forKey: "ploxi.maj.id"); u.set(false, forKey: "ploxi.maj.confirme"); u.set(0, forKey: "ploxi.maj.lancements"); u.removeObject(forKey: "ploxi.maj.ratee")
                KeyValueStore.standard["serverBasePath"] = d.path
                call.resolve()
                e.setServerBasePath(path: d.path)
            }
        }
    }
    /// la page a démarré : on garde cette version, et on enlève les anciennes (seulement les dossiers que PloxiMaj a faits)
    @objc func confirmer(_ call: CAPPluginCall) {
        let u = UserDefaults.standard; u.set(true, forKey: "ploxi.maj.confirme"); let id = u.string(forKey: "ploxi.maj.id") ?? ""
        file.async {
            let fm = FileManager.default
            for x in (try? fm.contentsOfDirectory(at: PloxiMaj.base, includingPropertiesForKeys: nil)) ?? [] where x.pathExtension == "json" && x.deletingPathExtension().lastPathComponent != id { try? fm.removeItem(at: x.deletingPathExtension()); try? fm.removeItem(at: x) }
            call.resolve()
        }
    }
    @objc func revenir(_ call: CAPPluginCall) {
        DispatchQueue.main.async { PloxiMaj.retour(); call.resolve(); if let p = Bundle.main.url(forResource: "public", withExtension: nil)?.path { self.ecran()?.setServerBasePath(path: p) } }
    }
}
#endif
