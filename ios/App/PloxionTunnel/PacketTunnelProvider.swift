// ⌁ LE TUNNEL DU XION (0.99.105, la mission de RS-1 du 08.12 ; RS-7 : « la dernière application que j'ai installée, ça sera pour toujours ploxi0n »).
// L'extension Network Extension (packet tunnel) de ploxi0n : WireGuard en Rust (boringtun, wg/src/lib.rs, par ploxiwg.h), en UDP vers le hub du
// xion (lu par l'app dans la liste des appareils du compte : vpn_hub_point, vpn_hub_cle). La configuration vient de l'app (PloxiTunnel :
// hub, hubCle, adresse, mode) ; la clé privée, du trousseau de l'app (son groupe de trousseau, que l'extension a le droit de lire :
// PloxionTunnel.entitlements, keychain-access-groups), jamais de la configuration.
//   mode « xion » : seulement 10.77.0.0/16 dans le tunnel ; mode « tout » : internet par le boxion, SAUF l'IP du hub et les réseaux locaux
//   (sinon le tunnel passe dans le tunnel et l'iPhone n'a plus de réseau, ce qui est arrivé au W11 le 08.12) ; et si le hub ne répond plus
//   (aucune poignée de main depuis 3 min), le tunnel revient de lui-même au xion seul.
// Ajoutée au projet par fastlane (ajouter_tunnel), seulement dans un build « [tunnel] ».
import NetworkExtension
import Network
import Foundation
import Security

final class PacketTunnelProvider: NEPacketTunnelProvider {
    private var tunnel: OpaquePointer?
    private var udp: NWConnection?
    private var minuteur: DispatchSourceTimer?
    private let file = DispatchQueue(label: "ch.j0bot.ploxi0n.tunnel")
    private var tampon = [UInt8](repeating: 0, count: 65_600)
    private var recu: UInt64 = 0
    private var envoye: UInt64 = 0
    private var tout = false
    private var replie = false
    private var ipHub = ""
    private var adresse = ""
    private var tics = 0

    override func startTunnel(options: [String: NSObject]?, completionHandler: @escaping (Error?) -> Void) {
        guard let proto = protocolConfiguration as? NETunnelProviderProtocol, let c = proto.providerConfiguration,
              let point = c["hub"] as? String, let hubCle = c["hubCle"] as? String, let adr = c["adresse"] as? String,
              let pair = Data(base64Encoded: hubCle), pair.count == 32 else {
            completionHandler(PacketTunnelProvider.erreur("la configuration du xion est incomplète : rouvre ploxi0n"))
            return
        }
        guard let secret = PacketTunnelProvider.cle(), secret.count == 32 else {
            completionHandler(PacketTunnelProvider.erreur("la clé du xion est absente : rouvre ploxi0n"))
            return
        }
        tout = (c["mode"] as? String) == "tout"
        adresse = adr
        let index = UInt32.random(in: 1...(UInt32.max >> 8))
        tunnel = secret.withUnsafeBytes { (s: UnsafeRawBufferPointer) -> OpaquePointer? in
            pair.withUnsafeBytes { (p: UnsafeRawBufferPointer) -> OpaquePointer? in
                pxwg_nouveau(s.bindMemory(to: UInt8.self).baseAddress, p.bindMemory(to: UInt8.self).baseAddress, 25, index)
            }
        }
        guard tunnel != nil else {
            completionHandler(PacketTunnelProvider.erreur("le tunnel WireGuard n'a pas démarré"))
            return
        }
        let (hote, port) = PacketTunnelProvider.decouper(point)
        let conn = NWConnection(host: Network.NWEndpoint.Host(hote), port: Network.NWEndpoint.Port(rawValue: port) ?? 4500, using: .udp)
        udp = conn
        var repondu = false
        conn.stateUpdateHandler = { [weak self] etat in
            guard let self = self else { return }
            switch etat {
            case .ready:
                if repondu { return }
                repondu = true
                self.ipHub = PacketTunnelProvider.ipDe(conn.currentPath?.remoteEndpoint) ?? hote
                self.setTunnelNetworkSettings(PacketTunnelProvider.reglages(ipHub: self.ipHub, adresse: self.adresse, tout: self.tout)) { e in
                    if let e = e { completionHandler(e); return }
                    self.recevoir()
                    self.lirePaquets()
                    self.demarrerMinuteur()
                    completionHandler(nil)
                }
            case .failed(let e):
                if !repondu { repondu = true; completionHandler(e) } else { self.cancelTunnelWithError(e) }
            default:
                break
            }
        }
        conn.start(queue: file)
    }

