import UIKit
import Capacitor
import WidgetKit
import AVFoundation
import Speech
import WeatherKit
import ShazamKit
import MusicKit
import CoreLocation
import UserNotifications   // (0.99.43) « tu y es » : la notification d'arrivée de la balade
import HomeKit
import NetworkExtension
import Network   // (0.75) Bonjour et le réseau local du contrôleur XERB0T (NWBrowser, NWConnection) ; ne jamais nommer NWEndpoint/NWPath (NetworkExtension a les mêmes noms)
import GameKit
import WebKit
import ObjectiveC
import CoreMotion
import CryptoKit   // ⌁ (0.99.105) la clé du xion (Curve25519, x25519)
import Security
import Vision   // ◎ (2.0.8) PloxiOeil : les yeux du scanner (ce qu'on voit, ce qui est écrit, les codes), sur l'appareil
#if canImport(AlarmKit)
import AlarmKit   // ☀ (0.99.96) le réveil : de vraies alarmes (iOS 26)
import SwiftUI
import ActivityKit
#endif
#if PLOXI0N_CARPLAY
import CarPlay   // (0.99.31) PloxiCarPlay, option de build (l'autorisation CarPlay d'Apple est nécessaire)
#endif
import CoreBluetooth   // (0.99.20) PloxiOndes : le Bluetooth bas niveau ; (0.99.23) PloxiBLE, le maillage (option PLOXI0N_BLE)
import MediaPlayer
import AVKit
import QuickLook
import CoreImage   // (0.76) le QR code du partage en personne (CIQRCodeGenerator)
import Photos   // ▦ (0.99.74) PloxiGalerie : toute la galerie, en lecture
import Contacts   // ◍ (0.99.73) PloxiContacts : les Contacts de l'iPhone, en lecture seule
import MultipeerConnectivity   // (0.99.1) l'ultimate Bluetooth : les téléphones proches (PloxiProche)
// l'AR native (0.73) : PloxiAR plus bas. Interrupteur de secours : PLOXI0N_AR=0 (fastlane) la retire du build.
#if !PLOXI0N_SANS_AR
import ARKit
import RealityKit
import Combine
import SwiftUI
#if canImport(RoomPlan)
import RoomPlan
#endif
#endif
#if canImport(MobileVLCKit)
import MobileVLCKit
#endif
#if canImport(ActivityKit)
import ActivityKit

// 🏝 (0.91) LES LIVE ACTIVITIES (écran verrouillé, Dynamic Island) : un tsoin en cours, un vocal, un minuteur, ce qu'un ploxion suit.
// Le MÊME type, au caractère près, dans l'extension (ios/App/PloxionWidgets/PloxionWidgets.swift) : ActivityKit les apparie par leur nom.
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
#endif

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    // 🔔 (0.91) LES NOTIFICATIONS PUSH (APNs, RS-7 22.10 : « la clé APNs sur le labo ») : le jeton de l'iPhone passe au plugin
    // @capacitor/push-notifications (src/natif/push.js l'envoie au labo, qui détient la clé .p8 et envoie les notifications)
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        #if PLOXI0N_PLUGIONS
        SonnetteCentre.commun.demarrer()   // 🔔 (2.2.0) un appel peut réveiller l'app : iOS veut l'écran d'appel tout de suite, avant toute page (Plugions.swift)
        #endif
        // les raccourcis automatiques (Raccourcis.swift) : la liste des ploxions proposés à Siri et à l'app Raccourcis suit les installations
        if #available(iOS 16.0, *) { RaccourcisPloxi0n.updateAppShortcutParameters() }
        // (13.12, RS-7 : « un dossier coord dans l'iPhone, lisible de l'extérieur si on met le mot de passe ; là, l'ISO que je mets dans
        // balenaEtcher ») : Documents/coord, visible dans Fichiers (Sur mon iPhone › ploxi0n) et sur le PC par le câble (Apple Devices ou
        // iTunes › Partage de fichiers, une fois l'iPhone déverrouillé et « Faire confiance à cet ordinateur ») ; UIFileSharingEnabled est déjà là
        if let docs = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first {
            try? FileManager.default.createDirectory(at: docs.appendingPathComponent("coord", isDirectory: true), withIntermediateDirectories: true)
        }
        // LE CLAVIER (RS-7 12.10 : « le clavier n'apparaît pas quand il faut ») : WebKit n'ouvre le clavier que si le focus vient d'un toucher.
        // Capacitor lève déjà cette règle sur sa WebView (CAPBridgeViewController : setKeyboardShouldRequireUserInteraction(false)). Notre copie
        // du même correctif (0.16 à 2.0.0) est partie en 2.0.1 : elle faisait la même chose, avec une méthode privée de WebKit de plus à défendre
        // devant l'App Store.
        // LA BOÎTE NOIRE (RS-7 12.10 : « ça crash quand j'ouvre, des fois deux fois d'affilée ») : « en-cours » ici, « ok » quand la page a fini
        // de démarrer (main.js) ; un lancement resté « en-cours » = un plantage. Après 2 plantages d'affilée : le MODE SÛR — sans la
        // copie vers les widgets (le suspect natif) ; la page le dit et propose bother me.
        let d = UserDefaults.standard
        var plantages = d.integer(forKey: "ploxi0n.plantages")
        plantages = d.string(forKey: "CapacitorStorage.ploxi0n.lancement") == "en-cours" ? plantages + 1 : 0
        d.set(plantages, forKey: "ploxi0n.plantages")
        d.set(String(plantages), forKey: "CapacitorStorage.ploxi0n.plantages")
        d.set("en-cours", forKey: "CapacitorStorage.ploxi0n.lancement")
        // L'ESPACE LIBRE (RS-7 12.10 : figé au démarrage, à un endroit différent chaque fois, entre +16 et +161 ms ; « j'ai pas beaucoup de
        // place sur mon tel ») : un disque plein fige SQLite et WebKit. Mesuré à chaque lancement (la page le montre au journal) ; sous 1,5 Go,
        // les CACHES de l'app sont vidés (WebKit, réseau : régénérables — jamais Documents ni la base).
        let fm = FileManager.default
        if let attrs = try? fm.attributesOfFileSystem(forPath: NSHomeDirectory()), let libre = attrs[.systemFreeSize] as? NSNumber {
            d.set(String(libre.int64Value), forKey: "CapacitorStorage.ploxi0n.espace-libre")
            if libre.int64Value < 1_500_000_000, let caches = fm.urls(for: .cachesDirectory, in: .userDomainMask).first,
               let items = try? fm.contentsOfDirectory(at: caches, includingPropertiesForKeys: nil) {
                var vide: Int64 = 0
                for u in items {
                    if let t = try? u.resourceValues(forKeys: [.totalFileAllocatedSizeKey, .isDirectoryKey]) { vide += Int64(t.totalFileAllocatedSize ?? 0) }
                    try? fm.removeItem(at: u)
                }
                d.set(String(items.count) + " éléments, " + String(vide / 1_000_000) + " Mo", forKey: "CapacitorStorage.ploxi0n.caches-vides")
            } else { d.removeObject(forKey: "CapacitorStorage.ploxi0n.caches-vides") }
        }
        // LA BASE QUAND L'IPHONE EST VERROUILLÉ (RS-7 14.10 : « ploxi0n n'a pas pu démarrer : … rc: 14 unable to open database file ») : la
        // protection « Complete » de l'app ferme la base dès le verrouillage ; un démarrage en arrière-plan (le son, un raccourci « dodo »)
        // ne pouvait plus l'ouvrir. Le dossier de la base et ce qu'il contient (la base, son journal) passent en « jusqu'au premier
        // déverrouillage », le réglage par défaut d'iOS : chiffré tant que l'iPhone n'a pas été déverrouillé depuis son démarrage.
        if let lib = fm.urls(for: .libraryDirectory, in: .userDomainMask).first {
            let dossierBase = lib.appendingPathComponent("CapacitorDatabase", isDirectory: true)
            let protection: [FileAttributeKey: Any] = [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]
            try? fm.createDirectory(at: dossierBase, withIntermediateDirectories: true, attributes: protection)
            try? fm.setAttributes(protection, ofItemAtPath: dossierBase.path)
            for f in (try? fm.contentsOfDirectory(atPath: dossierBase.path)) ?? [] {
                try? fm.setAttributes(protection, ofItemAtPath: dossierBase.appendingPathComponent(f).path)
            }
        }
        AppDelegate.musiqueLisibleVerrouille()
        let sur = plantages >= 2
        d.set(sur ? "1" : "0", forKey: "CapacitorStorage.ploxi0n.mode-sur")
        // LE SON (RS-7 12.10 : « améliorer le lecteur, utiliser les trucs natifs ») : la catégorie « lecture » d'iOS — le son des ploxions
        // continue écran verrouillé et joue même en mode silencieux, comme une vraie app de musique ou de vidéo (avec UIBackgroundModes audio)
        // (15.11.2026, RS-7 : « quand j'écoute un son sur l'app Spotify, je veux plus que le son s'arrête pour chaque ploxion ») : .mixWithOthers,
        // ploxi0n ne coupe plus jamais la musique des autres apps (un clic, un « +1 XP », une vidéo jouent PAR-DESSUS)
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers, .allowAirPlay])
        // les WIDGETS (extension PloxionWidgets) lisent l'App Group : chaque fois que l'app réécrit ses Préférences, on y recopie les
        // ploxions épinglés et les valeurs, et on redessine les widgets seulement si quelque chose a changé
        // hors du chemin critique du lancement (le premier dessin d'abord) ; jamais en mode sûr
        if !sur {
            DispatchQueue.main.async { [weak self] in
                NotificationCenter.default.addObserver(forName: UserDefaults.didChangeNotification, object: nil, queue: .main) { [weak self] _ in self?.planifierCopie() }
                // ◈ (02.12) les passkeys créées par l'extension du coffre (App Group, chiffrées) reviennent vers les Préférences : le ploxion coffre les fusionne
                NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in self?.ajoutsDuCoffre() }
                self?.ajoutsDuCoffre()
                self?.versLesWidgets()
            }
        }
        return true
    }

    /** ⇩ (0.99.103) la musique gardée (Documents/musique : src/lot/hors-ligne.js) reste lisible iPhone VERROUILLÉ (la voiture, le titre suivant
        dans la poche) : la protection « Complete » de l'app la fermait 10 s après le verrouillage ; comme la base, « jusqu'au premier
        déverrouillage ». Au lancement, et à chaque liste reçue par CarPlay (les titres téléchargés depuis). */
    static func musiqueLisibleVerrouille() {
        let fm = FileManager.default
        guard let docs = fm.urls(for: .documentDirectory, in: .userDomainMask).first else { return }
        let dossier = docs.appendingPathComponent("musique", isDirectory: true)
        guard fm.fileExists(atPath: dossier.path) else { return }
        let protection: [FileAttributeKey: Any] = [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]
        try? fm.setAttributes(protection, ofItemAtPath: dossier.path)
        for f in (try? fm.contentsOfDirectory(atPath: dossier.path)) ?? [] {
            try? fm.setAttributes(protection, ofItemAtPath: dossier.appendingPathComponent(f).path)
        }
    }

    private var enCopie = false   // la copie écrit elle-même des préférences : jamais de réentrance
    // 0.30 — les 3 plantages partagés (build 37, iPhone14,7, iOS 26.4.2) : « Thread stack size exceeded due to excessive recursion » dans
    // versLesWidgets ← didChangeNotification ← l'écriture de la copie elle-même. Garde de réentrance (0.29) + ici : la notification ne fait
    // que PLANIFIER une copie (regroupée, 0,6 s), et l'état écrit ne contient plus d'heure → une copie qui ne change rien n'écrit rien,
    // donc ne renotifie rien : la boucle ne peut plus exister, ni en récursion, ni en différé.
    private var copiePrevue = false
    private var ploxionsVus: String? = nil
    private func planifierCopie() {
        if enCopie || copiePrevue { return }
        copiePrevue = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { [weak self] in self?.copiePrevue = false; self?.versLesWidgets() }
    }
    // ◈ (02.12) l'App Group « ploxi0n.coffre.ajouts » (écrit par l'extension PloxionCoffre) → les Préférences « ploxi0n.coffre.ajouts » (lues par
    // jOSCoffre.ajouts()) ; dans ce sens seulement (versLesWidgets ne recopie jamais cette clé vers le groupe : pas de boucle)
    private func ajoutsDuCoffre() {
        guard let g = UserDefaults(suiteName: "group.ch.j0bot.ploxi0n") else { return }
        let a = g.string(forKey: "ploxi0n.coffre.ajouts") ?? ""
        if UserDefaults.standard.string(forKey: "CapacitorStorage.ploxi0n.coffre.ajouts") != a {
            UserDefaults.standard.set(a, forKey: "CapacitorStorage.ploxi0n.coffre.ajouts")
        }
    }
    private func versLesWidgets() {
        if enCopie { return }
        enCopie = true
        defer { enCopie = false }
        // l'état de la copie, lisible par l'app (⚙ › À propos) : RS-7 12.10, les widgets restaient vides — on saura pourquoi
        let ecrireEtat: ([String: Any]) -> Void = { etat in
            if let d = try? JSONSerialization.data(withJSONObject: etat), let s = String(data: d, encoding: .utf8),
               UserDefaults.standard.string(forKey: "CapacitorStorage.ploxi0n.widgets-etat") != s { UserDefaults.standard.set(s, forKey: "CapacitorStorage.ploxi0n.widgets-etat") }
        }
        guard let g = UserDefaults(suiteName: "group.ch.j0bot.ploxi0n") else { ecrireEtat(["groupe": false]); return }
        let conteneur = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.ch.j0bot.ploxi0n") != nil
        var change = false, tailles: [String: Int] = [:]
        var controles = false
        for k in ["ploxi0n.epingles", "ploxi0n.valeurs", "ploxi0n.lecture", "ploxi0n.cube", "ploxi0n.px-widgets", "ploxi0n.controles", "ploxi0n.carte", "ploxi0n.maintenant", "ploxi0n.theme", "ploxi0n.agenda", "ploxi0n.soleil", "ploxi0n.meteo", "ploxi0n.tempion"] {   // (0.91) le widget « un ploxion » ; (0.99.43) l'état des contrôles ; (0.99.59) la mini-carte de mappion
            let v = UserDefaults.standard.string(forKey: "CapacitorStorage." + k)
            tailles[k] = v?.count ?? -1
            if v != nil && g.string(forKey: k) != v { g.set(v, forKey: k); change = true; if k == "ploxi0n.controles" { controles = true } }
        }
        if change { WidgetCenter.shared.reloadAllTimelines() }
        // ⚿ (02.12) le coffre CHIFFRÉ pour l'extension de remplissage automatique (PloxionCoffre) : jamais la clé, jamais le clair ;
        // copié à part (pas de rechargement des widgets) ; une chaîne vide = coffre oublié
        if let coffre = UserDefaults.standard.string(forKey: "CapacitorStorage.ploxi0n.coffre"), g.string(forKey: "ploxi0n.coffre") != coffre {
            g.set(coffre, forKey: "ploxi0n.coffre")
        }
        // 🗣 (0.99.44) un ploxion installé, retiré ou renommé : Siri et Apple Intelligence relisent la liste (pas seulement au lancement)
        let px = UserDefaults.standard.string(forKey: "CapacitorStorage.ploxi0n.ploxions")
        if px != ploxionsVus { ploxionsVus = px; if #available(iOS 16.0, *) { RaccourcisPloxi0n.updateAppShortcutParameters() } }
        if controles, #available(iOS 18.0, *) { ControlCenter.shared.reloadAllControls() }   // 🎛 Proche allumé, une balade : le Centre de contrôle suit
        ecrireEtat(["groupe": true, "conteneur": conteneur, "epingles": tailles["ploxi0n.epingles"] ?? -1, "valeurs": tailles["ploxi0n.valeurs"] ?? -1,
                    "relu": g.string(forKey: "ploxi0n.epingles")?.count ?? -1])
    }

    func applicationWillResignActive(_ application: UIApplication) { versLesWidgets() }
    func applicationDidEnterBackground(_ application: UIApplication) { versLesWidgets() }



    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        #if PLOXI0N_CARPLAY
        // 🚗 (0.99.103) la scène de la VOITURE : sa propre configuration (Info.plist « CarPlay », posée par fastlane ajouter_carplay). Avant,
        // toutes les scènes recevaient SceneDelegate (celle de l'iPhone), et la voiture ne serait jamais arrivée à PloxiCarPlayScene.
        if connectingSceneSession.role == UISceneSession.Role.carTemplateApplication {
            let car = UISceneConfiguration(name: "CarPlay", sessionRole: connectingSceneSession.role)
            car.sceneClass = CPTemplateApplicationScene.self
            car.delegateClass = PloxiCarPlayScene.self
            return car
        }
        #endif
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

// LE PLEIN ÉCRAN COMPLET (RS-7 12.10 : « tous les bords que je peux utiliser, pour que mon app soit vraiment en plein écran complet »).
// Le contrôleur de la vue web (Main.storyboard → PloxionVC) : quand ⚙ › Apparence › Plein écran est allumé (Préférences « ploxi0n.plein-ecran » = "1") :
//   l'indicateur d'accueil (la barre du bas) s'efface tant qu'on ne touche pas l'écran ; les bords HAUT et BAS donnent la priorité à
//   l'app (un premier glissé va aux ploxions, un second à iOS : l'accueil, le centre de notifications). La barre d'état : le plugin StatusBar.
// 🎙 LES VOCAUX (RS-7 12.10 : « j'aime beaucoup faire des vocaux, mais je veux aussi une transcription de ce que je raconte ») : un plugin de
// l'app (enregistré par PloxionVC) — enregistrer (AVAudioRecorder, m4a), arrêter, transcrire avec la reconnaissance vocale d'iOS, sur le
// téléphone quand il le peut ; le VOCABULAIRE du xerboxion (ploxion, tsoin, xeroction…) est donné comme mots à privilégier (contextualStrings).
@objc(PloxiVocal)
public class PloxiVocal: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiVocal"
    public let jsName = "PloxiVocal"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "commencer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arreter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "transcrire", returnType: CAPPluginReturnPromise),
    ]
    private var enregistreur: AVAudioRecorder?
    private var debut = Date()

    @objc func commencer(_ call: CAPPluginCall) {
        AVAudioSession.sharedInstance().requestRecordPermission { ok in
            guard ok else { call.reject("micro refusé : Réglages iOS › ploxi0n › Micro"); return }
            DispatchQueue.main.async {
                do {
                    try AVAudioSession.sharedInstance().setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetooth, .mixWithOthers])
                    try AVAudioSession.sharedInstance().setActive(true)
                    let url = FileManager.default.temporaryDirectory.appendingPathComponent("vocal-\(Int(Date().timeIntervalSince1970)).m4a")
                    let r = try AVAudioRecorder(url: url, settings: [AVFormatIDKey: Int(kAudioFormatMPEG4AAC), AVSampleRateKey: 44100, AVNumberOfChannelsKey: 1, AVEncoderAudioQualityKey: AVAudioQuality.high.rawValue])
                    r.record(); self.enregistreur = r; self.debut = Date()
                    call.resolve(["chemin": url.path])
                } catch { call.reject("enregistrement impossible : \(error.localizedDescription)") }
            }
        }
    }

    @objc func arreter(_ call: CAPPluginCall) {
        guard let r = enregistreur else { call.reject("aucun enregistrement en cours"); return }
        r.stop(); enregistreur = nil
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers, .allowAirPlay])
        let data = (try? Data(contentsOf: r.url)) ?? Data()
        call.resolve(["chemin": r.url.path, "duree": Date().timeIntervalSince(debut), "base64": data.base64EncodedString(), "type": "audio/mp4"])
    }

    @objc func transcrire(_ call: CAPPluginCall) {
        guard let chemin = call.getString("chemin") else { call.reject("chemin manquant"); return }
        let langue = call.getString("langue") ?? Locale.current.identifier
        let mots = call.getArray("vocabulaire", String.self) ?? []
        SFSpeechRecognizer.requestAuthorization { statut in
            guard statut == .authorized else { call.reject("reconnaissance vocale refusée : Réglages iOS › ploxi0n"); return }
            guard let rec = SFSpeechRecognizer(locale: Locale(identifier: langue)) ?? SFSpeechRecognizer(), rec.isAvailable else { call.reject("reconnaissance vocale indisponible pour \(langue)"); return }
            let req = SFSpeechURLRecognitionRequest(url: URL(fileURLWithPath: chemin))
            req.contextualStrings = Array(mots.prefix(100))
            req.shouldReportPartialResults = false
            if rec.supportsOnDeviceRecognition { req.requiresOnDeviceRecognition = true }
            var fini = false
            rec.recognitionTask(with: req) { res, err in
                if fini { return }
                if let err = err { fini = true; call.reject("transcription : \(err.localizedDescription)"); return }
                guard let res = res, res.isFinal else { return }
                fini = true
                call.resolve(["texte": res.bestTranscription.formattedString, "langue": langue, "surLeTelephone": req.requiresOnDeviceRecognition])
            }
        }
    }
}

// (0.75) l'état partagé des fermetures du réseau local (toujours lu et écrit sur la même file)
final class BoiteReseau {
    var services: [String: [String: Any]] = [:]
    var fini = false
    var lignes: [String] = []
    var statut = 0
}

// ♫ (0.99.103, CarPlay) LA TÉLÉCOMMANDE D'iOS (écran verrouillé, Centre de contrôle, écouteurs, volant, CarPlay) : UNE seule inscription dans
// MPRemoteCommandCenter (deux cibles par commande = deux sauts par toucher). Chaque commande va au lecteur NATIF tant qu'il tient la musique
// (la musique hors ligne lancée depuis la voiture, option PLOXI0N_CARPLAY), sinon à la page (PloxiApple → l'événement « lecture » → maintenant.js).
// Tant que le lecteur natif JOUE, la page ne touche ni « À l'écoute » ni la session ; un son de la page qui se met à jouer quand lui est en pause
// reprend la main (rendre : le lecteur natif s'arrête). Toujours sur la file principale.
final class PloxiTelecommande {
    static var natif: ((String, Double?) -> Void)?
    static var natifJoue: () -> Bool = { false }
    static var rendre: (() -> Void)?
    static var page: ((String, Double?) -> Void)?
    private static var branchee = false
    static func brancher() {
        if branchee { return }
        branchee = true
        UIApplication.shared.beginReceivingRemoteControlEvents()
        let c = MPRemoteCommandCenter.shared()
        let relayer: (String, Double?) -> MPRemoteCommandHandlerStatus = { commande, position in
            if let n = PloxiTelecommande.natif { n(commande, position); return .success }
            if let p = PloxiTelecommande.page { p(commande, position); return .success }
            return .noActionableNowPlayingItem
        }
        c.playCommand.addTarget { _ in relayer("play", nil) }
        c.pauseCommand.addTarget { _ in relayer("pause", nil) }
        c.togglePlayPauseCommand.addTarget { _ in relayer("toggle", nil) }
        c.nextTrackCommand.addTarget { _ in relayer("suivant", nil) }
        c.previousTrackCommand.addTarget { _ in relayer("precedent", nil) }
        c.changePlaybackPositionCommand.addTarget { e in
            guard let e = e as? MPChangePlaybackPositionCommandEvent else { return .commandFailed }
            return relayer("seekto", e.positionTime)
        }
        // ⏮ ⏭ plutôt que ±10 s
        c.skipForwardCommand.isEnabled = false
        c.skipBackwardCommand.isEnabled = false
        let actives: [MPRemoteCommand] = [c.playCommand, c.pauseCommand, c.togglePlayPauseCommand, c.nextTrackCommand, c.previousTrackCommand, c.changePlaybackPositionCommand]
        for x in actives { x.isEnabled = true }
    }
}

