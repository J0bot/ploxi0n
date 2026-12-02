// ⚿ LE COFFRE DANS LE REMPLISSAGE AUTOMATIQUE D'iOS (02.12.2026, RS-7 : « fais en sorte que le coffre soit un vrai password manager que je peux
// ajouter », puis « déjà maintenant je veux le déverrouiller avec Face ID, et les passkeys aussi », « que ça parte dans le même build »).
// Réglages › Général › Remplissage automatique et mots de passe › ploxi0n : le coffre propose tes identifiants ET tes passkeys partout (Safari, les
// apps), et garde les passkeys que les sites te font créer.
//
// Zéro connaissance, comme au labo : le ploxion coffre (labo.j0bot.ch, monté dans ploxi0n) dépose son blob CHIFFRÉ dans les Préférences
// « ploxi0n.coffre » (jOSCoffre.partager) ; l'AppDelegate le copie dans l'App Group ; ici on le lit et on l'ouvre : la première fois avec ta phrase
// (PBKDF2-HMAC-SHA256 → AES-GCM-256, comme le navigateur), ensuite avec Face ID (la clé dort dans le trousseau de l'iPhone, verrouillée par ton visage).
//   blob = { v: 1, kdf: "pbkdf2", it, salt (b64), iv (b64, 12 octets), ct (b64 : chiffré + étiquette de 16 octets, comme WebCrypto) }
//   clair = { entries: [{ id, type: "login" | "passkey" | …, name, data }], folders }
//     login   : data { username, password, uris ("une par ligne") }
//     passkey : data { rpId, userName, userHandle (base64url), credentialId (base64url), privateKey (base64 : la clé P-256 brute), alg: -7 }
// Une passkey créée ici part chiffrée (la même clé, AES-GCM) dans l'App Group « ploxi0n.coffre.ajouts » ({ sel, items: [{ id, iv, ct }] }) ; l'app
// la rend au ploxion coffre, qui la fusionne dans le coffre et le réenregistre ; d'ici là, l'extension la lit déjà dans les ajouts.
// Après l'ouverture, les identifiants et les passkeys (le site, l'utilisateur ; jamais un secret) sont donnés à iOS pour ses suggestions.

import AuthenticationServices
import CommonCrypto
import CryptoKit
import LocalAuthentication
import UIKit

private let GROUPE = "group.ch.j0bot.ploxi0n"
private let CLE_COFFRE = "ploxi0n.coffre"
private let CLE_AJOUTS = "ploxi0n.coffre.ajouts"

struct EntreeCoffre {
    let id: String
    let nom: String
    let utilisateur: String
    let motDePasse: String
    let hotes: [String]
}

struct EntreePasskey {
    let id: String
    let rp: String
    let utilisateur: String
    let userHandle: Data
    let credentialID: Data
    let cle: P256.Signing.PrivateKey
}

struct ContenuCoffre {
    var logins: [EntreeCoffre] = []
    var passkeys: [EntreePasskey] = []
}

enum CoffreErreur: Error {
    case vide, illisible, phrase
}

enum B64U {
    static func encode(_ d: Data) -> String {
        return d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
    static func decode(_ s: String) -> Data? {
        var t = s.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while t.count % 4 != 0 { t += "=" }
        return Data(base64Encoded: t)
    }
}

enum Coffre {
    /// le blob chiffré déposé par l'app (ou une erreur : le coffre n'a jamais été ouvert dans ploxi0n)
    static func blob() throws -> [String: Any] {
        guard let s = UserDefaults(suiteName: GROUPE)?.string(forKey: CLE_COFFRE), !s.isEmpty,
              let d = s.data(using: .utf8),
              let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] else { throw CoffreErreur.vide }
        if let b = o["blob"] as? [String: Any] { return b }
        return o
    }

    /// le sel du coffre déposé (il change seulement quand le coffre est recréé) : la clé gardée pour Face ID et les ajouts lui sont attachés
    static func sel() -> String? {
        return (try? blob())?["salt"] as? String
    }