    override func stopTunnel(with reason: NEProviderStopReason, completionHandler: @escaping () -> Void) {
        file.async {
            self.minuteur?.cancel()
            self.minuteur = nil
            self.udp?.cancel()
            self.udp = nil
            if let t = self.tunnel { pxwg_liberer(t) }
            self.tunnel = nil
            completionHandler()
        }
    }

    /// l'app demande l'état (le koin ⌁ xion) : le trafic, la dernière poignée de main, le mode réel
    override func handleAppMessage(_ messageData: Data, completionHandler: ((Data?) -> Void)?) {
        file.async {
            var poignee: Int64 = -1
            if let t = self.tunnel { poignee = pxwg_depuis_poignee(t) }
            let o: [String: Any] = ["recu": NSNumber(value: self.recu), "envoye": NSNumber(value: self.envoye), "poignee": NSNumber(value: poignee),
                                    "mode": self.tout && !self.replie ? "tout" : "xion", "replie": self.replie, "hub": self.ipHub, "adresse": self.adresse]
            completionHandler?(try? JSONSerialization.data(withJSONObject: o))
        }
    }

    // ---- les paquets du téléphone → chiffrés → le hub ----
    private func lirePaquets() {
        packetFlow.readPackets { [weak self] paquets, _ in
            guard let self = self else { return }
            self.file.async {
                for p in paquets { self.chiffrer(p) }
                self.lirePaquets()
            }
        }
    }
    private func chiffrer(_ p: Data) {
        guard let t = tunnel else { return }
        var op: Int32 = 0
        let n: Int = p.withUnsafeBytes { (src: UnsafeRawBufferPointer) -> Int in
            tampon.withUnsafeMutableBufferPointer { (dst: inout UnsafeMutableBufferPointer<UInt8>) -> Int in
                pxwg_ecrire(t, src.bindMemory(to: UInt8.self).baseAddress, p.count, dst.baseAddress, dst.count, &op)
            }
        }
        if op == PXWG_OP_RESEAU && n > 0 { envoyer(Data(tampon[0..<n])) }
    }
    private func envoyer(_ d: Data) {
        envoye &+= UInt64(d.count)
        udp?.send(content: d, completion: .contentProcessed { _ in })
    }

    // ---- le hub → déchiffré → le téléphone ----
    private func recevoir() {
        udp?.receiveMessage { [weak self] data, _, _, erreur in
            guard let self = self else { return }
            if let d = data, !d.isEmpty { self.dechiffrer(d) }
            if erreur == nil { self.recevoir() }
        }
    }
    private func dechiffrer(_ d: Data) {
        guard let t = tunnel else { return }
        recu &+= UInt64(d.count)
        var op: Int32 = 0
        var n: Int = d.withUnsafeBytes { (src: UnsafeRawBufferPointer) -> Int in
            tampon.withUnsafeMutableBufferPointer { (dst: inout UnsafeMutableBufferPointer<UInt8>) -> Int in
                pxwg_lire(t, src.bindMemory(to: UInt8.self).baseAddress, d.count, dst.baseAddress, dst.count, &op)
            }
        }
        // une réponse pour le hub (la poignée de main) : l'envoyer, puis vider la file des paquets qui attendaient
        while op == PXWG_OP_RESEAU && n > 0 {
            envoyer(Data(tampon[0..<n]))
            n = tampon.withUnsafeMutableBufferPointer { (dst: inout UnsafeMutableBufferPointer<UInt8>) -> Int in
                pxwg_lire(t, nil, 0, dst.baseAddress, dst.count, &op)
            }
        }
        if (op == PXWG_OP_TUNNEL4 || op == PXWG_OP_TUNNEL6) && n > 0 {
            let famille: Int32 = op == PXWG_OP_TUNNEL4 ? AF_INET : AF_INET6
            packetFlow.writePackets([Data(tampon[0..<n])], withProtocols: [NSNumber(value: famille)])
        }
    }