// 🍎 LES SERVICES D'APPLE (RS-7 12.10 : « ajoute MusicKit, ShazamKit, WeatherKit comme utilisables ») : un plugin de l'app, jOSNatif côté page.
//   meteo({lat,lng})        WeatherKit : maintenant + 7 jours (l'attribution « Apple Weather » doit être affichée : rendue avec)
//   shazam()                ShazamKit (iOS 17+) : écoute le micro, rend titre, artiste, pochette, lien Apple Music
//   musiqueChercher({q})    MusicKit : le catalogue Apple Music · musiqueJouer({id}) · musiquePause()  (jouer : un abonnement Apple Music)
@objc(PloxiApple)
public class PloxiApple: CAPPlugin, CAPBridgedPlugin, HMHomeManagerDelegate, QLPreviewControllerDataSource {
    public let identifier = "PloxiApple"
    public let jsName = "PloxiApple"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "meteo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "assistance", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "taille", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shazam", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "musiqueChercher", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "musiqueJouer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "musiquePause", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "maisonListe", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "maisonBasculer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "wifiRejoindre", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gameCenter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gameCenterScore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gameCenterClassements", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gameCenterOuvrir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "mouvementDebut", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "mouvementFin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ecranEveille", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lecture", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lectureFin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lampe", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "apercu", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "capturerXer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "reseauChercher", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "reseauResoudre", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "httpFlux", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "qr", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "systeme", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "activiteDebut", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "activiteMaj", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "activiteFin", returnType: CAPPluginReturnPromise),
        // (0.99.68, RS-7 coord #2127 et #2368) l'icône de l'app : ton logo de xeroction en violet (l'icône alternative AppIcon-Xeroction)
        CAPPluginMethod(name: "icone", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "iconeActuelle", returnType: CAPPluginReturnPromise),
    ]

    // 🔦 LA LAMPE DE POCHE (0.49) : lampe({ allume?, niveau? 0…1 }) ; sans « allume », elle bascule
    @objc func lampe(_ call: CAPPluginCall) {
        guard let d = AVCaptureDevice.default(for: .video), d.hasTorch else { call.reject("pas de lampe sur cet appareil"); return }
        let allume = call.getBool("allume") ?? (d.torchMode != .on)
        let niveau = Float(max(0.05, min(1.0, call.getDouble("niveau") ?? 1.0)))
        do {
            try d.lockForConfiguration()
            if allume { try d.setTorchModeOn(level: niveau) } else { d.torchMode = .off }
            d.unlockForConfiguration()
            call.resolve(["allume": allume])
        } catch { call.reject("lampe : \(error.localizedDescription)") }
    }

    // 👁 LE VISUALISEUR DE FICHIERS (0.49) : QuickLook — PDF, images, vidéos, Office, Pages/Numbers/Keynote, texte, USDZ (3D/AR)…
    // apercu({ base64, nom }) ou apercu({ chemin }) ou (0.73) apercu({ url }) : téléchargé par iOS (pas de CORS) ; partager, imprimer, annoter :
    // les boutons d'iOS. Un USDZ s'ouvre en AR QUICK LOOK (l'onglet AR d'iOS) ; echelleReelle : à l'échelle 1, sans pincer (une pièce scannée).
    private var apercuURL: URL?
    private var apercuEchelleReelle = false
    @objc func apercu(_ call: CAPPluginCall) {
        var url: URL? = nil
        let echelle = call.getBool("echelleReelle") ?? false
        if let chemin = call.getString("chemin"), !chemin.isEmpty {
            url = chemin.hasPrefix("file://") ? URL(string: chemin) : URL(fileURLWithPath: chemin)
        } else if let b64 = call.getString("base64"), let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters) {
            let nom = (call.getString("nom") ?? "fichier").replacingOccurrences(of: "/", with: "-")
            let u = FileManager.default.temporaryDirectory.appendingPathComponent(nom.isEmpty ? "fichier" : nom)
            do { try data.write(to: u, options: .atomic); url = u } catch { call.reject("aperçu : \(error.localizedDescription)"); return }
        } else if let lien = call.getString("url"), let distant = URL(string: lien), ["http", "https"].contains(distant.scheme?.lowercased() ?? "") {
            URLSession.shared.downloadTask(with: distant) { tmp, reponse, erreur in
                if let h = reponse as? HTTPURLResponse, !(200..<300).contains(h.statusCode) { call.reject("aperçu : HTTP \(h.statusCode)"); return }
                guard let tmp = tmp else { call.reject("aperçu : " + (erreur?.localizedDescription ?? "rien reçu")); return }
                let nom = reponse?.suggestedFilename ?? (distant.lastPathComponent.isEmpty ? "fichier" : distant.lastPathComponent)
                let u = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + "-" + nom)
                do { try FileManager.default.moveItem(at: tmp, to: u) } catch { call.reject("aperçu : \(error.localizedDescription)"); return }
                self.montrerApercu(u, echelle, call)
            }.resume()
            return
        }
        guard let fichier = url else { call.reject("aperçu : rien à montrer (chemin, base64 ou url)"); return }
        montrerApercu(fichier, echelle, call)
    }
    private func montrerApercu(_ fichier: URL, _ echelle: Bool, _ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.apercuURL = fichier
            self.apercuEchelleReelle = echelle
            let ql = QLPreviewController()
            ql.dataSource = self
            self.bridge?.viewController?.present(ql, animated: true)
            call.resolve(["ok": true])
        }
    }
    public func numberOfPreviewItems(in controller: QLPreviewController) -> Int { apercuURL == nil ? 0 : 1 }

    // 📸 (0.72) LA PHOTO D'UN XER (RS-7 15.10 : « quand tu screenshot vraiment, ça s'enregistre sur l'appli dans le cache, pour avoir plus de vues
    // rapidement sans devoir les fetch, juste nativement du téléphone ») : ce que montre la page, rendu par WebKit (takeSnapshot), à demi-largeur,
    // en JPEG dans Caches/xers/<id>.jpg (régénérable : iOS peut le vider s'il manque de place) ; rend son chemin
    @objc func capturerXer(_ call: CAPPluginCall) {
        let brut = call.getString("id") ?? "accueil"
        let propre = String(brut.map { ($0.isLetter || $0.isNumber || $0 == "-" || $0 == "_") ? $0 : "-" })
        let id = String(propre.prefix(80))
        DispatchQueue.main.async {
            guard let web = self.bridge?.webView else { call.reject("capture : pas de page"); return }
            let reglage = WKSnapshotConfiguration()
            reglage.snapshotWidth = NSNumber(value: Double(web.bounds.width) * 0.5)
            web.takeSnapshot(with: reglage) { image, erreur in
                guard let image = image, let jpeg = image.jpegData(compressionQuality: 0.72) else { call.reject("capture : " + (erreur?.localizedDescription ?? "rien")); return }
                let fm = FileManager.default
                guard let caches = fm.urls(for: .cachesDirectory, in: .userDomainMask).first else { call.reject("capture : pas de cache"); return }
                let dossier = caches.appendingPathComponent("xers", isDirectory: true)
                try? fm.createDirectory(at: dossier, withIntermediateDirectories: true)
                let fichier = dossier.appendingPathComponent(id + ".jpg")
                do {
                    try jpeg.write(to: fichier, options: .atomic)
                    call.resolve(["chemin": fichier.path, "largeur": Double(image.size.width), "hauteur": Double(image.size.height)])
                } catch { call.reject("capture : " + error.localizedDescription) }
            }
        }
    }
    // 🤖 (0.75) LE RÉSEAU LOCAL DU CONTRÔLEUR XERB0T (RS-7 16.10 : « se connecter avec Home Assistant, WLED, les ESP, Arduino, Raspberry Pi ;
    // un controller pour checker et contrôler tout ça ») — le HTTP lui-même passe par CapacitorHttp (natif, sans CORS) :
    //   reseauChercher({ types, duree })        Bonjour (NWBrowser) : ce qui s'annonce sur le réseau → { services: [{ nom, type, domaine, txt }] }
    //                                           (chaque type doit être dans Info.plist, NSBonjourServices)
    //   reseauResoudre({ nom, type, domaine })  → { hote (IPv4), port }
    //   httpFlux({ url, duree, entetes })       lit un flux (SSE : ESPHome /events, boxion-rt /events) pendant `duree` ms → { lignes, statut }
    // ↗ (0.76) LE QR CODE (RS-7 17.10 : « inviter des gens plus facilement, partager des ploxions ») : qr({ texte, echelle }) → { base64 (PNG), cote }
    @objc func qr(_ call: CAPPluginCall) {
        guard let texte = call.getString("texte"), !texte.isEmpty, let filtre = CIFilter(name: "CIQRCodeGenerator") else { call.reject("qr : un texte"); return }
        filtre.setValue(Data(texte.utf8), forKey: "inputMessage")
        filtre.setValue("M", forKey: "inputCorrectionLevel")
        guard let brut = filtre.outputImage else { call.reject("qr : rien"); return }
        let echelle = CGFloat(max(4, min(24, call.getInt("echelle") ?? 12)))
        let image = brut.transformed(by: CGAffineTransform(scaleX: echelle, y: echelle))
        guard let cg = CIContext().createCGImage(image, from: image.extent), let png = UIImage(cgImage: cg).pngData() else { call.reject("qr : rendu"); return }
        call.resolve(["base64": png.base64EncodedString(), "cote": Int(image.extent.width)])
    }

    // ⊕ (0.99.19, RS-7 : « l'entièreté du truc est trop petite ») le zoom de page de WebKit (iOS 14+) : tout grandit, la mise en page suit
    // l'icône de l'app (0.99.68) : "" = l'icône de base ; "AppIcon-Xeroction" = le logo du xeroction en violet (ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES).
    // iOS montre toujours sa petite alerte « Vous avez modifié l'icône » ; l'app doit être au premier plan.
    @objc func icone(_ call: CAPPluginCall) {
        let nom = call.getString("nom") ?? ""
        DispatchQueue.main.async {
            guard UIApplication.shared.supportsAlternateIcons else { call.reject("icônes alternatives indisponibles"); return }
            UIApplication.shared.setAlternateIconName(nom.isEmpty ? nil : nom) { e in
                if let e = e { call.reject(e.localizedDescription) } else { call.resolve(["nom": nom]) }
            }
        }
    }
    @objc func iconeActuelle(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["nom": UIApplication.shared.alternateIconName ?? "", "possible": UIApplication.shared.supportsAlternateIcons])
        }
    }

    @objc func taille(_ call: CAPPluginCall) {
        let z = min(1.6, max(0.8, call.getDouble("zoom") ?? 1))
        DispatchQueue.main.async {
            guard let web = self.bridge?.webView else { call.reject("taille : pas de page"); return }
            web.pageZoom = CGFloat(z)
            call.resolve(["zoom": z])
        }
    }

    // ▤ (0.88) le ploxion système (btop) : ce que seul iOS sait — l'état thermique, le mode économie, le disque, la mémoire, les cœurs
    // ♿ (0.99.44, RS-7 : Accessibilité › Physique et motricité) les aides d'iOS qui tournent : le Suivi du regard et de la tête passent par
    // AssistiveTouch (le pointeur, l'attente qui clique) ; la Commande vocale n'a pas d'API (les noms des boutons suffisent pour elle)
    @objc func assistance(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["voiceOver": UIAccessibility.isVoiceOverRunning, "selection": UIAccessibility.isSwitchControlRunning,
                          "assistiveTouch": UIAccessibility.isAssistiveTouchRunning, "texteGras": UIAccessibility.isBoldTextEnabled,
                          "mouvementReduit": UIAccessibility.isReduceMotionEnabled, "grandTexte": UIApplication.shared.preferredContentSizeCategory.isAccessibilityCategory])
        }
    }

    @objc func systeme(_ call: CAPPluginCall) {
        let p = ProcessInfo.processInfo
        let thermique: String
        switch p.thermalState {
        case .nominal: thermique = "nominal"
        case .fair: thermique = "tiede"
        case .serious: thermique = "chaud"
        case .critical: thermique = "critique"
        @unknown default: thermique = "inconnu"
        }
        var libre: Double = -1, total: Double = -1
        if let v = try? URL(fileURLWithPath: NSHomeDirectory()).resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey, .volumeTotalCapacityKey]) {
            if let l = v.volumeAvailableCapacityForImportantUsage { libre = Double(l) }
            if let t = v.volumeTotalCapacity { total = Double(t) }
        }
        call.resolve(["thermique": thermique, "economie": p.isLowPowerModeEnabled, "memoire": Double(p.physicalMemory), "coeurs": p.activeProcessorCount, "depuis": p.systemUptime, "disqueLibre": libre, "disqueTotal": total])
    }

    // 🏝 (0.91) les Live Activities : debut → { id } ; maj(id, …) ; fin(id) (sans id : toutes). Les dates en millisecondes (JS).
    @objc func activiteDebut(_ call: CAPPluginCall) {
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            guard ActivityAuthorizationInfo().areActivitiesEnabled else { call.reject("activités en direct coupées : Réglages › ploxi0n"); return }
            let attributs = PloxiActivite(genre: call.getString("genre") ?? "ploxion", ploxion: call.getString("ploxion") ?? "accueil")
            do {
                let a = try Activity.request(attributes: attributs, content: ActivityContent(state: etatActivite(call), staleDate: nil), pushType: nil)
                call.resolve(["id": a.id])
            } catch { call.reject("activité : \(error.localizedDescription)") }
            return
        }
        #endif
        call.reject("activités en direct : iOS 16.2 ou plus")
    }

    @objc func activiteMaj(_ call: CAPPluginCall) {
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            guard let id = call.getString("id"), let a = Activity<PloxiActivite>.activities.first(where: { $0.id == id }) else { call.reject("activité inconnue"); return }
            let etat = etatActivite(call)
            Task { await a.update(ActivityContent(state: etat, staleDate: nil)); call.resolve() }
            return
        }
        #endif
        call.reject("activités en direct : iOS 16.2 ou plus")
    }

    @objc func activiteFin(_ call: CAPPluginCall) {
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            let id = call.getString("id")
            let liste = Activity<PloxiActivite>.activities.filter { id == nil || $0.id == id }
            Task {
                for a in liste { await a.end(ActivityContent(state: a.content.state, staleDate: nil), dismissalPolicy: .immediate) }
                call.resolve(["n": liste.count])
            }
            return
        }
        #endif
        call.resolve(["n": 0])
    }

    #if canImport(ActivityKit)
    @available(iOS 16.2, *)
    private func etatActivite(_ call: CAPPluginCall) -> PloxiActivite.ContentState {
        let date: (String) -> Date? = { k in call.getDouble(k).map { Date(timeIntervalSince1970: $0 / 1000) } }
        return PloxiActivite.ContentState(titre: String((call.getString("titre") ?? "ploxi0n").prefix(60)), sous: String((call.getString("sous") ?? "").prefix(80)),
                                          glyphe: call.getString("glyphe") ?? "hourglass", debut: date("debut"), fin: date("fin"),
                                          progression: call.getDouble("progression").map { min(1, max(0, $0)) },
                                          cible: call.getString("cible").map { String($0.prefix(40)) }, cibleM: call.getDouble("cibleM").map { max(0, $0) },
                                          cibleCap: call.getDouble("cibleCap"),   // ◉ (0.99.59) Autour en direct : le pote le plus proche
                                          compte: call.getInt("compte").map { min(9999, max(0, $0)) })
    }
    #endif

    @objc func reseauChercher(_ call: CAPPluginCall) {
        let types = Array((call.getArray("types", String.self) ?? []).filter { $0.hasPrefix("_") && $0.hasSuffix("._tcp") }.prefix(16))
        let duree = max(1.0, min(15.0, (call.getDouble("duree") ?? 4000) / 1000))
        let file = DispatchQueue(label: "ploxi0n.reseau.chercher")
        let boite = BoiteReseau()
        var navigateurs: [NWBrowser] = []
        for t in types {
            let n = NWBrowser(for: .bonjourWithTXTRecord(type: t, domain: nil), using: NWParameters())
            n.browseResultsChangedHandler = { resultats, _ in
                for r in resultats {
                    guard case let .service(nom, type, domaine, _) = r.endpoint else { continue }
                    var txt: [String: String] = [:]
                    if case let .bonjour(enr) = r.metadata { txt = enr.dictionary }
                    boite.services[type + "|" + nom] = ["nom": nom, "type": type, "domaine": domaine, "txt": txt]
                }
            }
            n.start(queue: file)
            navigateurs.append(n)
        }
        let tous = navigateurs
        file.asyncAfter(deadline: .now() + duree) {
            for n in tous { n.cancel() }
            call.resolve(["services": Array(boite.services.values)])
        }
    }

    @objc func reseauResoudre(_ call: CAPPluginCall) {
        guard let nom = call.getString("nom"), let type = call.getString("type") else { call.reject("résoudre : nom et type"); return }
        let domaine = call.getString("domaine") ?? "local."
        let p = NWParameters.tcp
        if let ip = p.defaultProtocolStack.internetProtocol as? NWProtocolIP.Options { ip.version = .v4 }   // une adresse IPv4 : simple à mettre dans une URL
        let c = NWConnection(to: .service(name: nom, type: type, domain: domaine, interface: nil), using: p)
        let file = DispatchQueue(label: "ploxi0n.reseau.resoudre")
        let boite = BoiteReseau()
        let finir: (String?, Int, String?) -> Void = { hote, port, erreur in
            if boite.fini { return }
            boite.fini = true
            c.cancel()
            if let h = hote { call.resolve(["hote": h, "port": port]) } else { call.reject("résoudre : " + (erreur ?? "rien")) }
        }
        c.stateUpdateHandler = { etat in
            switch etat {
            case .ready:
                if case let .hostPort(hote, port)? = c.currentPath?.remoteEndpoint {
                    var h = "\(hote)"
                    if let i = h.firstIndex(of: "%") { h = String(h[..<i]) }
                    finir(h, Int(port.rawValue), nil)
                } else {
                    finir(nil, 0, "pas d'adresse")
                }
            case .failed(let e): finir(nil, 0, e.localizedDescription)
            case .waiting(let e): finir(nil, 0, e.localizedDescription)
            default: break
            }
        }
        c.start(queue: file)
        file.asyncAfter(deadline: .now() + 6) { finir(nil, 0, "délai dépassé") }
    }

    @objc func httpFlux(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let u = URL(string: s), ["http", "https"].contains(u.scheme?.lowercased() ?? "") else { call.reject("flux : une url http"); return }
        let duree = max(0.3, min(10.0, (call.getDouble("duree") ?? 2000) / 1000))
        var req = URLRequest(url: u)
        req.timeoutInterval = duree + 3
        req.setValue("text/event-stream", forHTTPHeaderField: "Accept")
        for (k, v) in call.getObject("entetes") ?? [:] { if let t = v as? String { req.setValue(t, forHTTPHeaderField: k) } }
        let requete = req
        Task {
            let boite = BoiteReseau()
            do {
                let (flux, reponse) = try await URLSession.shared.bytes(for: requete)
                boite.statut = (reponse as? HTTPURLResponse)?.statusCode ?? 0
                let tache = flux.task
                DispatchQueue.global().asyncAfter(deadline: .now() + duree) { tache.cancel() }
                for try await ligne in flux.lines {
                    boite.lignes.append(ligne)
                    if boite.lignes.count >= 3000 { tache.cancel(); break }
                }
            } catch {
                // la fin voulue (la durée écoulée) arrive ici aussi : on rend ce qui a été lu
            }
            call.resolve(["lignes": boite.lignes, "statut": boite.statut])
        }
    }

    public func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem {
        let u = apercuURL ?? URL(fileURLWithPath: "/")
        #if !PLOXI0N_SANS_AR
        if apercuEchelleReelle, ["usdz", "reality"].contains(u.pathExtension.lowercased()) {
            let item = ARQuickLookPreviewItem(fileAt: u)
            item.allowsContentScaling = false
            return item
        }
        #endif
        return u as NSURL
    }

    // ♫ À L'ÉCOUTE (0.48, RS-7 : l'écran verrouillé disait « Spotify Embedded Player », sans pochette, ±10 s au lieu de ⏮ ⏭). Le son des
    // ploxions joue souvent dans un iframe d'un autre site (le SDK de Spotify) : la page (maintenant.js) sait ce qui joue et le publie ici —
    // titre, artiste, album, pochette, durée, position — dans MPNowPlayingInfoCenter ; les commandes (écran verrouillé, Centre de contrôle,
    // écouteurs) reviennent à la page par l'événement « lecture » { commande: play | pause | toggle | suivant | precedent | seekto, position }.
    // La pochette est aussi copiée dans l'App Group (lecture.jpg) pour le widget « À l'écoute ».
    private var commandesBranchees = false
    private var pochetteURL = ""
    private var pochette: MPMediaItemArtwork?
    private var infoLecture: [String: Any] = [:]
    @objc func lecture(_ call: CAPPluginCall) {
        let image = call.getString("image") ?? ""
        let suivant = call.getBool("suivant") ?? true, precedent = call.getBool("precedent") ?? true
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: call.getString("titre") ?? "",
            MPMediaItemPropertyArtist: call.getString("artiste") ?? "",
            MPMediaItemPropertyAlbumTitle: call.getString("album") ?? "",
            MPNowPlayingInfoPropertyElapsedPlaybackTime: call.getDouble("position") ?? 0,
            MPNowPlayingInfoPropertyPlaybackRate: (call.getBool("enLecture") ?? true) ? 1.0 : 0.0,
            MPNowPlayingInfoPropertyMediaType: MPNowPlayingInfoMediaType.audio.rawValue,
        ]
        let duree = call.getDouble("duree") ?? 0
        if duree > 0 { info[MPMediaItemPropertyPlaybackDuration] = duree }
        let joue = call.getBool("enLecture") ?? true
        DispatchQueue.main.async {
            // (0.99.103) le lecteur natif (la voiture) tient la musique : la page ne la reprend que si elle joue VRAIMENT et lui pas
            if PloxiTelecommande.natif != nil {
                if !joue || PloxiTelecommande.natifJoue() { call.resolve(); return }
                PloxiTelecommande.rendre?()
            }
            if joue { self.sessionSeule(true) }
            self.brancherCommandes()
            let c = MPRemoteCommandCenter.shared()
            c.nextTrackCommand.isEnabled = suivant
            c.previousTrackCommand.isEnabled = precedent
            if let p = self.pochette, self.pochetteURL == image { info[MPMediaItemPropertyArtwork] = p }
            self.infoLecture = info
            MPNowPlayingInfoCenter.default().nowPlayingInfo = info
            call.resolve()
            if image != self.pochetteURL { self.chargerPochette(image) }
        }
    }
    // ♫ (0.99.73, RS-7 « mon lecteur… écran verrouillé ») avec .mixWithOthers, iOS n'affiche JAMAIS le lecteur d'une app (ni écran verrouillé,
    // ni Centre de contrôle) : pendant qu'un vrai morceau joue, la session est « seule » ; à la fin, elle se remélange (les clics des
    // ploxions ne coupent plus la musique des autres apps). Jamais pendant un enregistrement (.playAndRecord).
    private func sessionSeule(_ seule: Bool) {
        let s = AVAudioSession.sharedInstance()
        if s.category == .playAndRecord { return }
        let melange = s.categoryOptions.contains(.mixWithOthers)
        if seule != melange { return }
        try? s.setCategory(.playback, mode: .default, options: seule ? [.allowAirPlay] : [.mixWithOthers, .allowAirPlay])
        if seule { try? s.setActive(true) }
    }
    @objc func lectureFin(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if PloxiTelecommande.natif != nil { call.resolve(); return }   // (0.99.103) « À l'écoute » est au lecteur natif
            self.sessionSeule(false)
            self.infoLecture = [:]
            MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
            call.resolve()
        }
    }
    private func chargerPochette(_ adresse: String) {
        pochetteURL = adresse; pochette = nil
        guard let url = URL(string: adresse), url.scheme == "https" else { return }
        URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
            guard let self = self, let data = data, let img = UIImage(data: data) else { return }
            // pour le widget : une copie réduite dans l'App Group
            if let dossier = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.ch.j0bot.ploxi0n") {
                let petite = UIGraphicsImageRenderer(size: CGSize(width: 300, height: 300)).image { _ in img.draw(in: CGRect(x: 0, y: 0, width: 300, height: 300)) }
                try? petite.jpegData(compressionQuality: 0.85)?.write(to: dossier.appendingPathComponent("lecture.jpg"), options: .atomic)
                UserDefaults(suiteName: "group.ch.j0bot.ploxi0n")?.set(adresse, forKey: "ploxi0n.lecture-pochette")
            }
            DispatchQueue.main.async {
                guard self.pochetteURL == adresse else { return }
                let art = MPMediaItemArtwork(boundsSize: img.size) { _ in img }
                self.pochette = art
                if !self.infoLecture.isEmpty {
                    self.infoLecture[MPMediaItemPropertyArtwork] = art
                    MPNowPlayingInfoCenter.default().nowPlayingInfo = self.infoLecture
                }
                WidgetCenter.shared.reloadAllTimelines()
            }
        }.resume()
    }
    // (0.99.103) les cibles sont inscrites une seule fois par PloxiTelecommande (partagée avec le lecteur natif de la voiture)
    private func brancherCommandes() {
        if commandesBranchees { return }
        commandesBranchees = true
        PloxiTelecommande.page = { [weak self] commande, position in
            var d: [String: Any] = ["commande": commande]
            if let p = position { d["position"] = p }
            self?.notifyListeners("lecture", data: d)
        }
        PloxiTelecommande.brancher()
    }

    // ☀ L'ÉCRAN RESTE ALLUMÉ (0.47, navigator.wakeLock des ploxions → web-natif.js) : tant qu'un ploxion le tient, iOS ne met pas l'écran en veille
    @objc func ecranEveille(_ call: CAPPluginCall) {
        let actif = call.getBool("actif") ?? true
        DispatchQueue.main.async {
            UIApplication.shared.isIdleTimerDisabled = actif
            call.resolve(["actif": actif])
        }
    }

    // LE MOUVEMENT (RS-7 12.10 : « des effets avec le gyroscope et l'accéléromètre ») : CoreMotion, sans permission à demander.
    // mouvementDebut({ hz }) → l'événement « mouvement » : attitude (roll, pitch, yaw), gravité (gx, gy, gz), accélération propre
    // (ax, ay, az, en g), rotation (rx, ry, rz). La page l'arrête dès qu'elle n'est plus visible (mouvementFin).
    private let mouvements = CMMotionManager()
    @objc func mouvementDebut(_ call: CAPPluginCall) {
        guard mouvements.isDeviceMotionAvailable else { call.reject("pas de gyroscope sur cet appareil"); return }
        let hz = max(5.0, min(60.0, call.getDouble("hz") ?? 30))
        mouvements.deviceMotionUpdateInterval = 1.0 / hz
        if !mouvements.isDeviceMotionActive {
            // (0.71, le terrax) LE NORD : le repère du nord magnétique quand l'iPhone l'a (le magnétomètre) ; « cap » = m.heading, en degrés
            // depuis le nord, sens horaire (−1 sans boussole). Personne ne lisait le lacet : le thème et la fractale ne lisent que la gravité.
            let repere: CMAttitudeReferenceFrame = CMMotionManager.availableAttitudeReferenceFrames().contains(.xMagneticNorthZVertical) ? .xMagneticNorthZVertical : .xArbitraryZVertical
            mouvements.startDeviceMotionUpdates(using: repere, to: .main) { [weak self] m, _ in
                guard let m = m else { return }
                self?.notifyListeners("mouvement", data: [
                    "cap": repere == .xMagneticNorthZVertical ? m.heading : -1.0,
                    "roll": m.attitude.roll, "pitch": m.attitude.pitch, "yaw": m.attitude.yaw,
                    "gx": m.gravity.x, "gy": m.gravity.y, "gz": m.gravity.z,
                    "ax": m.userAcceleration.x, "ay": m.userAcceleration.y, "az": m.userAcceleration.z,
                    "rx": m.rotationRate.x, "ry": m.rotationRate.y, "rz": m.rotationRate.z])
            }
        }
        call.resolve()
    }
    @objc func mouvementFin(_ call: CAPPluginCall) { mouvements.stopDeviceMotionUpdates(); call.resolve() }

    // ---- 🏠 HomeKit (RS-7 12.10 : les capabilities « pour aller de l'avant » — les KIONS dans le réel) ----
    private var maison: HMHomeManager?
    private var maisonChargee = false
    private var enAttente: [(HMHomeManager) -> Void] = []
    private func quandMaisonPrete(_ f: @escaping (HMHomeManager) -> Void) {
        DispatchQueue.main.async {
            if let m = self.maison, self.maisonChargee { f(m); return }
            self.enAttente.append(f)
            if self.maison == nil { let m = HMHomeManager(); m.delegate = self; self.maison = m }
        }
    }
    public func homeManagerDidUpdateHomes(_ manager: HMHomeManager) {
        maisonChargee = true
        let l = enAttente; enAttente = []
        l.forEach { $0(manager) }
    }
    private func interrupteur(_ a: HMAccessory) -> HMCharacteristic? {
        for s in a.services { for c in s.characteristics where c.characteristicType == HMCharacteristicTypePowerState { return c } }
        return nil
    }
    @objc func maisonListe(_ call: CAPPluginCall) {
        quandMaisonPrete { m in
            var l: [[String: Any]] = []
            for home in m.homes {
                for a in home.accessories {
                    let c = self.interrupteur(a)
                    l.append(["id": a.uniqueIdentifier.uuidString, "nom": a.name, "piece": a.room?.name ?? "", "maison": home.name,
                              "allume": (c?.value as? Bool) ?? false, "basculable": c != nil, "joignable": a.isReachable])
                }
            }
            call.resolve(["accessoires": l])
        }
    }
    @objc func maisonBasculer(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { call.reject("id manquant"); return }
        quandMaisonPrete { m in
            for home in m.homes {
                for a in home.accessories where a.uniqueIdentifier.uuidString == id {
                    guard let c = self.interrupteur(a) else { call.reject("cet accessoire n'a pas d'interrupteur"); return }
                    let v: Bool = call.getBool("allume") ?? !((c.value as? Bool) ?? false)
                    c.writeValue(v) { err in
                        if let err = err { call.reject("HomeKit : \(err.localizedDescription)") } else { call.resolve(["allume": v]) }
                    }
                    return
                }
            }
            call.reject("accessoire introuvable")
        }
    }

    // ---- 📶 rejoindre un Wi-Fi (le boxion, depuis un QR) ----
    @objc func wifiRejoindre(_ call: CAPPluginCall) {
        guard let ssid = call.getString("ssid"), !ssid.isEmpty else { call.reject("ssid manquant"); return }
        let mdp = call.getString("mdp") ?? ""
        let conf = mdp.isEmpty ? NEHotspotConfiguration(ssid: ssid) : NEHotspotConfiguration(ssid: ssid, passphrase: mdp, isWEP: false)
        conf.joinOnce = false
        NEHotspotConfigurationManager.shared.apply(conf) { err in
            if let e = err as NSError?, e.code != NEHotspotConfigurationError.alreadyAssociated.rawValue { call.reject("Wi-Fi : \(e.localizedDescription)") }
            else { call.resolve(["ok": true, "ssid": ssid]) }
        }
    }

    // ---- 🎮 Game Center (le clicker du xerboxion, pourriture-4) ----
    @objc func gameCenter(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if GKLocalPlayer.local.isAuthenticated { call.resolve(["connecte": true, "nom": GKLocalPlayer.local.displayName]); return }
            var fini = false
            GKLocalPlayer.local.authenticateHandler = { vc, err in
                if let vc = vc { self.bridge?.viewController?.present(vc, animated: true); return }
                if fini { return }
                fini = true
                if let err = err { call.reject("Game Center : \(err.localizedDescription)"); return }
                call.resolve(["connecte": GKLocalPlayer.local.isAuthenticated, "nom": GKLocalPlayer.local.displayName])
            }
        }
    }
    @objc func gameCenterScore(_ call: CAPPluginCall) {
        guard let classement = call.getString("classement"), let score = call.getInt("score") else { call.reject("classement et score manquants"); return }
        GKLeaderboard.submitScore(score, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [classement]) { err in
            if let err = err { call.reject("Game Center : \(err.localizedDescription)") } else { call.resolve(["ok": true]) }
        }
    }
    // ◈ (0.79) les classements de l'app (IDs: nil = tous ceux d'App Store Connect) : { classements: [{ id, titre }] } — le JS y trouve celui du clicker
    @objc func gameCenterClassements(_ call: CAPPluginCall) {
        GKLeaderboard.loadLeaderboards(IDs: nil) { liste, err in
            if let err = err { call.reject("Game Center : \(err.localizedDescription)"); return }
            let l: [[String: String]] = (liste ?? []).map { ["id": $0.baseLeaderboardID, "titre": $0.title ?? ""] }
            call.resolve(["classements": l])
        }
    }
    // 🏆 (0.79) le classement par l'écran de Game Center (le point d'accès d'iOS) ; sans id, ou avant iOS 18 : la liste des classements
    @objc func gameCenterOuvrir(_ call: CAPPluginCall) {
        let id = call.getString("classement") ?? ""
        Task { @MainActor in
            if #available(iOS 18.0, *), !id.isEmpty {
                GKAccessPoint.shared.trigger(leaderboardID: id, playerScope: .global, timeScope: .allTime)
            } else {
                GKAccessPoint.shared.trigger(state: .leaderboards) {}
            }
            call.resolve(["ok": true])
        }
    }

    @objc func meteo(_ call: CAPPluginCall) {
        guard #available(iOS 16.0, *) else { call.reject("WeatherKit : iOS 16 ou plus"); return }
        guard let lat = call.getDouble("lat"), let lng = call.getDouble("lng") else { call.reject("lat et lng manquants"); return }
        Task {
            do {
                let w = try await WeatherService.shared.weather(for: CLLocation(latitude: lat, longitude: lng))
                let c = w.currentWeather
                let iso = ISO8601DateFormatter()
                var jours: [[String: Any]] = []
                for d in w.dailyForecast.forecast.prefix(7) {
                    jours.append(["date": iso.string(from: d.date), "min": d.lowTemperature.converted(to: .celsius).value, "max": d.highTemperature.converted(to: .celsius).value,
                                  "symbole": d.symbolName, "pluie": d.precipitationChance])
                }
                call.resolve(["temperature": c.temperature.converted(to: .celsius).value, "ressentie": c.apparentTemperature.converted(to: .celsius).value,
                              "condition": c.condition.description, "symbole": c.symbolName, "humidite": c.humidity, "vent": c.wind.speed.converted(to: .kilometersPerHour).value,
                              "uv": c.uvIndex.value, "jours": jours, "attribution": " Weather", "attributionLien": "https://weatherkit.apple.com/legal-attribution.html"])
            } catch { call.reject("météo : \(error.localizedDescription)") }
        }
    }

    @objc func shazam(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else { call.reject("Shazam : iOS 17 ou plus"); return }
        Task {
            try? AVAudioSession.sharedInstance().setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetooth])
            let session = SHManagedSession()
            let r = await session.result()
            try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers, .allowAirPlay])
            switch r {
            case .match(let m):
                let i = m.mediaItems.first
                call.resolve(["trouve": true, "titre": i?.title ?? "", "artiste": i?.artist ?? "", "image": i?.artworkURL?.absoluteString ?? "",
                              "appleMusic": i?.appleMusicURL?.absoluteString ?? "", "isrc": i?.isrc ?? ""])
            case .noMatch(_):
                call.resolve(["trouve": false])
            case .error(let e, _):
                call.reject("Shazam : \(e.localizedDescription)")
            @unknown default:
                call.reject("Shazam : réponse inconnue")
            }
        }
    }

    @objc func musiqueChercher(_ call: CAPPluginCall) {
        let q = call.getString("q") ?? ""
        Task {
            let st = await MusicAuthorization.request()
            guard st == .authorized else { call.reject("Apple Music refusé : Réglages iOS › ploxi0n › Médias et Apple Music"); return }
            do {
                var req = MusicCatalogSearchRequest(term: q, types: [Song.self])
                req.limit = 15
                let res = try await req.response()
                var l: [[String: Any]] = []
                for s in res.songs {
                    l.append(["id": s.id.rawValue, "titre": s.title, "artiste": s.artistName, "album": s.albumTitle ?? "",
                              "image": s.artwork?.url(width: 300, height: 300)?.absoluteString ?? "", "duree": s.duration ?? 0])
                }
                call.resolve(["morceaux": l])
            } catch { call.reject("Apple Music : \(error.localizedDescription)") }
        }
    }

    @objc func musiqueJouer(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { call.reject("id manquant"); return }
        Task {
            do {
                let req = MusicCatalogResourceRequest<Song>(matching: \.id, equalTo: MusicItemID(id))
                let res = try await req.response()
                guard let s = res.items.first else { call.reject("morceau introuvable"); return }
                await MainActor.run { ApplicationMusicPlayer.shared.queue = ApplicationMusicPlayer.Queue(for: [s]) }
                try await ApplicationMusicPlayer.shared.play()
                call.resolve(["ok": true])
            } catch { call.reject("lecture : \(error.localizedDescription) (il faut un abonnement Apple Music)") }
        }
    }

    @objc func musiquePause(_ call: CAPPluginCall) {
        Task { await MainActor.run { ApplicationMusicPlayer.shared.pause() }; call.resolve() }
    }
}