    static func cle(phrase: String, sel: Data, iterations: Int) -> SymmetricKey? {
        let mdp = Array(phrase.utf8)
        var cle = [UInt8](repeating: 0, count: 32)
        let selOctets = [UInt8](sel)
        let res = mdp.withUnsafeBufferPointer { m in
            CCKeyDerivationPBKDF(CCPBKDFAlgorithm(kCCPBKDF2),
                                 UnsafeRawPointer(m.baseAddress!).assumingMemoryBound(to: CChar.self), mdp.count,
                                 selOctets, selOctets.count,
                                 CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256), UInt32(iterations),
                                 &cle, cle.count)
        }
        return res == Int32(kCCSuccess) ? SymmetricKey(data: Data(cle)) : nil
    }

    static func cle(phrase: String) throws -> SymmetricKey {
        let b = try blob()
        guard let selB64 = b["salt"] as? String, let sel = Data(base64Encoded: selB64) else { throw CoffreErreur.illisible }
        let it = (b["it"] as? Int) ?? 600_000
        guard let k = cle(phrase: phrase, sel: sel, iterations: it) else { throw CoffreErreur.illisible }
        return k
    }

    /// AES-GCM comme WebCrypto : ct = chiffré + étiquette (16 octets), iv de 12 octets
    static func dechiffrer(iv: Data, ct: Data, cle k: SymmetricKey) throws -> Data {
        guard ct.count > 16 else { throw CoffreErreur.illisible }
        let boite = try AES.GCM.SealedBox(nonce: AES.GCM.Nonce(data: iv), ciphertext: ct.prefix(ct.count - 16), tag: ct.suffix(16))
        return try AES.GCM.open(boite, using: k)
    }

    static func chiffrer(_ clair: Data, cle k: SymmetricKey) throws -> (iv: Data, ct: Data) {
        let boite = try AES.GCM.seal(clair, using: k)
        let iv = boite.nonce.withUnsafeBytes { Data($0) }
        return (iv, boite.ciphertext + boite.tag)
    }

    static func ouvrir(cle k: SymmetricKey) throws -> ContenuCoffre {
        let b = try blob()
        guard let ivB64 = b["iv"] as? String, let iv = Data(base64Encoded: ivB64),
              let ctB64 = b["ct"] as? String, let ct = Data(base64Encoded: ctB64) else { throw CoffreErreur.illisible }
        let clair: Data
        do {
            clair = try dechiffrer(iv: iv, ct: ct, cle: k)
        } catch {
            throw CoffreErreur.phrase
        }
        guard let o = (try? JSONSerialization.jsonObject(with: clair)) as? [String: Any],
              let entrees = o["entries"] as? [[String: Any]] else { throw CoffreErreur.illisible }
        var c = ContenuCoffre()
        var ids = Set<String>()
        for e in entrees {
            if let id = e["id"] as? String { ids.insert(id) }
            if let l = login(e) { c.logins.append(l) }
            if let p = passkey(e) { c.passkeys.append(p) }
        }
        // les passkeys créées ici que le ploxion n'a pas encore fusionnées ; celles qu'il a déjà fusionnées quittent la file
        if var a = ajouts(), (a["sel"] as? String) == (b["salt"] as? String), let items = a["items"] as? [[String: Any]] {
            var restants: [[String: Any]] = []
            for it in items {
                guard let id = it["id"] as? String else { continue }
                if ids.contains(id) { continue }
                restants.append(it)
                guard let ivB = it["iv"] as? String, let ivD = Data(base64Encoded: ivB), let ctB = it["ct"] as? String, let ctD = Data(base64Encoded: ctB),
                      let d = try? dechiffrer(iv: ivD, ct: ctD, cle: k),
                      let e = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any], let p = passkey(e) else { continue }
                c.passkeys.append(p)
            }
            if restants.count != items.count {
                a["items"] = restants
                ecrireAjouts(a)
            }
        }
        return c
    }

    static func login(_ e: [String: Any]) -> EntreeCoffre? {
        guard (e["type"] as? String) == "login", let d = e["data"] as? [String: Any],
              let mdp = d["password"] as? String, !mdp.isEmpty else { return nil }
        let uris = ((d["uris"] as? String) ?? "").split(whereSeparator: { $0 == "\n" || $0 == "," || $0 == " " }).map(String.init)
        return EntreeCoffre(id: (e["id"] as? String) ?? UUID().uuidString, nom: (e["name"] as? String) ?? "",
                            utilisateur: (d["username"] as? String) ?? "", motDePasse: mdp, hotes: uris.compactMap(hote))
    }

    static func passkey(_ e: [String: Any]) -> EntreePasskey? {
        guard (e["type"] as? String) == "passkey", let d = e["data"] as? [String: Any],
              let rp = d["rpId"] as? String, !rp.isEmpty,
              let cid = (d["credentialId"] as? String).flatMap(B64U.decode),
              let brut = (d["privateKey"] as? String).flatMap({ Data(base64Encoded: $0) }),
              let cle = try? P256.Signing.PrivateKey(rawRepresentation: brut) else { return nil }
        let uh = (d["userHandle"] as? String).flatMap(B64U.decode) ?? Data()
        return EntreePasskey(id: (e["id"] as? String) ?? UUID().uuidString, rp: rp, utilisateur: (d["userName"] as? String) ?? "",
                             userHandle: uh, credentialID: cid, cle: cle)
    }

    static func ajouts() -> [String: Any]? {
        guard let s = UserDefaults(suiteName: GROUPE)?.string(forKey: CLE_AJOUTS), let d = s.data(using: .utf8) else { return nil }
        return (try? JSONSerialization.jsonObject(with: d)) as? [String: Any]
    }

    static func ecrireAjouts(_ a: [String: Any]) {
        guard let d = try? JSONSerialization.data(withJSONObject: a), let s = String(data: d, encoding: .utf8) else { return }
        UserDefaults(suiteName: GROUPE)?.set(s, forKey: CLE_AJOUTS)
    }

    /// une entrée neuve (une passkey) : chiffrée avec la clé du coffre, rangée dans les ajouts que le ploxion fusionnera
    static func ajouter(entree: [String: Any], id: String, cle k: SymmetricKey) throws {
        guard let s = sel() else { throw CoffreErreur.vide }
        let clair = try JSONSerialization.data(withJSONObject: entree)
        let (iv, ct) = try chiffrer(clair, cle: k)
        var items: [[String: Any]] = []
        if let a = ajouts(), (a["sel"] as? String) == s, let anciens = a["items"] as? [[String: Any]] { items = anciens }
        items.append(["id": id, "iv": iv.base64EncodedString(), "ct": ct.base64EncodedString()])
        ecrireAjouts(["sel": s, "items": items])
    }

    /// « https://www.exemple.ch/login » → « exemple.ch » ; « exemple.ch » → « exemple.ch »
    static func hote(_ s: String) -> String? {
        let t = s.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        if t.isEmpty { return nil }
        let u = URL(string: t.contains("://") ? t : "https://" + t)
        guard var h = u?.host, !h.isEmpty else { return nil }
        if h.hasPrefix("www.") { h = String(h.dropFirst(4)) }
        return h
    }

    static func correspond(_ e: EntreeCoffre, _ domaines: [String]) -> Bool {
        for d in domaines {
            for h in e.hotes where h == d || h.hasSuffix("." + d) || d.hasSuffix("." + h) { return true }
        }
        return false
    }
}