    // ---- les minuteries de WireGuard (250 ms), et le repli au xion seul si le hub ne répond plus ----
    private func demarrerMinuteur() {
        let m = DispatchSource.makeTimerSource(queue: file)
        m.schedule(deadline: .now() + .milliseconds(250), repeating: .milliseconds(250))
        m.setEventHandler { [weak self] in
            guard let self = self, let t = self.tunnel else { return }
            var op: Int32 = 0
            let n: Int = self.tampon.withUnsafeMutableBufferPointer { (dst: inout UnsafeMutableBufferPointer<UInt8>) -> Int in
                pxwg_tic(t, dst.baseAddress, dst.count, &op)
            }
            if op == PXWG_OP_RESEAU && n > 0 { self.envoyer(Data(self.tampon[0..<n])) }
            self.tics += 1
            if self.tout && !self.replie && self.tics % 40 == 0 {   // toutes les 10 s
                let p = pxwg_depuis_poignee(t)
                if (p < 0 && self.tics >= 120) || p > 180 { self.replier() }   // 30 s sans aucune poignée de main, ou plus rien depuis 3 min
            }
        }
        m.resume()
        minuteur = m
    }
    private func replier() {
        replie = true
        setTunnelNetworkSettings(PacketTunnelProvider.reglages(ipHub: ipHub, adresse: adresse, tout: false)) { _ in }
    }

    // ---- les réglages du réseau ----
    static func reglages(ipHub: String, adresse: String, tout: Bool) -> NEPacketTunnelNetworkSettings {
        let r = NEPacketTunnelNetworkSettings(tunnelRemoteAddress: ipHub)
        let v4 = NEIPv4Settings(addresses: [adresse], subnetMasks: ["255.255.0.0"])
        let xion = NEIPv4Route(destinationAddress: "10.77.0.0", subnetMask: "255.255.0.0")
        if tout {
            v4.includedRoutes = [NEIPv4Route.default(), xion]
            var exclus = [NEIPv4Route(destinationAddress: "10.0.0.0", subnetMask: "255.0.0.0"), NEIPv4Route(destinationAddress: "172.16.0.0", subnetMask: "255.240.0.0"),
                          NEIPv4Route(destinationAddress: "192.168.0.0", subnetMask: "255.255.0.0"), NEIPv4Route(destinationAddress: "169.254.0.0", subnetMask: "255.255.0.0")]
            if ipHub.contains(".") { exclus.append(NEIPv4Route(destinationAddress: ipHub, subnetMask: "255.255.255.255")) }
            v4.excludedRoutes = exclus
            r.dnsSettings = NEDNSSettings(servers: ["1.1.1.1", "9.9.9.9"])
        } else {
            v4.includedRoutes = [xion]
        }
        r.ipv4Settings = v4
        r.mtu = NSNumber(value: 1280)
        return r
    }
    static func decouper(_ point: String) -> (String, UInt16) {
        guard let i = point.lastIndex(of: ":"), let port = UInt16(point[point.index(after: i)...]) else { return (point, 4500) }
        return (String(point[..<i]), port)
    }
    // Network.NWEndpoint : NetworkExtension a aussi un NWEndpoint (l'ancienne classe) ; le build 0.99.106 l'a trouvé ambigu
    static func ipDe(_ e: Network.NWEndpoint?) -> String? {
        guard let e = e, case let .hostPort(host, _) = e else { return nil }
        var s: String
        switch host {
        case .ipv4(let a): s = "\(a)"
        case .ipv6(let a): s = "\(a)"
        default: return nil
        }
        if let i = s.firstIndex(of: "%") { s = String(s[..<i]) }
        return s
    }
    /// la clé privée du xion, posée par PloxiTunnel.cle() dans le trousseau de l'app : sans groupe précisé, la recherche couvre tous ceux de
    /// l'extension, dont celui de l'app ($(AppIdentifierPrefix)ch.j0bot.ploxi0n, PloxionTunnel.entitlements)
    static func cle() -> Data? {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "ch.j0bot.ploxi0n.xion", kSecAttrAccount as String: "vpn",
                                kSecReturnData as String: true, kSecMatchLimit as String: kSecMatchLimitOne]
        var r: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess else { return nil }
        return r as? Data
    }
    static func erreur(_ m: String) -> NSError { NSError(domain: "ploxi0n.xion", code: 1, userInfo: [NSLocalizedDescriptionKey: m]) }
}