// 🎞 LE LECTEUR INTÉGRÉ (0.49, RS-7 : « pour le ploxion stremio, il faut lui donner un lecteur intégré » ; choix : Apple d'abord, VLC en repli).
//   ouvrir({ url, titre?, position? (s), moteur? auto|apple|vlc, entetes? {User-Agent, Referer…}, sousTitres? [url] }) → { moteur }
//   fermer() · moteurs() → { apple: true, vlc: bool }
//   événement « lecteur » : { etat: lecture | position | fin | ferme | erreur | repli, moteur, position, duree, raison? }
// APPLE (AVPlayerViewController) : MP4, MOV, HLS, HEVC, AC-3/E-AC-3 ; PiP, AirPlay, l'écran verrouillé, les sous-titres HLS — tout iOS.
// VLC (MobileVLCKit, seulement si le paquet est dans le build : option PLOXI0N_VLC) : MKV, AVI, WebM, DTS, sous-titres intégrés ou
// externes, choix des pistes. En « auto » : les conteneurs qu'iOS ne lit pas vont droit à VLC ; sinon Apple, et VLC si Apple échoue.
@objc(PloxiLecteur)
public class PloxiLecteur: CAPPlugin, CAPBridgedPlugin, AVPlayerViewControllerDelegate {
    public let identifier = "PloxiLecteur"
    public let jsName = "PloxiLecteur"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "ouvrir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "fermer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "moteurs", returnType: CAPPluginReturnPromise),
    ]
    static var vlcDisponible: Bool {
        #if canImport(MobileVLCKit)
        return true
        #else
        return false
        #endif
    }
    private var appleVC: AVPlayerViewController?
    private var observations: [NSKeyValueObservation] = []
    private var finObs: NSObjectProtocol?
    private var periodique: Any?
    private var enPiP = false
    private var derniere: (position: Double, duree: Double) = (0, 0)
    #if canImport(MobileVLCKit)
    private var ecranVLC: EcranVLC?
    #endif

    @objc func moteurs(_ call: CAPPluginCall) { call.resolve(["apple": true, "vlc": PloxiLecteur.vlcDisponible]) }

    // (0.54, RS-7 : « ça prend tout l'écran et ça crash ») présenter depuis le contrôleur du DESSUS (une feuille, Safari, l'aperçu peuvent
    // déjà être là), et jamais un contrôleur déjà présenté (UIKit lève une exception : le plantage)
    // (0.63) false : le dessus est encore en train d'entrer — UIKit ignorerait la présentation, et le lecteur jouerait sans écran (le son fantôme)
    @discardableResult private func presenter(_ vc: UIViewController) -> Bool {
        guard var haut = bridge?.viewController else { return false }
        while let p = haut.presentedViewController, !p.isBeingDismissed { haut = p }
        if vc.presentingViewController != nil || vc.isBeingPresented || haut === vc { return true }
        if haut.isBeingPresented { return false }
        haut.present(vc, animated: true)
        return true
    }

    private func emettre(_ etat: String, _ moteur: String, _ extra: [String: Any] = [:]) {
        var d: [String: Any] = ["etat": etat, "moteur": moteur, "position": derniere.position, "duree": derniere.duree]
        for (k, v) in extra { d[k] = v }
        notifyListeners("lecteur", data: d)
    }

    @objc func ouvrir(_ call: CAPPluginCall) {
        guard let adresse = call.getString("url"), let url = URL(string: adresse) else { call.reject("url manquante ou illisible"); return }
        let titre = call.getString("titre") ?? ""
        let position = call.getDouble("position") ?? 0
        let moteur = call.getString("moteur") ?? "auto"
        var entetes: [String: String] = [:]
        for (k, v) in call.getObject("entetes") ?? [:] { if let t = v as? String { entetes[k] = t } }
        let sousTitres = (call.getArray("sousTitres", String.self) ?? []).compactMap { URL(string: $0) }
        let illisibleParApple = ["mkv", "avi", "webm", "wmv", "flv", "m2ts", "vob", "ogv", "divx", "rmvb"].contains(url.pathExtension.lowercased())
        DispatchQueue.main.async {
            // (0.63) jamais quand l'app n'est pas au premier plan (une alerte, Face ID, le Centre de contrôle, l'arrière-plan)
            guard UIApplication.shared.applicationState == .active else { call.reject("l'app n'est pas au premier plan"); return }
            self.toutFermer()
            self.derniere = (position, 0)
            if moteur == "vlc" || (moteur == "auto" && illisibleParApple && PloxiLecteur.vlcDisponible) {
                if self.ouvrirVLC(url, titre: titre, position: position, entetes: entetes, sousTitres: sousTitres) { call.resolve(["moteur": "vlc"]); return }
            }
            self.ouvrirApple(url, titre: titre, position: position, entetes: entetes, sousTitres: sousTitres, repli: moteur != "apple" && PloxiLecteur.vlcDisponible)
            call.resolve(["moteur": "apple"])
        }
    }

    @objc func fermer(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.toutFermer(); call.resolve() }
    }

    private func toutFermer() {
        if let vc = appleVC {
            vc.player?.pause()
            if let p = periodique { vc.player?.removeTimeObserver(p) }
            vc.dismiss(animated: false)
        }
        periodique = nil; observations = []; appleVC = nil; enPiP = false
        if let o = finObs { NotificationCenter.default.removeObserver(o) }
        finObs = nil
        #if canImport(MobileVLCKit)
        if let e = ecranVLC { e.arreter(); e.dismiss(animated: false) }
        ecranVLC = nil
        #endif
    }

    // ---- Apple ----
    private func ouvrirApple(_ url: URL, titre: String, position: Double, entetes: [String: String], sousTitres: [URL], repli: Bool) {
        let options: [String: Any] = entetes.isEmpty ? [:] : ["AVURLAssetHTTPHeaderFieldsKey": entetes]
        let item = AVPlayerItem(asset: AVURLAsset(url: url, options: options))
        let lecteur = AVPlayer(playerItem: item)
        let vc = AVPlayerViewController()
        vc.player = lecteur
        vc.delegate = self
        vc.allowsPictureInPicturePlayback = true
        vc.canStartPictureInPictureAutomaticallyFromInline = true   // (0.54) le PiP automatique en quittant l'app
        vc.updatesNowPlayingInfoCenter = true
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers, .allowAirPlay])
        try? AVAudioSession.sharedInstance().setActive(true)   // sans session active, ni PiP ni son en arrière-plan
        vc.modalPresentationStyle = .fullScreen
        appleVC = vc
        var pret = false
        observations.append(item.observe(\.status, options: [.new]) { [weak self] it, _ in
            DispatchQueue.main.async {
                guard let self = self, self.appleVC === vc else { return }   // (0.63) remplacé entre-temps : ni son fantôme, ni l'appleVC du suivant effacé
                if it.status == .readyToPlay && !pret {
                    pret = true
                    if position > 1 { lecteur.seek(to: CMTime(seconds: position, preferredTimescale: 600)) }
                    lecteur.play()
                    self.emettre("lecture", "apple")
                } else if it.status == .failed {
                    let raison = it.error?.localizedDescription ?? "format non lu par iOS"
                    // (0.63) un échec PENDANT l'entrée (un MKV refusé d'emblée) : UIKit ignore le dismiss, le lecteur noir reste (« ça reste bloqué ») → après l'entrée
                    let renvoyer: (Bool, (() -> Void)?) -> Void = { anime, puis in
                        if vc.isBeingPresented, let tc = vc.transitionCoordinator { tc.animate(alongsideTransition: nil) { _ in vc.dismiss(animated: anime, completion: puis) } } else { vc.dismiss(animated: anime, completion: puis) }
                    }
                    if repli {
                        self.emettre("repli", "apple", ["raison": raison])
                        renvoyer(false, { _ = self.ouvrirVLC(url, titre: titre, position: position, entetes: entetes, sousTitres: sousTitres) })
                        self.appleVC = nil
                    } else {
                        self.emettre("erreur", "apple", ["raison": raison])
                        renvoyer(true, nil)
                        self.appleVC = nil
                    }
                }
            }
        })
        finObs = NotificationCenter.default.addObserver(forName: .AVPlayerItemDidPlayToEndTime, object: item, queue: .main) { [weak self] _ in self?.emettre("fin", "apple") }
        periodique = lecteur.addPeriodicTimeObserver(forInterval: CMTime(seconds: 5, preferredTimescale: 1), queue: .main) { [weak self] t in
            guard let self = self else { return }
            let d = item.duration.seconds
            self.derniere = (t.seconds.isFinite ? t.seconds : 0, d.isFinite ? d : 0)
            self.emettre("position", "apple")
        }
        if !presenter(vc) { toutFermer(); emettre("erreur", "apple", ["raison": "un autre écran s'ouvre encore : réessaie"]) }   // (0.63) pas de lecteur sans écran
    }
    // ✕ (ou glisser vers le bas) : la fin du plein écran = fermé, sauf si l'image passe en PiP
    public func playerViewController(_ playerViewController: AVPlayerViewController, willEndFullScreenPresentationWithAnimationCoordinator coordinator: UIViewControllerTransitionCoordinator) {
        coordinator.animate(alongsideTransition: nil) { [weak self] ctx in
            // (0.63) seulement le lecteur d'aujourd'hui : celui que toutFermer() remplace émettait « ferme » au milieu de l'ouverture du suivant
            guard let self = self, playerViewController === self.appleVC, !ctx.isCancelled, !self.enPiP else { return }
            playerViewController.player?.pause()
            self.emettre("ferme", "apple")
        }
    }
    public func playerViewControllerWillStartPictureInPicture(_ playerViewController: AVPlayerViewController) { enPiP = true }
    public func playerViewControllerDidStopPictureInPicture(_ playerViewController: AVPlayerViewController) {
        guard playerViewController === appleVC else { return }   // (0.63) le PiP d'un lecteur remplacé : rien pour celui d'aujourd'hui
        enPiP = false
        if playerViewController.presentingViewController == nil { emettre("ferme", "apple") }
    }
    public func playerViewController(_ playerViewController: AVPlayerViewController, restoreUserInterfaceForPictureInPictureStopWithCompletionHandler completionHandler: @escaping (Bool) -> Void) {
        if playerViewController.presentingViewController != nil || playerViewController.isBeingPresented { completionHandler(true); return }
        // (0.63) un PiP d'un lecteur remplacé, ou personne pour le présenter : il se ferme (et completionHandler est TOUJOURS appelé)
        guard playerViewController === appleVC, var haut = bridge?.viewController else { completionHandler(false); return }
        while let p = haut.presentedViewController, !p.isBeingDismissed { haut = p }
        if haut.presentedViewController != nil || haut.isBeingPresented { completionHandler(false); return }
        haut.present(playerViewController, animated: true) { completionHandler(true) }
    }

    // ---- VLC ----
    private func ouvrirVLC(_ url: URL, titre: String, position: Double, entetes: [String: String], sousTitres: [URL]) -> Bool {
        #if canImport(MobileVLCKit)
        let e = EcranVLC(url: url, titre: titre, depart: position, entetes: entetes, sousTitres: sousTitres)
        e.surEvenement = { [weak self] etat, pos, duree in
            guard let self = self else { return }
            self.derniere = (pos, duree)
            self.emettre(etat, "vlc")
            if etat == "ferme" { self.ecranVLC = nil }
        }
        ecranVLC = e
        presenter(e)
        return true
        #else
        emettre("erreur", "vlc", ["raison": "VLC n'est pas dans ce build (option PLOXI0N_VLC)"])
        return false
        #endif
    }
}

#if canImport(MobileVLCKit)
/** l'écran du lecteur VLC : l'image, et des commandes qui s'effacent (toucher pour les revoir) */
final class EcranVLC: UIViewController, VLCMediaPlayerDelegate {
    let lecteur = VLCMediaPlayer()
    var surEvenement: ((String, Double, Double) -> Void)?
    private let url: URL, titre: String, depart: Double, entetes: [String: String], sousTitres: [URL]
    private let image = UIView()
    private let commandes = UIView()
    private let curseur = UISlider()
    private let temps = UILabel()
    private let bLecture = UIButton(type: .system)
    private var positionne = false
    private var dernierEnvoi = Date.distantPast

    init(url: URL, titre: String, depart: Double, entetes: [String: String], sousTitres: [URL]) {
        self.url = url; self.titre = titre; self.depart = depart; self.entetes = entetes; self.sousTitres = sousTitres
        super.init(nibName: nil, bundle: nil)
        modalPresentationStyle = .fullScreen
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) non utilisé") }

    private var secondes: Double { Double(lecteur.time.intValue) / 1000 }
    private var duree: Double { Double(lecteur.media?.length.intValue ?? 0) / 1000 }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        image.frame = view.bounds
        image.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(image)
        lecteur.drawable = image
        lecteur.delegate = self
        let media = VLCMedia(url: url)
        if let ua = entetes["User-Agent"] { media.addOption(":http-user-agent=\(ua)") }
        if let ref = entetes["Referer"] { media.addOption(":http-referrer=\(ref)") }
        lecteur.media = media
        for s in sousTitres { lecteur.addPlaybackSlave(s, type: .subtitle, enforce: false) }
        construire()
        view.addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(basculer)))
        lecteur.play()
    }
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    private func bouton(_ symbole: String, _ action: Selector) -> UIButton {
        let b = UIButton(type: .system)
        b.setImage(UIImage(systemName: symbole), for: .normal)
        b.tintColor = .white
        b.addTarget(self, action: action, for: .touchUpInside)
        b.widthAnchor.constraint(equalToConstant: 44).isActive = true
        b.heightAnchor.constraint(equalToConstant: 44).isActive = true
        return b
    }
    private func construire() {
        commandes.backgroundColor = UIColor.black.withAlphaComponent(0.35)
        commandes.frame = view.bounds
        commandes.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(commandes)
        let nom = UILabel()
        nom.text = titre.isEmpty ? url.lastPathComponent : titre
        nom.textColor = .white
        nom.font = .boldSystemFont(ofSize: 15)
        nom.lineBreakMode = .byTruncatingTail
        let haut = UIStackView(arrangedSubviews: [bouton("xmark", #selector(fermer)), nom, bouton("speaker.wave.2", #selector(pistesAudio)), bouton("captions.bubble", #selector(pistesSousTitres))])
        haut.spacing = 8
        haut.alignment = .center
        bLecture.setImage(UIImage(systemName: "pause.fill"), for: .normal)
        bLecture.tintColor = .white
        bLecture.addTarget(self, action: #selector(lectureOuPause), for: .touchUpInside)
        bLecture.widthAnchor.constraint(equalToConstant: 64).isActive = true
        bLecture.heightAnchor.constraint(equalToConstant: 64).isActive = true
        let milieu = UIStackView(arrangedSubviews: [bouton("gobackward.10", #selector(reculer)), bLecture, bouton("goforward.10", #selector(avancer))])
        milieu.spacing = 36
        milieu.alignment = .center
        curseur.isContinuous = false
        curseur.minimumTrackTintColor = UIColor(red: 0.47, green: 0.85, blue: 0.64, alpha: 1)
        curseur.addTarget(self, action: #selector(chercher), for: .valueChanged)
        temps.textColor = .white
        temps.font = .monospacedDigitSystemFont(ofSize: 12, weight: .medium)
        temps.text = "0:00"
        let bas = UIStackView(arrangedSubviews: [curseur, temps])
        bas.spacing = 10
        bas.alignment = .center
        for v in [haut, milieu, bas] { v.translatesAutoresizingMaskIntoConstraints = false; commandes.addSubview(v) }
        let g = commandes.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            haut.topAnchor.constraint(equalTo: g.topAnchor, constant: 8), haut.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 12), haut.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12),
            milieu.centerXAnchor.constraint(equalTo: commandes.centerXAnchor), milieu.centerYAnchor.constraint(equalTo: commandes.centerYAnchor),
            bas.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -12), bas.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 16), bas.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -16),
        ])
    }
    private func horaire(_ s: Double) -> String {
        let t = Int(max(0, s)), h = t / 3600, m = (t % 3600) / 60, sec = t % 60
        return h > 0 ? String(format: "%d:%02d:%02d", h, m, sec) : String(format: "%d:%02d", m, sec)
    }

    @objc private func basculer() { UIView.animate(withDuration: 0.2) { self.commandes.alpha = self.commandes.alpha > 0.5 ? 0 : 1 } }
    @objc private func lectureOuPause() {
        if lecteur.isPlaying { lecteur.pause() } else { lecteur.play() }
    }
    @objc private func reculer() { lecteur.jumpBackward(10) }
    @objc private func avancer() { lecteur.jumpForward(10) }
    @objc private func chercher() { lecteur.position = curseur.value }
    @objc private func fermer() {
        let p = secondes, d = duree
        arreter()
        dismiss(animated: true)
        surEvenement?("ferme", p, d)
    }
    func arreter() { lecteur.stop() }

    private func choisir(_ titreFeuille: String, noms: [Any]?, index: [Any]?, actuel: Int32, appliquer: @escaping (Int32) -> Void) {
        let n = (noms ?? []).compactMap { $0 as? String }, i = (index ?? []).compactMap { ($0 as? NSNumber)?.int32Value }
        let feuille = UIAlertController(title: titreFeuille, message: nil, preferredStyle: .actionSheet)
        for (nom, k) in zip(n, i) {
            feuille.addAction(UIAlertAction(title: (k == actuel ? "✓ " : "") + nom, style: .default) { _ in appliquer(k) })
        }
        feuille.addAction(UIAlertAction(title: "Annuler", style: .cancel))
        feuille.popoverPresentationController?.sourceView = view
        present(feuille, animated: true)
    }
    @objc private func pistesAudio() {
        choisir("Piste audio", noms: lecteur.audioTrackNames, index: lecteur.audioTrackIndexes, actuel: lecteur.currentAudioTrackIndex) { [weak self] k in self?.lecteur.currentAudioTrackIndex = k }
    }
    @objc private func pistesSousTitres() {
        choisir("Sous-titres", noms: lecteur.videoSubTitlesNames, index: lecteur.videoSubTitlesIndexes, actuel: lecteur.currentVideoSubTitleIndex) { [weak self] k in self?.lecteur.currentVideoSubTitleIndex = k }
    }

    func mediaPlayerStateChanged(_ aNotification: Notification) {
        switch lecteur.state {
        case .playing:
            bLecture.setImage(UIImage(systemName: "pause.fill"), for: .normal)
            if !positionne { positionne = true; if depart > 1 { lecteur.time = VLCTime(int: Int32(depart * 1000)) }; surEvenement?("lecture", secondes, duree) }
        case .paused:
            bLecture.setImage(UIImage(systemName: "play.fill"), for: .normal)
        case .ended:
            surEvenement?("fin", secondes, duree)
        case .error:
            surEvenement?("erreur", secondes, duree)
        default:
            break
        }
    }
    func mediaPlayerTimeChanged(_ aNotification: Notification) {
        let s = secondes, d = duree
        if !curseur.isTracking, d > 0 { curseur.value = Float(s / d) }
        temps.text = horaire(s) + (d > 0 ? " / " + horaire(d) : "")
        if Date().timeIntervalSince(dernierEnvoi) > 5 { dernierEnvoi = Date(); surEvenement?("position", s, d) }
    }
}
#endif

// 👁 L'AR NATIVE (0.73). RS-7 (15.10) : « le plus important de tout, c'est l'AR ; utiliser au max les fonctions natives ; et AR Quick Look ».
// ARKit + RealityKit, sans bibliothèque. Le terrax (src/terrax/terrax.js) l'appelle ; les autres ploxions par jOSNatif.ar.
//   disponible()   → { ar, lidar, piece, chambre, pieces }   (chambre : la carte de ta chambre est gardée ; pieces : le dossier des scans)
//   ouvrir({ mode: terre | chambre, objets: [{ id, x, y, z, taille, emoji, texte }], emojis, maillage })   l'AR en plein écran.
//       terre   : le monde aligné sur la gravité ET le nord (x = est, z = sud, en mètres depuis l'iPhone à l'ouverture) : la page place
//                 chaque objet à sa vraie direction et sa distance (GPS) ;
//       chambre : la carte de ta chambre (ARWorldMap, Documents/terrax/chambre) est rechargée : tes objets reviennent à leur place exacte.
//     LiDAR : le maillage du réel cache ce qui est derrière un mur, un meuble, une personne ; on peut le montrer (◇).
//     Toucher le réel : poser là (le rayon sur la surface touchée) ; toucher un objet : le voir. Événement « ar » :
//       { type: pose, id, x, y, z, emoji, texte } · { type: touche, id } · { type: chambre-neuve } · { type: ferme }
//   fermer()
//   scannerPiece() → { nom, chemin }   RoomPlan (iOS 16, LiDAR) : la pièce en USDZ dans Documents/terrax/pieces ; elle s'ouvre ensuite en
//     AR Quick Look (PloxiApple.apercu, echelleReelle : la pièce posée à l'échelle 1).
//   capturerObjet() → { nom, chemin }  (0.74) Object Capture (iOS 17, LiDAR) : ton objet réel en modèle 3D (USDZ, Documents/terrax/objets),
//     vu en AR Quick Look et posé dans l'AR (ouvrir : objets[].modele, rot ; modeles : [{ nom, texte }] proposés quand on pose).
#if !PLOXI0N_SANS_AR
// 👁 (0.99.46, RS-7 : « intégrer » le Suivi du regard et de la tête d'iOS → aussi « notre suivi tête / regard ») PLOXIREGARD : ARKit et la caméra
// frontale TrueDepth (Face ID), SANS vue et sans image gardée : seulement des nombres, ~30 par seconde, évènement « visage » :
//   { t, lacet, tangage, roulis (radians : la tête, le monde aligné sur la gravité), cligneG, cligneD (0…1), x?, y? (le regard croisé avec le
//   plan du téléphone, en mètres, dans les axes de la caméra : le JS calibre, src/bions/tete.js) }
//   dispo() → { dispo }   demarrer()   arreter()   ; « etat » : { erreur } | { interrompu }
@objc(PloxiRegard)
public class PloxiRegard: CAPPlugin, CAPBridgedPlugin, ARSessionDelegate {
    public let identifier = "PloxiRegard"
    public let jsName = "PloxiRegard"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "dispo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "demarrer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arreter", returnType: CAPPluginReturnPromise),
    ]
    private var session: ARSession? = nil
    private var dernier: TimeInterval = 0

    @objc func dispo(_ call: CAPPluginCall) { call.resolve(["dispo": ARFaceTrackingConfiguration.isSupported]) }
    @objc func demarrer(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard ARFaceTrackingConfiguration.isSupported else { call.reject("il faut la caméra TrueDepth (celle de Face ID)"); return }
            let c = ARFaceTrackingConfiguration()
            c.isLightEstimationEnabled = false
            c.worldAlignment = .gravity
            let s = self.session ?? ARSession()
            s.delegate = self
            self.session = s
            s.run(c, options: [.resetTracking, .removeExistingAnchors])
            call.resolve(["ok": true])
        }
    }
    @objc func arreter(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.session?.pause(); self.session = nil; call.resolve() }
    }
    public func session(_ session: ARSession, didUpdate anchors: [ARAnchor]) {
        guard let f = anchors.compactMap({ $0 as? ARFaceAnchor }).first, f.isTracked else { return }
        let t = Date().timeIntervalSince1970
        if t - dernier < 1.0 / 30.0 { return }
        dernier = t
        let m = f.transform
        let z = m.columns.2   // l'axe qui sort du visage
        var o: [String: Any] = ["t": t * 1000, "lacet": Double(atan2(z.x, z.z)), "tangage": Double(asin(max(-1, min(1, z.y)))),
                                "roulis": Double(atan2(m.columns.0.y, m.columns.1.y)),
                                "cligneG": f.blendShapes[.eyeBlinkLeft]?.doubleValue ?? 0, "cligneD": f.blendShapes[.eyeBlinkRight]?.doubleValue ?? 0]
        if let cam = session.currentFrame?.camera {
            let inv = cam.transform.inverse
            let oc = inv * m.columns.3
            let pc = inv * (m * simd_float4(f.lookAtPoint.x, f.lookAtPoint.y, f.lookAtPoint.z, 1))
            let d = pc - oc
            if abs(d.z) > 0.0001 { let k = -oc.z / d.z; if k > 0 { o["x"] = Double(oc.x + k * d.x); o["y"] = Double(oc.y + k * d.y) } }
        }
        notifyListeners("visage", data: o)
    }
    public func session(_ session: ARSession, didFailWithError error: Error) { notifyListeners("etat", data: ["erreur": error.localizedDescription]) }
    public func sessionWasInterrupted(_ session: ARSession) { notifyListeners("etat", data: ["interrompu": true]) }
}
#endif

#if !PLOXI0N_SANS_AR
@objc(PloxiAR)
public class PloxiAR: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiAR"
    public let jsName = "PloxiAR"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "disponible", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ouvrir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "fermer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "scannerPiece", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "capturerObjet", returnType: CAPPluginReturnPromise),
    ]
    private weak var ecran: TerraxVC?

    static func dossier(_ nom: String) -> URL? {
        guard let docs = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else { return nil }
        let d = docs.appendingPathComponent("terrax", isDirectory: true).appendingPathComponent(nom, isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }
    static var carteChambre: URL? { dossier("chambre")?.appendingPathComponent("chambre.arworldmap") }

    @objc func disponible(_ call: CAPPluginCall) {
        var piece = false
        #if canImport(RoomPlan)
        if #available(iOS 16.0, *) { piece = RoomCaptureSession.isSupported }
        #endif
        let carte = PloxiAR.carteChambre.map { FileManager.default.fileExists(atPath: $0.path) } ?? false
        let base: [String: Any] = [
            "ar": ARWorldTrackingConfiguration.isSupported,
            "lidar": ARWorldTrackingConfiguration.supportsSceneReconstruction(.mesh),
            "piece": piece,
            "chambre": carte,
            "pieces": PloxiAR.dossier("pieces")?.path ?? "",
            "objets": PloxiAR.dossier("objets")?.path ?? "",
        ]
        // ObjectCaptureSession.isSupported ne se lit que sur l'acteur principal
        Task { @MainActor in
            var d = base
            var objet = false
            if #available(iOS 17.0, *) { objet = ObjectCaptureSession.isSupported && PhotogrammetrySession.isSupported }
            d["objet"] = objet
            call.resolve(d)
        }
    }

    @objc func ouvrir(_ call: CAPPluginCall) {
        guard ARWorldTrackingConfiguration.isSupported else { call.reject("l'AR n'est pas sur cet appareil"); return }
        let objets = call.getArray("objets", JSObject.self) ?? []
        let chambre = call.getString("mode") == "chambre"
        let emojis = call.getArray("emojis", String.self) ?? []
        let maillage = call.getBool("maillage") ?? false
        let modeles = call.getArray("modeles", JSObject.self) ?? []
        DispatchQueue.main.async {
            guard let hote = self.bridge?.viewController else { call.reject("AR : pas de page"); return }
            if self.ecran != nil { call.reject("l'AR est déjà ouverte"); return }
            let vc = TerraxVC()
            vc.chambre = chambre
            vc.objets = objets
            if !emojis.isEmpty { vc.emojis = emojis }
            vc.maillageVisible = maillage
            vc.modeles = modeles
            vc.surEvenement = { [weak self] d in self?.notifyListeners("ar", data: d) }
            vc.modalPresentationStyle = .fullScreen
            self.ecran = vc
            hote.present(vc, animated: true)
            call.resolve(["ok": true])
        }
    }

    @objc func fermer(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.ecran?.fermer()
            call.resolve(["ok": true])
        }
    }

    @objc func scannerPiece(_ call: CAPPluginCall) {
        #if canImport(RoomPlan)
        if #available(iOS 16.0, *) {
            guard RoomCaptureSession.isSupported else { call.reject("le scan de pièce demande le LiDAR (iPhone Pro, iPad Pro)"); return }
            DispatchQueue.main.async {
                guard let hote = self.bridge?.viewController else { call.reject("scan : pas de page"); return }
                let vc = PieceVC()
                vc.modalPresentationStyle = .fullScreen
                vc.fini = { u, erreur in
                    if let u = u { call.resolve(["nom": u.lastPathComponent, "chemin": u.path]) } else { call.reject(erreur ?? "scan annulé") }
                }
                hote.present(vc, animated: true)
            }
            return
        }
        #endif
        call.reject("le scan de pièce demande iOS 16 et le LiDAR")
    }

    @objc func capturerObjet(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else { call.reject("la capture d'objet demande iOS 17 et le LiDAR"); return }
        Task { @MainActor in
            guard ObjectCaptureSession.isSupported, PhotogrammetrySession.isSupported else {
                call.reject("la capture d'objet demande le LiDAR (iPhone 12 Pro ou plus récent)"); return
            }
            guard let hote = self.bridge?.viewController else { call.reject("capture : pas de page"); return }
            let vc = ObjetVC()
            vc.modalPresentationStyle = .fullScreen
            vc.fini = { u, erreur in
                if let u = u { call.resolve(["nom": u.lastPathComponent, "chemin": u.path]) } else { call.reject(erreur ?? "capture annulée") }
            }
            hote.present(vc, animated: true)
        }
    }
}

// ◎ (0.99.77, docs/TERRAX.md, la quête « ar-partage ») L'AR À PLUSIEURS : les iPhone autour qui ouvrent le terrax (MultipeerConnectivity, le
// service « ploxi-ar ») s'échangent les données de collaboration d'ARKit : leurs cartes du réel se rejoignent, les objets posés (des ARAnchor
// nommés « tx|id|emoji|texte ») apparaissent chez chacun au même endroit, et chacun voit où sont les autres (un kion magenta). Sans réseau.
final class TerraxEnsemble: NSObject, MCSessionDelegate, MCNearbyServiceAdvertiserDelegate, MCNearbyServiceBrowserDelegate {
    private let service = "ploxi-ar"
    private let moi: MCPeerID
    private let lien: MCSession
    private let annonce: MCNearbyServiceAdvertiser
    private let cherche: MCNearbyServiceBrowser
    var recu: ((ARSession.CollaborationData) -> Void)?
    var pairs: ((Int) -> Void)?

    override init() {
        moi = MCPeerID(displayName: "terrax·" + String(Int.random(in: 100000...999999)))
        lien = MCSession(peer: moi, securityIdentity: nil, encryptionPreference: .required)
        annonce = MCNearbyServiceAdvertiser(peer: moi, discoveryInfo: nil, serviceType: service)
        cherche = MCNearbyServiceBrowser(peer: moi, serviceType: service)
        super.init()
        lien.delegate = self
        annonce.delegate = self
        cherche.delegate = self
        annonce.startAdvertisingPeer()
        cherche.startBrowsingForPeers()
    }
    func envoyer(_ d: ARSession.CollaborationData) {
        if lien.connectedPeers.isEmpty { return }
        guard let data = try? NSKeyedArchiver.archivedData(withRootObject: d, requiringSecureCoding: true) else { return }
        try? lien.send(data, toPeers: lien.connectedPeers, with: d.priority == .critical ? .reliable : .unreliable)
    }
    func arreter() {
        annonce.stopAdvertisingPeer()
        cherche.stopBrowsingForPeers()
        lien.disconnect()
    }
    func session(_ session: MCSession, peer peerID: MCPeerID, didChange state: MCSessionState) {
        let n = session.connectedPeers.count
        DispatchQueue.main.async { self.pairs?(n) }
    }
    func session(_ session: MCSession, didReceive data: Data, fromPeer peerID: MCPeerID) {
        guard let d = try? NSKeyedUnarchiver.unarchivedObject(ofClass: ARSession.CollaborationData.self, from: data) else { return }
        DispatchQueue.main.async { self.recu?(d) }
    }
    func session(_ session: MCSession, didReceive stream: InputStream, withName streamName: String, fromPeer peerID: MCPeerID) {}
    func session(_ session: MCSession, didStartReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, with progress: Progress) {}
    func session(_ session: MCSession, didFinishReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, at localURL: URL?, withError error: Error?) {}
    func advertiser(_ advertiser: MCNearbyServiceAdvertiser, didReceiveInvitationFromPeer peerID: MCPeerID, withContext context: Data?, invitationHandler: @escaping (Bool, MCSession?) -> Void) {
        invitationHandler(lien.connectedPeers.count < 7, lien)
    }
    // on n'invite que ceux dont le nom est plus grand : jamais deux invitations croisées
    func browser(_ browser: MCNearbyServiceBrowser, foundPeer peerID: MCPeerID, withDiscoveryInfo info: [String: String]?) {
        if moi.displayName < peerID.displayName && lien.connectedPeers.count < 7 { browser.invitePeer(peerID, to: lien, withContext: nil, timeout: 20) }
    }
    func browser(_ browser: MCNearbyServiceBrowser, lostPeer peerID: MCPeerID) {}
}

// l'écran de l'AR : une ARView (RealityKit) sans configuration automatique, le guide d'Apple (ARCoachingOverlayView) par-dessus.
// ⚡ (0.99.76, RS-7 : « améliorer le terrax, c'est la partie AR, actuellement c'est pas encore ça, il faut vraiment le power up ») :
//   - LE TERRION VISIBLE (« l'impression de regarder une version 3D du réel ») : le maillage du LiDAR rendu en hologramme cyan (ARMeshAnchor →
//     MeshDescriptor), ou les surfaces trouvées (ARPlaneAnchor) sans LiDAR ; ◇ le montre ou le cache ;
//   - DES IONS 3D : chaque objet est un kion (l'octaèdre du lexique) qui tourne et flotte, son emoji au-dessus ; loin, un faisceau pour le voir ;
//   - LE RADAR : au bord de l'écran, une flèche et la distance de chaque objet hors du champ ;
//   - TROUVER : s'approcher à moins de 2,5 m d'un objet (à la Pokémon Go) → « trouvé », un retour haptique, la quête avance ;
//   - POSER SANS FEUILLE : un réticule sur le réel au centre, la palette en bas (l'emoji choisi), « ◇ poser » ; ✎ pour ajouter un texte ;
//   - DEUX DOIGTS : déplacer, tourner, agrandir un objet posé (gardé à sa nouvelle place) ;
//   - ◉ une photo de l'AR dans tes Photos ; la lumière du réel sur les modèles 3D (environmentTexturing).
final class TerraxVC: UIViewController, ARSessionDelegate, ARCoachingOverlayViewDelegate {
    var chambre = false
    var objets: [JSObject] = []
    var emojis: [String] = ["✨", "🌳", "🗿", "🤖", "🪑", "🎵", "💡", "🍄"]
    var maillageVisible = true
    var modeles: [JSObject] = []   // tes objets 3D (Object Capture) : { nom, texte }, proposés quand on pose
    var surEvenement: (([String: Any]) -> Void)?
    private var vue: ARView!
    private var abonnement: Cancellable?
    private var etiquettes: [ModelEntity] = []
    private var chargements: [AnyCancellable] = []   // les modèles 3D chargés hors du fil principal
    private var infos: [String: (String, String)] = [:]
    private let etat = UILabel()
    private var lance = false
    private var carteChargee = false
    private var retrouvee = true
    private var ferme = false
    // ⚡ (0.99.76)
    private var ions: [String: (ModelEntity, Float, Float)] = [:]   // id → (le kion, sa hauteur, sa phase)
    private var corps: [String: ModelEntity] = [:]                  // id → le corps (ce qu'on touche et déplace)
    private var aTrouver = Set<String>()
    private var trouves = Set<String>()
    private var maillages: [UUID: (AnchorEntity, TimeInterval)] = [:]
    private var plans: [UUID: AnchorEntity] = [:]
    private var terrionVisible = true
    private var reticule: AnchorEntity?
    private var surReel = false
    private var choix = "✨"
    private var avecTexte = false
    private var boutonsPalette: [UIButton] = []
    private let radar = CAShapeLayer()
    private var etiquettesRadar: [UILabel] = []
    private var derRadar: TimeInterval = 0
    private var derReticule: TimeInterval = 0
    private let t0 = CACurrentMediaTime()
    private var ensemble: TerraxEnsemble?   // ◎ (0.99.77) l'AR à plusieurs
    private var participants: [UUID: AnchorEntity] = [:]

    override var prefersStatusBarHidden: Bool { true }