/// ◈ LES PASSKEYS (WebAuthn, ES256) : la clé P-256 vit dans le coffre ; l'attestation est « none » ; le compteur reste à 0 (une passkey synchronisée)
enum Passkey {
    static func rpHash(_ rp: String) -> Data {
        return Data(SHA256.hash(data: Data(rp.utf8)))
    }

    /// la clé publique en COSE (CBOR) : { 1: 2 (EC2), 3: -7 (ES256), -1: 1 (P-256), -2: x, -3: y }
    static func cose(_ pub: P256.Signing.PublicKey) -> Data {
        let p = Data(pub.x963Representation)   // 0x04 · X (32 octets) · Y (32 octets)
        var c = Data([0xA5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01, 0x21, 0x58, 0x20])
        c.append(p.subdata(in: 1..<33))
        c.append(contentsOf: [0x22, 0x58, 0x20])
        c.append(p.subdata(in: 33..<65))
        return c
    }

    static func octets(_ d: Data) -> Data {   // une chaîne d'octets CBOR
        var h = Data()
        if d.count < 24 {
            h.append(UInt8(0x40 + d.count))
        } else if d.count < 256 {
            h.append(contentsOf: [0x58, UInt8(d.count)])
        } else {
            h.append(contentsOf: [0x59, UInt8(d.count >> 8), UInt8(d.count & 0xFF)])
        }
        h.append(d)
        return h
    }

    static func texte(_ s: String) -> Data {   // un texte CBOR court (moins de 24 octets)
        let u = Data(s.utf8)
        var h = Data([UInt8(0x60 + u.count)])
        h.append(u)
        return h
    }

    static func attestation(rp: String, credentialID: Data, cle: P256.Signing.PublicKey) -> Data {
        var auth = rpHash(rp)
        auth.append(0x5D)   // UP · UV · BE · BS · AT
        auth.append(contentsOf: [0, 0, 0, 0])
        auth.append(Data(repeating: 0, count: 16))   // AAGUID
        auth.append(contentsOf: [UInt8(credentialID.count >> 8), UInt8(credentialID.count & 0xFF)])
        auth.append(credentialID)
        auth.append(cose(cle))
        var o = Data([0xA3])
        o.append(texte("fmt"))
        o.append(texte("none"))
        o.append(texte("attStmt"))
        o.append(0xA0)
        o.append(texte("authData"))
        o.append(octets(auth))
        return o
    }

    static func assertion(rp: String, clientDataHash: Data, cle: P256.Signing.PrivateKey) throws -> (authData: Data, signature: Data) {
        var auth = rpHash(rp)
        auth.append(0x1D)   // UP · UV · BE · BS
        auth.append(contentsOf: [0, 0, 0, 0])
        let sig = try cle.signature(for: auth + clientDataHash)
        return (auth, sig.derRepresentation)
    }
}

