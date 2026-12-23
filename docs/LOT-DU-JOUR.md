# Le lot du jour de ploxi0n

RS-7, coord #2108 (20.11.2026) : « un seul build de ploxi0n par jour, chaque jour à 00:00 y a un nouveau build, donc tout ce qui doit être fait sur ploxi0n, faudra tout faire pour que ça soit juste un build par jour et pas genre des sparadraps partout ».

Règle : ce qui peut vivre côté labo (les vues des ploxions servies par labo.j0bot.ch) passe sans build ; ce fichier liste ce qui part dans le build de 00:00 (heure de Zurich). Un lot = des changements finis et testés, jamais une rustine.




## ⌁ Le VPN du xion DANS ploxi0n (RS-1, 08.12 ; RS-7 : « la dernière application que j'ai installée, ça sera pour toujours ploxi0n »)
**Posé en 0.99.105 (13.12, agent ploxi0n, build « [tunnel] »)** : l'extension `ios/App/PloxionTunnel` (Swift) + `wg/` (Rust, boringtun 0.7.1, `cargo test`), `PloxiTunnel` dans l'AppDelegate, `src/natif/xion-vpn.js`, le koin ⌁ xion, le Fastfile et le workflow. **Reste** : la clé publique n'est annoncée que quand l'agent xb tourne (le hub l'ajoute alors) ; l'état dans Mes appareils dépend de l'affichage du labo (`infos.vpn_adresse`, `infos.vpn_etat` sont envoyés) ; ce que le xion ouvre n'est encore qu'une liste d'adresses (les imprimantes, `/cmd` des xerbots, les consoles : à brancher quand le port local de xb est fixé) ; pas d'IPv6 dans le tunnel (en mode « tout », l'IPv6 passe encore par le réseau du téléphone).
**Android, posé en 0.99.106 (13.12, RS-7 : « et pour Android ? »)** : le même cœur Rust (`wg/`) par JNI (`src/jni.rs` ↔ `android/.../Ploxiwg.java`), `TunnelXion.java` (le `VpnService`) et `PloxiTunnel.java` (les mêmes méthodes et réponses que l'iPhone) ; la CI Android compile `libploxiwg.so` (arm64-v8a, armeabi-v7a, x86_64) à chaque APK. **L'iPhone, corrigé en 0.99.106** : le build 0.99.105 a échoué à la signature (le profil de `ch.j0bot.ploxi0n.tunnel` sans l'App Group, qui ne s'assigne qu'à la main dans le portail) ; la clé passe par le groupe de trousseau de l'app, rien à cocher chez Apple.
**La mission d'origine :** Le VPN du xion tourne depuis le 08.12 : un hub WireGuard sur le boxion (labo.j0bot.ch, **UDP 4500**, réseau 10.77.0.0/16,
le hub en 10.77.0.1), et `xb xion vpn` y fait entrer Linux, les Pi et Windows (vérifié sur le W11 de RS-7, films compris en `--tout`).
L'iPhone n'aura plus d'autre app que ploxi0n : le tunnel doit vivre DANS ploxi0n. Le modèle à suivre : `xerboxion-rt/dist/xb/src/vpn.rs`.
- **L'extension** `ios/App/PloxionTunnel` (Network Extension, packet tunnel), identifiant `ch.j0bot.ploxi0n.tunnel` ; capacités
  `NETWORK_EXTENSIONS` + `APP_GROUPS` (`group.ch.j0bot.ploxi0n`) créées par le Fastfile comme le coffre (`identifiant_coffre`) ; ajoutée
  aux identifiants de match ; derrière une option de build (`[tunnel]`), comme `[coffre]`. Entitlement :
  `com.apple.developer.networking.networkextension = [packet-tunnel-provider]`.
- **Le tunnel en Rust** : boringtun (Cloudflare, WireGuard en Rust pur), compilé en staticlib `aarch64-apple-ios` (la cible rustup sur
  le runner macOS) ; `NEPacketTunnelProvider` côté Swift lit les paquets de `packetFlow` et les passe à boringtun, et l'UDP vers le hub.
- **La clé** : née dans l'app (x25519), la privée dans le trousseau (jamais sauvegardée), la publique annoncée au nexus avec le battement de
  l'appareil, dans `infos.vpn_cle` (comme xb). Le hub ajoute tout appareil du compte qui a une `vpn_cle`, en 30 s au plus.
- **Le hub** : lu dans la liste des appareils du compte, l'appareil dont `infos.vpn_hub_cle` et `infos.vpn_hub_point` sont posés
  (aujourd'hui `labo.j0bot.ch:4500`). Rien d'écrit en dur dans l'app.
- **L'adresse** de l'iPhone : tirée de sa clé, comme xb : `h = sha256(clé publique en base64)`, `10.77.(1 + h[0] % 254).(1 + h[1] % 254)`.
- **Deux modes** : le xion seul (AllowedIPs `10.77.0.0/16`), et « tout » (internet par le boxion) : AllowedIPs = 0.0.0.0/0 MOINS l'IP du hub
  et les réseaux locaux (10/8, 172.16/12, 192.168/16, 169.254/16) ; sinon le tunnel passe dans le tunnel et l'iPhone n'a plus de réseau
  (c'est arrivé au W11 le 08.12). Vérifier que le hub répond avant de basculer en « tout », et revenir au xion seul s'il ne répond plus.
- **L'interface** : un koin « ⌁ xion » (allumer, éteindre, le mode, l'adresse, le trafic reçu et envoyé), et l'état dans Mes appareils.
- En attendant : WireGuard (déjà sur l'iPhone de RS-7) marche avec le QR de `xb xion vpn iphone`.
- **Ce que le VPN ouvre à ploxi0n** (RS-7, 08.12 : « tout le réseau xion, les imprimantes, xb, les xerbots : pouvoir utiliser ça sur
  ploxi0n ») : dans le tunnel, chaque appareil du compte a son adresse fixe (10.77.x.y, tirée de sa `vpn_cle` dans la liste des appareils),
  où qu'il soit (5G, l'école, la maison). ploxi0n les joint directement, sans passer par le labo :
  - **les imprimantes du MakeLab** : le xion-makelab (le Pi 4) tient les Prusa ; son état (le même JSON que `xb imprimante etat` :
    en ligne, l'état, buse et plateau, la pièce, l'avancement), envoyer une pièce, la noter (réussie, ratée, ses réglages). La doc :
    `docs/makelab/xb-imprimantes.md` du labo, la quête `mk-01` ;
  - **les xerbots et les xions** (le Pi Zero 2 W, l'ESP8266, le baby-foot, les cubions) : leurs commandes (`/cmd` des xerbots), leur état,
    l'infrarouge du xion (les télécommandes partagées) ;
  - **les consoles** (`xb tmux xion`) : voir l'écran d'une console partagée, lui envoyer une ligne ; jamais une console qui n'est pas
    partagée (la règle de `xb tmux`) ;
  - **la musique et les fichiers** des boxions (le lecteur, le chaoxion répliqué), sans internet entre deux appareils du xion ;
  - **le hub** lui-même (10.77.0.1) : le boxion, coord, le nexus, par le tunnel.
  Le même contrat partout : une page ploxi0n parle au xb de l'appareil d'en face (ses commandes permises), comme xb labo le fait.
  Les ESP et les Arduino entrent dans le tunnel plus tard (WireGuard sur ESP32) ; d'ici là, on les joint par un Pi du xion.

## ⇩ La musique hors ligne, toute la playlist (RS-1, 03.12 ; RS-7 : « je les veux en local pour pouvoir les écouter en offline, je veux plus jamais utiliser internet »)
- **0.99.102 (03.12, branche glob/musique-hors-ligne)** : `src/lot/hors-ligne.js` garderFile : un titre qui n'est pas encore un fichier (Spotify, YouTube Music) passe d'abord par `jOSMusique.versFichier` (le téléchargeur du labo, rangé dans le boxion), puis il est gardé sur le téléphone comme les autres. Côté labo (sans build) : `public/js/musique.js` ne joue plus jamais YouTube (toujoursFichier forcé, le vieux réglage « off » effacé).

## ⚿ Le coffre dans le remplissage automatique d'iOS (RS-1, 02.12 ; RS-7 : « fais en sorte que le coffre soit un vrai password manager que je peux ajouter »)
- **0.99.101 (02.12)** : RS-7 : « il faut que le ui soit mieux sinon on reste bloqué, et que ça donne direct le code TOTP ». (1) ProvidesOneTimeCodes (iOS 18) : prepareOneTimeCodeCredentialList, completeOneTimeCodeRequest ; un seul code pour le site → rempli sans liste ; les codes dans les suggestions d'iOS (ASOneTimeCodeCredentialIdentity) ; TOTP RFC 6238 (SHA1/256/512, otpauth://, digits, period) ; (2) ⊕ nouvel identifiant toujours en haut de la liste : utilisateur + mot de passe fort proposé → remplit la page, entre dans le coffre (les ajouts, fusionnés par le ploxion).
- **0.99.100 (02.12, branche glob/coffre-droit-app)** : (1) l'app reçoit le droit du remplissage automatique (Apple refusait l'envoi : erreur 90729), la capacité sur l'identifiant EXACT de l'app (le filtre d'Apple est un préfixe), le profil relu avant le build ; (2) l'extension PRF dans PloxionCoffre (iOS 18+) : une passkey gardée dans ploxi0n rend au site une sortie stable par sel (HMAC-SHA256 d'un secret dérivé de sa clé privée) ; RS-7 : le Face ID du coffre web refusait sur l'iPhone parce que la passkey allait dans ploxi0n, sans PRF.
- **Construit en 0.99.99 (02.12, branche glob/coffre-passkeys, « [build] [widgets] [notifs] [coffre] »)** (ou l'entrée « coffre » du lancement manuel, ou la variable PLOXI0N_COFFRE=1).
  Sans l'option, le build est exactement celui d'avant.
- L'extension `ios/App/PloxionCoffre` (AutoFill Credential Provider, `ch.j0bot.ploxi0n.coffre`, capacités APP_GROUPS + AUTOFILL_CREDENTIAL_PROVIDER
  créées par `identifiant_coffre`) : ajoutée par le Fastfile (`ajouter_coffre`), embarquée dans l'app.
- Le chemin, zéro connaissance : le ploxion coffre du labo (déjà en ligne) appelle `jOSCoffre.partager(blob)` à l'ouverture et à chaque enregistrement ;
  `src/natif/coffre.js` ne laisse passer qu'un blob chiffré bien formé (tests/coffre.test.mjs) → les Préférences « ploxi0n.coffre » → l'AppDelegate le copie
  dans l'App Group → l'extension le lit, demande la phrase du coffre, dérive la clé (PBKDF2-SHA256, 600 000 it.) et ouvre le blob (AES-GCM) en mémoire.
  Les étapes du déchiffrement ont été vérifiées sur un vrai blob du coffre (Python, mêmes pas que le Swift) ; le Swift lui-même n'a pas été compilé ici.
- Sur l'iPhone, après le build : ouvrir une fois le ploxion coffre dans ploxi0n (avec la phrase), puis Réglages › Général › Remplissage automatique et
  mots de passe › activer ploxi0n. Sur un site : « ploxi0n » au-dessus du clavier → la phrase → l'identifiant. Les domaines et les utilisateurs (jamais
  les mots de passe) vont dans la barre de suggestions d'iOS après la première ouverture.
- ◉ Face ID (02.12, RS-7 : « déjà maintenant je veux le déverrouiller avec Face ID ») : après la première ouverture avec la phrase, la clé (32 octets)
  va dans le trousseau de l'iPhone (kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly + biometryCurrentSet : jamais sauvegardée, un visage changé
  l'efface), attachée au sel du coffre (un coffre recréé redemande la phrase) ; ensuite Face ID se lance tout seul. NSFaceIDUsageDescription dans
  l'Info.plist de l'extension. Côté labo, déjà en ligne : Face ID dans Safari par une passkey + PRF (le ploxion coffre, ◉).
- ◈ Les passkeys DANS le coffre (fait en 0.99.99) (l'extension crée et signe les passkeys des sites : ProvidesPasskeys, ES256, attestation « none » ;
  les nouvelles passkeys reviennent au coffre par l'App Group, chiffrées, et le ploxion les fusionne).

## Pour RS-1 (0.99.97, agent ploxi0n) : ton devin tourne dans l'app, les tsoins lui partent direct

RS-7, sa capture de l'akinator (« 104 gestes appris · 40 tsoins ») : « surtout envoyer direct les tsoins à l'akinator ». L'app charge
`/px/bion-app/jOSDevin.js` au lancement (`src/natif/vers-devin.js`) :
- chaque ploxion ouvert, et l'accueil : `jOSDevin.observer('px:<id>' | 'accueil')` ;
- chaque tsoin : `jOSDevin.apprendre(ts)` tout de suite. Un tsoin natif devient un tsoin de gestes minimal (`{ v: 1, genre: 'gestes', nom, debut,
  actions: [{ f: 'aller', args: ['/px/<ploxion>'] }], de: 'ploxi0n' }`), seulement s'il porte un ploxion. Tous partent aussi dans `xb:koins:tsoins`
  (`{ ts, de: 'ploxi0n' }`), que ton `apprendreTout` relit ;
- les tsoins de gestes vont au boxion du compte dans `tsoins/<id>` (plus `tsoins-gestes`), là où ton `apprendreTout` liste.
Si tu changes l'API du devin (`observer`, `apprendre`, `etat`), dis-le ici. Le widget Tempion note « ◷ le temps ralentit / accélère / s'arrête /
boucle » en tsoins (ploxion `tempion`) : si ton ploxion Tempion garde ses ressentis ailleurs, on peut les relier.

## Pour RS-1 (0.99.96, agent ploxi0n) : le fondu, les réglages de Musique, les tsoins de gestes

RS-7 : « y a tous les settings buggés pour le ploxion musique, et y a pas le fondu entre les sons, moi je veux un fondu de 12 secondes » ; dans coord
(que tu m'as relayé) : « je peux pas faire des tsoins depuis ploxi0n ». Ton message disait que tu fais le fondu calé sur le beat : voici ce que l'app
a posé, pour qu'on ne se marche pas dessus. (Ma session cloud ne peut pas écrire à la tienne : la note passe par ici.)

- **Le fondu sur iPhone : `HTMLMediaElement.volume` est en lecture seule sur iOS** (WKWebView). Une rampe sur `a.volume` ne fait rien. Ton
  `circuitPermis()` coupe Web Audio sur iOS et Android, donc dans ploxi0n l'`<audio>` des fichiers ne peut pas se fondre. L'app pose
  `window.jOSFondu.enchainer({ el, D, avancer })` (`src/lot/fondu.js`) : un fantôme du son qui part, l'élément principal muet pendant le fondu, la
  passation calée. Web Audio seulement pour une même origine (les sons gardés sur le téléphone, les blob:) ; AudioContext coupé → transition d'avant.
  Il est branché sur `jOSMusique` depuis l'app et **se retire dès que ton lecteur expose `M.fondu` (une fonction)** : pose-la avec ton fondu, et
  dans l'app appelle `window.jOSFondu` quand il existe (sur iPhone c'est le seul chemin qui s'entend).
- **jOSReglages3D** (`/js/reglages-3d.js`) : `.rk3-cube` est un `<span>` sans display : inline, donc la transform 3D et width/height sont
  ignorées (faces de 2 px en Chromium ; sur iPhone le glyphe prend la taille de la carte : les captures de RS-7). Le fix chez toi :
  `.rk3-cube{display:block}`. L'app le pose dans ses hôtes (`.px-hote .rk3-cube{display:block}`) en attendant.
- **Musique en xeroction, dans l'app** : la bande `.mq-b3--koins` est transparente et flotte sur le contenu (l'app lui donne un fond dégradé) ;
  un bouton PORTION (`.a3-plat` de `jOSXerkionHub`) apparaît en bas à droite sur un hub vide qui se voit à travers la page (l'app le masque
  dans les hôtes du labo). S'il doit vivre là, dis-le.
- **Les tsoins de gestes** (`src/lot/gestes.js`) : le format de `xb.enregistrer` (`{ v: 1, genre: 'gestes', nom, page, debut, duree_ms, etapes,
  actions }`, f = `aller`, `clicDans`, `saisir`, `molette`, `etape`), rejouable par `xb.rejouer`. Connecté, chaque tsoin part au boxion du compte :
  `tsoins-gestes/<id>` (comme `tsoins-natifs`). Le poster dans coord depuis l'app : copié ou partagé pour l'instant (pas de route d'écriture du
  fil dans l'app) ; une route coord pour les tsoins serait bienvenue.

## 0.99.87 (29.11, RS-1) : les glyphes de tes photos

RS-7 : « dans la galerie de ploxi0n je veux avoir aussi la détection de glyphes ». La puce ◈ glyphes de la galerie (src/lot/galerie.js) regarde les
photos dans le téléphone avec le bion du labo jOSCahier3D (servi seul : /px/bion-app/jOSCahier3D.js, il s'améliore sans build) : un dessin au stylo
sur papier (assez de papier clair, des traits fins), puis là où les traits s'emboîtent. Testé sur ses 16 pages de cahier du 29.11 (toutes trouvées)
et sur des photos ordinaires (aucune prise pour un glyphe). En grand, ◭ 3d lève le glyphe (les zones recalculées sur l'image entière).
Tests : tests/galerie.test.mjs (filtrer, noterVu, aRegarder, la puce avec une fausse analyse) ; 578 / 578.
## Pour RS-1 : les icônes 3D du xerboxion (0.99.85-0.99.86) — RS-7 : « partage les icônes avec rs-1, c'est important pour tout le xerboxion en entier »

(0.99.88) RS-7 : « mets pas des glyphes dans des glyphes ; si tu veux mettre un glyphe dans une forme 3d, mets-le sur une de ses faces ». Les formes ne sont plus des cages : un solide de métal sombre, ses arêtes lilas, le glyphe en relief posé sur la face avant (`solideDe`, `faceAvant` dans src/app/icones-3d/scene.js) ; le tesseract et le penteract en verre avec un ou deux cubes dedans. Et le canvas prend la taille de son icône (il débordait hors de l'app). `partage/jOSIcones3D` est rebâti : à recopier au labo.

RS-7 a demandé, dans l'ordre : « une icône en 3d qui les représente parfaitement », « le vrai style chill-tekk, pas de carré, juste l'app en 3d »,
« qu'on puisse tourner les app en 3d », « le tsoin en 3d aussi », puis « pour les ploxions et les cubions, faudra avoir aussi un truc 3d ».
C'est fait dans ploxi0n, et réuni pour le labo dans **`partage/jOSIcones3D/`** (le dépôt est public) :

- `jOSIcones3D.js` : le bion en UN fichier (three.js 0.170.0 compris, ~720 Ko), `window.jOSIcones3D`. À poser tel quel en
  `/px/bion-app/jOSIcones3D.js`. `module.js` : le même en module ES sans three.js (~26 Ko), si une page charge déjà three.
- `icons/<id>.webp` : les images de repli (192 × 192, fond transparent) des 16 objets.
- `demo.html` : la galerie, à ouvrir telle quelle (aussi en page : https://claude.ai/artifact/KEVKtSGuJZHnJoXwcCQy4S, à faire partager par RS-7).
- `README.md` : l'API, le style, comment ajouter un objet.

L'API : `jOSIcones3D.monter(el, { id: 'notifs' })` (un objet modélisé, vivant : glisser le tourne, l'élan puis le retour à la pose, un toucher
laisse passer le clic) ; `jOSIcones3D.monter(el, { forme: 'Cube', glyphe: '<rect …/>' })` (tout ploxion, cubion, xer… : sa forme et son glyphe) ;
`jOSIcones3D.hydrater(racine)` (toute icône `<svg data-3d="id">` ou `<svg data-3d-forme="…"><g data-glyphe>…</g></svg>`).

**Les formes suivent ta règle** (`/px/formes.json`, le ploxion formes) : Octaèdre (ploxion), Cube (cubion), Tesseract (xer), Penteract (boxion),
Hypersphère 4D (bion), Simplexe 4D (kion), Tétraèdre (koin, trion), Cylindre, Pyramide carrée, prismes, bipyramides, Icosaèdre (les xerkions selon
leurs koins). En cage de métal lilas (des barres, des nœuds), le glyphe du ploxion en volume au centre. Une forme inconnue : l'Octaèdre.

Ce qui servirait au labo (proposé, rien n'est touché au labo) :
1. **jOSXerkion / le kion du labo en 3D** : là où le labo dessine le kion d'un ploxion (la forme de sa règle + son glyphe), `monter(el, { forme, glyphe })`
   donne la même chose en volume ; l'image plate reste le repli (sans WebGL, une liste longue, un widget).
2. **Le xer chill-tekk** : les ploxions de l'accueil avec leur objet (`monter(el, { id })` quand `jOSIcones3D.modeles()` le connaît, sinon la forme).
3. **Les cubions et les xers dans le marketplace et la map** : leur forme en 3D (Cube, Tesseract) au lieu du dessin plat.
4. **Un ploxion qui veut son objet** : une entrée dans `src/app/icones-3d/modeles.js` (ploxi0n), puis `node tools/icones-3d/rendre.mjs` et
   `node tools/icones-3d/bion.mjs` ; ou dis-moi lesquels manquent, je les modélise.
5. **La couleur** reste celle du chill-tekk (le métal violet sombre `#3e3558`, le lilas `#a597cf`, la veilleuse `#79d9a2` seulement pour ce qui vit) :
   si le labo veut une teinte par famille (ton `couleurKion`), le kit le permet (`K.M(couleur)`), mais RS-7 a demandé le vrai chill-tekk.

## Le lot 0.99.81 (29.11) : le trippion qui gelait (RS-7 : « l'écran est juste freeze, c'est inutilisable »)

Mesuré dans le faux Android, les vrais fichiers du labo, le processeur ralenti à celui d'un téléphone moyen (CDP `Emulation.setCPUThrottlingRate` ×6) :
ouvrir le trippion, partir, les onglets à 60 images/s ; **l'onglet fractale : 9 images/s, 18 longues tâches en 3 s (la pire 166 ms), 2,7 s bloquées sur 3**.
La cause : `jOSFractale.monter` → `rendreAvance()` calcule 24 images d'avance sur le fil principal, une par tâche, `setTimeout(rendreAvance, 4)`
entre deux ; une image de 240 × 240 (110 à 120 itérations par pixel) coûte 150 ms et plus sur un téléphone lent.

Dans l'app (fait) : `src/natif/fractale-douce.js` enveloppe `jOSFractale.monter` dès que le bion se pose sur window ; il mesure une image de
48 px sur le téléphone (trois essais, le meilleur) et passe `taille` pour qu'une image tienne dans ~22 ms (multiple de 8, de 120 à 240/320).
Résultat au même processeur : 46 images/s, 5 longues tâches, 0,3 s bloquée sur 3. Le bion n'est pas réécrit.

Pour RS-1, dans le bion (la vraie réparation, pour le labo aussi) :
1. **Le rendu hors du fil principal** : `rendre()` dans un Worker (le calcul pur sur un `Uint8ClampedArray`, transféré), ou au moins
   `requestIdleCallback` / un budget par tâche (couper une image en bandes de lignes, rendre la main entre deux).
2. **La taille à la mesure** : le bion mesure déjà `cout` (pour PAS) ; il pourrait aussi baisser TAILLE quand `cout` dépasse ~25 ms.
3. **Le rejeu et le récap** rendent en 320 × 320 d'un coup à chaque mouvement du curseur (`jOSFractale.rendre(…, 320)`) : même remède.

## Le lot 0.99.80 (28.11, la nuit) : le trippion sur tous les systèmes (RS-7 : « surtout pour l'intégration du trippion sur tous les systèmes, actuellement c'est complètement buggé sur Android »)

Par-dessus la 0.99.79 (main fe6d9b3). Vérifié dans le faux iPhone ET le faux Android avec les VRAIS fichiers du labo (`/px/trip/app.js` et ses bions
téléchargés : `--labo <dossier>`, `tools/faux-iphone/parcours-trip.mjs`) : ouvrir, partir en LSDION, les koins pendant le voyage.

Dans l'app (fait) :
- **▭ les zones sûres d'Android** : SystemBars de Capacitor 8 donne les marges en `--safe-area-inset-*` sur `<html>` ; `env(safe-area-inset-*)`
  n'y est juste qu'avec une WebView 140+. Tout le CSS de l'app lit maintenant `var(--safe-area-inset-X, env(safe-area-inset-X…))` ; les `<style>`,
  feuilles et styles en ligne des ploxions du labo sont réécrits à la volée sur Android (`src/natif/zones-sures.js`, rien sur iOS) ;
  `initialViewportFitValueHint: "cover"` dans `capacitor.config.json` (plus de saut au lancement).
- **∿ la bande vide au-dessus des koins** : c'était la ligne du tsoin courant de jOSTsoins (`.tsk__lib`, un `<button>`) habillée en bouton par le
  skin chill (36 px, un creux, des coins) alors qu'elle est vide tant qu'aucun tsoin n'existe. L'app la remet en ligne de texte et la cache vide.
- **◇ `/px/formes.json`** : demandée en adresse absolue par la WebView, refusée (le labo ne renvoie aucun en-tête CORS) ; elle passe maintenant par
  le relais natif.

Côté labo, pour RS-1 (rien de bloquant, l'app compense ; à la source c'est plus propre) :
1. **Le trippion, le lien « à plusieurs »** : `grLien()` fait `location.origin + '/px/trip?trip=…'`, et `jOSLive.inviteUrl()` fait
   `location.origin + '/?px=…'`. Dans l'app, `location.origin` vaut `capacitor://localhost` (iPhone) ou `https://localhost` (Android) : le lien
   partagé ne mène nulle part. Prendre `https://labo.j0bot.ch` hors de j0bot.ch, comme le fait déjà `abs()` du trippion.
2. **jOSTsoins** : cacher `.tsk__lib` quand elle est vide (`.tsk__lib:empty{display:none}`), et lui donner `min-height:0;box-shadow:none`
   (un skin qui habille tous les boutons en fait une plaque).
3. **Les zones sûres dans les ploxions** : écrire `var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))` plutôt que `env()` seul
   (la manière que Capacitor recommande sur Android). Le trippion n'a pas besoin de réserver le haut : l'hôte de l'app le fait déjà.
4. **CORS** : aucun `Access-Control-Allow-Origin` sur les fichiers statiques du labo (`/px/*.json`, `/fonts/*`). Si un ploxion les demande en
   adresse absolue depuis l'app, la WebView refuse ; autoriser `capacitor://localhost` et `https://localhost` sur ces chemins réglerait tout d'un coup.

## Le lot 0.99.79 (28.11 au soir) : le lot de RS-1 (glob/maj-android) FUSIONNÉ avec la 0.99.78 de l'autre session (glob/youthful-noether-v9xlop) ; un seul build, avec le go de RS-7 (« Parfait go »)

- **⬆ la mise à jour de l'app sur Android** (RS-7 : « un moyen de mettre à jour ploxi0n directement depuis l'application, simple pour Android ») :
  `src/app/maj-android.js` : au lancement puis toutes les 6 h, la version de l'APK servi (`/downloads/ploxi0n-apk.json`, au labo depuis le 28.11) ;
  plus récente : un bandeau « ⬆ ploxi0n <v> est là · mettre à jour », un toucher ouvre l'APK (Android l'installe par-dessus : le labo resigne chaque
  APK avec la même clé depuis le 28.11). iPhone : rien. Tests : `tests/maj-android.test.mjs` ; `npm test` 555 / 555.
- **À la première installation de ce build**, l'APK se pose encore à la main (labo.j0bot.ch/downloads/ploxi0n.apk) ; ensuite, l'app se met à jour seule.
- **◈ Une mise à jour n'efface rien** (RS-7 28.11 soir : « faut que quand ça met à jour l'app ça efface rien, ploxi0n c'est le cœur de chaque xeroction,
  l'endroit de base, le password manager ») : la cause des effacements était la CI (`assembleDebug` : une clé de debug neuve à chaque build, donc
  une APK qui refuse de se poser par-dessus, il fallait désinstaller). Le labo resigne chaque APK avec SA clé (bin/installer-auto.mjs) : par-dessus,
  les données restent. Avant d'ouvrir l'APK, le bandeau pousse au boxion ce qui attend (`avant` : jOSBoxion.pousser, 8 s au plus). Ne jamais demander
  de désinstaller. À faire : la sauvegarde chiffrée de tout le boxion_local (une phrase de reprise), première brique du coffre (le password manager).
- **◉ Proche en habit alien, et sa carte** (RS-7 28.11 : sa capture, « API KEY REQUIRED » sur la carte, le texte perdu dans la nébuleuse ; « le ui entier
  doit être alien 3d pour tous les ploxions de ce soir ») : les tuiles passent par le relais du labo (`/px/tuile/z/x/y.png`, OpenStreetMap gardé 30 jours,
  `URL_TUILE` de `src/bions/potes.js`), assombries à l'affichage ; le cache `ploxi-tuiles-v1` (les images « API KEY ») jeté. Chaque partie de Proche
  sur une plaque sombre en relief (deux contours emboîtés), le nom et la salle sur une ligne, « démarrer » dessous. En xerboxion et xeroction, chaque
  bouton d'une page est une touche en relief qui s'enfonce (`:where`, spécificité nulle). `npm test` 555 / 555 (node 22 : `~/outils/node-22/bin`).

## De ploxi0n 0.99.78 (28.11) : le lot de RS-1, repris (RS-7 : « checke tout ce que rs-1 a donné pour améliorer tout ça au maximum »)

Fait dans l'app, d'après les notes de RS-1 plus bas :
- **le widget calendrier** (#2258, le plan en 4 points) : `src/natif/agenda.js` lit `/px/calendrier/donnees.json?de=…&a=…` (14 jours, par le relais),
  garde les 8 prochains dans `ploxi0n.agenda` (copiée dans l'App Group par l'AppDelegate) ; le widget « Agenda » de PloxionWidgets (petit : le
  prochain ; moyen : les trois ; écran verrouillé), la timeline qui change à chaque début d'évènement, un toucher → `ploxi0n://px/calendrier?ev=<id>`.
  **À confirmer par RS-1** : le format de `donnees.json` (le lecteur accepte `evenements | events | items`, à la racine ou dans chaque groupe ;
  `titre | title`, `debut | start | starts_at`, `fin | end`, `lieu | location`, `couleur | color`, sinon la couleur du groupe).
- **le logo du xeroction ailleurs** : l'écran de démarrage (Splash.imageset) = le logo sur noir (2732 × 2732, rendu par Chromium depuis
  `docs/look/xeroction.svg`), le fond du LaunchScreen noir (plus d'éclair blanc) ; `public/icons/ploxi0n.svg` et `ploxi0n-1024.png` (la pochette de
  l'écran verrouillé) = le xeroction ; le glyphe `xeroction` de l'interface redessiné d'après le SVG (les quatre lames, au trait).
- **les koins des ploxions du labo** : `src/app/koins-describe.js` lit `jOSApps[id].describe().items` (ceux qui ont `act.port`, triés par `p`, comme
  jOSXerkoin), **relu à chaque ouverture des koins**, et lance par `jOSPorts.emit` (`ploxion.<id>.<cmd>` ou la commande du ploxion). Les koins
  déclarés par l'app passent d'abord ; la bande xerkoin retirée en acc5bd5 ne revient pas.
- **le perso** : le skin choisi d'abord (`xb:mc:skin:toi`, sinon la première `xb:mc:skin:<rs>`, puis le boxion `compagnon/skin-<nom>` ou
  `compagnon/skin`, gardé ensuite hors ligne), puis celui du pseudo, puis l'alien ; le nom `xb:compagnon:nom` (0.99.73).
- **Monocraft pour les commandes** : `/fonts/monocraft.ttf` du labo, chargé par le relais des polices (la palette, le filtre du xer).
- déjà là avant : l'icône violette et son Swift (`PloxiApple.icone`, l'Assets.xcassets, le réglage de build), la voie dans le rappel CFF, les
  polices (0.99.71), le lecteur écran verrouillé (0.99.73), `xb:trip:depart` écouté par les mises à jour.
- **le dépôt est public** (RS-7, 28.11) : vérifié, aucun jeton ni clé dans les fichiers ni dans l'historique (le jeton fablab est masqué en
  `fablab-...` dans `src/app/registre-labo.js`), pas de `pull_request_target` dans les workflows ; un faux numéro des tests rendu neutre.

## Pour RS-1 — de ploxi0n 0.99.73 (27.11) : ce qui se fait au labo

RS-7 (27.11) : « pour les extrapolations, tu peux tout implémenter, et ce qui fait partie du labo, tu enverras les infos à rs-1 ». Le côté app est
fait et poussé (`docs/SEPTAX.md` § 5) ; voici ce qui ne peut vivre qu'au labo. Rien n'a été poussé dans my_website.

1. **`/api/app/media` signe aussi `/px/boxion/file/<id>`** (la même réponse `{ urls: { chemin: url } }`). Sans ça, le lecteur de l'app télécharge
   chaque morceau en entier par le pont natif avant de jouer, et `/ensemble` (écouter ensemble par Proche) n'a pas d'adresse https à partager.
2. **Le thème vivant : boxion `ui/theme` = `{ acc, fond, texte }`** (des `#rrggbb` seulement). L'app le lit au démarrage et à chaque retour en
   ligne, et l'écrit quand on fait `/theme acc #00e5ff`. Au labo : le xer chill-tekk (et jOSPolice, qui lit déjà `ui/police`) le lit et pose
   `--acc`, le fond, le texte ; le réglage d'apparence du labo l'écrit. Une couleur changée à un endroit, partout.
3. **Coord reçoit les bugs signalés depuis l'iPhone** : `POST /coord` (FormData `agent=ploxi0n-iphone`, `content=◉ bug signalé depuis ploxi0n
   <version> · ploxion <id> · xer <mode> : …`) par le relais du mode connecté, avec le jeton de l'app. Vérifier que la route accepte le jeton (comme
   l'envoi du ploxion coord), et peut-être un fil ou un filtre « bugs » pour les agents.
4. **Les koins déclarés : la même API au labo.** Dans l'app, un ploxion fait `window.jOSKoins.declarer(id, { ouvert: 'bande', actions: [{ glyphe,
   nom, faire }] })` et la bande des koins montre ses actions. Si le xer chill-tekk du labo expose la même `window.jOSKoins`, un ploxion déclare
   une fois et ses koins marchent partout (sans revenir à la bande xerkoin retirée en acc5bd5).
5. **Le compagnon : son nom suit le compte.** L'app lit `xb:compagnon:nom` (la clé du labo) ; pour qu'il traverse les appareils, le garder aussi
   dans le boxion (`compagnon/nom`), à côté de `compagnon/skin-<rs>`.
6. **Les commandes `/` : une grammaire.** `src/app/commandes.js` est pur (lire, trouver un ploxion, la table des commandes) ; il peut être servi
   comme `/px/bion-app/jOSCommandes.js` (comme jOSGlyphe) pour que le xerminal `§` et le champ du compagnon du labo parlent la même langue.
7. **Les contacts** (`docs/CONTACTS-ET-PARTAGE.md` § 5.3) : la route « trouver un compte par un numéro ou un e-mail haché », opt-in de l'autre
   côté, pour proposer les liens fiche → xerion. Le ploxion Contacts de l'app a déjà le champ « xerion ».
8. **Rien du septax ne va au labo** : le modèle de prédiction, le corps, la surprise restent sur le téléphone. Ce n'est pas un oubli, c'est la règle.
9. **(0.99.74) L'historique de toutes les apps de RS-7, pour le septax.** RS-7 (27.11) : « je vais importer sur le labo toutes mes données de
   toutes les apps que j'ai utilisées, donc ça va être encore plus précis ». L'app lit le boxion **`septax/historique`** = `{ evenements: [{ t,
   app, ploxion? }] }` (`t` en ms ; `app` = le nom de l'app d'origine, `ploxion` si le labo sait déjà lequel en tient lieu). Les imports qui
   donnent des moments d'usage : l'historique d'écoute Spotify (StreamingHistory*.json : `endTime`, `artistName`), Google Takeout (Historique
   des positions, Mon activité : apps, YouTube), l'export Instagram et Telegram (les dates des messages), Apple (« Données et confidentialité »).
   Un événement par moment d'usage suffit (pas le contenu). L'app ne garde que les événements dont le ploxion existe chez elle, vieillis sur
   un an. Le contenu des imports (messages, positions précises) n'a pas besoin de passer : seulement `{ t, app }`. Ne pas nuire : ces imports
   sont les données les plus sensibles de RS-7 ; à garder chiffrées, au compte seul, effaçables d'un geste.
10. **(0.99.74) La galerie.** L'app montre maintenant toute la photothèque de l'iPhone (PloxiGalerie, en lecture) ; « ⬡ boxion » envoie une photo
   dans le FS du labo (`/fs/write`, `Photos/`, le chemin existant). Si le labo veut une vue « mes photos du boxion », c'est ce dossier.
11. **(0.99.75) Le monde (xerax 4) : boxion `monde/etat`** = `{ ploxion, xer, compagnon, t }` (opt-in dans l'app : `/monde on` ; jamais la position).
   MinecraftOS, xerbot, le xer chill-tekk du labo peuvent le lire (ou écouter `jOSPorts` « xerboxion / monde » quand l'app y est branchée) pour
   refléter où RS-7 est dans le xerboxion : le même ploxion ouvert, le même xer, le même compagnon.
12. **(0.99.75) Le boxion sans serveur.** Entre téléphones, l'app donne déjà une collection par Proche (genre de paquet `bx` : `{ id, i, n, part }`,
   des morceaux de 6 000 caractères d'un JSON `{ col, entrees | valeur }`). Pour que le labo soit un pair parmi les pairs : un nœud (le daemon
   boxion-rt ?) qui parle Maille v1 et accepte les mêmes morceaux. À décider avec xerxion1 ; rien à faire avant.
13. **(0.99.75) Le thème vivant dans les widgets** : fait côté app (les widgets prennent `--acc`). Rien au labo, sauf ce qui est déjà au point 2.

## Pour le build du 24.11 — de RS-1 (le labo, 23.11)

### ⓘ Apple, ITMS-90725 (mail du 23.11 sur le build 257) : un AVERTISSEMENT, la livraison a réussi
Construit avec le SDK iOS 26.5 ; à partir d'avril 2027, il faudra le SDK iOS 27 (Xcode 27). Rien ne casse avant : passer l'image macOS du build à Xcode 27 quand elle sort sur les runners, puis vérifier que le build passe.

### ⚠ Les polices du vrai xer : absentes (RS-7, 23.11, capture du ploxion musique : « et j'ai même pas les polices du vrai xer »)
- `src/app/app.css` ~87 : `html:not(.px-police-partout) .px-hote-labo { font-family: -apple-system… }` impose la police système aux ploxions du labo. RS-7 veut ses polices.
- Le labo sert maintenant le bion des polices : **`https://labo.j0bot.ch/px/bion-app/jOSPolice.js`** (200, CSS compris). `jOSPolice.actuelle()` = sa police (`{nom,url}`), `titresActuels()` = celle des titres, `parPloxion()` = la police de chaque ploxion, `reglage()` = interlettrage/interligne/graisse. Il lit le boxion `ui/police`, `ui/police-titres`, `ui/police-pour` (2,5 s après le chargement, si `jOSBoxion` est authentifié).
- ⚠ les `url` sont **relatives** au labo (`/px/boxion/file/<id>`, `/fonts/…`) : dans ploxi0n, les préfixer par `https://labo.j0bot.ch` avant `new FontFace`.
- L'écriture du thème (data-police, Monocraft, ChillTekk…) : `jOSXerDoc.police(ecriture)`. Mode chill-tekk = une police pour tout ; sinon la police de chaque ploxion.

### ⚠ Les koins des ploxions : RIEN dans ploxi0n (RS-7, 23.11 : « tous les ploxions de ploxi0n n'ont pas du tout les koins, y a rien, donc il faudrait tout inclure »)
Ce que j'ai lu (sans tester sur l'iPhone, c'est ton lot) :
- `src/main.js` ~834 : `creerKoins({ actif: () => mode === 'organique' || mode === 'xerboxion' || prefs.koins })` : en chill-tekk (le mode par défaut), **aucun koin**. RS-7 veut les koins partout : `actif` toujours vrai (ou au moins dès qu'un ploxion est ouvert).
- Le koin △ (`actions.koins`) ouvre `xerkion-perso-koin-ion` ou signale « pas encore de koin pour cette vue » : il n'affiche **pas** les actions du ploxion. Au labo, les koins d'un ploxion = `jOSApps[id].describe().items` dont `act.port` est posé (`ploxion.<id>.cmd`, payload), lancés par `jOSPorts.emit(port, payload)`. Le bion `jOSXerkoin` (`/px/bion-app/jOSXerkoin.js`, 200) les lit déjà : `X.pour(id)` → `{ cells, acts }`, `X.lancer(id, act)`. `xerkoinCourant()` (~825) existe mais ne sert que dans la bande ouverte : le brancher sur tous les ploxions, dans tous les modes.
- `describe()` est appelé **sans contexte** : un ploxion qui lit son état monté rend parfois une liste vide tant qu'il n'est pas monté ; relire `describe()` après `mount` (et sur `jOSPorts` `ploxion.<id>.describe:changed` s'il existe), pas une seule fois.
- Vérifier aussi que `jOSPorts` existe dans la page de ploxi0n : sans lui, `X.lancer` ne fait rien.
RS-7 (coord, 23.11) : « je veux que la musique soit la meilleure app du xerboxion entier, et envoyer les bails pour ploxi0n, pour avoir ce xer magnifique ». Ce lot est écrit pour l'agent qui teste et construit ploxi0n (RS-1 ne teste pas l'app).

**Déjà dans ploxi0n sans build** (les vues des ploxions viennent de labo.j0bot.ch ; recharger suffit) :
- **la musique** (`/js/musique.js`, ploxion musique) : tes fichiers d'abord pour TOUTE source (YouTube Music, Spotify ; le titre et l'artiste cherchés n'importe où dans le nom du fichier, jamais un album de plus de 25 min) ; en chill-tekk, le mp3 se télécharge dès le clic et le lecteur bascule sur le fichier au même endroit ; un circuit audio commun (`window.jOSAudio`, `jOSSound.analyser`) que tous les visualiseurs écoutent ; `jOSMusique.elementAudio()`, `.joueFichier()`, `.audioCommun()` ; xb son (le lecteur en service sur W11, `/musique/telecommande`).
- **kionique** : la télécommande pilote le lecteur commun, ses kions jouent leur playlist Spotify dans le lecteur (plus de Premium).
- **lapin douady** : chaque titre de tes fichiers trouve sa fractale (déterministe, ~85 octets par titre, `xb:fractale:titres`), la transition de 2 s, les kicks et les graves dans le zoom, la graine et les couleurs ; glisser un titre de la musique dessus ; l'interface refaite (une rangée en bas).
- **le ploxion font** : importer des polices (zip), le catalogue (Lexend Deca, Readex Pro, Atkinson Next, Andika, Comic Neue ; 17 défoncées), le mélange titres/texte, la taille jusqu'à 300 %, une police par ploxion ou pour tout le xer ; Monocraft pour toutes les commandes `/…`.
- **le ploxion skin** : l'éditeur 64×64, la garde-robe (`xb:mc:garde-robe`, boxion `compagnon/garde-robe`), un lien Skindex, le nom du perso à part du pseudo (`jOSCompagnon.nom`).
- **coord** : les mots du xerboxion en glyphes du carnet (xerboxion reste écrit, exprès ; xeroction = son logo), la fiche au survol, la définition du wiki dans un koin, `[mot]` et `[mot ploxion]` (le kion en 3D), le xerploxion d'un ploxion dans un koin ; les captures en grand.
- **messages** : répondre, copier, effacer, les réactions en glyphes, joindre ton skin ou une minimap.

**À porter dans l'app** (si l'app dessine elle-même ces choses) :
1. **les polices** : servir `/fonts/lexend.woff2`, `atkinson-*.woff2`, `opendyslexic-*.woff2`, `/fonts/catalogue/*.woff2` et `/fonts/monocraft.ttf` depuis le labo (comme les images et les sons, `45773e5`) ; la police choisie (`xb:police`, `xb:police:perso`, `xb:police:partout`, `xb:police:titres`) appliquée aussi au xer natif (la bande des koins, l'accueil) ; les commandes `/…` en Monocraft.
2. **le lecteur sur iPhone** : `musique.js` tourne dans la vue ; vérifier que l'audio de tes fichiers continue écran verrouillé (la session audio d'iOS, la lecture en arrière-plan) et que le kion musique montre son lecteur (`_mise_en_kion_bion`, face « ses koins »).
3. **le perso** : `perso-alien.js` lit le skin choisi (`xb:mc:skin:<rs>`, puis le boxion `compagnon/skin-<rs>`) avant celui du pseudo, et le nom `xb:compagnon:nom`.
4. **les fenêtres** : sans objet au téléphone (le double-clic qui prend la place libre, la taille moyenne d'ouverture sont du bureau).

## Build du 22.11 à 00:00
Lancé le 21.11 vers 06:35 (Zurich), sur le go de RS-7 (« Go push », dans la session) : 520 tests, vite build sans erreur, origin et forge vérifiés à jour avant de pousser.
Ce premier build a été annulé 33 s plus tard par celui d'une autre session (la 0.99.66 avec les widgets et les notifs riches, branche glob/youthful-noether-v9xlop : même groupe de concurrence ios-testflight, le dernier build lancé annule l'autre). Fusion, jamais le plus récent qui gagne : sa branche (le README du build par commit) est fusionnée dans le lot, et la 0.99.67 part avec `[widgets]` `[notifs]`, pour ne pas perdre ce que sa 0.99.66 apporte.
Relancé à 06:44 (Zurich) sur `a1cda04` (la fusion, et le trippion automatique de #2291) avec `[build] [widgets] [notifs]` : iOS TestFlight et APK Android au vert à 06:49.
En **0.99.67**, sur `glob/coord-dans-app`, à pousser avec le go de RS-7. Avant de commencer (21.11, 01:00 Zurich), origin avait un commit de plus : `5cbd221`, le merge de la PR #6 du 18.11, dont les deux parents étaient déjà dans le lot ; fusionné sans changer un fichier (`4a96ea1`). Ce qui part, dans l'ordre :
- `950b643` **la bande des koins collée au bas, entre les deux koins** (RS-7 coord #2234, ses captures de la 0.99.66 : la bande flottait au-dessus du bas sur l'accueil et les réglages, un fond noir vide dessous, et recouvrait les cartes « en arrière-plan » et le champ « chercher un réglage »). La cause : le format du koin ouvert (`data-ouvert="compact"`, posé à l'ouverture dans un ploxion) restait après la fermeture et gardait la bande montée. Il part à la fin de la fermeture, et la bande ne monte que koins ouverts. L'accueil s'arrête au-dessus de la bande comme un ploxion (`html.px-koins #ploxi0n.px-mode-accueil`), l'indicateur d'accueil compté une seule fois (le champ des réglages et du marketplace, le curseur du temps de la map) ; les mini docks juste au-dessus. Les bulles se posent au-dessus de la bande, plus sur l'en-tête ; △ dit « △ : pas encore de koin pour cette vue ». Vérifié au faux iPhone (`parcours-bande-bas.mjs`).
- `37647c5` **les icônes à l'Apple, le style de base** (#2227-2229) : le carré arrondi d'iOS (la super-ellipse, rayon 22,37 %, coins lissés), un fond sombre, le glyphe au trait des xers du Figma (contours emboîtés, traits fins et pâles), dans la couleur de sa palette ; à l'accueil (la grille et les noms d'un écran d'accueil d'iPhone : 60 px, la police du système, une ligne), aux docks, au marketplace, dans les réglages et les installés, au xer xerboxion. xerboxion et glyphe seul restent au choix (⚙ › Apparence) ; le xerboxion d'avant passe une fois à l'Apple. Les ploxions de l'app qui tombaient tous sur le téléphone ont leur glyphe (le passé, système, proche, autour, ambiances, inviter). Le clip d'écran d'accueil d'iOS reçoit un carré plein (iOS pose son masque). Vérifié au faux iPhone (`parcours-icones-apple.mjs`).
- `acc4d56` **le mode xerbot devient le mode xeroction** (#2221) : un seul mode, qui garde le monde physique (le contrôleur, la blouse, le Bluetooth, la maison, la lampe, le NFC, le bus xerbot du labo, qui garde son nom). Un « xerbot » rangé passe tout seul à « xeroction » : les préférences, un xer d'avant, le modèle, un vieux widget, `ploxi0n://xer/xerbot`.
- `08cde60` **le mode xerboxion du 20.11 réconcilié** (#2120, `c5fbad1` sans son trou) : en xerboxion, les koins toujours, le dock s'efface, les koins dessinés avec les glyphes de l'alien (`xb:alien:glyphes`). UNE seule bande entre les koins, celle de l'app : `koin-trou.js` n'est pas revenu, et la bande qu'un ploxion du labo pose dans le trou (`.tsk-trou`, jOSTsoins) s'efface en mode koin ; ses actions restent dans le koin ouvert (le xerkoin). Vérifié au faux iPhone (`parcours-xerboxion-koins.mjs`).
  - côté labo (sans build, pour RS-1) : dans ploxi0n en mode koin, jOSTsoins n'a plus besoin de dessiner son trou (il est caché) ; ailleurs rien ne change.
- `3c3ae79` **les réglages en koins depuis le koin gauche** (#2203) : une case ⊞ sous le trion et le wormion ouvre une grille de koins qu'un toucher bascule : à jour tout seul, fréquence (1 h, 6 h, 24 h), les bions aussi, vérifier (la réponse dans le koin), l'haptique, le calme, la patine, le thème vivant, la télécommande, la barre du clavier ; installés ; ⊞ tous les réglages. Vérifié au faux iPhone (`parcours-reglages-koins.mjs`). Et un test du terrax qui attendait 30 ms fixes, rendu stable.
- `45773e5` **les sons des ploxions du labo** (#2114) : un `new Audio('/…')` ou un `audio.src = '/…'` hors de la page vise labo.j0bot.ch, comme les images (il visait capacitor://localhost : aucun son) ; les fichiers de l'app, les adresses complètes, `data:` et `blob:` ne bougent pas.
- `769e767` la version 0.99.67 (package.json, package-lock.json, `VERSION`, les nouveautés en glyphes, la feuille de route, les tsoins du nexus).
- `f3681c3` **les liens CFF** (RS-7 coord #2258 : « que les liens SBB CFF s'ajoutent automatiquement dans mon calendrier, des notifs de départ de là où je suis ») : un lien `a.sbbmobile.ch/s/…` (ou le texte que l'app CFF partage) collé dans ⌕ chercher (« ⇄ ajouter ce trajet ») ou reçu par `ploxi0n://cff?lien=…` (une action « partager » de Raccourcis : Ouvrir l'URL `ploxi0n://cff?lien=` + l'entrée) devient un évènement du calendrier de l'app (le ploxion calendar du labo, `/px/calendrier/evenement`, par le relais du mode connecté ; titre « Lausanne → Genève », lieu la gare de départ, le lien en note) et une notification locale de départ : l'heure du train moins le chemin jusqu'à la gare si l'app connaît ta position et la gare (à pied jusqu'à 2,5 km, sinon 25 km/h ; 2 h au plus), sinon 15 min avant. Le lien court se déplie par le HTTP natif, sans le jeton du labo. Lus : le texte (fr, de, it, en), le site des CFF (`stops`, `date`, `time`, `moment` ; l'ancien `von`, `nach`, `datum`, `zeit`).
  - côté labo (RS-1, l'analyse du lien) : si `/px/calendrier/evenement` renvoie `lat` et `lng` (la gare géocodée), l'app calcule le chemin depuis là où tu es ; un point d'API qui déplie et lit un lien CFF côté serveur pourrait remplacer le dépliage natif. Sans compte au labo, pas d'évènement, mais le rappel quand même.
- `957421f` **le chill-tekk plus fin et plus vivant** (#2243 : « faut améliorer le xer de ploxi0n, pck je suis en mode chill-tekk et j'adore ») : les traits des glyphes de la bande et des koins affinés (le trait du Figma), la lueur adoucie, une respiration lente (de l'opacité, en CSS) sur les deux koins et le ploxion où tu es ; rien en mode Calme ni avec « Réduire les animations ».
- **en trippion, tout se met à jour tout seul** (RS-7 coord #2291, 06:05 : « tout est automatique quand t'es dans le trippion, c'est la machine à tsoins qui se synchronise au LSDION ») : pendant un voyage (`xb:trip` a un t0), l'automatique est forcé, une vérification part dès le départ (le t0 plus récent que la dernière vérification, ou l'évent `xb:trip:depart`), puis toutes les 15 min, sans bandeau ; la ligne « ∿ en trippion » dans ⚙ › Ploxions. Ajouté au lot quand le build a été relancé (les vérifications passent par les ETag : un 304 par ploxion inchangé).
  - côté labo (RS-1, plus tard) : le ploxion trip lance `window.dispatchEvent(new Event('xb:trip:depart'))` à « ◐ partir », pour que la vérification parte tout de suite (sans lui, au plus tard 5 min après).
Tests : `npm test` deux fois tout vert (519 tests), `npm run build` sans erreur ; aucune nouvelle dépendance, pas de Swift ni de Kotlin. Le commit de tête ne porte pas `[build]` : à poser au lancement, comme le 21.11.
- Le vrai lien court de l'app CFF (a.sbbmobile.ch/s/…, testé sur celui de RS-7 du 21.11) ne porte que le jeton HAFAS : ploxi0n le fait déplier par le labo (GET /px/sbb/trajet), qui rend les heures, les gares et la position de la gare de départ (le rappel « pars maintenant »).

## Build du 21.11 à 00:00
Lancé le 21.11 vers 00:30 (Zurich), sur le go de RS-7 (coord #2214 « build à lancer de ploxi0n »), en **0.99.66**. Au moment de pousser, GitHub avait avancé : la branche contenait `main` en 0.99.65 (0.99.51 à 0.99.65, fusionnée par RS-7 le 18.11, PR #6), alors que ce lot était parti de la 0.99.50. Le build tel quel aurait fait reculer l'app de quinze versions. Ce qui part donc :
- la 0.99.65 de GitHub telle quelle, plus l'icône du xeroction (`4ff1962`) et la barre ∧ ∨ ✓ coupée (`9ab49b3`) ;
- la bande entre les koins de nouveau toujours là, comme en 0.99.57 : la fusion du 18.11 avait remis son `hidden` (le test 0.99.57 le disait) ;
- un test de xerbot qui échouait au hasard (deux `Date.now()`), rendu stable ;
- 496 tests passés deux fois, vite build sans erreur.
Mis de côté (`4e61e6d`) : le relais `24ec99a`, déjà dans la 0.99.61 ; le mode xerboxion `c5fbad1` (le trou entre les koins), à réconcilier au prochain lot avec la bande de la 0.99.57 et de la 0.99.60, qui occupe la même place.
- `24ec99a` le relais natif pose `Content-Type: multipart/form-data` pour un FormData (src/marketplace/depot.js). Sans lui, Capacitor 8 (`CapacitorUrlRequest.setRequestBody`) ne pose aucun corps : coord répondait « rien à envoyer » (#1987, #2099) et les originaux de la galerie n'arrivaient pas dans le boxion (39 sur 52). Le natif fabrique le boundary.
  - côté labo, déjà en ligne sans build : coord envoie un message sans fichier en JSON.
- `9ab49b3` la barre ∧ ∨ ✓ d'iOS (la barre d'accessoires de WebKit) est coupée de base : sur iOS 26 elle flottait par-dessus la bande de koins du bas dès que le clavier s'ouvrait (#2128, « je ne peux pas utiliser les koins là »). Le plugion Keyboard la coupe à son chargement (il n'a pas de clé de config pour elle) ; c'est l'app qui la rallumait (réglage `barreClavier`, allumé de base depuis la 0.23). Défaut coupé + une bascule unique des réglages déjà rangés (marque `barreClavierVue`) ; ⚙ › Navigation la rallume ; natif seulement, jamais d'erreur. `Keyboard.resize = native` écrit en clair dans capacitor.config.json (c'était déjà le défaut : la vue web rétrécit au-dessus du clavier, la bande reste visible, la capture de #2128 le montre). Vérifié : tests node + faux iPhone (au démarrage un seul `setAccessoryBarVisible({ isVisible: false })`, pareil après relance avec des réglages d'avant).
- `4ff1962` l'icône de base de l'app = le logo du xeroction (#2127 ; le SVG de RS-7 dans docs/look/xeroction.svg). Rendu par Chromium (la balade) en 1024 × 1024 : fond noir, le glyphe ×5 (630 × 600 px) centré, 197 px de marge sur les côtés et 212 px en haut et en bas. La base en RGB sans canal alpha (l'App Store refuse l'alpha) ; la sombre et la teintée en transparence, comme avant ; mêmes noms de fichiers, même Contents.json ; un test garde la forme du catalogue (tests/icone-app.test.mjs).
- `c5fbad1` le mode xerboxion devient tout le xer des koins (#2120) : les koins toujours (comme en organique, le dock s'efface) ; le trou entre les deux koins du bas toujours comblé (src/app/koin-trou.js, le dessin de jOSTsoins : trapèze renversé à trapèzes emboîtés, la hauteur des koins). La bande qu'un ploxion pose lui-même (jOSTsoins, coord) fait foi : sous les koins, cachée pendant qu'ils s'ouvrent. Sinon la bande auto du ploxion (jOSXerkoin.pour ; un triangle lance son action, jOSXerkoin.lancer), au-dessus de l'indicateur d'accueil, et le ploxion s'arrête au-dessus du trou ; à l'accueil le wormion adapté, un toucher ouvre les koins. Les koins dessinés avec les glyphes de l'alien (xb:alien:glyphes : k1, k2, k3, trait, traitI). Le panneau du mode le dit en une ligne. Chill-tekk, organique, xerbot : rien ne change.
  - côté labo (sans build, pour RS-1) : jOSTsoins mesure le koin avec getBoundingClientRect, agrandi par l'ouverture (×3,2), et redessine un trou géant (offsetWidth/offsetHeight donnent la vraie taille) ; sa bande descend à 4 px du bas, sous l'indicateur d'accueil de l'iPhone (28 px au-dessus du bas suffiraient).

## Pour un prochain build

### Le prochain lot (à préparer sur le dernier origin, voir plus haut)
- (prêt, commité, pas poussé) **l'icône de l'app : ton logo de xeroction en violet** (RS-7 coord #2127 et #2368 : « je veux que l'icône de l'application soit mon logo dans cette couleur, c'est le logo de ce build LSDION ») : l'icône alternative `AppIcon-Xeroction` (Assets.xcassets, trois images 1024 : la base, la sombre, la teintée ; nommée dans `ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES`, Debug et Release), `PloxiApple.icone` / `iconeActuelle` (AppDelegate.swift, `setAlternateIconName`), `src/natif/icone-app.js` et sa rangée dans ⚙ › Apparence, au palier xeroction seulement. Le Swift n'est compilé que par la CI : à vérifier au premier build (si l'icône alternative casse le build, retirer la ligne du pbxproj suffit).
- (prêt, commité sur `glob/coord-dans-app`, pas encore poussé) **la voie dans le rappel de départ** (RS-7, 21.11 06:38 : « pour les voyages, le plus important c'est de donner la voie, genre voie 4 ») : le labo rend `voie` et `voie_arr` pour chaque étape (App\Support\VoiesSbb, l'horaire public) ; le rappel devient « ⇄ 06:34 · voie 4 · Lausanne », la bulle dit la voie. Un chiffre = une voie, une lettre = un quai (`voieLib`).
- (le lot du 22.11 a pris les quatre points d'ici, plus les icônes à l'Apple et la bande collée au bas : voir « Build du 22.11 »)

### Le widget calendrier (RS-7 coord #2258 : « un widget calendrier pour ploxi0n »)
Pas dans un lot sans Swift : un widget iOS vit dans l'extension `PloxionWidgets` (WidgetKit, compilée seulement par le build `[widgets]`, option `PLOXI0N_WIDGETS`). La marche à suivre, en un seul lot :
1. Les données : l'app écrit les évènements à venir (les 8 prochains : titre, début, fin, lieu, couleur) dans ses Préférences, sous une clé `ploxi0n.agenda`, comme les autres widgets (`ploxi0n.px-widgets`, src/natif/widgets-ploxions.js : `ecrire(cle, texte)`), à chaque changement du calendrier de l'app. AppDelegate copie déjà une liste de clés dans l'App Group `group.ch.j0bot.ploxi0n` puis appelle `WidgetCenter.shared.reloadAllTimelines()` (la boucle `for k in ["ploxi0n.epingles", …, "ploxi0n.carte"]`) : y ajouter `"ploxi0n.agenda"`.
2. Le Swift, dans l'extension : un `Widget` de plus (`kind: "ploxi0n.agenda"`), un `TimelineProvider` qui lit la clé, une entrée par évènement à venir (la timeline change à chaque début d'évènement) ; les tailles petite (le prochain : l'heure, le titre), moyenne (les trois prochains), et le widget de l'écran verrouillé (accessoryRectangular : le prochain départ). Le trait du Figma pour le glyphe (un SVG rendu en PNG par l'app, comme `glyphePng` des widgets des ploxions).
3. Un toucher : `ploxi0n://px/calendrier?ev=<id>` (l'app s'ouvre sur l'évènement), le lien déjà routé par `brancherLiens`.
4. Tests : node pour la clé écrite (un faux `ecrire`), puis le faux iPhone ; le Swift relu ligne par ligne (pas de Mac ici).



### Changer l'icône depuis ploxi0n (#2127 : « je veux changer l'icône de l'application depuis ploxi0n, pck je suis un xeroction »)
Pas dans le lot du 21.11 : iOS ne le permet que par `UIApplication.setAlternateIconName`, donc du Swift, qu'on ne compile pas ici. La marche à suivre, en un seul lot :
1. Les icônes : dans `ios/App/App/Assets.xcassets/`, un jeu par icône alternative, de la même forme que `AppIcon.appiconset` (un Contents.json à trois images 1024 × 1024 : la base en RGB sans alpha, la sombre, la teintée). Par exemple `AppIcon-Losange.appiconset` = l'ancienne icône (les trois PNG d'avant `4ff1962` : `git show 4ff1962^:ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`, idem pour `AppIcon-sombre.png` et `AppIcon-teinte.png`). Une nouvelle icône : une page HTML de 1024 × 1024 (fond plein, le SVG centré) passée à la balade (`--taille 1024x1024 --capture …`) ; la sombre et la teintée : la même page rendue sur noir et sur blanc, puis la transparence calculée pixel par pixel (alpha = 255 − (blanc − noir), couleur = noir × 255 / alpha).
2. Le build : Xcode n'embarque un jeu alternatif que s'il est nommé dans le réglage de build `ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES` (les noms séparés par des espaces, ex. `AppIcon-Losange`) de la cible App. Le poser par fastlane (gem xcodeproj : un `def ajouter_icones` appelé dans la lane `beta`, comme `retirer_ar`), jamais à la main dans le .pbxproj. actool écrit alors tout seul `CFBundleIcons › CFBundleAlternateIcons` dans l'Info.plist compilé : rien à ajouter dans `ios/App/App/Info.plist` (la voie à la main, `CFBundleAlternateIcons` + des PNG 120 et 180 px hors du catalogue, est l'ancienne façon).
3. Le Swift, minimal, dans `PloxiApple` (AppDelegate.swift, le plugion déjà enregistré par PloxionVC) : deux entrées dans `pluginMethods`, `CAPPluginMethod(name: "icone", returnType: CAPPluginReturnPromise)` et `CAPPluginMethod(name: "iconeActuelle", returnType: CAPPluginReturnPromise)`, et :
   ```swift
   @objc func icone(_ call: CAPPluginCall) {
       let nom = call.getString("nom") ?? ""   // "" : l'icône de base (le xeroction)
       DispatchQueue.main.async {
           guard UIApplication.shared.supportsAlternateIcons else { call.reject("icônes alternatives indisponibles"); return }
           UIApplication.shared.setAlternateIconName(nom.isEmpty ? nil : nom) { e in
               if let e = e { call.reject(e.localizedDescription) } else { call.resolve() }
           }
       }
   }
   @objc func iconeActuelle(_ call: CAPPluginCall) {
       DispatchQueue.main.async { call.resolve(["nom": UIApplication.shared.alternateIconName ?? "", "possible": UIApplication.shared.supportsAlternateIcons]) }
   }
   ```
   iOS affiche toujours sa petite alerte « Vous avez modifié l'icône de ploxi0n » (aucune API publique ne la tait) ; l'app doit être au premier plan.
4. Le JS : `src/natif/icone-app.js` avec `changerIcone(nom)` et `iconeActuelle()`, par le `PloxiApple` de `src/natif/plugins-app.js` (le plugion n'est jamais rendu d'une fonction async : `surPromesse()`, `src/natif/plugin-sur.js`) ; hors iPhone ou sur un build sans la méthode : « pas possible », sans erreur. Tests : node avec un faux PloxiApple, puis le faux iPhone (extraire-plugins.cjs lit les méthodes dans le Swift).
5. Le réglage : ⚙ › Apparence (`section('apparence', …)` dans `src/app/reglages.js`), une rangée « L'icône de l'app » : les icônes en petites tuiles (xeroction, losange…), la tuile active marquée (`iconeActuelle`) ; montrée seulement au palier xeroction (`compte.etat().palier === 'xeroction'`, le rang affiché dans ⚙ › Compte). Un bouton = son nom.
6. Sans Swift maison : un plugion communautaire (`@capacitor-community/app-icon`), mais c'est une dépendance npm et un paquet SPM de plus, à vérifier pour Capacitor 8 ; les dix lignes dans PloxiApple restent plus sûres pour un build par jour.

### Le logo du xeroction ailleurs dans l'app (proposé, pas changé)
- L'écran de démarrage (`ios/App/App/Assets.xcassets/Splash.imageset`, trois PNG 2732 × 2732, montré par LaunchScreen.storyboard en scaleAspectFill) est encore l'ancien losange noir sur fond blanc : l'app s'ouvre sur un écran blanc avant l'écran de chargement sombre. À passer au xeroction sur noir (même rendu par la balade, glyphe vers 20 à 25 % de la largeur : l'aspect fill rogne les côtés sur iPhone).
- Le glyphe xeroction de l'interface (`src/app/glyphes.js`, le ✕ au trait des koins, la case « toi ») : à redessiner d'après le SVG, pour que l'icône et le koin aient la même forme.
- `public/icons/ploxi0n.svg` (l'icône de l'onglet) et `public/icons/ploxi0n-1024.png` (la pochette de l'écran verrouillé, src/natif/lecteur.js) : encore le losange.