    // le kion : un octaèdre, ses faces dans les deux sens (visible de partout, quel que soit le rendu des faces arrière) ; fait sur le fil principal
    private lazy var kion: MeshResource? = {
        var d = MeshDescriptor(name: "kion")
        let h: Float = 0.5, r: Float = 0.32
        d.positions = MeshBuffers.Positions([SIMD3<Float>(0, h, 0), SIMD3<Float>(r, 0, 0), SIMD3<Float>(0, 0, r), SIMD3<Float>(-r, 0, 0),
                                             SIMD3<Float>(0, 0, -r), SIMD3<Float>(0, -h, 0)])
        let f: [UInt32] = [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 1]
        var deux = f
        var i = 0
        while i < f.count { deux.append(contentsOf: [f[i], f[i + 2], f[i + 1]]); i += 3 }
        d.primitives = .triangles(deux)
        return try? MeshResource.generate(from: [d])
    }()
    static let cyan = UIColor(red: 0, green: 0.9, blue: 1, alpha: 1)
    static func couleur(_ s: String?) -> UIColor {
        guard let s = s, s.count == 7, s.hasPrefix("#"), let v = UInt32(s.dropFirst(), radix: 16) else { return cyan }
        return UIColor(red: CGFloat((v >> 16) & 0xff) / 255, green: CGFloat((v >> 8) & 0xff) / 255, blue: CGFloat(v & 0xff) / 255, alpha: 1)
    }
    static func voile(_ c: UIColor, _ a: Float) -> UnlitMaterial {
        var m = UnlitMaterial(color: c)
        m.blending = .transparent(opacity: .init(floatLiteral: a))
        return m
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        vue = ARView(frame: view.bounds, cameraMode: .ar, automaticallyConfigureSession: false)
        vue.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        vue.session.delegate = self
        view.addSubview(vue)
        radar.frame = view.bounds
        radar.fillColor = TerraxVC.cyan.withAlphaComponent(0.85).cgColor
        vue.layer.addSublayer(radar)
        let guide = ARCoachingOverlayView(frame: view.bounds)
        guide.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        guide.session = vue.session
        guide.goal = .tracking
        guide.activatesAutomatically = true
        guide.delegate = self
        vue.addSubview(guide)
        etat.textColor = .white
        etat.font = .systemFont(ofSize: 14, weight: .semibold)
        etat.textAlignment = .center
        etat.numberOfLines = 2
        etat.backgroundColor = UIColor(white: 0, alpha: 0.45)
        etat.layer.cornerRadius = 14
        etat.clipsToBounds = true
        etat.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(etat)
        let g = view.safeAreaLayoutGuide
        let croix = bouton("✕", #selector(toucheFermer))
        let photo = bouton("◉", #selector(prendrePhoto))
        if !chambre {
            let plusieurs = bouton("◎", #selector(basculerEnsemble))
            plusieurs.topAnchor.constraint(equalTo: photo.bottomAnchor, constant: 10).isActive = true
            plusieurs.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12).isActive = true
        }
        NSLayoutConstraint.activate([
            croix.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            croix.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12),
            photo.topAnchor.constraint(equalTo: croix.bottomAnchor, constant: 10),
            photo.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12),
            etat.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            etat.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 12),
            etat.trailingAnchor.constraint(equalTo: croix.leadingAnchor, constant: -10),
            etat.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
        ])
        // la palette : l'emoji choisi, ✎ (un texte), ◇ poser ; au-dessus : le terrion, la nouvelle chambre
        let palette = UIStackView()
        palette.axis = .horizontal
        palette.spacing = 6
        let defile = UIScrollView()
        defile.showsHorizontalScrollIndicator = false
        defile.translatesAutoresizingMaskIntoConstraints = false
        defile.backgroundColor = UIColor(white: 0, alpha: 0.4)
        defile.layer.cornerRadius = 24
        palette.translatesAutoresizingMaskIntoConstraints = false
        defile.addSubview(palette)
        view.addSubview(defile)
        choix = emojis.first ?? "✨"
        for e in emojis.prefix(12) {
            let b = UIButton(type: .system)
            b.setTitle(e, for: .normal)
            b.titleLabel?.font = .systemFont(ofSize: 26)
            b.layer.cornerRadius = 20
            b.layer.borderColor = TerraxVC.cyan.cgColor
            b.layer.borderWidth = e == choix ? 2 : 0
            b.widthAnchor.constraint(equalToConstant: 44).isActive = true
            b.heightAnchor.constraint(equalToConstant: 44).isActive = true
            b.addTarget(self, action: #selector(choisirEmoji(_:)), for: .touchUpInside)
            palette.addArrangedSubview(b)
            boutonsPalette.append(b)
        }
        let poserB = bouton("  ◇ poser  ", #selector(poserIci))
        poserB.backgroundColor = TerraxVC.cyan.withAlphaComponent(0.85)
        poserB.setTitleColor(.black, for: .normal)
        let texteB = bouton("✎", #selector(basculerTexte))
        NSLayoutConstraint.activate([
            poserB.centerXAnchor.constraint(equalTo: g.centerXAnchor),
            poserB.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -12),
            texteB.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12),
            texteB.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -12),
            defile.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 10),
            defile.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -10),
            defile.bottomAnchor.constraint(equalTo: poserB.topAnchor, constant: -10),
            defile.heightAnchor.constraint(equalToConstant: 52),
            palette.leadingAnchor.constraint(equalTo: defile.contentLayoutGuide.leadingAnchor, constant: 4),
            palette.trailingAnchor.constraint(equalTo: defile.contentLayoutGuide.trailingAnchor, constant: -4),
            palette.topAnchor.constraint(equalTo: defile.contentLayoutGuide.topAnchor, constant: 4),
            palette.bottomAnchor.constraint(equalTo: defile.contentLayoutGuide.bottomAnchor, constant: -4),
            palette.heightAnchor.constraint(equalTo: defile.frameLayoutGuide.heightAnchor, constant: -8),
        ])
        terrionVisible = maillageVisible
        let terrionB = bouton("  ◇ terrion  ", #selector(basculerTerrion))
        terrionB.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 12).isActive = true
        terrionB.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -12).isActive = true
        if chambre {
            let b = bouton("  ↺ nouvelle chambre  ", #selector(nouvelleChambre))
            b.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12).isActive = true
            b.bottomAnchor.constraint(equalTo: defile.topAnchor, constant: -10).isActive = true
        }
        // le réticule : un disque posé sur le réel, au centre de l'écran
        var mr = UnlitMaterial(color: TerraxVC.cyan)
        mr.blending = .transparent(opacity: .init(floatLiteral: 0.55))
        let disque = ModelEntity(mesh: .generatePlane(width: 0.16, depth: 0.16, cornerRadius: 0.08), materials: [mr])
        let r = AnchorEntity(world: .zero)
        r.addChild(disque)
        r.isEnabled = false
        vue.scene.addAnchor(r)
        reticule = r
        vue.addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(toucher(_:))))
        abonnement = vue.scene.subscribe(to: SceneEvents.Update.self) { [weak self] _ in self?.tourner() }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        radar.frame = vue.bounds
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if lance { return }
        lance = true
        lancer(neuve: false)
    }

    private func bouton(_ titre: String, _ action: Selector) -> UIButton {
        let b = UIButton(type: .system)
        b.setTitle(titre, for: .normal)
        b.setTitleColor(.white, for: .normal)
        b.titleLabel?.font = .systemFont(ofSize: 16, weight: .bold)
        b.backgroundColor = UIColor(white: 0, alpha: 0.45)
        b.layer.cornerRadius = 22
        b.translatesAutoresizingMaskIntoConstraints = false
        b.addTarget(self, action: action, for: .touchUpInside)
        view.addSubview(b)
        b.widthAnchor.constraint(greaterThanOrEqualToConstant: 44).isActive = true
        b.heightAnchor.constraint(equalToConstant: 44).isActive = true
        return b
    }

    private func dire(_ t: String) { etat.text = "  " + t + "  " }

    // la session : la terre alignée sur la gravité et le nord ; la chambre sur la gravité, avec sa carte gardée (ARWorldMap)
    private func lancer(neuve: Bool) {
        let c = ARWorldTrackingConfiguration()
        c.worldAlignment = chambre ? .gravity : .gravityAndHeading
        c.planeDetection = [.horizontal, .vertical]
        c.environmentTexturing = .automatic
        c.isCollaborationEnabled = ensemble != nil && !chambre
        if ARWorldTrackingConfiguration.supportsSceneReconstruction(.mesh) {
            c.sceneReconstruction = .mesh
            vue.environment.sceneUnderstanding.options.insert(.occlusion)
        }
        if ARWorldTrackingConfiguration.supportsFrameSemantics(.personSegmentationWithDepth) {
            c.frameSemantics.insert(.personSegmentationWithDepth)
        }
        carteChargee = false
        if chambre, !neuve, let u = PloxiAR.carteChambre, FileManager.default.fileExists(atPath: u.path) {
            if let data = try? Data(contentsOf: u), let carte = try? NSKeyedUnarchiver.unarchivedObject(ofClass: ARWorldMap.self, from: data) {
                c.initialWorldMap = carte
                carteChargee = true
            } else {
                try? FileManager.default.removeItem(at: u)   // illisible : une chambre neuve, les places de la page sont oubliées
                surEvenement?(["type": "chambre-neuve"])
            }
        }
        retrouvee = !carteChargee
        if !carteChargee {
            if chambre { objets = [] }   // sans sa carte, les places gardées de la chambre ne veulent plus rien dire
            ajouterTous()
        }
        vue.session.run(c, options: neuve ? [.resetTracking, .removeExistingAnchors] : [])
        dire(carteChargee ? "je retrouve ta chambre : regarde autour, doucement" : resume())
    }

    private func resume() -> String {
        if chambre { return "ta chambre · à toi seul · vise une surface, ◇ poser" }
        let reste = aTrouver.subtracting(trouves).count
        return "\(corps.count) autour de toi" + (reste > 0 ? " · \(reste) à trouver" : "") + " · vise le réel, ◇ poser"
    }

    private func ajouterTous() {
        for o in objets {
            let x = Float(o["x"] as? Double ?? 0), y = Float(o["y"] as? Double ?? 0), z = Float(o["z"] as? Double ?? 0)
            let id = o["id"] as? String ?? "", texte = o["texte"] as? String ?? "", p = SIMD3<Float>(x, y, z)
            if !chambre && !id.isEmpty { aTrouver.insert(id) }
            if let nom = o["modele"] as? String, !nom.isEmpty, poserModele(id: id, nom: nom, texte: texte, en: p, rot: Float(o["rot"] as? Double ?? 0)) { continue }
            poser(id: id, emoji: o["emoji"] as? String ?? "✨", texte: texte, en: p, taille: Float(o["taille"] as? Double ?? 0.5), couleur: TerraxVC.couleur(o["couleur"] as? String))
        }
        objets = []
    }

    // deux doigts sur un objet : le déplacer, le tourner, l'agrandir ; au relâcher, sa nouvelle place part à la page
    private func gestes(_ e: ModelEntity) {
        for g in vue.installGestures([.translation, .rotation, .scale], for: e) { g.addTarget(self, action: #selector(geste(_:))) }
    }
    @objc private func geste(_ g: UIGestureRecognizer) {
        guard g.state == .ended, let eg = g as? EntityGestureRecognizer, let e = eg.entity, !e.name.isEmpty else { return }
        let p = e.position(relativeTo: nil)
        let q = e.orientation(relativeTo: nil)
        let rot = Double(2 * atan2(q.imag.y, q.real))
        surEvenement?(["type": "deplace", "id": e.name, "x": Double(p.x), "y": Double(p.y), "z": Double(p.z), "rot": rot, "echelle": Double(e.scale.x)])
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
    }

    // un objet 3D à toi (Object Capture) : le vrai modèle, à l'échelle 1, posé SUR le point (le bas du modèle), tourné comme à la pose
    @discardableResult
    private func poserModele(id: String, nom: String, texte: String, en p: SIMD3<Float>, rot: Float) -> Bool {
        guard let u = PloxiAR.dossier("objets")?.appendingPathComponent(nom), FileManager.default.fileExists(atPath: u.path) else { return false }
        infos[id] = ("📦", texte)
        Entity.loadModelAsync(contentsOf: u).sink(receiveCompletion: { [weak self] fin in
            if case .failure = fin { self?.poser(id: id, emoji: "📦", texte: texte, en: p, taille: 0.3, couleur: TerraxVC.cyan) }
        }, receiveValue: { [weak self] e in
            guard let self = self, !self.ferme else { return }
            e.name = id
            e.generateCollisionShapes(recursive: true)
            let q = simd_quatf(angle: rot, axis: SIMD3<Float>(0, 1, 0))
            let b = e.visualBounds(relativeTo: e)
            e.orientation = q
            e.position = q.act(SIMD3<Float>(-b.center.x, -b.min.y, -b.center.z))
            let ancre = AnchorEntity(world: p)
            ancre.addChild(e)
            self.vue.scene.addAnchor(ancre)
            self.corps[id] = e
            self.gestes(e)
        }).store(in: &chargements)
        return true
    }

    // un objet : le corps (ce qu'on touche, déplace) ; dedans, le kion qui tourne et l'étiquette (l'emoji, le texte) tournée vers toi ;
    // loin (plus de 15 m), un faisceau vertical pour le trouver
    private func poser(id: String, emoji: String, texte: String, en p: SIMD3<Float>, taille: Float, couleur: UIColor, ancreAR: ARAnchor? = nil) {
        guard let image = TerraxVC.etiquette(emoji, texte),
              let tex = try? TextureResource.generate(from: image, withName: nil, options: .init(semantic: .color)) else { return }
        var m = UnlitMaterial()
        m.color = .init(tint: UIColor.white.withAlphaComponent(0.999), texture: .init(tex))
        m.blending = .transparent(opacity: .init(floatLiteral: 1.0))
        let t = max(0.15, min(taille, 12))
        let c = ModelEntity()
        c.name = id
        c.collision = CollisionComponent(shapes: [.generateBox(size: SIMD3<Float>(t, t * 2.2, t))])
        c.position = SIMD3<Float>(0, t * 1.1, 0)
        if let k = kion {
            let ion = ModelEntity(mesh: k, materials: [TerraxVC.voile(couleur, 0.85)])
            ion.scale = SIMD3<Float>(repeating: t * 0.7)
            let h = -t * 0.55
            ion.position = SIMD3<Float>(0, h, 0)
            c.addChild(ion)
            ions[id] = (ion, h, Float(abs(id.hashValue % 628)) / 100)
        }
        let e = ModelEntity(mesh: .generatePlane(width: t, height: t * 1.2), materials: [m])
        e.position = SIMD3<Float>(0, t * 0.45, 0)
        c.addChild(e)
        let ancre = ancreAR.map { AnchorEntity(anchor: $0) } ?? AnchorEntity(world: p)
        ancre.addChild(c)
        let cam = vue.cameraTransform.translation
        if simd_distance(cam, p) > 15 {
            let faisceau = ModelEntity(mesh: .generateBox(size: SIMD3<Float>(t * 0.06, 40, t * 0.06)), materials: [TerraxVC.voile(couleur, 0.28)])
            faisceau.position = SIMD3<Float>(0, 20, 0)
            ancre.addChild(faisceau)
        }
        vue.scene.addAnchor(ancre)
        etiquettes.append(e)
        corps[id] = c
        infos[id] = (emoji, texte)
        gestes(c)
    }

    static func etiquette(_ emoji: String, _ texte: String) -> CGImage? {
        let f = UIGraphicsImageRendererFormat.default()
        f.scale = 2
        f.opaque = false
        let l: CGFloat = 200, h: CGFloat = 240
        let image = UIGraphicsImageRenderer(size: CGSize(width: l, height: h), format: f).image { _ in
            let centre = NSMutableParagraphStyle()
            centre.alignment = .center
            (emoji as NSString).draw(in: CGRect(x: 0, y: 4, width: l, height: 146), withAttributes: [.font: UIFont.systemFont(ofSize: 118), .paragraphStyle: centre])
            if texte.isEmpty { return }
            let pastille = CGRect(x: 6, y: 156, width: l - 12, height: 78)
            UIColor(white: 0.04, alpha: 0.7).setFill()
            UIBezierPath(roundedRect: pastille, cornerRadius: 20).fill()
            (texte as NSString).draw(in: pastille.insetBy(dx: 10, dy: 8), withAttributes: [.font: UIFont.systemFont(ofSize: 21, weight: .semibold), .foregroundColor: UIColor.white, .paragraphStyle: centre])
        }
        return image.cgImage
    }

    // à chaque image : les étiquettes te font face, les kions tournent et flottent ; s'approcher d'un objet le trouve ;
    // 10 fois par seconde : le radar et le réticule
    private func tourner() {
        if ferme { return }
        let cam = vue.cameraTransform.translation
        for e in etiquettes {
            let p = e.position(relativeTo: nil)
            e.setOrientation(simd_quatf(angle: atan2(cam.x - p.x, cam.z - p.z), axis: SIMD3<Float>(0, 1, 0)), relativeTo: nil)
        }
        let t = Float(CACurrentMediaTime() - t0)
        for (_, x) in ions {
            x.0.orientation = simd_quatf(angle: t * 0.9 + x.2, axis: SIMD3<Float>(0, 1, 0))
            x.0.position = SIMD3<Float>(0, x.1 + 0.04 * sin(t * 2 + x.2), 0)
        }
        for id in aTrouver.subtracting(trouves) {
            guard let c = corps[id] else { continue }
            if simd_distance(cam, c.position(relativeTo: nil)) < 2.5 { trouver(id) }
        }
        let maintenant = CACurrentMediaTime()
        if maintenant - derRadar > 0.1 { derRadar = maintenant; dessinerRadar(cam) }
        if maintenant - derReticule > 0.1 { derReticule = maintenant; placerReticule() }
    }

    private func trouver(_ id: String) {
        trouves.insert(id)
        UINotificationFeedbackGenerator().notificationOccurred(.success)
        if let x = ions[id] {
            var tr = x.0.transform
            tr.scale *= 1.8
            x.0.move(to: tr, relativeTo: x.0.parent, duration: 0.35)
        }
        let texte = infos[id].map { $0.0 + ($0.1.isEmpty ? "" : " " + $0.1) } ?? ""
        dire("◇ trouvé " + texte + " · " + resume())
        surEvenement?(["type": "trouve", "id": id])
    }

    // le radar : chaque objet hors de l'écran → une flèche au bord, vers lui, et sa distance
    private func dessinerRadar(_ cam: SIMD3<Float>) {
        let b = vue.bounds, centre = CGPoint(x: b.midX, y: b.midY)
        let m = vue.cameraTransform.matrix.inverse
        let chemin = UIBezierPath()
        var n = 0
        for (id, c) in corps {
            if n >= 8 { break }
            let p = c.position(relativeTo: nil)
            if let s = vue.project(p), b.insetBy(dx: 24, dy: 60).contains(s) {
                let l = m * SIMD4<Float>(p.x, p.y, p.z, 1)
                if l.z < 0 { continue }   // devant toi, à l'écran : pas de flèche
            }
            let l = m * SIMD4<Float>(p.x, p.y, p.z, 1)
            let a = CGFloat(atan2(l.x, -l.z))
            let rx = b.width / 2 - 26, ry = b.height / 2 - 90
            let pt = CGPoint(x: centre.x + sin(a) * rx, y: centre.y - cos(a) * ry)
            let d: CGFloat = 11
            let pointe = CGPoint(x: pt.x + sin(a) * d, y: pt.y - cos(a) * d)
            let g = CGPoint(x: pt.x + cos(a) * d * 0.7, y: pt.y + sin(a) * d * 0.7)
            let dr = CGPoint(x: pt.x - cos(a) * d * 0.7, y: pt.y - sin(a) * d * 0.7)
            chemin.move(to: pointe)
            chemin.addLine(to: g)
            chemin.addLine(to: dr)
            chemin.close()
            if etiquettesRadar.count <= n {
                let lb = UILabel()
                lb.font = .monospacedSystemFont(ofSize: 11, weight: .bold)
                lb.textColor = TerraxVC.cyan
                lb.textAlignment = .center
                vue.addSubview(lb)
                etiquettesRadar.append(lb)
            }
            let dist = simd_distance(cam, p)
            let lb = etiquettesRadar[n]
            lb.isHidden = false
            lb.text = (infos[id]?.0 ?? "") + " " + (dist < 1000 ? "\(Int(dist)) m" : String(format: "%.1f km", dist / 1000))
            lb.sizeToFit()
            lb.center = CGPoint(x: pt.x - sin(a) * 22, y: pt.y + cos(a) * 22)
            n += 1
        }
        radar.path = chemin.cgPath
        var i = n
        while i < etiquettesRadar.count { etiquettesRadar[i].isHidden = true; i += 1 }
    }

    // le réticule : le réel au centre de l'écran (une surface, sinon rien)
    private func placerReticule() {
        guard let r = reticule else { return }
        let centre = CGPoint(x: vue.bounds.midX, y: vue.bounds.midY)
        if let h = vue.raycast(from: centre, allowing: .estimatedPlane, alignment: .any).first {
            r.transform = Transform(matrix: h.worldTransform)
            r.isEnabled = true
            surReel = true
        } else {
            r.isEnabled = false
            surReel = false
        }
    }

    @objc private func choisirEmoji(_ b: UIButton) {
        choix = b.title(for: .normal) ?? "✨"
        for x in boutonsPalette { x.layer.borderWidth = x === b ? 2 : 0 }
        UISelectionFeedbackGenerator().selectionChanged()
    }
    @objc private func basculerTexte() {
        avecTexte.toggle()
        dire(avecTexte ? "✎ chaque pose te demandera un texte" : resume())
    }
    @objc private func poserIci() {
        if ferme { return }
        guard retrouvee else { dire("je retrouve d'abord ta chambre : regarde autour"); return }
        var p: SIMD3<Float>
        if surReel, let r = reticule {
            p = r.position(relativeTo: nil)
        } else {
            let m = vue.cameraTransform.matrix
            let devant = -SIMD3<Float>(m.columns.2.x, m.columns.2.y, m.columns.2.z)
            p = vue.cameraTransform.translation + devant * 1.5
        }
        if avecTexte { choisir(p) } else { poserChoix(p, texte: "") }
    }
    private func poserChoix(_ p: SIMD3<Float>, texte: String) {
        let id = "tx" + String(Int(Date().timeIntervalSince1970 * 1000), radix: 36)
        poser(id: id, emoji: choix, texte: texte, en: p, taille: chambre ? 0.25 : 0.5, couleur: TerraxVC.cyan)
        if ensemble != nil {   // ◎ à plusieurs : une ancre nommée, qu'ARKit partage avec les autres iPhone
            var m = matrix_identity_float4x4
            m.columns.3 = SIMD4<Float>(p.x, p.y, p.z, 1)
            let nom = ["tx", id, choix, String(texte.prefix(80)).replacingOccurrences(of: "|", with: " ")].joined(separator: "|")
            vue.session.add(anchor: ARAnchor(name: nom, transform: m))
        }
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        surEvenement?(["type": "pose", "id": id, "x": Double(p.x), "y": Double(p.y), "z": Double(p.z), "emoji": choix, "texte": texte])
        dire(resume())
    }

    @objc private func toucher(_ geste: UITapGestureRecognizer) {
        if ferme { return }
        let pt = geste.location(in: vue)
        if let e = vue.entity(at: pt), let id = idDe(e), let i = infos[id] {
            surEvenement?(["type": "touche", "id": id])
            let a = UIAlertController(title: i.0, message: i.1.isEmpty ? nil : i.1, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "ok", style: .default))
            present(a, animated: true)
            return
        }
        guard retrouvee else { dire("je retrouve d'abord ta chambre : regarde autour"); return }
        var p: SIMD3<Float>
        if let r = vue.raycast(from: pt, allowing: .estimatedPlane, alignment: .any).first {
            let c = r.worldTransform.columns.3
            p = SIMD3<Float>(c.x, c.y, c.z)
        } else {
            let m = vue.cameraTransform.matrix
            let devant = -SIMD3<Float>(m.columns.2.x, m.columns.2.y, m.columns.2.z)
            p = vue.cameraTransform.translation + devant * 1.5
        }
        if avecTexte { choisir(p) } else { poserChoix(p, texte: "") }
    }
    // l'objet touché : l'entité ou un de ses parents qui est un objet connu (un modèle 3D a ses propres sous-parties, avec leurs noms)
    private func idDe(_ e: Entity) -> String? {
        var x: Entity? = e
        while let y = x { if infos[y.name] != nil { return y.name }; x = y.parent }
        return nil
    }

    // poser avec un texte : la feuille d'iOS (un texte, puis l'emoji ; tes objets 3D)
    private func choisir(_ p: SIMD3<Float>) {
        let a = UIAlertController(title: "poser ici", message: chambre ? "dans ta chambre (à toi seul)" : "à cette place du réel", preferredStyle: .alert)
        let invite = chambre ? "quoi ? (ton robot, ton meuble…)" : "qu'est-ce qu'il y a ici ?"
        a.addTextField { t in t.placeholder = invite }
        for e in [choix] + emojis.prefix(11).filter({ $0 != choix }) {
            a.addAction(UIAlertAction(title: e, style: .default) { [weak self, weak a] _ in
                guard let self = self else { return }
                let brut = a?.textFields?.first?.text ?? ""
                let texte = String(brut.trimmingCharacters(in: .whitespacesAndNewlines).prefix(280))
                self.choix = e
                self.poserChoix(p, texte: texte)
            })
        }
        // tes objets 3D : le vrai modèle, tourné vers toi
        for m in modeles.prefix(5) {
            guard let nom = m["nom"] as? String, !nom.isEmpty else { continue }
            let titre = "📦 " + ((m["texte"] as? String).map { String($0.prefix(30)) } ?? "ton objet 3D")
            a.addAction(UIAlertAction(title: titre, style: .default) { [weak self, weak a] _ in
                guard let self = self else { return }
                let brut = a?.textFields?.first?.text ?? ""
                var texte = String(brut.trimmingCharacters(in: .whitespacesAndNewlines).prefix(280))
                if texte.isEmpty { texte = m["texte"] as? String ?? "" }
                let id = "tx" + String(Int(Date().timeIntervalSince1970 * 1000), radix: 36)
                let cam = self.vue.cameraTransform.translation
                let rot = atan2(cam.x - p.x, cam.z - p.z)
                guard self.poserModele(id: id, nom: nom, texte: texte, en: p, rot: rot) else { self.dire("ce modèle 3D est introuvable"); return }
                UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                self.surEvenement?(["type": "pose", "id": id, "x": Double(p.x), "y": Double(p.y), "z": Double(p.z), "emoji": "📦", "texte": texte, "modele": nom, "rot": Double(rot)])
                self.dire(self.resume())
            })
        }
        a.addAction(UIAlertAction(title: "annuler", style: .cancel))
        present(a, animated: true)
    }

    // ◉ une photo de l'AR (le réel et ce que tu y as posé) dans tes Photos
    @objc private func prendrePhoto() {
        vue.snapshot(saveToHDR: false) { [weak self] image in
            guard let self = self, let image = image else { return }
            UIImageWriteToSavedPhotosAlbum(image, nil, nil, nil)
            UINotificationFeedbackGenerator().notificationOccurred(.success)
            self.dire("◉ dans tes Photos")
            self.surEvenement?(["type": "photo"])
        }
    }

    // ◇ le terrion : le réel en hologramme (le maillage du LiDAR, sinon les surfaces), montré ou caché
    @objc private func basculerTerrion() {
        terrionVisible.toggle()
        for (_, x) in maillages { x.0.isEnabled = terrionVisible }
        for (_, x) in plans { x.isEnabled = terrionVisible }
        dire(terrionVisible ? "◇ le terrion : le réel en 3D" : resume())
    }

    private func terrion(_ a: ARAnchor) {
        // ◎ un autre iPhone : où il est (un kion magenta), et ce qu'il a posé (une ancre « tx|id|emoji|texte »)
        if a is ARParticipantAnchor {
            if participants[a.identifier] == nil, let k = kion {
                let ion = ModelEntity(mesh: k, materials: [TerraxVC.voile(TerraxVC.couleur("#ff3df2"), 0.9)])
                ion.scale = SIMD3<Float>(repeating: 0.12)
                let ancre = AnchorEntity(anchor: a)
                ancre.addChild(ion)
                vue.scene.addAnchor(ancre)
                participants[a.identifier] = ancre
                UINotificationFeedbackGenerator().notificationOccurred(.success)
            }
            return
        }
        if let nom = a.name, nom.hasPrefix("tx|"), a.sessionIdentifier != vue.session.identifier {
            let parts = nom.components(separatedBy: "|")
            if parts.count >= 3, corps[parts[1]] == nil {
                let c3 = a.transform.columns.3
                poser(id: parts[1], emoji: parts[2], texte: parts.count > 3 ? parts[3] : "", en: SIMD3<Float>(c3.x, c3.y, c3.z), taille: 0.5, couleur: TerraxVC.couleur("#ff3df2"), ancreAR: a)
                surEvenement?(["type": "pose-autre", "id": parts[1], "emoji": parts[2], "texte": parts.count > 3 ? parts[3] : ""])
            }
            return
        }
        if let m = a as? ARMeshAnchor {
            let maintenant = CACurrentMediaTime()
            if let x = maillages[a.identifier], maintenant - x.1 < 1.5 { return }
            guard let e = TerraxVC.maillage(m) else { return }
            let ancre = maillages[a.identifier]?.0 ?? AnchorEntity(anchor: m)
            for c in ancre.children.map({ $0 }) { c.removeFromParent() }
            ancre.addChild(e)
            ancre.isEnabled = terrionVisible
            if maillages[a.identifier] == nil { vue.scene.addAnchor(ancre) }
            maillages[a.identifier] = (ancre, maintenant)
            return
        }
        // sans LiDAR : les surfaces trouvées, un voile
        guard let p = a as? ARPlaneAnchor, !ARWorldTrackingConfiguration.supportsSceneReconstruction(.mesh) else { return }
        let ancre = plans[a.identifier] ?? AnchorEntity(anchor: p)
        for c in ancre.children.map({ $0 }) { c.removeFromParent() }
        let e = ModelEntity(mesh: .generatePlane(width: max(0.05, p.extent.x), depth: max(0.05, p.extent.z)), materials: [TerraxVC.voile(TerraxVC.cyan, 0.16)])
        e.position = SIMD3<Float>(p.center.x, 0, p.center.z)
        ancre.addChild(e)
        ancre.isEnabled = terrionVisible
        if plans[a.identifier] == nil { vue.scene.addAnchor(ancre) }
        plans[a.identifier] = ancre
    }

    // le maillage d'ARKit → un maillage de RealityKit (les sommets, les triangles), un voile cyan
    static func maillage(_ a: ARMeshAnchor) -> ModelEntity? {
        let g = a.geometry, v = g.vertices, f = g.faces
        if v.count == 0 || f.count == 0 { return nil }
        var pos: [SIMD3<Float>] = []
        pos.reserveCapacity(v.count)
        let vb = v.buffer.contents()
        for i in 0..<v.count {
            let q = vb.advanced(by: v.offset + v.stride * i).assumingMemoryBound(to: Float.self)
            pos.append(SIMD3<Float>(q[0], q[1], q[2]))
        }
        let n = f.count * f.indexCountPerPrimitive
        var idx: [UInt32] = []
        idx.reserveCapacity(n)
        let fb = f.buffer.contents()
        if f.bytesPerIndex == 4 {
            let q = fb.assumingMemoryBound(to: UInt32.self)
            for i in 0..<n { idx.append(q[i]) }
        } else {
            let q = fb.assumingMemoryBound(to: UInt16.self)
            for i in 0..<n { idx.append(UInt32(q[i])) }
        }
        var d = MeshDescriptor(name: "terrion")
        d.positions = MeshBuffers.Positions(pos)
        d.primitives = .triangles(idx)
        guard let mesh = try? MeshResource.generate(from: [d]) else { return nil }
        return ModelEntity(mesh: mesh, materials: [TerraxVC.voile(TerraxVC.cyan, 0.13)])
    }

    func session(_ session: ARSession, didOutputCollaborationData data: ARSession.CollaborationData) { ensemble?.envoyer(data) }

    // ◎ à plusieurs : chercher les iPhone autour (le même terrax ouvert), partager la carte du réel et les objets
    @objc private func basculerEnsemble() {
        if let e = ensemble {
            e.arreter()
            ensemble = nil
            for (_, x) in participants { x.removeFromParent() }
            participants.removeAll()
            dire("◎ seul de nouveau · " + resume())
        } else {
            let e = TerraxEnsemble()
            e.recu = { [weak self] d in self?.vue.session.update(with: d) }
            e.pairs = { [weak self] n in
                guard let self = self else { return }
                self.dire(n > 0 ? "◎ à plusieurs : \(n) iPhone avec toi · regardez le même endroit" : "◎ je cherche les iPhone autour (le terrax ouvert)")
                self.surEvenement?(["type": "ensemble", "n": n])
            }
            ensemble = e
            dire("◎ je cherche les iPhone autour (le terrax ouvert)")
        }
        lancer(neuve: false)
    }

    func session(_ session: ARSession, didAdd anchors: [ARAnchor]) { for a in anchors { terrion(a) } }
    func session(_ session: ARSession, didUpdate anchors: [ARAnchor]) { for a in anchors { terrion(a) } }
    func session(_ session: ARSession, didRemove anchors: [ARAnchor]) {
        for a in anchors {
            if let x = maillages.removeValue(forKey: a.identifier) { x.0.removeFromParent() }
            if let x = plans.removeValue(forKey: a.identifier) { x.removeFromParent() }
        }
    }

    @objc private func nouvelleChambre() {
        let a = UIAlertController(title: "nouvelle chambre ?", message: "la carte de ta chambre recommence : tes objets restent dans ta liste, mais sans leur place en AR", preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "recommencer", style: .destructive) { [weak self] _ in
            guard let self = self else { return }
            if let u = PloxiAR.carteChambre { try? FileManager.default.removeItem(at: u) }
            self.vue.scene.anchors.removeAll()
            self.etiquettes.removeAll()
            self.infos.removeAll()
            self.ions.removeAll()
            self.corps.removeAll()
            self.maillages.removeAll()
            self.plans.removeAll()
            if let r = self.reticule { self.vue.scene.addAnchor(r) }
            self.lancer(neuve: true)
            self.surEvenement?(["type": "chambre-neuve"])
        })
        a.addAction(UIAlertAction(title: "annuler", style: .cancel))
        present(a, animated: true)
    }

    func session(_ session: ARSession, cameraDidChangeTrackingState camera: ARCamera) {
        let s = camera.trackingState
        if case .normal = s {
            if !retrouvee {
                retrouvee = true
                ajouterTous()
                UINotificationFeedbackGenerator().notificationOccurred(.success)
            }
            dire(resume())
        } else if case .limited(.relocalizing) = s {
            dire("je retrouve ta chambre : regarde autour, doucement")
        } else if case .limited(_) = s {
            dire("bouge un peu l'iPhone, doucement")
        }
    }

    func session(_ session: ARSession, didFailWithError error: Error) {
        dire("l'AR : " + error.localizedDescription)
    }

    // une interruption (un appel, une autre app) : le repère peut avoir bougé. ARKit tente de le retrouver ; d'ici là, ni pose ni carte
    // enregistrée (le cas .normal remet retrouvee à true)
    func sessionWasInterrupted(_ session: ARSession) { retrouvee = false }
    func sessionShouldAttemptRelocalization(_ session: ARSession) -> Bool { true }
    // « recommencer » du guide d'Apple : le repère est perdu ; on ferme sans écraser la carte, la page rouvrira
    func coachingOverlayViewDidRequestSessionReset(_ coachingOverlayView: ARCoachingOverlayView) {
        retrouvee = false
        fermer()
    }

    @objc private func toucheFermer() { fermer() }

    // fermer : la chambre garde sa carte (si elle a été retrouvée, ou si elle est neuve) pour la prochaine fois
    func fermer() {
        if ferme { return }
        ferme = true
        let fin: () -> Void = { [weak self] in
            guard let self = self else { return }
            self.abonnement?.cancel()
            self.abonnement = nil
            self.ensemble?.arreter()
            self.ensemble = nil
            self.chargements.removeAll()
            self.vue.session.pause()
            self.vue.scene.anchors.removeAll()
            (self.presentingViewController ?? self).dismiss(animated: true) { self.surEvenement?(["type": "ferme"]) }
        }
        let statut = vue.session.currentFrame?.worldMappingStatus
        if chambre, retrouvee, statut == .mapped || statut == .extending, let u = PloxiAR.carteChambre {
            vue.session.getCurrentWorldMap { carte, _ in
                if let carte = carte, let data = try? NSKeyedArchiver.archivedData(withRootObject: carte, requiringSecureCoding: true) {
                    try? data.write(to: u, options: .atomic)
                }
                DispatchQueue.main.async { fin() }
            }
        } else {
            fin()
        }
    }
}