/// ◉ FACE ID : après la première ouverture avec la phrase, la clé du coffre (32 octets) va dans le trousseau de CET iPhone, verrouillée par Face ID
/// (biometryCurrentSet : un visage ajouté ou enlevé l'efface ; ThisDeviceOnly : jamais sauvegardée ni copiée ailleurs). Le compte de l'élément =
/// le sel du coffre : un coffre recréé (un autre sel) redemande la phrase.
enum Trousseau {
    static let service = "ploxi0n.coffre.faceid"

    static func garder(cle: SymmetricKey, sel: String) {
        effacer()
        var erreur: Unmanaged<CFError>?
        guard let acces = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .biometryCurrentSet, &erreur) else { return }
        let donnees = cle.withUnsafeBytes { Data($0) }
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: sel,
                                kSecValueData as String: donnees, kSecAttrAccessControl as String: acces]
        _ = SecItemAdd(q as CFDictionary, nil)
    }

    /// le sel de la clé gardée, sans demander Face ID (les attributs seulement)
    static func sel() -> String? {
        let ctx = LAContext()
        ctx.interactionNotAllowed = true
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service,
                                kSecReturnAttributes as String: true, kSecUseAuthenticationContext as String: ctx]
        var res: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &res) == errSecSuccess, let a = res as? [String: Any] else { return nil }
        return a[kSecAttrAccount as String] as? String
    }

    /// la clé, après Face ID (à appeler hors du fil principal : l'appel attend le visage)
    static func lire() -> SymmetricKey? {
        let ctx = LAContext()
        ctx.localizedReason = "ouvrir le coffre"
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service,
                                kSecReturnData as String: true, kSecUseAuthenticationContext as String: ctx]
        var res: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &res) == errSecSuccess, let d = res as? Data, d.count == 32 else { return nil }
        return SymmetricKey(data: d)
    }

    static func effacer() {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service]
        _ = SecItemDelete(q as CFDictionary)
    }
}

class CredentialProviderViewController: ASCredentialProviderViewController, UITableViewDataSource, UITableViewDelegate, UITextFieldDelegate {
    private enum Mode {
        case motDePasse, passkey, inscription
    }

    private enum Choix {
        case motDePasse(EntreeCoffre)
        case passkey(EntreePasskey)
    }

    private var mode = Mode.motDePasse
    private var domaines: [String] = []
    private var voulu: String? = nil
    private var contenu = ContenuCoffre()
    private var cleOuverte: SymmetricKey? = nil
    private var montrees: [Choix] = []
    private var configuration = false
    // ◈ une demande de passkey : le site, l'empreinte des données du client, les passkeys acceptées (vide = toutes)
    private var rp = ""
    private var clientDataHash = Data()
    private var acceptees: [Data] = []
    // ◈ une inscription : l'utilisateur et son identifiant chez le site ; ES256 accepté ?
    private var nouvelUtilisateur = ""
    private var nouveauHandle = Data()
    private var es256 = true
    // ◈ (0.99.100, 02.12, RS-7 : Face ID du coffre web refusé sur l'iPhone, « cet appareil ne donne pas le secret Face ID (PRF) ») : l'extension PRF
    //   de WebAuthn. Le site donne un ou deux sels ; la passkey rend, pour chacun, une sortie STABLE (la même à chaque fois pour la même passkey et
    //   le même sel) : HMAC-SHA256(secret de la passkey, SHA-256("WebAuthn PRF" || 0x00 || sel)), le secret dérivé (HKDF) de sa clé privée, qui
    //   ne sort jamais du coffre. Le coffre web en fait sa clé Face ID. iOS 18 ou plus.
    private var prfDemande = false
    private var prfSels: (Data, Data?)? = nil
    private var prfParPasskey: [Data: (Data, Data?)] = [:]

    private let titre = UILabel()
    private let sousTitre = UILabel()
    private let phrase = UITextField()
    private let ouvrirBouton = UIButton(type: .system)
    private let faceIdBouton = UIButton(type: .system)
    private var faceIdPret = false
    private let recherche = UITextField()
    private let table = UITableView(frame: .zero, style: .plain)
    private let fermer = UIButton(type: .system)

    // ---- ce qu'iOS demande ----
    override func prepareCredentialList(for serviceIdentifiers: [ASCredentialServiceIdentifier]) {
        mode = .motDePasse
        domaines = serviceIdentifiers.compactMap { Coffre.hote($0.identifier) }
        voulu = nil
    }

    override func prepareCredentialList(for serviceIdentifiers: [ASCredentialServiceIdentifier], requestParameters: ASPasskeyCredentialRequestParameters) {
        mode = .passkey
        domaines = serviceIdentifiers.compactMap { Coffre.hote($0.identifier) }
        rp = requestParameters.relyingPartyIdentifier
        clientDataHash = requestParameters.clientDataHash
        acceptees = requestParameters.allowedCredentials
        voulu = nil
        if #available(iOS 18.0, *), let p = requestParameters.extensionInput?.prf { prfAssertion(p) }
    }

