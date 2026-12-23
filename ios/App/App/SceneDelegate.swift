import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        #if PLOXI0N_CARPLAY
        // 🚗 (0.99.103) la page démarre, peut-être après une voiture qui avait lancé l'app seule (« voiture ») : la boîte noire guette de nouveau
        UserDefaults.standard.set("en-cours", forKey: "CapacitorStorage.ploxi0n.lancement")
        #endif

        window = UIWindow(windowScene: windowScene)
        // (12.10, RS-7 : « "PloxiApple" plugin is not implemented on ios ») le contrôleur DE L'APP, PloxionVC (AppDelegate.swift) : c'est lui
        // qui enregistre les plugins locaux (PloxiApple : gyroscope, météo, Shazam, musique, maison, Wi-Fi, Game Center ; PloxiVocal : les
        // vocaux) et garde les bords en plein écran. Un CAPBridgeViewController nu ici les rendait tous absents depuis le début (le storyboard
        // Main → PloxionVC n'est pas lu quand la scène crée sa fenêtre elle-même).
        window?.rootViewController = PloxionVC()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
        #if PLOXI0N_PLUGIONS
        for a in connectionOptions.userActivities { rouvrir(a) }
        #endif
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    #if PLOXI0N_PLUGIONS
    // ⌕ (2.1.0) un résultat de la recherche de l'iPhone (PloxiSpotlight) ouvre son ploxion, comme un lien ploxi0n://px/<id>
    private func rouvrir(_ a: NSUserActivity) {
        guard let u = PloxiSpotlight.lien(a) else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: u, options: [:]) }
    }
    #endif

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        #if PLOXI0N_PLUGIONS
        rouvrir(userActivity)
        #endif
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