#if canImport(RoomPlan)
// le scan d'une pièce (RoomPlan, iOS 16, LiDAR) : la vue d'Apple guide le scan ; « terminer » → la pièce calculée → « garder » → un USDZ
@available(iOS 16.0, *)
final class PieceVC: UIViewController, RoomCaptureViewDelegate {
    var fini: ((URL?, String?) -> Void)?
    private var vue: RoomCaptureView?
    private var chemin: URL?
    private let finir = UIButton(type: .system)
    private var lance = false
    private var rendu = false

    override var prefersStatusBarHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        let v = RoomCaptureView(frame: view.bounds)
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        v.delegate = self
        view.addSubview(v)
        vue = v
        let croix = UIButton(type: .system)
        for (b, titre) in [(croix, "✕"), (finir, "  terminer le scan  ")] {
            b.setTitle(titre, for: .normal)
            b.setTitleColor(.white, for: .normal)
            b.titleLabel?.font = .systemFont(ofSize: 17, weight: .bold)
            b.backgroundColor = UIColor(white: 0, alpha: 0.5)
            b.layer.cornerRadius = 22
            b.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(b)
        }
        croix.addTarget(self, action: #selector(annuler), for: .touchUpInside)
        finir.addTarget(self, action: #selector(terminer), for: .touchUpInside)
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            croix.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            croix.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12),
            croix.widthAnchor.constraint(equalToConstant: 44),
            croix.heightAnchor.constraint(equalToConstant: 44),
            finir.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -16),
            finir.centerXAnchor.constraint(equalTo: g.centerXAnchor),
            finir.heightAnchor.constraint(equalToConstant: 48),
        ])
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if lance { return }
        lance = true
        vue?.captureSession.run(configuration: RoomCaptureSession.Configuration())
    }

    @objc private func terminer() {
        if let c = chemin { rendre(c, nil); return }
        finir.isEnabled = false
        finir.setTitle("  je calcule la pièce…  ", for: .normal)
        vue?.captureSession.stop()
    }

    @objc private func annuler() {
        vue?.captureSession.stop()
        if let c = chemin { try? FileManager.default.removeItem(at: c) }
        rendre(nil, "scan annulé")
    }

    private func rendre(_ u: URL?, _ erreur: String?) {
        if rendu { return }
        rendu = true
        dismiss(animated: true) { self.fini?(u, erreur) }
    }

    func captureView(shouldPresent roomDataForProcessing: CapturedRoomData, error: Error?) -> Bool { true }

    func captureView(didPresent processedResult: CapturedRoom, error: Error?) {
        if rendu { return }
        if let error = error { rendre(nil, "scan : " + error.localizedDescription); return }
        guard let dossier = PloxiAR.dossier("pieces") else { rendre(nil, "scan : pas de dossier"); return }
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd-HHmmss"
        let u = dossier.appendingPathComponent("piece-" + f.string(from: Date()) + ".usdz")
        do {
            try processedResult.export(to: u)
            chemin = u
            finir.isEnabled = true
            finir.setTitle("  ✓ garder la pièce  ", for: .normal)
        } catch {
            rendre(nil, "scan : " + error.localizedDescription)
        }
    }
}
#endif

// 📦 OBJECT CAPTURE (0.74). RS-7 (15.10, la vidéo d'Apple « AR Quick Look, meet Object Capture ») : « ça pour l'AR ». Ton objet réel (un robot,
// un meuble IKEA) devient un modèle 3D, sur l'iPhone, sans serveur : la capture guidée d'Apple (ObjectCaptureView, iOS 17, LiDAR) prend les
// photos tout autour (Caches temporaires), puis PhotogrammetrySession calcule le modèle (USDZ, à l'échelle réelle) dans Documents/terrax/objets.
// La capture est libérée avant le calcul (les deux ensemble, c'est trop de mémoire). Le modèle s'ouvre en AR Quick Look et se pose dans l'AR.
@available(iOS 17.0, *)
final class ObjetVC: UIViewController {
    var fini: ((URL?, String?) -> Void)?
    private var session: ObjectCaptureSession?
    private var hote: UIViewController?
    private var photogrammetrie: PhotogrammetrySession?
    private var suivi: Task<Void, Never>?
    private var calcul: Task<Void, Never>?
    private let action = UIButton(type: .system)
    private let etat = UILabel()
    private var travail: URL?
    private var sortie: URL?
    private var eveilAvant = false
    private var lance = false
    private var calculLance = false
    private var rendu = false

    override var prefersStatusBarHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        let s = ObjectCaptureSession()
        session = s
        let h = UIHostingController(rootView: ObjectCaptureView(session: s))
        addChild(h)
        h.view.frame = view.bounds
        h.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(h.view)
        h.didMove(toParent: self)
        hote = h
        etat.textColor = .white
        etat.font = .systemFont(ofSize: 14, weight: .semibold)
        etat.textAlignment = .center
        etat.numberOfLines = 3
        etat.backgroundColor = UIColor(white: 0, alpha: 0.5)
        etat.layer.cornerRadius = 14
        etat.clipsToBounds = true
        etat.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(etat)
        let croix = UIButton(type: .system)
        for (b, titre) in [(croix, "✕"), (action, "  …  ")] {
            b.setTitle(titre, for: .normal)
            b.setTitleColor(.white, for: .normal)
            b.titleLabel?.font = .systemFont(ofSize: 17, weight: .bold)
            b.backgroundColor = UIColor(white: 0, alpha: 0.55)
            b.layer.cornerRadius = 24
            b.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(b)
        }
        croix.addTarget(self, action: #selector(annuler), for: .touchUpInside)
        action.addTarget(self, action: #selector(agir), for: .touchUpInside)
        action.isHidden = true
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            croix.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            croix.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12),
            croix.widthAnchor.constraint(equalToConstant: 48),
            croix.heightAnchor.constraint(equalToConstant: 48),
            etat.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            etat.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 12),
            etat.trailingAnchor.constraint(equalTo: croix.leadingAnchor, constant: -10),
            etat.heightAnchor.constraint(greaterThanOrEqualToConstant: 48),
            action.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -16),
            action.centerXAnchor.constraint(equalTo: g.centerXAnchor),
            action.heightAnchor.constraint(equalToConstant: 52),
        ])
        dire("la caméra démarre…")
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if lance { return }
        lance = true
        eveilAvant = UIApplication.shared.isIdleTimerDisabled
        UIApplication.shared.isIdleTimerDisabled = true   // l'écran reste allumé pendant la capture et le calcul
        guard let s = session else { return }
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd-HHmmss"
        let nom = "objet-" + f.string(from: Date())
        let t = FileManager.default.temporaryDirectory.appendingPathComponent(nom, isDirectory: true)
        let images = t.appendingPathComponent("images", isDirectory: true)
        let points = t.appendingPathComponent("points", isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: images, withIntermediateDirectories: true)
            try FileManager.default.createDirectory(at: points, withIntermediateDirectories: true)
        } catch { rendre(nil, "capture : " + error.localizedDescription); return }
        travail = t
        sortie = PloxiAR.dossier("objets")?.appendingPathComponent(nom + ".usdz")
        var c = ObjectCaptureSession.Configuration()
        c.checkpointDirectory = points
        s.start(imagesDirectory: images, configuration: c)
        surEtat(s.state)
        suivi = Task { [weak self] in
            for await e in s.stateUpdates { self?.surEtat(e) }
        }
    }

    private func dire(_ t: String) { etat.text = "  " + t + "  " }

    private func montrer(_ t: String, _ bouton: String?) {
        dire(t)
        action.isHidden = bouton == nil
        action.isEnabled = true
        if let b = bouton { action.setTitle("  " + b + "  ", for: .normal) }
    }

    // les étapes de la capture d'Apple : prête → viser l'objet (la boîte) → capturer en tournant autour → terminer → le calcul
    private func surEtat(_ e: ObjectCaptureSession.CaptureState) {
        if rendu { return }
        switch e {
        case .initializing: montrer("la caméra démarre…", nil)
        case .ready: montrer("pose ton objet sur une table, de l'espace tout autour ; vise-le", "◎ viser cet objet")
        case .detecting: montrer("ajuste la boîte autour de l'objet", "● commencer la capture")
        case .capturing: montrer("tourne lentement autour, puis plus haut ; termine quand le cercle est plein", "✓ terminer")
        case .finishing: montrer("je range les photos…", nil)
        case .completed: reconstruire()
        case .failed(let erreur): rendre(nil, "capture : " + erreur.localizedDescription)
        @unknown default: break
        }
    }

    @objc private func agir() {
        guard let s = session else { return }
        switch s.state {
        case .ready: if !s.startDetecting() { dire("je ne trouve pas d'objet : rapproche-toi, vise-le au centre") }
        case .detecting: s.startCapturing()
        case .capturing:
            action.isEnabled = false
            s.finish()
        default: break
        }
    }

    // le calcul, sur l'iPhone : la capture est d'abord libérée (caméra, mémoire)
    private func reconstruire() {
        if calculLance || rendu { return }
        calculLance = true
        suivi?.cancel()
        suivi = nil
        hote?.willMove(toParent: nil)
        hote?.view.removeFromSuperview()
        hote?.removeFromParent()
        hote = nil
        session = nil
        guard let t = travail, let sortie = sortie else { rendre(nil, "capture : pas de dossier"); return }
        montrer("je calcule ton objet en 3D… garde ploxi0n ouvert", nil)
        var conf = PhotogrammetrySession.Configuration()
        conf.checkpointDirectory = t.appendingPathComponent("points", isDirectory: true)
        let p: PhotogrammetrySession
        do {
            p = try PhotogrammetrySession(input: t.appendingPathComponent("images", isDirectory: true), configuration: conf)
            try p.process(requests: [.modelFile(url: sortie)])
        } catch { rendre(nil, "calcul : " + error.localizedDescription); return }
        photogrammetrie = p
        calcul = Task { [weak self] in
            do {
                for try await o in p.outputs {
                    guard let self = self else { return }
                    if case .requestProgress(_, let f) = o {
                        self.dire("je calcule ton objet en 3D… \(Int(f * 100)) %")
                    } else if case .requestError(_, let erreur) = o {
                        self.rendre(nil, "calcul : " + erreur.localizedDescription)
                        return
                    } else if case .processingCancelled = o {
                        self.rendre(nil, "calcul annulé")
                        return
                    } else if case .processingComplete = o {
                        if FileManager.default.fileExists(atPath: sortie.path) { self.rendre(sortie, nil) } else { self.rendre(nil, "calcul : pas de modèle") }
                        return
                    }
                }
            } catch {
                self?.rendre(nil, "calcul : " + error.localizedDescription)
            }
        }
    }

    @objc private func annuler() {
        session?.cancel()
        photogrammetrie?.cancel()
        rendre(nil, "capture annulée")
    }

    // une seule fin : la promesse de la page est tenue une fois ; les photos (temporaires) sont effacées
    private func rendre(_ u: URL?, _ erreur: String?) {
        if rendu { return }
        rendu = true
        suivi?.cancel()
        calcul?.cancel()
        UIApplication.shared.isIdleTimerDisabled = eveilAvant
        if let t = travail { try? FileManager.default.removeItem(at: t) }
        if u == nil, let s = sortie { try? FileManager.default.removeItem(at: s) }
        dismiss(animated: true) { self.fini?(u, erreur) }
    }
}
#endif

// ◉ L'ULTIMATE BLUETOOTH (0.99.1, RS-7 23.10 : « envoyer des messages en Bluetooth, partager du son ou une basse, un téléphone qui host le son
// et tous les autres qui répliquent » ; docs/ULTIMATE-BLUETOOTH.md). MultipeerConnectivity : le Bluetooth et le Wi-Fi direct ensemble,
// sans internet, chiffré. Le service « ploxi-proche » (Info.plist : NSBonjourServices _ploxi-proche._tcp et ._udp). On ne transporte que
// de petits paquets de texte (une partition, un rendez-vous, un message) : le son est joué par chaque téléphone (src/bions/proche.js).
//   demarrer({ nom, salle })   annonce et cherche dans la salle ; nom = un identifiant unique (« RS-7·a3f2 », fait par la page)
//   arreter()                  se tait et quitte la session
//   envoyer({ donnees, a? })   à tous les connectés, ou à ceux de « a » (des noms)
//   pairs()                    { pairs: [noms connectés] }
//   événements : « pair » { id, etat: connexion | connecte | perdu } · « message » { de, donnees }
// Pour éviter la double invitation : seul celui dont le nom est le plus petit invite l'autre.
@objc(PloxiProche)
public class PloxiProche: CAPPlugin, CAPBridgedPlugin, MCSessionDelegate, MCNearbyServiceAdvertiserDelegate, MCNearbyServiceBrowserDelegate {
    public let identifier = "PloxiProche"
    public let jsName = "PloxiProche"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "demarrer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arreter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "envoyer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pairs", returnType: CAPPluginReturnPromise),
    ]
    private let service = "ploxi-proche"
    private var moi: MCPeerID?
    private var lien: MCSession?
    private var annonce: MCNearbyServiceAdvertiser?
    private var cherche: MCNearbyServiceBrowser?
    private var salle = ""

    @objc func demarrer(_ call: CAPPluginCall) {
        // MCPeerID lève une exception (l'app tombe) sur un nom vide ou de plus de 63 octets
        var nom = (call.getString("nom") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        while nom.utf8.count > 60 { nom.removeLast() }
        if nom.isEmpty { nom = "ploxion" }
        let s = String((call.getString("salle") ?? "xerboxion").prefix(40))
        DispatchQueue.main.async {
            self.toutArreter()
            let p = MCPeerID(displayName: nom)
            let se = MCSession(peer: p, securityIdentity: nil, encryptionPreference: .required)
            se.delegate = self
            let an = MCNearbyServiceAdvertiser(peer: p, discoveryInfo: ["salle": s], serviceType: self.service)
            an.delegate = self
            let ch = MCNearbyServiceBrowser(peer: p, serviceType: self.service)
            ch.delegate = self
            self.moi = p; self.lien = se; self.annonce = an; self.cherche = ch; self.salle = s
            an.startAdvertisingPeer()
            ch.startBrowsingForPeers()
            call.resolve(["moi": nom, "salle": s])
        }
    }

    @objc func arreter(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.toutArreter(); call.resolve() }
    }

    private func toutArreter() {
        annonce?.stopAdvertisingPeer(); cherche?.stopBrowsingForPeers(); lien?.disconnect()
        annonce = nil; cherche = nil; lien = nil; moi = nil
    }

    @objc func envoyer(_ call: CAPPluginCall) {
        guard let texte = call.getString("donnees"), let data = texte.data(using: .utf8) else { call.reject("donnees manquantes"); return }
        guard data.count <= 16000 else { call.reject("paquet trop gros"); return }
        DispatchQueue.main.async {
            guard let se = self.lien else { call.resolve(["envoyes": 0]); return }
            let noms = call.getArray("a", String.self) ?? []
            let cibles = noms.isEmpty ? se.connectedPeers : se.connectedPeers.filter { noms.contains($0.displayName) }
            if cibles.isEmpty { call.resolve(["envoyes": 0]); return }
            do {
                try se.send(data, toPeers: cibles, with: .reliable)
                call.resolve(["envoyes": cibles.count])
            } catch { call.reject("envoi impossible : \(error.localizedDescription)") }
        }
    }

    @objc func pairs(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["pairs": (self.lien?.connectedPeers ?? []).map { $0.displayName }]) }
    }

    // ---- la session ----
    public func session(_ session: MCSession, peer peerID: MCPeerID, didChange state: MCSessionState) {
        let etat: String
        switch state {
        case .connected: etat = "connecte"
        case .connecting: etat = "connexion"
        default: etat = "perdu"
        }
        notifyListeners("pair", data: ["id": peerID.displayName, "etat": etat])
    }
    public func session(_ session: MCSession, didReceive data: Data, fromPeer peerID: MCPeerID) {
        guard data.count <= 16000, let texte = String(data: data, encoding: .utf8) else { return }
        notifyListeners("message", data: ["de": peerID.displayName, "donnees": texte])
    }
    public func session(_ session: MCSession, didReceive stream: InputStream, withName streamName: String, fromPeer peerID: MCPeerID) {}
    public func session(_ session: MCSession, didStartReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, with progress: Progress) {}
    public func session(_ session: MCSession, didFinishReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, at localURL: URL?, withError error: Error?) {}

    // ---- l'annonce : on accepte ceux de la même salle ----
    public func advertiser(_ advertiser: MCNearbyServiceAdvertiser, didReceiveInvitationFromPeer peerID: MCPeerID, withContext context: Data?, invitationHandler: @escaping (Bool, MCSession?) -> Void) {
        DispatchQueue.main.async {
            let s = context.flatMap { String(data: $0, encoding: .utf8) } ?? ""
            // (0.99.21) le maillage : 7 voisins directs au plus (une MCSession tient 8 appareils, soi compris) ; au-delà, les autres relaient
            guard let se = self.lien, s == self.salle, se.connectedPeers.count < 7 else { invitationHandler(false, nil); return }
            invitationHandler(true, se)
        }
    }
    public func advertiser(_ advertiser: MCNearbyServiceAdvertiser, didNotStartAdvertisingPeer error: Error) {
        notifyListeners("pair", data: ["id": "", "etat": "erreur", "message": error.localizedDescription])
    }

    // ---- la recherche : on invite ceux de la même salle (seulement si notre nom est le plus petit) ----
    public func browser(_ browser: MCNearbyServiceBrowser, foundPeer peerID: MCPeerID, withDiscoveryInfo info: [String: String]?) {
        DispatchQueue.main.async {
            guard let p = self.moi, let se = self.lien, info?["salle"] == self.salle, p.displayName < peerID.displayName, se.connectedPeers.count < 7 else { return }
            browser.invitePeer(peerID, to: se, withContext: self.salle.data(using: .utf8), timeout: 20)
        }
    }
    public func browser(_ browser: MCNearbyServiceBrowser, lostPeer peerID: MCPeerID) {}
    public func browser(_ browser: MCNearbyServiceBrowser, didNotStartBrowsingForPeers error: Error) {
        notifyListeners("pair", data: ["id": "", "etat": "erreur", "message": error.localizedDescription])
    }
}