    override func provideCredentialWithoutUserInteraction(for credentialIdentity: ASPasswordCredentialIdentity) {
        // sans ta phrase ou ton visage, le coffre reste fermé : il faut toujours une interaction
        extensionContext.cancelRequest(withError: NSError(domain: ASExtensionErrorDomain, code: ASExtensionError.userInteractionRequired.rawValue))
    }

    override func provideCredentialWithoutUserInteraction(for credentialRequest: ASCredentialRequest) {
        extensionContext.cancelRequest(withError: NSError(domain: ASExtensionErrorDomain, code: ASExtensionError.userInteractionRequired.rawValue))
    }

    override func prepareInterfaceToProvideCredential(for credentialIdentity: ASPasswordCredentialIdentity) {
        mode = .motDePasse
        voulu = credentialIdentity.recordIdentifier
        if let h = Coffre.hote(credentialIdentity.serviceIdentifier.identifier) { domaines = [h] }
    }

    override func prepareInterfaceToProvideCredential(for credentialRequest: ASCredentialRequest) {
        if let r = credentialRequest as? ASPasskeyCredentialRequest, let id = r.credentialIdentity as? ASPasskeyCredentialIdentity {
            mode = .passkey
            voulu = id.recordIdentifier
            rp = id.relyingPartyIdentifier
            clientDataHash = r.clientDataHash
            acceptees = [id.credentialID]
            if #available(iOS 18.0, *), case .assertion(let e)? = r.extensionInput, let p = e.prf { prfAssertion(p) }
        } else if let id = credentialRequest.credentialIdentity as? ASPasswordCredentialIdentity {
            mode = .motDePasse
            voulu = id.recordIdentifier
            if let h = Coffre.hote(id.serviceIdentifier.identifier) { domaines = [h] }
        }
    }