#if PLOXI0N_BLE
// 〰 (0.99.23, RS-7 : « ça doit être comme bitchat ») LE MAILLAGE EN BLUETOOTH BASSE CONSOMMATION, en arrière-plan aussi (les modes
// bluetooth-central et bluetooth-peripheral, que fastlane ajoute avec l'option PLOXI0N_BLE). Chaque iPhone est à la fois PÉRIPHÉRIQUE (il
// annonce un service, une caractéristique : on lui écrit, il notifie) et CENTRAL (il cherche ce service, se connecte, s'abonne). Il ne porte
// que des OCTETS (des morceaux de 180 octets au plus) : le découpage, le recollage et tout le maillage sont en JS (src/bions/fragments.js,
// src/bions/maille.js). Les octets passent en base64 par le pont. Un voisin = l'identifiant que CoreBluetooth lui donne (« p:… » quand on
// est son central, « c:… » quand il est le nôtre) : un même téléphone peut apparaître deux fois ; le maillage dédoublonne les paquets.
public class PloxiBLE: CAPPlugin, CAPBridgedPlugin, CBCentralManagerDelegate, CBPeripheralManagerDelegate, CBPeripheralDelegate {
    public let identifier = "PloxiBLE"
    public let jsName = "PloxiBLE"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "demarrer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arreter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "envoyer", returnType: CAPPluginReturnPromise),
    ]
    private let service = CBUUID(string: "8F3A1C2E-5B7D-4E9A-9C1F-0D2B4A6E8C10")
    private let carac = CBUUID(string: "8F3A1C2E-5B7D-4E9A-9C1F-0D2B4A6E8C11")
    private let file = DispatchQueue(label: "ploxi.ble")
    private var central: CBCentralManager?
    private var periph: CBPeripheralManager?
    private var maCarac: CBMutableCharacteristic?
    private var peripheriques: [UUID: CBPeripheral] = [:]     // nous sommes leur central
    private var ecrire: [UUID: CBCharacteristic] = [:]
    private var abonnes: [UUID: CBCentral] = [:]              // nous sommes leur périphérique
    private var enAttente: [(Data, [CBCentral])] = []         // ce que la file de notification n'a pas pris (peripheralManagerIsReady)

    @objc func demarrer(_ call: CAPPluginCall) {
        file.async {
            if self.central == nil { self.central = CBCentralManager(delegate: self, queue: self.file) }
            if self.periph == nil { self.periph = CBPeripheralManager(delegate: self, queue: self.file) }
            call.resolve(["morceau": 180])
        }
    }

    @objc func arreter(_ call: CAPPluginCall) {
        file.async {
            self.central?.stopScan()
            for p in self.peripheriques.values { self.central?.cancelPeripheralConnection(p) }
            self.periph?.stopAdvertising(); self.periph?.removeAllServices()
            self.peripheriques.removeAll(); self.ecrire.removeAll(); self.abonnes.removeAll(); self.enAttente.removeAll()
            self.central = nil; self.periph = nil; self.maCarac = nil
            call.resolve()
        }
    }

    @objc func envoyer(_ call: CAPPluginCall) {
        guard let b64 = call.getString("donnees"), let data = Data(base64Encoded: b64), data.count <= 512 else { call.reject("morceau illisible ou trop gros"); return }
        let a = call.getArray("a", String.self) ?? []
        file.async {
            var n = 0
            for (id, p) in self.peripheriques {
                guard let c = self.ecrire[id], a.isEmpty || a.contains("p:" + id.uuidString) else { continue }
                p.writeValue(data, for: c, type: .withoutResponse); n += 1
            }
            if let mc = self.maCarac, let pm = self.periph {
                let cibles = self.abonnes.filter { a.isEmpty || a.contains("c:" + $0.key.uuidString) }.map { $0.value }
                if !cibles.isEmpty { if !pm.updateValue(data, for: mc, onSubscribedCentrals: cibles) { self.enAttente.append((data, cibles)) }; n += cibles.count }
            }
            call.resolve(["envoyes": n])
        }
    }

    private func pair(_ id: String, _ etat: String) { notifyListeners("pair", data: ["id": id, "etat": etat]) }

    // ---- central : chercher le service, se connecter, s'abonner ----
    public func centralManagerDidUpdateState(_ c: CBCentralManager) {
        if c.state == .poweredOn { c.scanForPeripherals(withServices: [service], options: [CBCentralManagerScanOptionAllowDuplicatesKey: false]) }
        else if c.state == .unauthorized { notifyListeners("pair", data: ["id": "", "etat": "erreur", "message": "Bluetooth refusé (Réglages › ploxi0n)"]) }
    }
    public func centralManager(_ c: CBCentralManager, didDiscover p: CBPeripheral, advertisementData: [String: Any], rssi RSSI: NSNumber) {
        guard peripheriques[p.identifier] == nil, peripheriques.count < 8 else { return }
        peripheriques[p.identifier] = p; p.delegate = self; c.connect(p, options: nil)
    }
    public func centralManager(_ c: CBCentralManager, didConnect p: CBPeripheral) { p.discoverServices([service]) }
    public func centralManager(_ c: CBCentralManager, didFailToConnect p: CBPeripheral, error: Error?) { peripheriques[p.identifier] = nil }
    public func centralManager(_ c: CBCentralManager, didDisconnectPeripheral p: CBPeripheral, error: Error?) {
        peripheriques[p.identifier] = nil; ecrire[p.identifier] = nil; pair("p:" + p.identifier.uuidString, "perdu")
    }
    public func peripheral(_ p: CBPeripheral, didDiscoverServices error: Error?) {
        for s in p.services ?? [] where s.uuid == service { p.discoverCharacteristics([carac], for: s) }
    }
    public func peripheral(_ p: CBPeripheral, didDiscoverCharacteristicsFor s: CBService, error: Error?) {
        for c in s.characteristics ?? [] where c.uuid == carac {
            ecrire[p.identifier] = c; p.setNotifyValue(true, for: c); pair("p:" + p.identifier.uuidString, "connecte")
        }
    }
    public func peripheral(_ p: CBPeripheral, didUpdateValueFor c: CBCharacteristic, error: Error?) {
        guard let v = c.value, !v.isEmpty else { return }
        notifyListeners("message", data: ["de": "p:" + p.identifier.uuidString, "donnees": v.base64EncodedString()])
    }

    // ---- périphérique : annoncer le service, recevoir les écritures, notifier les abonnés ----
    public func peripheralManagerDidUpdateState(_ pm: CBPeripheralManager) {
        guard pm.state == .poweredOn, maCarac == nil else { return }
        let c = CBMutableCharacteristic(type: carac, properties: [.notify, .write, .writeWithoutResponse], value: nil, permissions: [.writeable])
        let s = CBMutableService(type: service, primary: true)
        s.characteristics = [c]; maCarac = c
        pm.add(s)
        pm.startAdvertising([CBAdvertisementDataServiceUUIDsKey: [service]])
    }
    public func peripheralManager(_ pm: CBPeripheralManager, central: CBCentral, didSubscribeTo c: CBCharacteristic) {
        abonnes[central.identifier] = central; pair("c:" + central.identifier.uuidString, "connecte")
    }
    public func peripheralManager(_ pm: CBPeripheralManager, central: CBCentral, didUnsubscribeFrom c: CBCharacteristic) {
        abonnes[central.identifier] = nil; pair("c:" + central.identifier.uuidString, "perdu")
    }
    public func peripheralManager(_ pm: CBPeripheralManager, didReceiveWrite requests: [CBATTRequest]) {
        for r in requests { if let v = r.value, !v.isEmpty { notifyListeners("message", data: ["de": "c:" + r.central.identifier.uuidString, "donnees": v.base64EncodedString()]) } }
        if let r = requests.first { pm.respond(to: r, withResult: .success) }
    }
    public func peripheralManagerIsReady(toUpdateSubscribers pm: CBPeripheralManager) {
        guard let mc = maCarac else { return }
        while let premier = enAttente.first {
            if !pm.updateValue(premier.0, for: mc, onSubscribedCentrals: premier.1) { return }
            enAttente.removeFirst()
        }
    }
}
#endif
// ◷ (0.99.20, 05.11) PLOXIVEILLE : la position EN ARRIÈRE-PLAN (RS-7 : « la localisation en arrière-plan » — mappion compte le temps passé à
// chaque endroit, même app fermée). Deux régimes :
//   eco  : les VISITES de CoreLocation (arrivée / départ d'un lieu, presque rien pour la batterie) + les grands déplacements ;
//   fine : en plus, un point tous les 5 m quand tu bouges (iOS met en pause quand tu ne bouges plus : les visites comblent).
// Tout est écrit sur le téléphone (Documents/veille.jsonl), même quand la page dort ; la page relit avec lire({ depuis }).
//   demarrer({ fine }) → { etat }   arreter()   etat() → { etat, actif, fine, points }   lire({ depuis }) → { points, visites }   vider()
//   événements : « position » { t, la, lo, acc, v, m?, c?, x?, r? } · « visite » { a, d?, la, lo, acc }
//   (0.99.58) demarrer({ fine, capteurs }) ; pas({ depuis, jusqua? }) → { pas, metres?, etages?, descendus? } ; activites({ depuis }) → { activites }
// Ne pas nuire : rien ne démarre sans « demarrer » ; la flèche bleue d'iOS montre que la veille tourne ; rien ne quitte le téléphone ici.
@objc(PloxiVeille)
public class PloxiVeille: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {
    public let identifier = "PloxiVeille"
    public let jsName = "PloxiVeille"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "demarrer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arreter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "etat", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lire", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "vider", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "baladeDebut", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "baladeCible", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "baladeFin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pas", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "activites", returnType: CAPPluginReturnPromise),
    ]
    private let lm = CLLocationManager()
    private let file = DispatchQueue(label: "ploxi.veille")
    private var fine = false
    private var actif = false
    private var fichier: URL { FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("veille.jsonl") }

    override public func load() {
        lm.delegate = self
        // relancée par iOS (un grand déplacement, une visite) : on reprend là où on était
        if UserDefaults.standard.bool(forKey: "ploxi.veille.actif") {
            let f = UserDefaults.standard.bool(forKey: "ploxi.veille.fine"), c = UserDefaults.standard.bool(forKey: "ploxi.veille.capteurs")
            DispatchQueue.main.async { self.lancer(fine: f, capteurs: c) }
        }
        DispatchQueue.main.async { self.baladeReprendre() }
    }
    private func statut() -> String {
        switch lm.authorizationStatus {
        case .authorizedAlways: return "toujours"
        case .authorizedWhenInUse: return "pendant-utilisation"
        case .denied: return "refuse"
        case .restricted: return "restreint"
        default: return "a-demander"
        }
    }
    private func lancer(fine: Bool, capteurs: Bool = false) {
        self.fine = fine; actif = true
        corps(true, capteurs: capteurs)
        lm.allowsBackgroundLocationUpdates = true
        lm.showsBackgroundLocationIndicator = true
        lm.pausesLocationUpdatesAutomatically = true
        lm.activityType = .fitness
        lm.desiredAccuracy = fine ? kCLLocationAccuracyBest : kCLLocationAccuracyHundredMeters
        lm.distanceFilter = fine ? 5 : 100
        lm.startMonitoringVisits()
        lm.startMonitoringSignificantLocationChanges()
        if fine { lm.startUpdatingLocation() } else { lm.stopUpdatingLocation() }
    }
    @objc func demarrer(_ call: CAPPluginCall) {
        let f = call.getBool("fine") ?? true, c = call.getBool("capteurs") ?? false
        DispatchQueue.main.async {
            if self.lm.authorizationStatus == .notDetermined { self.lm.requestWhenInUseAuthorization() }
            self.lm.requestAlwaysAuthorization()   // iOS propose « Toujours » après coup ; sans, la veille ne vit qu'app ouverte
            UserDefaults.standard.set(true, forKey: "ploxi.veille.actif"); UserDefaults.standard.set(f, forKey: "ploxi.veille.fine")
            UserDefaults.standard.set(c, forKey: "ploxi.veille.capteurs")
            self.lancer(fine: f, capteurs: c)
            call.resolve(["etat": self.statut(), "fine": f, "capteurs": c])
        }
    }
    @objc func arreter(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.actif = false
            UserDefaults.standard.set(false, forKey: "ploxi.veille.actif")
            self.lm.stopUpdatingLocation(); self.lm.stopMonitoringVisits(); self.lm.stopMonitoringSignificantLocationChanges()
            self.lm.allowsBackgroundLocationUpdates = false
            self.corps(false, capteurs: false)
            call.resolve()
        }
    }
    @objc func etat(_ call: CAPPluginCall) {
        let n = (try? String(contentsOf: fichier, encoding: .utf8))?.split(separator: "\n").count ?? 0
        DispatchQueue.main.async { call.resolve(["etat": self.statut(), "actif": self.actif, "fine": self.fine, "capteurs": self.avecCapteurs, "points": n, "balade": self.bId != nil, "metres": self.bMetres, "activite": self.mActivite]) }
    }
    @objc func lire(_ call: CAPPluginCall) {
        let depuis = call.getDouble("depuis") ?? 0
        file.async {
            var points: [[String: Any]] = [], visites: [[String: Any]] = []
            let texte = (try? String(contentsOf: self.fichier, encoding: .utf8)) ?? ""
            for l in texte.split(separator: "\n") {
                guard let d = l.data(using: .utf8), let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] else { continue }
                if o["a"] != nil {
                    let fin = (o["d"] as? Double) ?? (o["a"] as? Double) ?? 0
                    if fin > depuis || o["d"] == nil { visites.append(o) }
                } else if let t = o["t"] as? Double, t > depuis { points.append(o) }
            }
            call.resolve(["points": Array(points.suffix(20000)), "visites": Array(visites.suffix(2000))])
        }
    }
    @objc func vider(_ call: CAPPluginCall) {
        file.async { try? FileManager.default.removeItem(at: self.fichier); call.resolve() }
    }
    private func ecrire(_ o: [String: Any]) {
        file.async {
            guard let d = try? JSONSerialization.data(withJSONObject: o), var ligne = String(data: d, encoding: .utf8) else { return }
            ligne += "\n"
            if let h = try? FileHandle(forWritingTo: self.fichier) { h.seekToEndOfFile(); h.write(ligne.data(using: .utf8)!); try? h.close() }
            else { try? ligne.write(to: self.fichier, atomically: true, encoding: .utf8) }
            // au-delà de 8 Mo, on garde la seconde moitié (les mois récents)
            if let a = try? FileManager.default.attributesOfItem(atPath: self.fichier.path), let s = a[.size] as? Int, s > 8_000_000,
               let t = try? String(contentsOf: self.fichier, encoding: .utf8) {
                let ls = t.split(separator: "\n"); try? (ls.suffix(ls.count / 2).joined(separator: "\n") + "\n").write(to: self.fichier, atomically: true, encoding: .utf8)
            }
        }
    }
    public func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        for l in locations where l.horizontalAccuracy >= 0 && l.horizontalAccuracy < 100 {
            var o: [String: Any] = ["t": l.timestamp.timeIntervalSince1970 * 1000, "la": l.coordinate.latitude, "lo": l.coordinate.longitude,
                                    "acc": l.horizontalAccuracy, "v": max(0, l.speed)]
            if actif { ajoutCorps(&o) }   // 👣 (0.99.58) l'activité, la cadence, l'agitation, la rotation
            if actif { ecrire(o) }   // l'historique : seulement si la veille est allumée (une balade seule ne garde pas de trace)
            notifyListeners("position", data: o)
            DispatchQueue.main.async { self.baladeAvancer(l) }
        }
    }
    public func locationManager(_ manager: CLLocationManager, didVisit visit: CLVisit) {
        var o: [String: Any] = ["a": visit.arrivalDate.timeIntervalSince1970 * 1000, "la": visit.coordinate.latitude, "lo": visit.coordinate.longitude,
                                "acc": visit.horizontalAccuracy]
        if visit.departureDate != Date.distantFuture { o["d"] = visit.departureDate.timeIntervalSince1970 * 1000 }
        if visit.arrivalDate == Date.distantPast { return }
        ecrire(o); notifyListeners("visite", data: o)
    }
    public func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        notifyListeners("etat", data: ["etat": statut()])
    }

    // 👣 (0.99.58, RS-7 : « la veille, ça me suit partout où je vais et ça prend mes pas, ma vitesse, le gyroscope et l'accéléromètre »)
    // LE CORPS, pendant que la veille tourne : l'activité (CMMotionActivityManager : à pied, en courant, à vélo, en voiture, immobile), la
    // cadence (CMPedometer, pas par seconde) et, avec « capteurs », l'accéléromètre et le gyroscope (CMMotionManager, 5 fois par seconde),
    // RÉSUMÉS à chaque point : m (l'activité), c (pas/s), x (l'agitation moyenne, en g), r (la rotation moyenne, rad/s). La vitesse : v (GPS).
    // iOS ne donne les capteurs qu'à une app réveillée : en veille fine, le GPS la garde réveillée quand tu bouges ; à l'arrêt, iOS la met en
    // pause et les capteurs aussi. Les pas et l'activité, eux, iOS les garde 7 jours : pas({ depuis }) et activites({ depuis }) les relisent.
    private let podo = CMPedometer()
    private let activ = CMMotionActivityManager()
    private let capteursMvt = CMMotionManager()
    private let qCapteurs = OperationQueue()
    private var avecCapteurs = false
    private var mActivite = "?"
    private var mCadence: Double = -1
    private var mAgit: Double = 0, mRot: Double = 0, mN = 0
    private func corps(_ on: Bool, capteurs avec: Bool) {
        activ.stopActivityUpdates(); podo.stopUpdates()
        if capteursMvt.isDeviceMotionActive { capteursMvt.stopDeviceMotionUpdates() }
        avecCapteurs = false; mCadence = -1; mAgit = 0; mRot = 0; mN = 0
        guard on else { mActivite = "?"; return }
        if CMMotionActivityManager.isActivityAvailable() {
            activ.startActivityUpdates(to: .main) { [weak self] a in if let a = a { self?.mActivite = PloxiVeille.nomActivite(a) } }
        }
        if CMPedometer.isStepCountingAvailable() {
            podo.startUpdates(from: Date()) { [weak self] d, _ in
                let c = d?.currentCadence?.doubleValue ?? -1
                DispatchQueue.main.async { self?.mCadence = c }
            }
        }
        if avec && capteursMvt.isDeviceMotionAvailable {
            avecCapteurs = true
            capteursMvt.deviceMotionUpdateInterval = 0.2
            capteursMvt.startDeviceMotionUpdates(to: qCapteurs) { [weak self] m, _ in
                guard let m = m else { return }
                let u = m.userAcceleration, w = m.rotationRate
                let a = (u.x * u.x + u.y * u.y + u.z * u.z).squareRoot(), r = (w.x * w.x + w.y * w.y + w.z * w.z).squareRoot()
                DispatchQueue.main.async { guard let s = self else { return }; s.mAgit += a; s.mRot += r; s.mN += 1 }
            }
        }
    }
    static func nomActivite(_ a: CMMotionActivity) -> String {
        if a.automotive { return "voiture" }
        if a.cycling { return "velo" }
        if a.running { return "course" }
        if a.walking { return "pied" }
        if a.stationary { return "immobile" }
        return "?"
    }
    /// ce que le corps ajoute à un point (sur le fil principal, comme les positions) ; les moyennes repartent de zéro
    private func ajoutCorps(_ o: inout [String: Any]) {
        if mActivite != "?" { o["m"] = mActivite }
        if mCadence >= 0 { o["c"] = (mCadence * 100).rounded() / 100 }
        if avecCapteurs && mN > 0 {
            o["x"] = (mAgit / Double(mN) * 1000).rounded() / 1000
            o["r"] = (mRot / Double(mN) * 1000).rounded() / 1000
            mAgit = 0; mRot = 0; mN = 0
        }
    }
    /// les pas, la distance à pied et les étages entre deux instants (ms) ; iOS les garde 7 jours, même app fermée
    @objc func pas(_ call: CAPPluginCall) {
        guard CMPedometer.isStepCountingAvailable() else { call.reject("pas de podomètre ici"); return }
        let a = Date(timeIntervalSince1970: (call.getDouble("depuis") ?? Calendar.current.startOfDay(for: Date()).timeIntervalSince1970 * 1000) / 1000)
        let b = call.getDouble("jusqua").map { Date(timeIntervalSince1970: $0 / 1000) } ?? Date()
        podo.queryPedometerData(from: a, to: b) { d, e in
            guard let d = d else { call.reject(e?.localizedDescription ?? "podomètre muet"); return }
            var r: [String: Any] = ["pas": d.numberOfSteps.intValue]
            if let m = d.distance { r["metres"] = m.doubleValue }
            if let x = d.floorsAscended { r["etages"] = x.intValue }
            if let x = d.floorsDescended { r["descendus"] = x.intValue }
            call.resolve(r)
        }
    }
    /// les activités (à pied, en courant, à vélo, en voiture, immobile) depuis un instant (ms) : une ligne à chaque changement
    @objc func activites(_ call: CAPPluginCall) {
        guard CMMotionActivityManager.isActivityAvailable() else { call.reject("pas de capteur d'activité ici"); return }
        let a = Date(timeIntervalSince1970: (call.getDouble("depuis") ?? (Date().timeIntervalSince1970 - 86400) * 1000) / 1000)
        activ.queryActivityStarting(from: a, to: Date(), to: .main) { l, e in
            guard let l = l else { call.reject(e?.localizedDescription ?? "activités muettes"); return }
            var out: [[String: Any]] = [], der = ""
            for x in l {
                let m = PloxiVeille.nomActivite(x); if m == der || m == "?" { continue }
                der = m
                out.append(["t": x.startDate.timeIntervalSince1970 * 1000, "m": m, "sur": x.confidence == .high ? 2 : x.confidence == .medium ? 1 : 0])
            }
            call.resolve(["activites": Array(out.suffix(3000))])
        }
    }

    // 🏝 (0.99.43) LA BALADE (RS-7 : « une activité pour le ploxion mappion ») : une Live Activity que le Swift met à jour LUI-MÊME à chaque
    // position (le JS dort en arrière-plan) : le chrono, la distance parcourue, et une cible (des toilettes, un pote, le rendez-vous) avec sa
    // distance et sa direction. « tu y es » à moins de 25 m. Tout le main thread. Sans la veille : le GPS ne tourne que le temps de la balade
    // et rien n'est écrit dans l'historique.
    private var bId: String? = nil
    private var bDebut: Date? = nil
    private var bMetres: Double = 0
    private var bDernier: CLLocation? = nil
    private var bCible: (nom: String, lat: Double, lng: Double)? = nil
    private var bTitre = "balade"
    private var bPloxion = "mappion"
    private var bMaj = Date.distantPast
    private var bArrive = false
    private var bNotifier = true
    private var bGps = false   // c'est la balade qui a allumé le GPS (pas la veille)

    private func lireCible(_ call: CAPPluginCall) {
        if let c = call.getObject("cible"), let la = c["lat"] as? Double, let lo = c["lng"] as? Double, abs(la) <= 90, abs(lo) <= 180 {
            bCible = (String(((c["nom"] as? String) ?? "là-bas").prefix(40)), la, lo)
        } else { bCible = nil }
        bArrive = false
    }
    private func baladeGps(_ on: Bool) {
        if on {
            bGps = true
            if lm.authorizationStatus == .notDetermined { lm.requestWhenInUseAuthorization() }
            lm.allowsBackgroundLocationUpdates = true; lm.showsBackgroundLocationIndicator = true
            lm.pausesLocationUpdatesAutomatically = false; lm.activityType = .fitness
            lm.desiredAccuracy = kCLLocationAccuracyBest; lm.distanceFilter = 5
            lm.startUpdatingLocation()
        } else {
            bGps = false
            if actif { lancer(fine: fine, capteurs: avecCapteurs) } else { lm.stopUpdatingLocation(); lm.allowsBackgroundLocationUpdates = false }
        }
    }
    private func baladeGarder() {
        guard let id = bId else { UserDefaults.standard.removeObject(forKey: "ploxi.balade"); return }
        var o: [String: Any] = ["id": id, "debut": (bDebut ?? Date()).timeIntervalSince1970, "metres": bMetres, "titre": bTitre, "ploxion": bPloxion, "gps": bGps, "notifier": bNotifier, "arrive": bArrive]
        if let c = bCible { o["cible"] = ["nom": c.nom, "lat": c.lat, "lng": c.lng] }
        UserDefaults.standard.set(o, forKey: "ploxi.balade")
    }
    private func baladeReprendre() {
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            guard let o = UserDefaults.standard.dictionary(forKey: "ploxi.balade"), let id = o["id"] as? String,
                  Activity<PloxiActivite>.activities.contains(where: { $0.id == id && $0.activityState == .active }) else { UserDefaults.standard.removeObject(forKey: "ploxi.balade"); return }
            bId = id; bDebut = Date(timeIntervalSince1970: (o["debut"] as? Double) ?? Date().timeIntervalSince1970)
            bMetres = (o["metres"] as? Double) ?? 0; bTitre = (o["titre"] as? String) ?? "balade"; bPloxion = (o["ploxion"] as? String) ?? "mappion"
            bNotifier = (o["notifier"] as? Bool) ?? true; bArrive = (o["arrive"] as? Bool) ?? false
            if let c = o["cible"] as? [String: Any], let la = c["lat"] as? Double, let lo = c["lng"] as? Double { bCible = ((c["nom"] as? String) ?? "là-bas", la, lo) }
            if (o["gps"] as? Bool) == true { baladeGps(true) }
        }
        #endif
    }
    /** le cap de a vers b, en degrés depuis le nord (0…360) */
    private func cap(_ a: CLLocationCoordinate2D, _ b: CLLocationCoordinate2D) -> Double {
        let p1 = a.latitude * .pi / 180, p2 = b.latitude * .pi / 180, dl = (b.longitude - a.longitude) * .pi / 180
        let y = sin(dl) * cos(p2), x = cos(p1) * sin(p2) - sin(p1) * cos(p2) * cos(dl)
        return (atan2(y, x) * 180 / .pi + 360).truncatingRemainder(dividingBy: 360)
    }
    private func baladeAvancer(_ l: CLLocation) {
        guard bId != nil, l.horizontalAccuracy >= 0, l.horizontalAccuracy < 30 else { return }
        if let d = bDernier {
            let m = l.distance(from: d)
            if m >= 3 { if m < 200 { bMetres += m }; bDernier = l }   // un saut de plus de 200 m d'un coup : le GPS qui saute, pas compté
        } else { bDernier = l }
        var force = false
        if let c = bCible, !bArrive, l.distance(from: CLLocation(latitude: c.lat, longitude: c.lng)) < 25 {
            bArrive = true; force = true
            if bNotifier {
                let n = UNMutableNotificationContent(); n.title = "◎ tu y es"; n.body = c.nom; n.sound = .default
                UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "ploxi-balade-arrivee", content: n, trigger: nil))
            }
        }
        baladePousser(force: force)
    }
    private func baladePousser(force: Bool) {
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            guard let id = bId else { return }
            if !force && Date().timeIntervalSince(bMaj) < 10 { return }   // une mise à jour toutes les 10 s au plus (la batterie, le budget d'iOS)
            guard let a = Activity<PloxiActivite>.activities.first(where: { $0.id == id }), a.activityState == .active else {
                bId = nil; baladeGarder(); if bGps { baladeGps(false) }; return   // balayée de l'écran verrouillé : la balade s'arrête
            }
            bMaj = Date()
            let e = baladeEtat()
            Task { await a.update(ActivityContent(state: e, staleDate: nil)) }
            baladeGarder()
        }
        #endif
    }
    #if canImport(ActivityKit)
    @available(iOS 16.2, *)
    private func baladeEtat() -> PloxiActivite.ContentState {
        let parcouru = bMetres < 1000 ? "\(Int(bMetres)) m" : String(format: "%.1f km", bMetres / 1000)
        var cm: Double? = nil, cc: Double? = nil
        if let c = bCible, let p = bDernier ?? lm.location {
            let la = CLLocation(latitude: c.lat, longitude: c.lng); cm = p.distance(from: la); cc = cap(p.coordinate, la.coordinate)
        }
        let sous = bArrive ? "tu y es · " + parcouru + " parcourus" : parcouru + " parcourus"
        let glyphe = bCible == nil ? "figure.walk" : (bArrive ? "mappin.circle.fill" : "location.north.line.fill")
        return PloxiActivite.ContentState(titre: bTitre, sous: sous, glyphe: glyphe, debut: bDebut, fin: nil, progression: nil,
                                          metres: bMetres, cible: bCible?.nom, cibleM: cm, cibleCap: cc)
    }
    #endif

    // baladeDebut({ titre?, ploxion?, cible?: { nom, lat, lng }, notifier? }) → { id } (l'app doit être à l'écran : une règle d'iOS)
    @objc func baladeDebut(_ call: CAPPluginCall) {
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            DispatchQueue.main.async {
                guard ActivityAuthorizationInfo().areActivitiesEnabled else { call.reject("activités en direct coupées : Réglages › ploxi0n"); return }
                self.bTitre = String((call.getString("titre") ?? "balade").prefix(40))
                self.bNotifier = call.getBool("notifier") ?? true
                self.lireCible(call)
                if let id = self.bId, Activity<PloxiActivite>.activities.contains(where: { $0.id == id && $0.activityState == .active }) {
                    self.baladePousser(force: true); call.resolve(["id": id, "deja": true]); return   // déjà en balade : on change seulement le titre et la cible
                }
                self.bPloxion = call.getString("ploxion") ?? "mappion"
                self.bDebut = Date(); self.bMetres = 0; self.bDernier = nil; self.bMaj = Date.distantPast
                do {
                    let a = try Activity.request(attributes: PloxiActivite(genre: "balade", ploxion: self.bPloxion),
                                                 content: ActivityContent(state: self.baladeEtat(), staleDate: nil), pushType: nil)
                    self.bId = a.id
                    self.baladeGps(true)
                    self.baladeGarder()
                    call.resolve(["id": a.id])
                } catch { call.reject("balade : \(error.localizedDescription)") }
            }
            return
        }
        #endif
        call.reject("activités en direct : iOS 16.2 ou plus")
    }
    // baladeCible({ cible?: { nom, lat, lng } }) : changer la cible (sans cible : juste marcher)
    @objc func baladeCible(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.bId != nil else { call.reject("pas de balade en cours"); return }
            self.lireCible(call); self.baladePousser(force: true); call.resolve()
        }
    }
    // baladeFin() → { metres, secondes } : l'activité reste un moment sur l'écran verrouillé avec le bilan
    @objc func baladeFin(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let metres = self.bMetres, secondes = self.bDebut.map { Date().timeIntervalSince($0) } ?? 0
            #if canImport(ActivityKit)
            if #available(iOS 16.2, *), let id = self.bId {
                let parcouru = metres < 1000 ? "\(Int(metres)) m" : String(format: "%.1f km", metres / 1000)
                let fin = PloxiActivite.ContentState(titre: self.bTitre, sous: "fini · " + parcouru + " en \(Int(secondes / 60)) min", glyphe: "flag.checkered",
                                                     debut: nil, fin: nil, progression: nil, metres: metres)
                for a in Activity<PloxiActivite>.activities where a.id == id {
                    Task { await a.end(ActivityContent(state: fin, staleDate: nil), dismissalPolicy: .after(Date().addingTimeInterval(15 * 60))) }
                }
            }
            #endif
            self.bId = nil; self.bCible = nil; self.bDernier = nil; self.bDebut = nil; self.bMetres = 0
            self.baladeGarder()
            if self.bGps { self.baladeGps(false) }
            call.resolve(["metres": metres, "secondes": secondes])
        }
    }
}

// ᛒ (0.99.20, 05.11) PLOXIONDES : le Bluetooth BAS NIVEAU (RS-7 : « le Bluetooth low level aussi, pour Proche et Autour »). CoreBluetooth brut :
//   scanner({ doublons }) : TOUT ce qui émet autour (nom, RSSI, puissance annoncée, données du fabricant, services, connectable)
//   annoncer({ nom }) : ce téléphone s'annonce comme un ploxi (le service xerboxion) — les autres le voient dans Proche et Autour
//   arreterScan()   arreterAnnonce()   événements : « appareil » {id, nom, rssi, tx?, fabricant, services, connectable} · « etat » {etat}
// Limites d'iOS : l'id est un identifiant propre à CE téléphone (pas l'adresse MAC) ; en arrière-plan, le scan ne voit que les services
// demandés et l'annonce perd son nom. Ne pas nuire : rien n'émet sans « annoncer », rien ne se connecte à personne ici.
@objc(PloxiOndes)
public class PloxiOndes: CAPPlugin, CAPBridgedPlugin, CBCentralManagerDelegate, CBPeripheralManagerDelegate {
    public let identifier = "PloxiOndes"
    public let jsName = "PloxiOndes"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "scanner", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arreterScan", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "annoncer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arreterAnnonce", returnType: CAPPluginReturnPromise),
    ]
    static let SERVICE = CBUUID(string: "6E1D0000-0000-4000-8000-0000000C0DE0")   // le service xerboxion (les ploxis se reconnaissent)
    private var central: CBCentralManager?
    private var periph: CBPeripheralManager?
    private var scanVoulu = false, doublons = true, annonceVoulue = false, nom = "ploxion"
    private var dernier: [UUID: TimeInterval] = [:]

    private func etatTexte(_ s: CBManagerState) -> String {
        switch s { case .poweredOn: return "allume"; case .poweredOff: return "eteint"; case .unauthorized: return "refuse"; case .unsupported: return "absent"; default: return "attente" }
    }
    @objc func scanner(_ call: CAPPluginCall) {
        doublons = call.getBool("doublons") ?? true
        DispatchQueue.main.async {
            self.scanVoulu = true; self.dernier = [:]
            if let c = self.central, c.state == .poweredOn { self.lancerScan() } else if self.central == nil { self.central = CBCentralManager(delegate: self, queue: nil) }
            call.resolve(["etat": self.etatTexte(self.central?.state ?? .unknown)])
        }
    }
    private func lancerScan() { central?.scanForPeripherals(withServices: nil, options: [CBCentralManagerScanOptionAllowDuplicatesKey: doublons]) }
    @objc func arreterScan(_ call: CAPPluginCall) { DispatchQueue.main.async { self.scanVoulu = false; self.central?.stopScan(); call.resolve() } }
    @objc func annoncer(_ call: CAPPluginCall) {
        nom = String((call.getString("nom") ?? "ploxion").prefix(20))
        DispatchQueue.main.async {
            self.annonceVoulue = true
            if let p = self.periph, p.state == .poweredOn { self.lancerAnnonce() } else if self.periph == nil { self.periph = CBPeripheralManager(delegate: self, queue: nil) }
            call.resolve()
        }
    }
    private func lancerAnnonce() {
        periph?.stopAdvertising()
        periph?.startAdvertising([CBAdvertisementDataLocalNameKey: nom, CBAdvertisementDataServiceUUIDsKey: [PloxiOndes.SERVICE]])
    }
    @objc func arreterAnnonce(_ call: CAPPluginCall) { DispatchQueue.main.async { self.annonceVoulue = false; self.periph?.stopAdvertising(); call.resolve() } }

    public func centralManagerDidUpdateState(_ central: CBCentralManager) {
        notifyListeners("etat", data: ["etat": etatTexte(central.state)])
        if central.state == .poweredOn && scanVoulu { lancerScan() }
    }
    public func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
        if peripheral.state == .poweredOn && annonceVoulue { lancerAnnonce() }
    }
    public func centralManager(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral, advertisementData: [String: Any], rssi RSSI: NSNumber) {
        let r = RSSI.intValue; if r == 127 { return }   // 127 = « inconnu » pour CoreBluetooth
        let now = Date().timeIntervalSince1970
        if let d = dernier[peripheral.identifier], now - d < 0.5 { return }   // au plus 2 fois par seconde par appareil
        dernier[peripheral.identifier] = now
        var o: [String: Any] = ["id": peripheral.identifier.uuidString, "rssi": r,
                                "nom": (advertisementData[CBAdvertisementDataLocalNameKey] as? String) ?? peripheral.name ?? "",
                                "connectable": (advertisementData[CBAdvertisementDataIsConnectable] as? NSNumber)?.boolValue ?? false,
                                "services": ((advertisementData[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID]) ?? []).map { $0.uuidString }]
        if let tx = advertisementData[CBAdvertisementDataTxPowerLevelKey] as? NSNumber { o["tx"] = tx.intValue }
        if let m = advertisementData[CBAdvertisementDataManufacturerDataKey] as? Data { o["fabricant"] = m.prefix(24).map { String(format: "%02x", $0) }.joined() }
        notifyListeners("appareil", data: o)
    }
}

// ▦ (0.99.74, RS-7 : « pas que les contacts de l'iPhone, je veux aussi voir toute ma galerie ») PloxiGalerie : la photothèque en LECTURE
// (PHPhotoLibrary, avec la permission, accès limité compris) → le ploxion Galerie (src/lot/galerie.js). lister : les photos et vidéos, les plus
// récentes d'abord, par pages ; vignettes : des JPEG carrés (base64) pour la grille ; original : le fichier dans le cache de l'app (l'image ou la
// vidéo), pour l'afficher en grand ou la donner au boxion. Rien n'est jamais modifié ni supprimé dans Photos.
@objc(PloxiGalerie)
public class PloxiGalerie: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiGalerie"
    public let jsName = "PloxiGalerie"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "lister", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "vignettes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "original", returnType: CAPPluginReturnPromise),
    ]
    @objc func lister(_ call: CAPPluginCall) {
        PHPhotoLibrary.requestAuthorization(for: .readWrite) { st in
            if st != .authorized && st != .limited { call.reject("accès aux photos refusé"); return }
            DispatchQueue.global(qos: .userInitiated).async {
                let o = PHFetchOptions()
                o.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
                let r = PHAsset.fetchAssets(with: o)
                let debut = max(0, call.getInt("debut") ?? 0), n = min(max(1, call.getInt("n") ?? 500), 3000)
                var out: [[String: Any]] = []
                if debut < r.count {
                    for i in debut..<min(r.count, debut + n) {
                        let a = r.object(at: i)
                        var d: [String: Any] = [
                            "id": a.localIdentifier, "t": (a.creationDate?.timeIntervalSince1970 ?? 0) * 1000,
                            "type": a.mediaType == .video ? "video" : "photo", "l": a.pixelWidth, "h": a.pixelHeight, "fav": a.isFavorite,
                        ]
                        if a.mediaType == .video { d["duree"] = a.duration }
                        if let loc = a.location { d["lat"] = loc.coordinate.latitude; d["lng"] = loc.coordinate.longitude }
                        out.append(d)
                    }
                }
                call.resolve(["total": r.count, "limite": st == .limited, "items": out])
            }
        }
    }
    @objc func vignettes(_ call: CAPPluginCall) {
        let ids = Array((call.getArray("ids", String.self) ?? []).prefix(80))
        let cote = CGFloat(min(max(call.getInt("taille") ?? 240, 60), 800))
        DispatchQueue.global(qos: .userInitiated).async {
            let r = PHAsset.fetchAssets(withLocalIdentifiers: ids, options: nil)
            let o = PHImageRequestOptions()
            o.isSynchronous = true
            o.deliveryMode = .highQualityFormat
            o.resizeMode = .fast
            o.isNetworkAccessAllowed = true
            var out: [String: String] = [:]
            r.enumerateObjects { a, _, _ in
                PHImageManager.default().requestImage(for: a, targetSize: CGSize(width: cote, height: cote), contentMode: .aspectFill, options: o) { img, _ in
                    if let img = img, let data = img.jpegData(compressionQuality: 0.72) { out[a.localIdentifier] = data.base64EncodedString() }
                }
            }
            call.resolve(["vignettes": out])
        }
    }
    @objc func original(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let a = PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil).firstObject else { call.reject("photo introuvable"); return }
        let dossier = FileManager.default.temporaryDirectory.appendingPathComponent("galerie", isDirectory: true)
        try? FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true)
        let nom = id.replacingOccurrences(of: "/", with: "_")
        if a.mediaType == .video {
            let o = PHVideoRequestOptions()
            o.isNetworkAccessAllowed = true
            o.deliveryMode = .highQualityFormat
            PHImageManager.default().requestAVAsset(forVideo: a, options: o) { av, _, _ in
                guard let u = (av as? AVURLAsset)?.url else { call.reject("cette vidéo ne se lit pas ici"); return }
                let dest = dossier.appendingPathComponent(nom + "." + (u.pathExtension.isEmpty ? "mov" : u.pathExtension))
                try? FileManager.default.removeItem(at: dest)
                do { try FileManager.default.copyItem(at: u, to: dest); call.resolve(["chemin": dest.path, "type": "video"]) }
                catch { call.reject("la vidéo : " + error.localizedDescription) }
            }
            return
        }
        let o = PHImageRequestOptions()
        o.isNetworkAccessAllowed = true
        o.deliveryMode = .highQualityFormat
        PHImageManager.default().requestImageDataAndOrientation(for: a, options: o) { data, uti, _, _ in
            guard let data = data else { call.reject("cette photo ne se lit pas ici"); return }
            // le HEIC d'iPhone n'est pas lu par toutes les vues : on le rend en JPEG
            var octets = data, ext = "jpg"
            if let u = uti, u.contains("heic") || u.contains("heif") {
                if let img = UIImage(data: data), let j = img.jpegData(compressionQuality: 0.9) { octets = j }
            } else if let u = uti, u.contains("png") { ext = "png" } else if let u = uti, u.contains("gif") { ext = "gif" }
            let dest = dossier.appendingPathComponent(nom + "." + ext)
            do { try octets.write(to: dest); call.resolve(["chemin": dest.path, "type": "photo"]) }
            catch { call.reject("la photo : " + error.localizedDescription) }
        }
    }
}

// ⇪ (0.99.83, RS-7 : « avoir l'option partager avec ploxi0n ») PloxiPartage : ce que l'extension de partage (ios/App/PloxionPartage) a posé
// dans l'App Group (Partage/<id>/recu.json et ses fichiers) → l'app (src/natif/partage-recu.js), qui le range ; effacer une fois rangé.
// Un dossier sans recu.json est encore en cours d'écriture : ignoré. Sans groupe d'apps : une liste vide.
@objc(PloxiPartage)
public class PloxiPartage: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiPartage"
    public let jsName = "PloxiPartage"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "recus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "effacer", returnType: CAPPluginReturnPromise),
    ]
    private func racine() -> URL? {
        return FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.ch.j0bot.ploxi0n")?.appendingPathComponent("Partage", isDirectory: true)
    }
    @objc func recus(_ call: CAPPluginCall) {
        guard let r = racine(), let ids = try? FileManager.default.contentsOfDirectory(atPath: r.path) else { call.resolve(["recus": []]); return }
        var liste: [[String: Any]] = []
        for id in ids.sorted() where !id.hasPrefix(".") {
            let d = r.appendingPathComponent(id, isDirectory: true)
            guard let data = try? Data(contentsOf: d.appendingPathComponent("recu.json")),
                  var o = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { continue }
            o["id"] = id
            if let fs = o["fichiers"] as? [[String: Any]] {
                o["fichiers"] = fs.map { f -> [String: Any] in
                    var g = f
                    if let n = f["nom"] as? String { g["chemin"] = d.appendingPathComponent(n).path }
                    return g
                }
            }
            liste.append(o)
        }
        call.resolve(["recus": liste])
    }
    @objc func effacer(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty, !id.contains("/"), !id.contains(".."), let r = racine() else { call.reject("id"); return }
        try? FileManager.default.removeItem(at: r.appendingPathComponent(id, isDirectory: true))
        call.resolve()
    }
}

// ◍ (0.99.73, RS-7 : « un ploxion contacts pour tous les contacts ; tout ce qui est possible d'importer, on l'importe ») PloxiContacts : les
// Contacts de l'iPhone en LECTURE seule (CNContactStore, avec la permission) → le ploxion Contacts (src/lot/contacts.js), qui les garde sur le
// téléphone. Rien n'est jamais écrit dans les Contacts, rien ne part au labo.
@objc(PloxiContacts)
public class PloxiContacts: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiContacts"
    public let jsName = "PloxiContacts"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "lister", returnType: CAPPluginReturnPromise),
    ]
    @objc func lister(_ call: CAPPluginCall) {
        let store = CNContactStore()
        store.requestAccess(for: .contacts) { ok, _ in
            if !ok { call.reject("accès aux Contacts refusé"); return }
            DispatchQueue.global(qos: .userInitiated).async {
                let cles: [CNKeyDescriptor] = [CNContactGivenNameKey, CNContactFamilyNameKey, CNContactOrganizationNameKey, CNContactPhoneNumbersKey,
                                               CNContactEmailAddressesKey, CNContactSocialProfilesKey, CNContactBirthdayKey].map { $0 as CNKeyDescriptor }
                let req = CNContactFetchRequest(keysToFetch: cles)
                var out: [[String: Any]] = []
                do {
                    try store.enumerateContacts(with: req) { c, _ in
                        var social: [String: String] = [:]
                        for p in c.socialProfiles {
                            let u = p.value.username
                            if !u.isEmpty { social[p.value.service.lowercased()] = u }
                        }
                        var d: [String: Any] = [
                            "prenom": c.givenName, "famille": c.familyName, "org": c.organizationName,
                            "tels": c.phoneNumbers.map { $0.value.stringValue },
                            "mails": c.emailAddresses.map { $0.value as String },
                            "social": social,
                        ]
                        if let b = c.birthday, let m = b.month, let j = b.day { d["anniversaire"] = String(format: "--%02d-%02d", m, j) }
                        out.append(d)
                    }
                    call.resolve(["contacts": out])
                } catch {
                    call.reject("les Contacts : " + error.localizedDescription)
                }
            }
        }
    }
}

#if PLOXI0N_CARPLAY
// 🚗 (0.99.31, RS-7 07.11 : « ploxion sur CarPlay ») CARPLAY. CarPlay n'affiche jamais de page web : une app n'y a droit qu'aux gabarits d'Apple.
// Le JS fabrique un MODÈLE (src/bions/carplay.js : des onglets de listes) ; PloxiCarPlay le reçoit (poser), le GARDE (UserDefaults, en JSON :
// une voiture branchée avant que la page démarre a déjà quelque chose) ; la scène CarPlay le dessine : un CPTabBarTemplate de CPListTemplate.
// Un élément avec « url » (un pote, un rendez-vous) ouvre Plans lui-même, sur l'écran de la voiture ; les autres renvoient « choix » { id } au
// JS. Il faut : l'autorisation CarPlay d'Apple sur l'identifiant de l'app, et fastlane ajouter_carplay (l'entitlement, la scène dans Info.plist).
// ♫ (0.99.103, Apple a accordé « CarPlay Audio App » le 02.12) LA MUSIQUE HORS LIGNE DANS LA VOITURE : le premier onglet, Musique (les listes
// gardées sur le téléphone → leurs titres → « À l'écoute » de CarPlay, CPNowPlayingTemplate). La page envoie la bibliothèque (musique :
// { listes: [{ id, nom, titres: [{ titre, artistes, album, duree, fichier }] }] }, src/bions/carplay.js musiqueCarPlay) ; le Swift la GARDE et
// joue LUI-MÊME les fichiers du téléphone (AVPlayer, PloxiMusiqueVoiture) : la voiture peut lancer l'app sans l'iPhone (pas de page, pas de JS),
// et une page en arrière-plan est suspendue par WebKit. La page est prévenue (« musique » { etat: joue | pause | arret, liste, i, titre }) et
// coupe son propre lecteur ; quand elle rejoue elle-même (Hors ligne sur l'iPhone), elle appelle musiqueArreter.
final class PloxiCarPlayEtat {
    static var modele: [String: Any] = {
        if let d = UserDefaults.standard.data(forKey: "ploxi.carplay.modele"), let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] { return o }
        return [:]
    }()
    static weak var plugin: PloxiCarPlay?
    static weak var scene: PloxiCarPlayScene?
}

@objc(PloxiCarPlay)
public class PloxiCarPlay: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiCarPlay"
    public let jsName = "PloxiCarPlay"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "poser", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "etat", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "musique", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "musiqueArreter", returnType: CAPPluginReturnPromise),
    ]
    override public func load() { PloxiCarPlayEtat.plugin = self }
    @objc func poser(_ call: CAPPluginCall) {
        let m = (call.options as? [String: Any]) ?? [:]
        DispatchQueue.main.async {
            PloxiCarPlayEtat.modele = m
            if let d = try? JSONSerialization.data(withJSONObject: m) { UserDefaults.standard.set(d, forKey: "ploxi.carplay.modele") }
            PloxiCarPlayEtat.scene?.construire()
            call.resolve(["connecte": PloxiCarPlayEtat.scene != nil])
        }
    }
    @objc func etat(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["connecte": PloxiCarPlayEtat.scene != nil, "musique": PloxiMusiqueVoiture.partage.etat()]) }
    }
    /** ♫ la bibliothèque hors ligne : gardée (la voiture la montre et la joue même sans la page) */
    @objc func musique(_ call: CAPPluginCall) {
        let m = (call.options as? [String: Any]) ?? [:]
        DispatchQueue.main.async {
            PloxiMusiqueVoiture.partage.poser(m)
            call.resolve(["connecte": PloxiCarPlayEtat.scene != nil])
        }
    }
    /** ♫ la page joue elle-même (le lecteur Hors ligne de l'iPhone) : le lecteur natif s'arrête */
    @objc func musiqueArreter(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            PloxiMusiqueVoiture.partage.arreter()
            call.resolve()
        }
    }
    func choisi(_ id: String) { notifyListeners("choix", data: ["id": id]) }
    func connexion(_ oui: Bool) { notifyListeners("connexion", data: ["connecte": oui]) }
    func musiqueEtat(_ d: [String: Any]) { notifyListeners("musique", data: d) }
}

/** ♫ (0.99.103) le lecteur natif de la musique hors ligne : un AVPlayer sur les fichiers du téléphone (Documents/musique), « À l'écoute »
    (MPNowPlayingInfoCenter) et la télécommande (PloxiTelecommande) tant qu'il tient la musique. Toujours sur la file principale. */
final class PloxiMusiqueVoiture: NSObject {
    static let partage = PloxiMusiqueVoiture()
    private static let cle = "ploxi.carplay.musique"
    private(set) var listes: [[String: Any]] = []
    private(set) var listeId = ""
    private(set) var index = -1
    private var file: [[String: Any]] = []
    private var joueur: AVPlayer?
    private var finTitre: NSObjectProtocol?
    private var suiviEtat: NSKeyValueObservation?
    private var suiviPret: NSKeyValueObservation?
    private var voulu = false   // l'auditeur veut que ça joue (reprendre après un appel, Siri)
    private var echecs = 0

    override init() {
        super.init()
        if let d = UserDefaults.standard.data(forKey: PloxiMusiqueVoiture.cle), let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] {
            listes = (o["listes"] as? [[String: Any]]) ?? []
        }
        _ = NotificationCenter.default.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] n in
            self?.interruption(n)
        }
    }

    var joue: Bool { return (joueur?.rate ?? 0) > 0 }
    var titreCourant: [String: Any]? { return index >= 0 && index < file.count ? file[index] : nil }

    func etat() -> [String: Any] {
        guard let t = titreCourant else { return ["etat": "arret"] }
        return ["etat": joue ? "joue" : "pause", "liste": listeId, "i": index, "titre": (t["titre"] as? String) ?? ""]
    }

    func poser(_ m: [String: Any]) {
        listes = (m["listes"] as? [[String: Any]]) ?? []
        let garde: [String: Any] = ["v": 1, "listes": listes]
        if let d = try? JSONSerialization.data(withJSONObject: garde) { UserDefaults.standard.set(d, forKey: PloxiMusiqueVoiture.cle) }
        AppDelegate.musiqueLisibleVerrouille()   // les titres téléchargés depuis le lancement
        // la liste qui joue a changé (un titre de plus, un retiré) : la file suit, le titre en cours continue
        if let t = titreCourant, let l = listes.first(where: { ($0["id"] as? String) == listeId }) {
            let ts = (l["titres"] as? [[String: Any]]) ?? []
            let f = (t["fichier"] as? String) ?? ""
            if let k = ts.firstIndex(where: { ($0["fichier"] as? String) == f }) { file = ts; index = k }
        }
        PloxiCarPlayEtat.scene?.majMusique()
    }

    /** jouer la liste à partir du titre i (un fichier absent : le suivant) ; faux si rien n'y est jouable */
    func jouer(liste: String, i: Int) -> Bool {
        guard let l = listes.first(where: { ($0["id"] as? String) == liste }) else { return false }
        let ts = (l["titres"] as? [[String: Any]]) ?? []
        if ts.isEmpty { return false }
        let avantListe = listeId, avantFile = file
        listeId = liste; file = ts; echecs = 0
        if charger(depuis: ((i % ts.count) + ts.count) % ts.count) { return true }
        listeId = avantListe; file = avantFile
        return false
    }

    private func charger(depuis i: Int) -> Bool {
        if file.isEmpty { return false }
        for pas in 0..<file.count {
            let k = (i + pas) % file.count
            if let u = PloxiMusiqueVoiture.adresse((file[k]["fichier"] as? String) ?? "") {
                index = k
                lancer(u)
                return true
            }
        }
        return false
    }

    private func lancer(_ u: URL) {
        let s = AVAudioSession.sharedInstance()
        // seule (sans .mixWithOthers) : sinon iOS ne la montre ni dans CarPlay ni à l'écran verrouillé
        try? s.setCategory(.playback, mode: .default, options: [])
        try? s.setActive(true)
        PloxiTelecommande.natif = { [weak self] c, p in self?.commande(c, p) }
        PloxiTelecommande.natifJoue = { [weak self] in self?.joue ?? false }
        PloxiTelecommande.rendre = { [weak self] in self?.arreter() }
        PloxiTelecommande.brancher()
        let item = AVPlayerItem(url: u)
        if let o = finTitre { NotificationCenter.default.removeObserver(o) }
        finTitre = NotificationCenter.default.addObserver(forName: .AVPlayerItemDidPlayToEndTime, object: item, queue: .main) { [weak self] _ in
            self?.sauter(1)
        }
        suiviPret = item.observe(\.status, options: [.new]) { [weak self] it, _ in
            DispatchQueue.main.async {
                guard let self = self, it === self.joueur?.currentItem else { return }   // un titre déjà remplacé (⏭ rapide) : rien
                if it.status == .readyToPlay { self.echecs = 0; self.publier() }
                else if it.status == .failed {
                    self.echecs += 1
                    if self.echecs >= self.file.count { self.arreter() } else { self.sauter(1) }
                }
            }
        }
        if let j = joueur {
            j.replaceCurrentItem(with: item)
        } else {
            let j = AVPlayer(playerItem: item)
            suiviEtat = j.observe(\.timeControlStatus, options: [.new]) { [weak self] _, _ in
                DispatchQueue.main.async { self?.aChange() }
            }
            joueur = j
        }
        voulu = true
        joueur?.play()
        aChange()
    }

    func sauter(_ d: Int) {
        let n = file.count
        if n == 0 { return }
        if !charger(depuis: (((index + d) % n) + n) % n) { arreter() }
    }
    func pause() {
        voulu = false
        joueur?.pause()
        aChange()
    }
    func reprendre() {
        guard joueur?.currentItem != nil else { return }
        try? AVAudioSession.sharedInstance().setActive(true)
        voulu = true
        joueur?.play()
        aChange()
    }
    func arreter() {
        guard PloxiTelecommande.natif != nil || joueur?.currentItem != nil else { return }
        voulu = false
        joueur?.pause()
        joueur?.replaceCurrentItem(with: nil)
        if let o = finTitre { NotificationCenter.default.removeObserver(o); finTitre = nil }
        suiviPret = nil
        file = []; index = -1; listeId = ""
        PloxiTelecommande.natif = nil
        PloxiTelecommande.natifJoue = { false }
        PloxiTelecommande.rendre = nil
        MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
        // la session se remélange (les sons des ploxions ne coupent plus la musique des autres apps), comme PloxiApple.sessionSeule(false)
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers, .allowAirPlay])
        aChange()
    }

    private func commande(_ c: String, _ p: Double?) {
        switch c {
        case "play": reprendre()
        case "pause": pause()
        case "toggle": if joue { pause() } else { reprendre() }
        case "suivant": sauter(1)
        case "precedent":
            // après 4 s, « précédent » revient au début du titre (comme Musique d'Apple)
            if let j = joueur, j.currentTime().seconds > 4 { j.seek(to: CMTime.zero); publier() } else { sauter(-1) }
        case "seekto":
            if let s = p, let j = joueur {
                j.seek(to: CMTime(seconds: s, preferredTimescale: 1000)) { [weak self] _ in DispatchQueue.main.async { self?.publier() } }
            }
        default: break
        }
    }

    private func interruption(_ n: Notification) {
        guard joueur?.currentItem != nil, let v = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: v) else { return }
        if type == .began { aChange(); return }
        let o = (n.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt) ?? 0
        if voulu && AVAudioSession.InterruptionOptions(rawValue: o).contains(.shouldResume) { reprendre() }
    }

    /** ce qui joue a changé : « À l'écoute », la liste de la voiture (le titre en cours), la page */
    private func aChange() {
        publier()
        PloxiCarPlayEtat.scene?.majMusique()
        PloxiCarPlayEtat.plugin?.musiqueEtat(etat())
    }

    private func publier() {
        guard let t = titreCourant, let j = joueur else { return }
        let pos = j.currentTime().seconds
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: (t["titre"] as? String) ?? "",
            MPMediaItemPropertyArtist: (t["artistes"] as? String) ?? "",
            MPMediaItemPropertyAlbumTitle: (t["album"] as? String) ?? "",
            MPNowPlayingInfoPropertyElapsedPlaybackTime: pos.isFinite ? max(0, pos) : 0,
            MPNowPlayingInfoPropertyPlaybackRate: joue ? 1.0 : 0.0,
            MPNowPlayingInfoPropertyMediaType: MPNowPlayingInfoMediaType.audio.rawValue,
            MPNowPlayingInfoPropertyPlaybackQueueIndex: index,
            MPNowPlayingInfoPropertyPlaybackQueueCount: file.count,
        ]
        let lue = j.currentItem?.duration.seconds ?? 0
        let duree = lue.isFinite && lue > 0 ? lue : ((t["duree"] as? Double) ?? 0)
        if duree > 0 { info[MPMediaItemPropertyPlaybackDuration] = duree }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
        let c = MPRemoteCommandCenter.shared()
        c.nextTrackCommand.isEnabled = file.count > 1
        c.previousTrackCommand.isEnabled = true
    }

    /** le fichier d'un titre. Le dossier de l'app change à chaque mise à jour (…/Application/<UUID>/Documents) : un chemin gardé avant est
        recalé sur le Documents d'aujourd'hui */
    static func adresse(_ fichier: String) -> URL? {
        if fichier.isEmpty { return nil }
        let fm = FileManager.default
        let u: URL = fichier.hasPrefix("file:") ? (URL(string: fichier) ?? URL(fileURLWithPath: fichier)) : URL(fileURLWithPath: fichier)
        if fm.fileExists(atPath: u.path) { return u }
        guard let docs = fm.urls(for: .documentDirectory, in: .userDomainMask).first,
              let r = u.path.range(of: "/Documents/", options: .backwards) else { return nil }
        let v = docs.appendingPathComponent(String(u.path[r.upperBound...]))
        return fm.fileExists(atPath: v.path) ? v : nil
    }

    /** 245 → « 4:05 » ; rien si la durée est inconnue */
    static func duree(_ s: Double) -> String {
        if !s.isFinite || s <= 0 { return "" }
        let t = Int(s.rounded())
        return String(format: "%ld:%02ld", t / 60, t % 60)
    }
}

class PloxiCarPlayScene: UIResponder, CPTemplateApplicationSceneDelegate {
    private var ic: CPInterfaceController?
    private var scene: CPTemplateApplicationScene?
    private var listes: [String: CPListTemplate] = [:]
    private var ordre: [String] = []
    private var musique: CPListTemplate?
    private var titres: CPListTemplate?
    private var titresDe = ""

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene, didConnect interfaceController: CPInterfaceController) {
        ic = interfaceController; scene = templateApplicationScene
        PloxiCarPlayEtat.scene = self
        // la boîte noire (AppDelegate) : l'app lancée par la voiture seule ne démarre pas la page de l'iPhone ; ce n'est pas un plantage
        if !UIApplication.shared.connectedScenes.contains(where: { $0 is UIWindowScene }) {
            UserDefaults.standard.set("voiture", forKey: "CapacitorStorage.ploxi0n.lancement")
        }
        let np = CPNowPlayingTemplate.shared
        np.isUpNextButtonEnabled = false
        np.isAlbumArtistButtonEnabled = false
        construire()
        PloxiCarPlayEtat.plugin?.connexion(true)
    }
    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene, didDisconnectInterfaceController interfaceController: CPInterfaceController) {
        ic = nil; scene = nil; listes = [:]; ordre = []
        musique = nil; titres = nil; titresDe = ""
        if PloxiCarPlayEtat.scene === self { PloxiCarPlayEtat.scene = nil }
        PloxiCarPlayEtat.plugin?.connexion(false)
    }

    /** dessiner : Musique (native), puis les onglets du modèle ; les mêmes onglets → seulement leurs listes changent (pas de clignotement,
        l'onglet choisi et les listes ouvertes restent) */
    func construire() {
        guard let ic = ic else { return }
        let onglets = Array(((PloxiCarPlayEtat.modele["onglets"] as? [[String: Any]]) ?? []).prefix(max(1, CPTabBarTemplate.maximumTabCount - 1)))
        let ids = onglets.map { ($0["id"] as? String) ?? "" }
        if musique != nil && ids == ordre {
            for o in onglets { if let id = o["id"] as? String, let t = listes[id] { t.updateSections(sections(o)) } }
            return
        }
        listes = [:]; ordre = ids
        // ♫ la musique d'abord : ploxi0n est dans CarPlay au titre d'une app AUDIO
        let m = CPListTemplate(title: "Musique", sections: sectionsMusique())
        m.tabTitle = "Musique"
        m.tabImage = UIImage(systemName: "music.note.list")
        m.emptyViewTitleVariants = ["Pas encore de musique sur le téléphone"]
        m.emptyViewSubtitleVariants = ["Sur l'iPhone : Hors ligne, garder ce qui joue"]
        musique = m
        var tpl: [CPTemplate] = [m]
        for o in onglets {
            let t = CPListTemplate(title: o["titre"] as? String, sections: sections(o))
            t.tabTitle = o["titre"] as? String
            t.tabImage = UIImage(systemName: (o["icone"] as? String) ?? "circle")
            if let vide = o["vide"] as? String { t.emptyViewTitleVariants = [vide] }
            if let id = o["id"] as? String { listes[id] = t }
            tpl.append(t)
        }
        ic.setRootTemplate(CPTabBarTemplate(templates: tpl), animated: false, completion: nil)
    }

    /** la bibliothèque a changé, ou ce qui joue : les listes et les titres ouverts suivent (l'indicateur « joue ») */
    func majMusique() {
        musique?.updateSections(sectionsMusique())
        if let t = titres, !titresDe.isEmpty { t.updateSections(sectionsTitres(titresDe)) }
    }

    private func sectionsMusique() -> [CPListSection] {
        let mv = PloxiMusiqueVoiture.partage
        var items: [CPListItem] = []
        for l in mv.listes.prefix(CPListTemplate.maximumItemCount) {
            let id = (l["id"] as? String) ?? ""
            let n = ((l["titres"] as? [[String: Any]]) ?? []).count
            let it = CPListItem(text: (l["nom"] as? String) ?? "liste", detailText: n == 1 ? "1 titre" : "\(n) titres")
            it.accessoryType = .disclosureIndicator
            it.isPlaying = mv.listeId == id && mv.joue
            it.handler = { [weak self] _, fini in
                self?.ouvrirListe(id)
                fini()
            }
            items.append(it)
        }
        return items.isEmpty ? [] : [CPListSection(items: items)]
    }

    private func sectionsTitres(_ id: String) -> [CPListSection] {
        let mv = PloxiMusiqueVoiture.partage
        guard let l = mv.listes.first(where: { ($0["id"] as? String) == id }) else { return [] }
        let ts = (l["titres"] as? [[String: Any]]) ?? []
        var items: [CPListItem] = []
        for (i, t) in ts.prefix(CPListTemplate.maximumItemCount).enumerated() {
            let detail = [(t["artistes"] as? String) ?? "", PloxiMusiqueVoiture.duree((t["duree"] as? Double) ?? 0)].filter { !$0.isEmpty }.joined(separator: " · ")
            let it = CPListItem(text: (t["titre"] as? String) ?? "titre", detailText: detail.isEmpty ? nil : detail)
            it.isPlaying = mv.listeId == id && mv.index == i
            it.handler = { [weak self] _, fini in
                if PloxiMusiqueVoiture.partage.jouer(liste: id, i: i) { self?.versLecteur() }
                else { self?.alerte("Ce titre n'est pas encore sur le téléphone") }
                fini()
            }
            items.append(it)
        }
        return items.isEmpty ? [] : [CPListSection(items: items)]
    }

    private func ouvrirListe(_ id: String) {
        guard let ic = ic else { return }
        let l = PloxiMusiqueVoiture.partage.listes.first(where: { ($0["id"] as? String) == id })
        let t = CPListTemplate(title: (l?["nom"] as? String) ?? "Musique", sections: sectionsTitres(id))
        t.emptyViewTitleVariants = ["Aucun titre gardé dans cette liste"]
        titres = t; titresDe = id
        ic.pushTemplate(t, animated: true, completion: nil)
    }

    /** « À l'écoute » de CarPlay (le gabarit d'Apple : il lit MPNowPlayingInfoCenter, ses boutons passent par la télécommande) */
    private func versLecteur() {
        guard let ic = ic else { return }
        let np = CPNowPlayingTemplate.shared
        if ic.topTemplate === np { return }
        if ic.templates.contains(where: { $0 === np }) { ic.pop(to: np, animated: true, completion: nil); return }
        ic.pushTemplate(np, animated: true, completion: nil)
    }

    private func sections(_ o: [String: Any]) -> [CPListSection] {
        return ((o["sections"] as? [[String: Any]]) ?? []).map { s in
            let items = ((s["items"] as? [[String: Any]]) ?? []).prefix(CPListTemplate.maximumItemCount).map { self.element($0) }
            return CPListSection(items: Array(items), header: s["titre"] as? String, sectionIndexTitle: nil)
        }
    }

    private func element(_ d: [String: Any]) -> CPListItem {
        let it = CPListItem(text: d["texte"] as? String, detailText: d["detail"] as? String)
        let id = (d["id"] as? String) ?? ""
        let url = (d["url"] as? String).flatMap { URL(string: $0) }
        if url != nil { it.accessoryType = .disclosureIndicator }
        it.handler = { [weak self] _, fini in
            if let u = url { self?.scene?.open(u, options: nil, completionHandler: nil) }
            else if let p = PloxiCarPlayEtat.plugin { p.choisi(id) }
            else { self?.alerte("Ouvre ploxi0n sur l'iPhone, puis réessaie") }
            fini()
        }
        return it
    }

    private func alerte(_ texte: String) {
        guard let ic = ic else { return }
        let a = CPAlertTemplate(titleVariants: [texte], actions: [CPAlertAction(title: "OK", style: .cancel, handler: { _ in ic.dismissTemplate(animated: true, completion: nil) })])
        ic.presentTemplate(a, animated: true, completion: nil)
    }
}
#endif

// ◎ (0.99.93, RS-7 : « faut le browser intégré le ploxi0n, et brave est en public sur GitHub donc reprend au max, mais zero bloat ») PloxiNavigateur :
// le navigateur DANS l'app. La page (src/lot/navigateur.js) dessine tout le xer (la barre, les onglets, l'accueil, les favoris) ; ici, seulement les
// vues web (WKWebView, une par onglet), posées par-dessus la page à l'endroit qu'elle donne (des points : ses pixels CSS × le zoom), cachées quand
// elle le dit (un koin ouvert, un autre ploxion). Les boucliers sont ceux de Brave iOS (MPL-2.0, github.com/brave/brave-core), repris tels quels
// dans public/navigateur/ : sa liste de pubs et de traqueurs déjà compilée pour WebKit (block-ads.json), la montée en HTTPS du contenu mixte
// (mixed-content-upgrade.json), le Global Privacy Control (gpc.js). Ni moteur Rust, ni portefeuille, ni Leo : zéro bloat.
// ☀ (0.99.96, RS-7 : « je veux le ploxion réveil ») LE RÉVEIL : AlarmKit (iOS 26) pose une vraie alarme dans l'iPhone, comme l'app Horloge : elle
// sonne en silencieux, en Concentration, app fermée. dispo() → { alarmkit, etat } ; autoriser() ; poser({ id (UUID), h, m, jours [0 = dimanche … 6],
// titre }) ; retirer({ id }). Avant iOS 26 : alarmkit false, le ploxion passe par les notifications locales (src/lot/reveil.js).
#if canImport(AlarmKit)
@available(iOS 26.0, *)
struct PxReveilMeta: AlarmMetadata {}
#endif

@objc(PloxiReveil)
public class PloxiReveil: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiReveil"
    public let jsName = "PloxiReveil"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "dispo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "autoriser", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "poser", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "retirer", returnType: CAPPluginReturnPromise),
    ]
    #if canImport(AlarmKit)
    @available(iOS 26.0, *)
    static func nomEtat(_ e: AlarmManager.AuthorizationState) -> String {
        switch e {
        case .authorized: return "oui"
        case .denied: return "non"
        case .notDetermined: return "a-demander"
        @unknown default: return "inconnu"
        }
    }
    #endif
    @objc func dispo(_ call: CAPPluginCall) {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            call.resolve(["alarmkit": true, "etat": PloxiReveil.nomEtat(AlarmManager.shared.authorizationState)])
            return
        }
        #endif
        call.resolve(["alarmkit": false, "etat": "indisponible"])
    }
    @objc func autoriser(_ call: CAPPluginCall) {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            Task {
                do {
                    let e = try await AlarmManager.shared.requestAuthorization()
                    call.resolve(["etat": PloxiReveil.nomEtat(e)])
                } catch {
                    call.reject("autorisation : " + error.localizedDescription)
                }
            }
            return
        }
        #endif
        call.resolve(["etat": "indisponible"])
    }
    @objc func poser(_ call: CAPPluginCall) {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            guard let ids = call.getString("id"), let uuid = UUID(uuidString: ids) else { call.reject("id : un UUID"); return }
            let h = call.getInt("h") ?? 7
            let m = call.getInt("m") ?? 0
            let titre = call.getString("titre") ?? "réveil"
            let jours: [Int] = (call.getArray("jours") ?? []).compactMap { ($0 as? NSNumber)?.intValue }
            let semaine: [Locale.Weekday] = [.sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday]
            let choisis: [Locale.Weekday] = jours.filter { $0 >= 0 && $0 < 7 }.map { semaine[$0] }
            let repete: Alarm.Schedule.Relative.Recurrence = choisis.isEmpty ? .never : .weekly(choisis)
            let quand = Alarm.Schedule.relative(Alarm.Schedule.Relative(time: Alarm.Schedule.Relative.Time(hour: h, minute: m), repeats: repete))
            let alerte: AlarmPresentation.Alert
            if #available(iOS 26.1, *) {
                alerte = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: titre))
            } else {
                alerte = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: titre), stopButton: AlarmButton(text: "Stop", textColor: .white, systemImageName: "stop.circle"))
            }
            let attributs = AlarmAttributes<PxReveilMeta>(presentation: AlarmPresentation(alert: alerte, countdown: nil, paused: nil), metadata: nil, tintColor: Color(red: 0.43, green: 1.0, blue: 0.71))
            let config = AlarmManager.AlarmConfiguration<PxReveilMeta>.alarm(schedule: quand, attributes: attributs, stopIntent: nil, secondaryIntent: nil, sound: .default)
            Task {
                do {
                    try? AlarmManager.shared.cancel(id: uuid)
                    _ = try await AlarmManager.shared.schedule(id: uuid, configuration: config)
                    call.resolve(["ok": true])
                } catch {
                    call.reject("poser : " + error.localizedDescription)
                }
            }
            return
        }
        #endif
        call.resolve(["ok": false])
    }
    @objc func retirer(_ call: CAPPluginCall) {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            if let ids = call.getString("id"), let uuid = UUID(uuidString: ids) { try? AlarmManager.shared.cancel(id: uuid) }
            call.resolve(["ok": true])
            return
        }
        #endif
        call.resolve(["ok": false])
    }
}

// ⌁ LE VPN DU XION (0.99.105, la mission de RS-1 du 08.12 ; RS-7 : « la dernière application que j'ai installée, ça sera pour toujours ploxi0n »).
// cle() : la clé x25519 du xion, née ICI (CryptoKit) ; la privée dans le trousseau de l'app (son groupe par défaut, son identifiant), que
// l'extension PloxionTunnel a le droit de lire (keychain-access-groups, 0.99.106), sur cet iPhone seulement (jamais sauvegardée) ; → { publique } (base64), que l'app annonce au labo (infos.vpn_cle, comme xb).
// allumer({ hub, hubCle, adresse, mode }) : la configuration VPN « xion » (NETunnelProviderManager), puis le tunnel ; eteindre() ; etat() → { statut,
// recu, envoye, poignee, mode, replie }. Le tunnel lui-même n'est que dans un build « [tunnel] » (fastlane ajouter_tunnel) : sinon allumer échoue.
@objc(PloxiTunnel)
public class PloxiTunnel: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiTunnel"
    public let jsName = "PloxiTunnel"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "cle", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "allumer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "eteindre", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "etat", returnType: CAPPluginReturnPromise),
    ]
    static let SERVICE = "ch.j0bot.ploxi0n.xion"
    static let COMPTE = "vpn"
    static let EXTENSION = "ch.j0bot.ploxi0n.tunnel"
    private func requete() -> [String: Any] {
        // aucun groupe précisé : le groupe par défaut de l'app (son identifiant), celui que l'extension lit
        return [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: PloxiTunnel.SERVICE, kSecAttrAccount as String: PloxiTunnel.COMPTE]
    }
    private func lireCle() -> Data? {
        var q = requete()
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var r: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess else { return nil }
        return r as? Data
    }
    @objc func cle(_ call: CAPPluginCall) {
        if let d = lireCle(), let k = try? Curve25519.KeyAgreement.PrivateKey(rawRepresentation: d) {
            call.resolve(["publique": k.publicKey.rawRepresentation.base64EncodedString(), "neuve": false])
            return
        }
        let k = Curve25519.KeyAgreement.PrivateKey()
        SecItemDelete(requete() as CFDictionary)
        var q = requete()
        q[kSecValueData as String] = k.rawRepresentation
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly   // le tunnel démarre aussi iPhone verrouillé ; jamais sauvegardée
        let st = SecItemAdd(q as CFDictionary, nil)
        guard st == errSecSuccess else { call.reject("trousseau : \(st)"); return }
        call.resolve(["publique": k.publicKey.rawRepresentation.base64EncodedString(), "neuve": true])
    }
    private func charger(_ fait: @escaping (NETunnelProviderManager?, Error?) -> Void) {
        NETunnelProviderManager.loadAllFromPreferences { liste, e in
            let m = liste?.first(where: { ($0.protocolConfiguration as? NETunnelProviderProtocol)?.providerBundleIdentifier == PloxiTunnel.EXTENSION })
            fait(m, e)
        }
    }
    @objc func allumer(_ call: CAPPluginCall) {
        guard let hub = call.getString("hub"), let hubCle = call.getString("hubCle"), let adresse = call.getString("adresse") else { call.reject("hub, hubCle, adresse"); return }
        let mode = call.getString("mode") == "tout" ? "tout" : "xion"
        guard lireCle() != nil else { call.reject("la clé du xion d'abord (cle)"); return }
        charger { existant, e in
            if let e = e { call.reject("VPN : " + e.localizedDescription); return }
            let m = existant ?? NETunnelProviderManager()
            let p = NETunnelProviderProtocol()
            p.providerBundleIdentifier = PloxiTunnel.EXTENSION
            p.serverAddress = hub
            p.providerConfiguration = ["hub": hub, "hubCle": hubCle, "adresse": adresse, "mode": mode]
            m.protocolConfiguration = p
            m.localizedDescription = "xion"
            m.isEnabled = true
            m.saveToPreferences { e in
                if let e = e { call.reject("VPN : " + e.localizedDescription); return }
                m.loadFromPreferences { e in
                    if let e = e { call.reject("VPN : " + e.localizedDescription); return }
                    if m.connection.status == .connected || m.connection.status == .connecting { m.connection.stopVPNTunnel() }
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) {
                        do { try m.connection.startVPNTunnel(); call.resolve(["ok": true]) } catch { call.reject("VPN : " + error.localizedDescription) }
                    }
                }
            }
        }
    }
    @objc func eteindre(_ call: CAPPluginCall) {
        charger { m, _ in
            m?.connection.stopVPNTunnel()
            call.resolve(["ok": true])
        }
    }
    static func nomStatut(_ s: NEVPNStatus) -> String {
        switch s {
        case .connected: return "connecte"
        case .connecting: return "connexion"
        case .reasserting: return "reprise"
        case .disconnecting: return "deconnexion"
        case .disconnected: return "eteint"
        case .invalid: return "absent"
        @unknown default: return "inconnu"
        }
    }
    @objc func etat(_ call: CAPPluginCall) {
        charger { m, e in
            guard let m = m else { call.resolve(["statut": "absent", "erreur": e?.localizedDescription ?? ""]); return }
            let statut = PloxiTunnel.nomStatut(m.connection.status)
            guard m.connection.status == .connected, let session = m.connection as? NETunnelProviderSession else { call.resolve(["statut": statut]); return }
            do {
                try session.sendProviderMessage(Data("etat".utf8)) { reponse in
                    var o: [String: Any] = ["statut": statut]
                    if let r = reponse, let j = try? JSONSerialization.jsonObject(with: r) as? [String: Any] { for (k, v) in j { o[k] = v } }
                    call.resolve(o)
                }
            } catch {
                call.resolve(["statut": statut])
            }
        }
    }
}