    override func prepareInterface(forPasskeyRegistration registrationRequest: ASCredentialRequest) {
        guard let r = registrationRequest as? ASPasskeyCredentialRequest, let id = r.credentialIdentity as? ASPasskeyCredentialIdentity else { return }
        mode = .inscription
        rp = id.relyingPartyIdentifier
        nouvelUtilisateur = id.userName
        nouveauHandle = id.userHandle
        clientDataHash = r.clientDataHash
        es256 = r.supportedAlgorithms.isEmpty || r.supportedAlgorithms.contains(.ES256)
        if #available(iOS 18.0, *), case .registration(let e)? = r.extensionInput, let p = e.prf {
            prfDemande = true
            if let v = p.inputValues { prfSels = (v.saltInput1, v.saltInput2) }
        }
    }

    @available(iOS 18.0, *)
    private func prfAssertion(_ p: ASAuthorizationPublicKeyCredentialPRFAssertionInput) {
        prfDemande = true
        if let v = p.inputValues { prfSels = (v.saltInput1, v.saltInput2) }
        for (cid, v) in p.perCredentialInputValues ?? [:] { prfParPasskey[cid] = (v.saltInput1, v.saltInput2) }
    }

    /// la sortie PRF d'une passkey pour un sel (stable ; le secret ne quitte jamais l'extension)
    static func prf(_ cle: P256.Signing.PrivateKey, _ sel: Data) -> SymmetricKey {
        let secret = HKDF<SHA256>.deriveKey(inputKeyMaterial: SymmetricKey(data: cle.rawRepresentation), salt: Data("ploxi0n-coffre-prf".utf8),
                                            info: Data("webauthn-prf".utf8), outputByteCount: 32)
        var m = Data("WebAuthn PRF".utf8); m.append(0); m.append(sel)
        let h = Data(SHA256.hash(data: m))
        return SymmetricKey(data: Data(HMAC<SHA256>.authenticationCode(for: h, using: secret)))
    }

    override func prepareInterfaceForExtensionConfiguration() {
        configuration = true
    }

    // ---- l'écran ----
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.03, green: 0.04, blue: 0.07, alpha: 1)
        let clair = UIColor(red: 0.91, green: 0.93, blue: 0.97, alpha: 1), pale = UIColor(red: 0.6, green: 0.65, blue: 0.78, alpha: 1)
        titre.text = "⚿ coffre"
        titre.font = .systemFont(ofSize: 22, weight: .medium)
        titre.textColor = clair
        sousTitre.textColor = pale
        sousTitre.font = .systemFont(ofSize: 14)
        sousTitre.numberOfLines = 0
        for c in [phrase, recherche] {
            c.textColor = clair
            c.backgroundColor = UIColor(white: 1, alpha: 0.06)
            c.layer.borderColor = UIColor(red: 0.79, green: 0.72, blue: 1, alpha: 0.45).cgColor
            c.layer.borderWidth = 1
            c.leftView = UIView(frame: CGRect(x: 0, y: 0, width: 10, height: 10))
            c.leftViewMode = .always
            c.autocapitalizationType = .none
            c.autocorrectionType = .no
            c.heightAnchor.constraint(equalToConstant: 44).isActive = true
        }
        phrase.isSecureTextEntry = true
        phrase.attributedPlaceholder = NSAttributedString(string: "ta phrase du coffre", attributes: [.foregroundColor: pale])
        phrase.returnKeyType = .go
        phrase.delegate = self
        recherche.attributedPlaceholder = NSAttributedString(string: "chercher", attributes: [.foregroundColor: pale])
        recherche.addTarget(self, action: #selector(filtrer), for: .editingChanged)
        recherche.isHidden = true
        ouvrirBouton.setTitle("◇ ouvrir", for: .normal)
        ouvrirBouton.titleLabel?.font = .systemFont(ofSize: 17, weight: .medium)
        ouvrirBouton.addTarget(self, action: #selector(ouvrir), for: .touchUpInside)
        faceIdBouton.setTitle("◉ Face ID", for: .normal)
        faceIdBouton.titleLabel?.font = .systemFont(ofSize: 17, weight: .medium)
        faceIdBouton.addTarget(self, action: #selector(parFaceId), for: .touchUpInside)
        faceIdBouton.isHidden = true
        fermer.setTitle("✕ fermer", for: .normal)
        fermer.addTarget(self, action: #selector(annuler), for: .touchUpInside)
        table.dataSource = self
        table.delegate = self
        table.backgroundColor = .clear
        table.isHidden = true
        table.register(UITableViewCell.self, forCellReuseIdentifier: "e")

        let pile = UIStackView(arrangedSubviews: [titre, sousTitre, faceIdBouton, phrase, ouvrirBouton, recherche, table, fermer])
        pile.axis = .vertical
        pile.spacing = 12
        pile.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(pile)
        NSLayoutConstraint.activate([
            pile.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 16),
            pile.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -16),
            pile.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 16),
            pile.bottomAnchor.constraint(lessThanOrEqualTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -16),
            table.heightAnchor.constraint(greaterThanOrEqualToConstant: 240),
        ])
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        if configuration {
            sousTitre.text = "Le coffre est branché. Quand un site ou une app demande un mot de passe ou une passkey, touche « ploxi0n » : la première fois ta phrase du coffre, ensuite Face ID. Les passkeys que les sites te font créer vont dans ton coffre, chiffrées. Le coffre ne s'ouvre que sur cet iPhone."
            phrase.isHidden = true
            ouvrirBouton.isHidden = true
            fermer.setTitle("◇ c'est noté", for: .normal)
            return
        }
        if (try? Coffre.blob()) == nil {
            sousTitre.text = "Le coffre n'est pas encore arrivé sur cet iPhone : ouvre une fois le ploxion coffre dans ploxi0n (avec ta phrase), puis reviens."
            phrase.isHidden = true
            ouvrirBouton.isHidden = true
            return
        }
        switch mode {
        case .inscription:
            sousTitre.text = "Une passkey pour " + rp + (nouvelUtilisateur.isEmpty ? "" : " (" + nouvelUtilisateur + ")") + " : ouvre le coffre, elle y sera gardée."
        case .passkey:
            sousTitre.text = "Une passkey pour " + rp + " : ouvre le coffre."
        case .motDePasse:
            sousTitre.text = domaines.isEmpty ? "Ta phrase ouvre le coffre ici, sur cet iPhone." : "Pour " + domaines.joined(separator: ", ") + " : ouvre le coffre, ici sur cet iPhone."
        }
        // ◉ une clé gardée pour CE coffre : Face ID tout de suite ; gardée pour un ancien coffre : on l'oublie
        let garde = Trousseau.sel()
        if let g = garde, g == Coffre.sel() {
            faceIdPret = true
            faceIdBouton.isHidden = false
        } else {
            if garde != nil { Trousseau.effacer() }
            phrase.becomeFirstResponder()
        }
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if faceIdPret && cleOuverte == nil { parFaceId() }
    }

    @objc private func parFaceId() {
        faceIdBouton.isEnabled = false
        sousTitre.text = "◌ Face ID…"
        DispatchQueue.global(qos: .userInitiated).async {
            let res: Result<(ContenuCoffre, SymmetricKey), Error> = Result {
                guard let k = Trousseau.lire() else { throw CoffreErreur.phrase }
                return (try Coffre.ouvrir(cle: k), k)
            }
            DispatchQueue.main.async {
                self.faceIdBouton.isEnabled = true
                if case .failure = res {
                    self.sousTitre.text = "Face ID n'a pas ouvert le coffre : ta phrase"
                    self.phrase.becomeFirstResponder()
                    return
                }
                self.ouvert(res, garder: false)
            }
        }
    }

    func textFieldShouldReturn(_ textField: UITextField) -> Bool {
        if textField === phrase { ouvrir() }
        return true
    }

    @objc private func ouvrir() {
        let p = phrase.text ?? ""
        if p.isEmpty { return }
        ouvrirBouton.isEnabled = false
        sousTitre.text = "◌ j'ouvre le coffre…"
        DispatchQueue.global(qos: .userInitiated).async {
            let res: Result<(ContenuCoffre, SymmetricKey), Error> = Result {
                let k = try Coffre.cle(phrase: p)
                return (try Coffre.ouvrir(cle: k), k)
            }
            DispatchQueue.main.async { self.ouvert(res, garder: true) }
        }
    }

    private func ouvert(_ res: Result<(ContenuCoffre, SymmetricKey), Error>, garder: Bool) {
        ouvrirBouton.isEnabled = true
        switch res {
        case .failure(let e):
            sousTitre.text = (e as? CoffreErreur) == .phrase ? "✕ ce n'est pas la bonne phrase" : "✕ le coffre est illisible ici : rouvre-le dans ploxi0n"
            phrase.text = ""
        case .success(let ouvertes):
            let (c, k) = ouvertes
            if garder, let s = Coffre.sel() {
                DispatchQueue.global(qos: .utility).async { Trousseau.garder(cle: k, sel: s) }   // ◉ Face ID la prochaine fois
            }
            contenu = c
            contenu.logins.sort { $0.nom.localizedCaseInsensitiveCompare($1.nom) == .orderedAscending }
            cleOuverte = k
            phrase.text = ""
            phrase.isHidden = true
            ouvrirBouton.isHidden = true
            faceIdBouton.isHidden = true
            suggestions()
            switch mode {
            case .inscription:
                inscrire(cle: k)
            case .passkey:
                let candidates = passkeysPourLaDemande()
                if let v = voulu, let p = candidates.first(where: { $0.id == v }) { signer(p); return }
                if candidates.count == 1 { signer(candidates[0]); return }
                if candidates.isEmpty { sousTitre.text = "Aucune passkey du coffre pour " + rp + "."; return }
                montrees = candidates.map { Choix.passkey($0) }
                sousTitre.text = "\(candidates.count) passkeys pour " + rp
                table.isHidden = false
                table.reloadData()
            case .motDePasse:
                recherche.isHidden = false
                table.isHidden = false
                if let v = voulu, let e = contenu.logins.first(where: { $0.id == v }) { choisir(e); return }
                filtrer()
            }
        }
    }

    private func passkeysPourLaDemande() -> [EntreePasskey] {
        return contenu.passkeys.filter { $0.rp == rp && (acceptees.isEmpty || acceptees.contains($0.credentialID)) }
    }

    /// ◈ une passkey neuve : la clé P-256 naît ici, entre dans le coffre (chiffrée), puis le site reçoit sa clé publique
    private func inscrire(cle k: SymmetricKey) {
        guard es256 else { echec("ce site ne veut pas de passkey ES256"); return }
        var brut = Data(count: 16)
        let ok = brut.withUnsafeMutableBytes { SecRandomCopyBytes(kSecRandomDefault, 16, $0.baseAddress!) }
        guard ok == errSecSuccess else { echec("le hasard manque"); return }
        let credentialID = brut
        let cle = P256.Signing.PrivateKey()
        let id = "pk-" + B64U.encode(credentialID)
        let ms = Int(Date().timeIntervalSince1970 * 1000)
        let entree: [String: Any] = ["id": id, "type": "passkey", "name": rp, "folder": "", "fav": false, "createdAt": ms, "updatedAt": ms,
                                     "data": ["rpId": rp, "userName": nouvelUtilisateur, "userHandle": B64U.encode(nouveauHandle),
                                              "credentialId": B64U.encode(credentialID), "privateKey": cle.rawRepresentation.base64EncodedString(),
                                              "alg": -7, "notes": ""]]
        do {
            try Coffre.ajouter(entree: entree, id: id, cle: k)
        } catch {
            echec("la passkey n'a pas pu entrer dans le coffre")   // jamais une passkey que le coffre ne garderait pas
            return
        }
        let att = Passkey.attestation(rp: rp, credentialID: credentialID, cle: cle.publicKey)
        let cred = ASPasskeyRegistrationCredential(relyingParty: rp, clientDataHash: clientDataHash, credentialID: credentialID, attestationObject: att)
        if #available(iOS 18.0, *), prfDemande {
            if case let (s1, s2)? = prfSels {
                cred.extensionOutput = ASPasskeyRegistrationCredentialExtensionOutput(largeBlob: nil,
                    prf: ASAuthorizationPublicKeyCredentialPRFRegistrationOutput(first: Self.prf(cle, s1), second: s2.map { Self.prf(cle, $0) }))
            } else {
                cred.extensionOutput = ASPasskeyRegistrationCredentialExtensionOutput(largeBlob: nil, prf: .supported)
            }
        }
        extensionContext.completeRegistrationRequest(using: cred, completionHandler: nil)
    }

    private func signer(_ p: EntreePasskey) {
        do {
            let (auth, sig) = try Passkey.assertion(rp: p.rp, clientDataHash: clientDataHash, cle: p.cle)
            let cred = ASPasskeyAssertionCredential(userHandle: p.userHandle, relyingParty: p.rp, signature: sig, clientDataHash: clientDataHash,
                                                    authenticatorData: auth, credentialID: p.credentialID)
            if #available(iOS 18.0, *), prfDemande, case let (s1, s2)? = prfParPasskey[p.credentialID] ?? prfSels {
                cred.extensionOutput = ASPasskeyAssertionCredentialExtensionOutput(largeBlob: nil,
                    prf: ASAuthorizationPublicKeyCredentialPRFAssertionOutput(first: Self.prf(p.cle, s1), second: s2.map { Self.prf(p.cle, $0) }))
            }
            extensionContext.completeAssertionRequest(using: cred, completionHandler: nil)
        } catch {
            echec("la passkey n'a pas pu signer")
        }
    }

    private func echec(_ texte: String) {
        sousTitre.text = "✕ " + texte
        extensionContext.cancelRequest(withError: NSError(domain: ASExtensionErrorDomain, code: ASExtensionError.failed.rawValue))
    }

    @objc private func filtrer() {
        let q = (recherche.text ?? "").lowercased()
        var l = contenu.logins
        if !q.isEmpty { l = l.filter { ($0.nom + " " + $0.utilisateur + " " + $0.hotes.joined(separator: " ")).lowercased().contains(q) } }
        let pour = l.filter { Coffre.correspond($0, domaines) }
        let autres = l.filter { !Coffre.correspond($0, domaines) }
        montrees = (pour + autres).map { Choix.motDePasse($0) }
        sousTitre.text = pour.isEmpty ? "\(l.count) identifiant(s)" : "\(pour.count) pour ce site, puis les autres"
        table.reloadData()
    }

    /// les suggestions d'iOS : le site et l'utilisateur de chaque identifiant et de chaque passkey (jamais un secret)
    private func suggestions() {
        let c = contenu
        ASCredentialIdentityStore.shared.getState { etat in
            guard etat.isEnabled else { return }
            var ids: [ASCredentialIdentity] = []
            for e in c.logins {
                for h in e.hotes {
                    ids.append(ASPasswordCredentialIdentity(serviceIdentifier: ASCredentialServiceIdentifier(identifier: h, type: .domain),
                                                            user: e.utilisateur, recordIdentifier: e.id))
                }
            }
            for p in c.passkeys {
                ids.append(ASPasskeyCredentialIdentity(relyingPartyIdentifier: p.rp, userName: p.utilisateur, credentialID: p.credentialID,
                                                       userHandle: p.userHandle, recordIdentifier: p.id))
            }
            ASCredentialIdentityStore.shared.replaceCredentialIdentities(ids) { _, _ in }
        }
    }

    private func choisir(_ e: EntreeCoffre) {
        extensionContext.completeRequest(withSelectedCredential: ASPasswordCredential(user: e.utilisateur, password: e.motDePasse), completionHandler: nil)
    }

    @objc private func annuler() {
        if configuration { extensionContext.completeExtensionConfigurationRequest(); return }
        extensionContext.cancelRequest(withError: NSError(domain: ASExtensionErrorDomain, code: ASExtensionError.userCanceled.rawValue))
    }

    func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { montrees.count }

    func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let cellule = tableView.dequeueReusableCell(withIdentifier: "e", for: indexPath)
        var conf = UIListContentConfiguration.subtitleCell()
        switch montrees[indexPath.row] {
        case .motDePasse(let e):
            conf.text = (Coffre.correspond(e, domaines) ? "◆ " : "") + (e.nom.isEmpty ? (e.hotes.first ?? "?") : e.nom)
            conf.secondaryText = e.utilisateur
        case .passkey(let p):
            conf.text = "◈ " + p.rp
            conf.secondaryText = p.utilisateur
        }
        conf.textProperties.color = UIColor(red: 0.91, green: 0.93, blue: 0.97, alpha: 1)
        conf.secondaryTextProperties.color = UIColor(red: 0.6, green: 0.65, blue: 0.78, alpha: 1)
        cellule.contentConfiguration = conf
        cellule.backgroundColor = .clear
        return cellule
    }

    func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        switch montrees[indexPath.row] {
        case .motDePasse(let e):
            choisir(e)
        case .passkey(let p):
            signer(p)
        }
    }
}