@objc(PloxiNavigateur)
public class PloxiNavigateur: CAPPlugin, CAPBridgedPlugin, WKNavigationDelegate, WKUIDelegate {
    public let identifier = "PloxiNavigateur"
    public let jsName = "PloxiNavigateur"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "ouvrir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "poser", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "aller", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "geste", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "boucliers", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "fermer", returnType: CAPPluginReturnPromise),
    ]
    private var vues: [String: WKWebView] = [:]
    private var obs: [String: [NSKeyValueObservation]] = [:]
    private var sansBoucliers: Set<String> = []
    private var regles: [WKContentRuleList] = []
    private var reglesPretes = false
    private var enAttente: [() -> Void] = []

    private func fichier(_ nom: String, _ ext: String) -> String? {
        guard let p = Bundle.main.path(forResource: nom, ofType: ext, inDirectory: "public/navigateur") else { return nil }
        return try? String(contentsOfFile: p, encoding: .utf8)
    }
    // les règles de Brave, compilées une seule fois par WebKit et gardées sous leur identifiant (les lancements suivants les relisent)
    private func preparer(_ fini: @escaping () -> Void) {
        if reglesPretes { fini(); return }
        enAttente.append(fini)
        if enAttente.count > 1 { return }
        let store: WKContentRuleListStore = WKContentRuleListStore.default()   // non optionnel (comme Brave : ruleStore ?? .default())
        let listes: [(String, String)] = [("block-ads", "ploxi0n-brave-pubs-1"), ("mixed-content-upgrade", "ploxi0n-brave-https-1")]
        let groupe = DispatchGroup()
        regles = []   // rempli sur le fil principal (une propriété : aucune variable locale modifiée depuis une closure)
        for (nom, cle) in listes {
            groupe.enter()
            store.lookUpContentRuleList(forIdentifier: cle) { [weak self] liste, _ in
                if let liste = liste { DispatchQueue.main.async { self?.regles.append(liste); groupe.leave() }; return }
                guard let json = self?.fichier(nom, "json") else { DispatchQueue.main.async { groupe.leave() }; return }
                store.compileContentRuleList(forIdentifier: cle, encodedContentRuleList: json) { [weak self] compilee, _ in
                    DispatchQueue.main.async { if let compilee = compilee { self?.regles.append(compilee) }; groupe.leave() }
                }
            }
        }
        groupe.notify(queue: .main) { [weak self] in
            guard let self = self else { return }
            self.reglesPretes = true
            let a = self.enAttente
            self.enAttente = []
            for f in a { f() }
        }
    }
    private func configuration(prive: Bool) -> WKWebViewConfiguration {
        let c = WKWebViewConfiguration()
        c.websiteDataStore = prive ? WKWebsiteDataStore.nonPersistent() : WKWebsiteDataStore.default()
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = .all   // rien ne joue tout seul
        if let gpc = fichier("gpc", "js") {
            let source = gpc.replacingOccurrences(of: "$<is_enabled>", with: "true")
            c.userContentController.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        }
        return c
    }
    private func appliquer(_ id: String, _ w: WKWebView) {
        let ucc = w.configuration.userContentController
        ucc.removeAllContentRuleLists()
        if !sansBoucliers.contains(id) { for r in regles { ucc.add(r) } }
    }
    private func cadre(_ call: CAPPluginCall) -> CGRect {
        return CGRect(x: call.getDouble("x") ?? 0, y: call.getDouble("y") ?? 0, width: call.getDouble("l") ?? 0, height: call.getDouble("h") ?? 0)
    }
    private func idDe(_ w: WKWebView) -> String? {
        for (k, v) in vues where v === w { return k }
        return nil
    }
    private func observer(_ id: String, _ w: WKWebView) {
        let envoyer: (WKWebView) -> Void = { [weak self] v in
            self?.notifyListeners("etat", data: ["id": id, "url": v.url?.absoluteString ?? "", "titre": v.title ?? "", "progres": v.estimatedProgress,
                                                 "charge": v.isLoading, "retour": v.canGoBack, "avant": v.canGoForward])
        }
        obs[id] = [
            w.observe(\.url, options: [.new]) { v, _ in envoyer(v) },
            w.observe(\.title, options: [.new]) { v, _ in envoyer(v) },
            w.observe(\.estimatedProgress, options: [.new]) { v, _ in envoyer(v) },
            w.observe(\.isLoading, options: [.new]) { v, _ in envoyer(v) },
            w.observe(\.canGoBack, options: [.new]) { v, _ in envoyer(v) },
        ]
    }

    @objc func ouvrir(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty else { call.reject("id"); return }
        let adresse = call.getString("url") ?? ""
        let prive = call.getBool("prive") ?? false
        let visible = call.getBool("visible") ?? true
        let sansB = call.getBool("boucliers") == false
        let r = cadre(call)
        DispatchQueue.main.async {
            if sansB { self.sansBoucliers.insert(id) } else { self.sansBoucliers.remove(id) }
            self.preparer {
                guard let parent = self.bridge?.viewController?.view else { call.reject("vue"); return }
                var w = self.vues[id]
                if w == nil {
                    let n = WKWebView(frame: r, configuration: self.configuration(prive: prive))
                    n.navigationDelegate = self
                    n.uiDelegate = self
                    n.allowsBackForwardNavigationGestures = true
                    n.isOpaque = false
                    n.backgroundColor = .black
                    self.vues[id] = n
                    self.observer(id, n)
                    w = n
                }
                guard let v = w else { call.reject("vue"); return }
                self.appliquer(id, v)
                if r.width > 0 && r.height > 0 { v.frame = r }
                if v.superview == nil { parent.addSubview(v) }
                v.isHidden = !visible
                if !adresse.isEmpty, let u = URL(string: adresse) { v.load(URLRequest(url: u)) }
                call.resolve()
            }
        }
    }
    @objc func poser(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { call.reject("id"); return }
        let r = cadre(call)
        let visible = call.getBool("visible") ?? true
        DispatchQueue.main.async {
            if let v = self.vues[id] {
                if r.width > 0 && r.height > 0 { v.frame = r }
                v.isHidden = !visible
            }
            call.resolve()
        }
    }
    @objc func aller(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let s = call.getString("url"), let u = URL(string: s) else { call.reject("url"); return }
        DispatchQueue.main.async {
            self.vues[id]?.load(URLRequest(url: u))
            call.resolve()
        }
    }
    @objc func geste(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { call.reject("id"); return }
        let quoi = call.getString("quoi") ?? ""
        DispatchQueue.main.async {
            if let v = self.vues[id] {
                switch quoi {
                case "retour": _ = v.goBack()
                case "avant": _ = v.goForward()
                case "recharger": _ = v.reload()
                case "arreter": v.stopLoading()
                default: break
                }
            }
            call.resolve()
        }
    }
    @objc func boucliers(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { call.reject("id"); return }
        let on = call.getBool("on") ?? true
        let recharger = call.getBool("recharger") ?? false
        DispatchQueue.main.async {
            if on { self.sansBoucliers.remove(id) } else { self.sansBoucliers.insert(id) }
            guard let v = self.vues[id] else { call.resolve(); return }
            self.preparer {
                self.appliquer(id, v)
                if recharger { _ = v.reload() }
                call.resolve()
            }
        }
    }
    @objc func fermer(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { call.reject("id"); return }
        DispatchQueue.main.async {
            if let v = self.vues[id] {
                v.stopLoading()
                v.navigationDelegate = nil
                v.uiDelegate = nil
                v.removeFromSuperview()
            }
            self.vues[id] = nil
            self.obs[id] = nil
            self.sansBoucliers.remove(id)
            call.resolve()
        }
    }

    // un lien tel:, mailto:, une app : iOS l'ouvre ; le web reste ici
    public func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = navigationAction.request.url, let s = u.scheme?.lowercased() else { decisionHandler(.allow); return }
        if ["http", "https", "about", "blob", "data"].contains(s) { decisionHandler(.allow); return }
        decisionHandler(.cancel)
        UIApplication.shared.open(u, options: [:], completionHandler: nil)
    }
    // target=_blank, window.open : dans le même onglet (la page peut en ouvrir un autre elle-même)
    public func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if navigationAction.targetFrame == nil, let u = navigationAction.request.url { webView.load(URLRequest(url: u)) }
        return nil
    }
    public func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { signaler(webView, error) }
    public func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { signaler(webView, error) }
    private func signaler(_ w: WKWebView, _ e: Error) {
        let ns = e as NSError
        if ns.domain == NSURLErrorDomain && ns.code == NSURLErrorCancelled { return }
        guard let id = idDe(w) else { return }
        notifyListeners("erreur", data: ["id": id, "message": e.localizedDescription])
    }
}

// ⬡ PloxiReseau (2.0.5) : deux tuyaux, et rien qui décide ; les mêmes méthodes et les mêmes réponses que le Java (PloxiReseau.java).
//   LE SERVEUR (RS-7 : « avec ploxi0n, on a déjà un labo local qu'on peut serve ») : il écoute, lit une requête HTTP/1.1, la donne au JS
//   (événement « requete » { id, methode, chemin, entetes, corps, de }) et porte sa réponse. Qui a le droit de quoi : src/boxion-local/serveur.js.
//     servir({ port, nom }) → { actif, port, adresses } (annoncé en Bonjour, _xion._tcp) · repondre({ id, statut, entetes, corps | corps64 }) · cesser() · etat()
//   L'ÉCOUTE (bion-1) : en UDP, « suivre » à un bion, qui répond ses mesures en direct ; elles arrivent au JS par paquets de 50 ms.
//     chercher({ type, duree }) → { services: [{ nom, hote, port }] } : qui s'annonce (Bonjour)
//     suivre({ hote, port, message }) → événement « mesures » { paquets } · lacher()
//   iOS endort l'app en arrière-plan : le serveur ne répond que quand ploxi0n est à l'écran (le JS le rallume au retour, src/natif/servir.js).
final class DemandeHTTP {
    let c: NWConnection
    var recu = Data()
    var tete: (methode: String, chemin: String, entetes: [String: String], debut: Int, longueur: Int)?
    var finie = false
    init(_ c: NWConnection) { self.c = c }
}

// ◎ (2.0.8, RS-7 : « un appareil scanner qui détecte les objets ») PloxiOeil : une image → ce que Vision y voit. Rien n'est gardé, rien ne sort.
//     regarder({ image: base64 JPEG }) → { classes: [{ n, s }], textes: [ligne…], codes: [valeur…] }
@objc(PloxiOeil)
public class PloxiOeil: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiOeil"
    public let jsName = "PloxiOeil"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "regarder", returnType: CAPPluginReturnPromise),
    ]
    private let file = DispatchQueue(label: "ploxi0n.oeil", qos: .userInitiated)

    @objc func regarder(_ call: CAPPluginCall) {
        guard let b64 = call.getString("image"), b64.count < 12_000_000, let d = Data(base64Encoded: b64), let img = UIImage(data: d)?.cgImage else { call.reject("regarder : une image"); return }
        file.async {
            let classer = VNClassifyImageRequest(), lire = VNRecognizeTextRequest(), coder = VNDetectBarcodesRequest()
            lire.recognitionLevel = .accurate
            lire.recognitionLanguages = ["fr-FR", "en-US", "de-DE"]
            lire.usesLanguageCorrection = false   // un numéro de modèle n'est pas un mot
            let main = VNImageRequestHandler(cgImage: img, orientation: .up, options: [:])
            // chacune à part : si l'une échoue, les autres répondent quand même
            for r in [classer, lire, coder] as [VNRequest] { try? main.perform([r]) }
            let classes = (classer.results ?? []).filter { $0.confidence > 0.08 }.prefix(8).map { ["n": $0.identifier, "s": Double($0.confidence)] as [String: Any] }
            let textes = (lire.results ?? []).compactMap { $0.topCandidates(1).first }.filter { $0.confidence > 0.3 }.prefix(60).map { $0.string }
            let codes = (coder.results ?? []).compactMap { $0.payloadStringValue }
            call.resolve(["classes": Array(classes), "textes": Array(textes), "codes": codes])
        }
    }
}

@objc(PloxiReseau)
public class PloxiReseau: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PloxiReseau"
    public let jsName = "PloxiReseau"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "servir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "repondre", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cesser", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "etat", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "chercher", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "suivre", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lacher", returnType: CAPPluginReturnPromise),
    ]
    static let ENTETES_MAX = 32 * 1024
    static let CORPS_MAX = 8_500_000
    static let A_LA_FOIS = 24
    // tout ce qui suit ne se touche que sur cette file
    private let file = DispatchQueue(label: "ploxi0n.reseau.serveur")
    private var ecouteur: NWListener?
    private var portReel: Int = 0
    private var ouvertes: [ObjectIdentifier: DemandeHTTP] = [:]
    private var attente: [String: DemandeHTTP] = [:]
    private var numero = 0
    private var bion: NWConnection?
    private var recus: [String] = []
    private var battement: DispatchSourceTimer?

    // ---- le serveur ----
    @objc func servir(_ call: CAPPluginCall) {
        let p = UInt16(clamping: call.getInt("port") ?? 8730)
        let nom = String((call.getString("nom") ?? "ploxi0n").prefix(60))
        file.async { [weak self] in
            guard let self = self else { return }
            if self.ecouteur != nil { call.resolve(self.lire()); return }
            guard let port = Network.NWEndpoint.Port(rawValue: p) else { call.reject("port impossible"); return }
            let boite = BoiteReseau()
            do {
                let params = NWParameters.tcp
                params.allowLocalEndpointReuse = true
                let l = try NWListener(using: params, on: port)
                l.service = NWListener.Service(name: nom, type: "_xion._tcp")
                l.newConnectionHandler = { [weak self] c in self?.accueillir(c) }
                l.stateUpdateHandler = { [weak self] etat in
                    guard let self = self else { return }
                    switch etat {
                    case .ready:
                        self.portReel = Int(l.port?.rawValue ?? p)
                        if !boite.fini { boite.fini = true; call.resolve(self.lire()) }
                    case .failed(let e):
                        self.fermer()
                        if !boite.fini { boite.fini = true; call.reject("le port \(p) est pris : " + e.localizedDescription) }
                    default: break
                    }
                }
                self.ecouteur = l
                l.start(queue: self.file)
            } catch {
                self.ecouteur = nil
                call.reject("le serveur n'a pas pu s'ouvrir : " + error.localizedDescription)
            }
        }
    }

    private func accueillir(_ c: NWConnection) {
        if ouvertes.count >= PloxiReseau.A_LA_FOIS { c.cancel(); return }
        let d = DemandeHTTP(c)
        let cle = ObjectIdentifier(d)
        ouvertes[cle] = d
        c.stateUpdateHandler = { [weak self] etat in
            switch etat {
            case .failed, .cancelled: self?.ouvertes[cle] = nil
            default: break
            }
        }
        c.start(queue: file)
        file.asyncAfter(deadline: .now() + 45) { [weak d] in if let d = d, !d.finie { d.finie = true; d.c.cancel() } }   // ni une demande qui traîne, ni une réponse qui n'arrive pas
        lireSuite(d)
    }

    private func lireSuite(_ d: DemandeHTTP) {
        d.c.receive(minimumIncompleteLength: 1, maximumLength: 65536) { [weak self] donnees, _, fin, erreur in
            guard let self = self, !d.finie else { return }
            if let x = donnees { d.recu.append(x) }
            if self.avancer(d) { return }
            if fin || erreur != nil { d.finie = true; d.c.cancel(); return }
            self.lireSuite(d)
        }
    }

    /** vrai : la demande est complète (ou refusée), plus rien à lire */
    private func avancer(_ d: DemandeHTTP) -> Bool {
        if d.tete == nil {
            guard let r = d.recu.range(of: Data([13, 10, 13, 10])) else {
                if d.recu.count > PloxiReseau.ENTETES_MAX { d.finie = true; d.c.cancel(); return true }
                return false
            }
            guard let texte = String(data: d.recu.subdata(in: d.recu.startIndex..<r.lowerBound), encoding: .isoLatin1) else { refuser(d, 400); return true }
            let lignes = texte.components(separatedBy: "\r\n")
            let p = lignes[0].components(separatedBy: " ")
            guard p.count >= 3, p[2].hasPrefix("HTTP/1.") else { refuser(d, 400); return true }
            var h: [String: String] = [:]
            for l in lignes.dropFirst() {
                guard let k = l.firstIndex(of: ":") else { continue }
                h[l[..<k].trimmingCharacters(in: .whitespaces).lowercased()] = l[l.index(after: k)...].trimmingCharacters(in: .whitespaces)
            }
            if h["transfer-encoding"] != nil { refuser(d, 411); return true }
            var n = 0
            if let s = h["content-length"] { guard let v = Int(s), v >= 0 else { refuser(d, 400); return true }; n = v }
            if n > PloxiReseau.CORPS_MAX { refuser(d, 413); return true }
            if h["expect"]?.lowercased() == "100-continue" { d.c.send(content: Data("HTTP/1.1 100 Continue\r\n\r\n".utf8), completion: .contentProcessed({ _ in })) }
            d.tete = (p[0], p[1], h, r.upperBound - d.recu.startIndex, n)
        }
        guard let t = d.tete, d.recu.count >= t.debut + t.longueur else { return false }
        let a = d.recu.startIndex + t.debut
        let corps = String(decoding: d.recu.subdata(in: a..<(a + t.longueur)), as: UTF8.self)
        d.recu = Data()
        numero += 1
        let id = String(numero)
        attente[id] = d
        var de = ""
        if case let .hostPort(hote, _) = d.c.endpoint { de = "\(hote)"; if let i = de.firstIndex(of: "%") { de = String(de[..<i]) } }
        // (2.0.12, RS-B) l'adresse à MOI où cette connexion est arrivée : c'est à elle seule que je prouve qui je suis (chemins.js, bienIci)
        var ici = ""
        if let local = d.c.currentPath?.localEndpoint, case let .hostPort(h, p) = local { let s = "\(h)"; ici = s.contains(":") ? "[" + s + "]:\(p.rawValue)" : s + ":\(p.rawValue)" }
        notifyListeners("requete", data: ["id": id, "methode": t.methode, "chemin": t.chemin, "entetes": t.entetes, "corps": corps, "de": de, "ici": ici])
        file.asyncAfter(deadline: .now() + 30) { [weak self] in if let x = self?.attente.removeValue(forKey: id) { self?.refuser(x, 504) } }
        return true
    }

    private func refuser(_ d: DemandeHTTP, _ statut: Int) { envoyer(d, statut, [:], Data()) }

    private func envoyer(_ d: DemandeHTTP, _ statut: Int, _ entetes: [String: String], _ corps: Data) {
        if d.finie { return }
        d.finie = true
        var s = "HTTP/1.1 \(statut) " + (statut < 400 ? "OK" : "Non") + "\r\n"
        for (k, v) in entetes where k.range(of: "^[A-Za-z0-9-]+$", options: .regularExpression) != nil && !v.contains("\r") && !v.contains("\n") && !v.contains("\r\n") { s += k + ": " + v + "\r\n" }
        s += "Content-Length: \(corps.count)\r\nConnection: close\r\n\r\n"
        var tout = Data(s.utf8)
        tout.append(corps)
        d.c.send(content: tout, contentContext: .finalMessage, isComplete: true, completion: .contentProcessed({ _ in d.c.cancel() }))
    }

    @objc func repondre(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? "", statut = call.getInt("statut") ?? 200
        var h: [String: String] = [:]
        for (k, v) in call.getObject("entetes") ?? [:] { if let t = v as? String { h[k] = t } }
        let b64 = call.getString("corps64"), texte = call.getString("corps") ?? ""
        file.async { [weak self] in
            if let d = self?.attente.removeValue(forKey: id) {
                if let b = b64 { if let o = Data(base64Encoded: b) { self?.envoyer(d, statut, h, o) } else { self?.refuser(d, 500) } } else { self?.envoyer(d, statut, h, Data(texte.utf8)) }
            }
            call.resolve()
        }
    }

    private func fermer() {
        ecouteur?.cancel()
        ecouteur = nil
        portReel = 0
        for d in attente.values { refuser(d, 503) }
        attente = [:]
    }
    @objc func cesser(_ call: CAPPluginCall) { file.async { [weak self] in self?.fermer(); call.resolve() } }
    @objc func etat(_ call: CAPPluginCall) { file.async { [weak self] in call.resolve(self?.lire() ?? [:]) } }
    private func lire() -> [String: Any] { return ["actif": ecouteur != nil && portReel > 0, "port": portReel, "adresses": PloxiReseau.adresses()] }

    /** où ce téléphone se joint : le Wi-Fi, le partage de connexion, le xion (10.77.… ou fd77:…), une IPv6 */
    static func adresses() -> [[String: String]] {
        var l: [[String: String]] = []
        var tete: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&tete) == 0 else { return l }
        defer { freeifaddrs(tete) }
        var i = tete
        while let x = i {
            defer { i = x.pointee.ifa_next }
            guard let a = x.pointee.ifa_addr else { continue }
            let f = Int32(x.pointee.ifa_flags), famille = a.pointee.sa_family
            guard (f & IFF_UP) != 0, (f & IFF_LOOPBACK) == 0, famille == UInt8(AF_INET) || famille == UInt8(AF_INET6) else { continue }
            var b = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            guard getnameinfo(a, socklen_t(a.pointee.sa_len), &b, socklen_t(b.count), nil, 0, NI_NUMERICHOST) == 0 else { continue }
            var ip = String(cString: b)
            if let z = ip.firstIndex(of: "%") { ip = String(ip[..<z]) }
            let bas = ip.lowercased()
            if bas.hasPrefix("fe80") || bas.hasPrefix("169.254.") { continue }
            let n = String(cString: x.pointee.ifa_name), v4 = famille == UInt8(AF_INET)
            var sorte = v4 ? "reseau" : "ipv6"
            if bas.hasPrefix("10.77.") || bas.hasPrefix("fd77:") { sorte = "xion" }
            else if n.hasPrefix("en") { sorte = v4 ? "wifi" : "ipv6" }
            else if n.hasPrefix("bridge") { sorte = "partage" }
            else if n.hasPrefix("pdp_ip") { sorte = "mobile" }
            else if n.hasPrefix("utun") || n.hasPrefix("ipsec") { sorte = "vpn" }
            l.append(["ip": ip, "interface": n, "sorte": sorte])
        }
        return l
    }

    // ---- qui s'annonce ----
    @objc func chercher(_ call: CAPPluginCall) {
        let type = call.getString("type") ?? "_xion._tcp"
        let duree = max(0.5, min(10.0, (call.getDouble("duree") ?? 3000) / 1000))
        guard type.hasPrefix("_"), type.hasSuffix("._tcp") else { call.reject("chercher : un type de service"); return }
        let f = DispatchQueue(label: "ploxi0n.reseau.qui")
        let boite = BoiteReseau()   // services : nom → { nom, hote, port } ; lignes : les noms déjà demandés
        let n = NWBrowser(for: .bonjour(type: type, domain: nil), using: NWParameters())
        n.browseResultsChangedHandler = { resultats, _ in
            for r in resultats {
                guard case let .service(nom, t, domaine, _) = r.endpoint, !boite.fini, !boite.lignes.contains(nom) else { continue }
                boite.lignes.append(nom)
                let p = NWParameters.tcp
                if let ip = p.defaultProtocolStack.internetProtocol as? NWProtocolIP.Options { ip.version = .v4 }
                let c = NWConnection(to: .service(name: nom, type: t, domain: domaine, interface: nil), using: p)
                c.stateUpdateHandler = { etat in
                    switch etat {
                    case .ready:
                        if case let .hostPort(hote, port)? = c.currentPath?.remoteEndpoint {
                            var h = "\(hote)"
                            if let i = h.firstIndex(of: "%") { h = String(h[..<i]) }
                            boite.services[nom] = ["nom": nom, "hote": h, "port": Int(port.rawValue)]
                        }
                        c.cancel()
                    case .failed, .waiting: c.cancel()
                    default: break
                    }
                }
                c.start(queue: f)
            }
        }
        n.start(queue: f)
        f.asyncAfter(deadline: .now() + duree) { boite.fini = true; n.cancel(); call.resolve(["services": Array(boite.services.values)]) }
    }

    // ---- l'écoute en UDP ----
    @objc func suivre(_ call: CAPPluginCall) {
        guard let hote = call.getString("hote"), !hote.isEmpty, let port = Network.NWEndpoint.Port(rawValue: UInt16(clamping: call.getInt("port") ?? 8733)) else { call.reject("suivre : l'adresse du bion"); return }
        let message = Data((call.getString("message") ?? "suivre").utf8)
        file.async { [weak self] in
            guard let self = self else { return }
            self.lacherUdp()
            let c = NWConnection(host: Network.NWEndpoint.Host(hote), port: port, using: .udp)
            self.bion = c
            c.start(queue: self.file)
            self.ecouter(c)
            let compte = BoiteReseau()
            let t = DispatchSource.makeTimerSource(queue: self.file)
            t.schedule(deadline: .now(), repeating: .milliseconds(50))
            t.setEventHandler { [weak self] in
                guard let self = self, self.bion === c else { return }
                if compte.statut % 40 == 0 { c.send(content: message, completion: .contentProcessed({ _ in })) }   // toutes les 2 s : il a pu redémarrer
                compte.statut += 1
                if !self.recus.isEmpty { let l = self.recus; self.recus = []; self.notifyListeners("mesures", data: ["paquets": l]) }
            }
            self.battement = t
            t.resume()
            call.resolve()
        }
    }
    private func ecouter(_ c: NWConnection) {
        c.receiveMessage { [weak self] donnees, _, _, erreur in
            guard let self = self, self.bion === c else { return }
            if let x = donnees, x.count <= 2048 { self.recus.append(String(decoding: x, as: UTF8.self)); if self.recus.count > 20 { self.recus.removeFirst(self.recus.count - 20) } }
            if erreur == nil { self.ecouter(c) } else { self.file.asyncAfter(deadline: .now() + 0.5) { [weak self] in if self?.bion === c { self?.ecouter(c) } } }
        }
    }
    private func lacherUdp() { battement?.cancel(); battement = nil; bion?.cancel(); bion = nil; recus = [] }
    @objc func lacher(_ call: CAPPluginCall) { file.async { [weak self] in self?.lacherUdp(); call.resolve() } }
}

class PloxionVC: CAPBridgeViewController {
    #if PLOXI0N_PLUGIONS
    // ⟳ (2.1.0) une version reçue de ton boxion qui ne démarre pas s'en va avant que la page se charge (Plugions.swift, PloxiMaj)
    override func instanceDescriptor() -> InstanceDescriptor { PloxiMaj.garde(); return super.instanceDescriptor() }
    #endif
    override func capacitorDidLoad() {
        #if PLOXI0N_PLUGIONS
        for p in ploxiPlugions() { bridge?.registerPluginInstance(p) }   // ◈ (2.1.0) Plugions.swift
        #endif
        bridge?.registerPluginInstance(PloxiVocal())
        bridge?.registerPluginInstance(PloxiApple())
        bridge?.registerPluginInstance(PloxiLecteur())
        bridge?.registerPluginInstance(PloxiProche())
        #if PLOXI0N_BLE
        bridge?.registerPluginInstance(PloxiBLE())   // (0.99.23) le maillage en Bluetooth basse consommation
        #endif
        bridge?.registerPluginInstance(PloxiVeille())
        bridge?.registerPluginInstance(PloxiOndes())
        bridge?.registerPluginInstance(PloxiContacts())   // ◍ (0.99.73) les Contacts de l'iPhone, en lecture seule
        bridge?.registerPluginInstance(PloxiGalerie())   // ▦ (0.99.74) toute la galerie, en lecture
        bridge?.registerPluginInstance(PloxiPartage())   // ⇪ (0.99.83) ce que « partager avec ploxi0n » a reçu (l'extension PloxionPartage)
        bridge?.registerPluginInstance(PloxiNavigateur())   // ◎ (0.99.93) le navigateur intégré (les boucliers de Brave iOS)
        bridge?.registerPluginInstance(PloxiReveil())   // ☀ (0.99.96) le réveil (AlarmKit, iOS 26)
        bridge?.registerPluginInstance(PloxiTunnel())   // ⌁ (0.99.105) le VPN du xion (l'extension PloxionTunnel)
        bridge?.registerPluginInstance(PloxiOeil())   // ◎ (2.0.8) les yeux du scanner
        bridge?.registerPluginInstance(PloxiReseau())   // ⬡ (2.0.5) servir ce téléphone, et écouter un bion
        #if PLOXI0N_CARPLAY
        bridge?.registerPluginInstance(PloxiCarPlay())   // (0.99.31) CarPlay
        #endif
        #if !PLOXI0N_SANS_AR
        bridge?.registerPluginInstance(PloxiAR())
        bridge?.registerPluginInstance(PloxiRegard())   // 👁 (0.99.46) notre suivi tête / regard
        #endif
    }
    private var plein: Bool { UserDefaults.standard.string(forKey: "CapacitorStorage.ploxi0n.plein-ecran") == "1" }
    // l'indicateur d'accueil : le plugin SystemBars de Capacitor 8 le gère déjà (CAPBridgeViewController.prefersHomeIndicatorAutoHidden n'est
    // pas ouvert à la redéfinition) — la page appelle SystemBars.hide({ bar: NavigationBar })
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { plein ? [.bottom, .top] : [] }
    override func viewDidLoad() {
        super.viewDidLoad()
        NotificationCenter.default.addObserver(forName: UserDefaults.didChangeNotification, object: nil, queue: .main) { [weak self] _ in
            self?.setNeedsUpdateOfScreenEdgesDeferringSystemGestures()
        }
        // LA CAPTURE D'ÉCRAN (RS-7 14.10 : « faire la manœuvre des screenshots et avoir l'impression de faire un screenshot sur l'app, mais ça fait
        // comme une image : on peut dézoomer notre xer et voir les autres xers à côté ») : iOS prévient après chaque capture ; la page reçoit
        // l'événement « ploxi0n-capture » sur window et en fait la photo du xer (src/app/vue-xers.js)
        NotificationCenter.default.addObserver(forName: UIApplication.userDidTakeScreenshotNotification, object: nil, queue: .main) { [weak self] _ in
            self?.bridge?.triggerWindowJSEvent(eventName: "ploxi0n-capture")
        }
    }
}
