# ploxi0n sur CarPlay

- **0.99.31 (07.11)** : RS-7, « ploxion sur CarPlay » (une photo de CarPlay dans sa voiture : Plans, Spotify, Téléphone). Les potes et les
  ambiances, derrière l'option de build `PLOXI0N_CARPLAY`.
- **02.12** : Apple accorde au compte de RS-7 le droit **« CarPlay Audio App »** (`com.apple.developer.carplay-audio`). RS-7 : « bonne nouvelle ».
- **0.99.103 (04.12, branche `glob/carplay`)** : la **musique hors ligne** dans la voiture (les sons téléchargés, jamais YouTube Music) : les
  listes, puis les titres, puis le lecteur « À l'écoute » de CarPlay.

## Ce qu'Apple permet (et pas)

- **CarPlay n'affiche jamais une page web.** Les ploxions tels quels (du HTML dans une WebView) ne peuvent pas aller sur l'écran de la voiture.
  Une app n'y a droit qu'aux **gabarits** d'Apple : des listes, des onglets, des grilles, le lecteur audio, des alertes, selon sa catégorie.
- **L'autorisation est accordée par catégorie.** ploxi0n a la catégorie **audio** : listes, onglets, grilles, alertes, recherche et le lecteur
  « À l'écoute » (`CPNowPlayingTemplate`). Jusqu'à 4 gabarits empilés au-dessus de la racine.

## Ce qu'on voit dans la voiture

| onglet | ce qu'on y voit | toucher |
| --- | --- | --- |
| **Musique** (0.99.103, le premier) | les listes gardées sur le téléphone (Hors ligne), « 12 titres » ; l'indicateur ▸ sur celle qui joue | ouvre la liste : ses titres (« artistes · 4:05 », ▸ sur le titre en cours) ; un titre la lance à partir de lui, puis « À l'écoute » |
| **Potes** | les rendez-vous, puis les potes de Proche qui partagent leur position : « RS-3 · 120 m au nord-est · à l'instant » | l'itinéraire en voiture dans **Plans**, sur l'écran de la voiture |
| **Ambiances** | pluie, vent, vagues, feu, orage, ruisseau, bruits rose et brun ; « ■ tout couper » quand quelque chose joue | lancer / couper le son |

« À l'écoute » est le lecteur d'Apple : le titre, les artistes, la barre de temps, ⏮ ⏯ ⏭ (et les boutons du volant). La liste boucle ; un titre
absent du téléphone est sauté. Pas de pochette (les sons gardés n'en ont pas). Quand la musique joue, CarPlay ajoute lui-même le bouton
« À l'écoute » en haut des listes.

## Comment c'est construit

### La musique est lue par le Swift, pas par la page

La lecture du téléphone (le ploxion **Hors ligne**, `src/lot/hors-ligne.js`) est un `<audio>` dans la WebView. Pour la voiture, ce chemin ne tient pas :

1. **La voiture peut lancer l'app toute seule** (iPhone verrouillé dans la poche, app tuée) : iOS ne crée alors que la scène CarPlay, jamais celle
   de l'iPhone ; donc ni WebView, ni page, ni JS. Personne pour jouer.
2. **Une page en arrière-plan est suspendue par WebKit** : même quand l'app tourne, un « joue ce titre » envoyé au JS pendant que l'iPhone est
   verrouillé peut n'arriver qu'au prochain réveil de la page.
3. Le lecteur d'Apple veut une **session audio active, non mélangée** (`AVAudioSession` `.playback` sans `.mixWithOthers`) tenue par l'app.

Donc **le Swift joue lui-même les fichiers du téléphone** (`AVPlayer`), et la page reste maîtresse de la bibliothèque :

- `src/bions/carplay.js` **`musiqueCarPlay(listes, titres)`** : la bibliothèque pour la voiture, seulement les titres déjà descendus, dans l'ordre
  de la liste (500 par liste au plus) : `{ v: 1, listes: [{ id, nom, titres: [{ titre, artistes, album, duree, fichier }] }] }`.
- `src/natif/carplay-natif.js` : `creerCarPlay({ musique, surMusique })` l'envoie au Swift (**`PloxiCarPlay.musique`**) dès qu'elle change
  (un titre gardé, une liste retirée), branché ou pas. Jamais avant que Hors ligne ait vraiment relu son boxion (`lu()`) : une erreur de lecture
  n'efface pas la bibliothèque de la voiture.
- Le Swift (`PloxiMusiqueVoiture`, `AppDelegate.swift`) la **garde** (UserDefaults `ploxi.carplay.musique`) : une voiture qui lance l'app sans la
  page a déjà ses listes. Il les dessine (`PloxiCarPlayScene` : `CPListTemplate` des listes → `CPListTemplate` des titres →
  `CPNowPlayingTemplate.shared`) et les joue (`AVPlayer`, `MPNowPlayingInfoCenter`, la télécommande).
- **Une musique à la fois.** Le Swift dit ce qu'il joue (l'événement **`musique`** `{ etat: joue | pause | arret, liste, i, titre }`) : quand la
  voiture joue, la page met en pause Hors ligne et le lecteur commun du labo (`jOSMusique`). Quand on touche ▶ dans Hors ligne sur l'iPhone, la
  page appelle **`PloxiCarPlay.musiqueArreter`** : le lecteur natif s'arrête et rend la session.
- **La télécommande partagée** (`PloxiTelecommande`, toujours compilée) : les cibles de `MPRemoteCommandCenter` ne sont inscrites **qu'une fois**
  (avant, `PloxiApple` les inscrivait ; un deuxième lecteur qui inscrit les siennes = deux sauts par toucher). Chaque commande va au lecteur natif
  tant qu'il tient la musique, sinon à la page (l'événement « lecture » de `PloxiApple`, comme avant). Tant que le lecteur natif **joue**,
  `PloxiApple.lecture` et `lectureFin` ne touchent ni « À l'écoute » ni la session ; si la page se met à jouer quand lui est en **pause** (un
  ploxion Spotify, par exemple), elle reprend la main et le lecteur natif s'arrête.
- **Lisible iPhone verrouillé** : l'app chiffre ses fichiers en « Complete » (illisibles 10 s après le verrouillage). Le dossier
  `Documents/musique` et ses fichiers passent en « jusqu'au premier déverrouillage », comme la base (au lancement de l'app, et à chaque
  bibliothèque reçue). Les sons ne sont pas des données sensibles.
- **Le dossier de l'app change avec les mises à jour d'iOS** (`…/Application/<UUID>/Documents`) et Hors ligne gardait le chemin complet : le Swift
  recale tout chemin sur le `Documents` du moment, et la page aussi (`relocaliser`, la racine lue par `Filesystem.getUri`). Sans ça, les titres
  gardés avant un build TestFlight risquaient de ne plus se lire après.
- **L'iPhone lui-même** : Hors ligne publie maintenant l'état et la position dans Media Session (`playbackState`, `setPositionState`, `seekto`) :
  l'écran verrouillé (et la voiture, quand c'est l'iPhone qui joue) montre la pause et la barre de temps ; avant, toujours « joue », sans durée.

### Les scènes (Capacitor 8) : la voie choisie

- L'app **utilise déjà les scènes** : `SceneDelegate` (la fenêtre de l'iPhone, `PloxionVC`) et le `SceneDelegateProxy` de Capacitor 8. On n'y touche
  pas : le cycle de vie de la page reste celui qui marche. La scène CarPlay est **un autre rôle** (`CPTemplateApplicationSceneSessionRoleApplication`)
  avec son propre délégué (`PloxiCarPlayScene`, un `CPTemplateApplicationSceneDelegate`), qui ne crée ni fenêtre ni pont Capacitor.
- **Corrigé** : `AppDelegate.application(_:configurationForConnecting:options:)` rendait `SceneDelegate` pour **tous** les rôles. La voiture
  n'aurait jamais atteint `PloxiCarPlayScene` (la 0.99.31 n'a jamais été construite avec CarPlay, ça ne s'était pas vu). Maintenant le rôle
  `carTemplateApplication` reçoit la configuration « CarPlay » (`CPTemplateApplicationScene` + `PloxiCarPlayScene`).
- `UIApplicationSupportsMultipleScenes` passe à **vrai** dans les builds CarPlay : c'est ce que demande Apple dès qu'une app déclare une scène iOS
  et une scène CarPlay. Sur iPhone rien ne change.
- **La boîte noire** (`ploxi0n.lancement`, AppDelegate) : un lancement par la voiture seule ne démarre jamais la page, il aurait compté comme un
  plantage (deux fois de suite : le mode sûr). La scène CarPlay le note « voiture » quand aucune fenêtre d'iPhone n'est là ; la fenêtre de
  l'iPhone remet « en-cours » quand elle se crée.
- **Pourquoi l'autorisation et la scène ne sont pas écrites en dur** dans `App.entitlements` et `Info.plist` : un build sans l'autorisation dans
  son profil ne se signe plus, et la classe `PloxiCarPlayScene` n'existe qu'avec `PLOXI0N_CARPLAY`. `fastlane ajouter_carplay` les pose **au
  moment du build CarPlay** (la condition de compilation, `com.apple.developer.carplay-audio` dans `App.entitlements`, la scène et
  `UIApplicationSupportsMultipleScenes` dans `Info.plist`). Un build sans l'option est exactement celui d'avant (sauf la télécommande partagée,
  le dossier musique lisible verrouillé et l'état Media Session de Hors ligne, qui servent aussi sans voiture).

## Construire avec CarPlay

Trois façons d'allumer l'option (`.github/workflows/ios.yml`) :

- **`[carplay]`** dans le message du commit (avec `[build]`, sur une branche `glob/**`) ;
- l'entrée **`carplay`** du lancement manuel du workflow « iOS TestFlight » ;
- la variable du dépôt **`PLOXI0N_CARPLAY=1`** (Settings › Secrets and variables › Actions › Variables) : CarPlay dans **chaque** build.

fastlane lit alors le profil de l'app : s'il n'a pas `com.apple.developer.carplay-audio`, il le **régénère une fois** (match) ; s'il ne l'a
toujours pas, le build s'arrête avec un message clair (« coche CarPlay Audio App sur l'identifiant chez Apple »).

## Ce que RS-7 doit faire (une fois)

1. **Le portail Apple** : developer.apple.com › Certificates, Identifiers & Profiles › Identifiers › `ch.j0bot.ploxi0n` › l'onglet
   **Additional Capabilities** : cocher **CarPlay Audio App**, enregistrer. (Si elle n'apparaît pas là : Profiles › le profil App Store de
   `ch.j0bot.ploxi0n` › Edit › le menu « Additional Entitlements » › CarPlay Audio App. Dans ce cas, dire à l'agent : il faudra que match
   reprenne ce profil au lieu d'en créer un.)
2. **Le profil** : rien à faire à la main, le premier build `[carplay]` le régénère (ou : workflow manuel avec `regenerer_profil` et `carplay`).
3. Si CarPlay doit être dans tous les builds : la variable `PLOXI0N_CARPLAY=1`.
4. **Dans la voiture** : brancher l'iPhone ; l'icône ploxi0n apparaît dans CarPlay (sinon : Réglages › Général › CarPlay › la voiture ›
   Personnaliser).

## Tester

### Sur un Mac : le simulateur CarPlay de Xcode

1. `npm ci && npm run build && npx cap sync ios`
2. `bundle exec fastlane carplay_local` : le projet préparé comme un build CarPlay (la condition, l'autorisation, la scène), sans rien signer.
   **Ne pas commiter** ce que cette commande change (`project.pbxproj`, `App.entitlements`, `Info.plist`).
3. Ouvrir `ios/App/App.xcodeproj`, lancer sur un simulateur d'iPhone. Dans le simulateur : **I/O › External Displays › CarPlay** : la fenêtre de
   la voiture s'ouvre.
4. Sur l'iPhone simulé : Hors ligne, garder une playlist (il faut le compte et le réseau du labo). Dans la fenêtre CarPlay : Musique › la liste ›
   un titre : « À l'écoute » s'ouvre et joue.
5. Puis : tuer l'app, rouvrir seulement la fenêtre CarPlay (la voiture lance l'app seule) : les listes sont là, un titre joue.

Le simulateur ne vérifie pas le profil : l'autorisation dans `App.entitlements` suffit (à confirmer). Apple prévient que le simulateur imite mal
« À l'écoute » : pour la vraie lecture, l'app **CarPlay Simulator** (Additional Tools for Xcode) avec un vrai iPhone branché au Mac, ou la voiture.

### Sur Linux : le faux iPhone

`npm run build && npx vite preview --port 4173 &` puis
`node tools/faux-iphone/faux-iphone.mjs http://localhost:4173/ build/fi --script tools/faux-iphone/parcours-carplay.mjs`.
Le vrai `native-bridge.js` de Capacitor et `PloxiCarPlay` tel que le Swift le déclare (`poser`, `etat`, `musique`, `musiqueArreter`). Le parcours
garde une playlist de deux titres, vérifie la bibliothèque reçue par le Swift, que ▶ sur l'iPhone appelle `musiqueArreter`, et que la voiture qui
joue fait taire l'iPhone. Passé le 04.12 (les tests JS : 641 / 641).

### Dans la voiture (à cocher)

- [ ] iPhone verrouillé dans la poche, app tuée : brancher › ploxi0n › Musique › une liste › un titre : ça joue.
- [ ] ⏮ ⏯ ⏭ à l'écran et au volant ; la barre de temps avance ; ⏮ après 4 s revient au début du titre.
- [ ] Un appel, Siri : la musique reprend après.
- [ ] Sur l'iPhone, Hors ligne › ▶ : la voiture se tait, l'iPhone joue, « À l'écoute » suit.
- [ ] Débrancher : la musique s'arrête.
- [ ] Après une mise à jour TestFlight : les listes gardées avant jouent toujours.
- [ ] Potes et Ambiances comme avant (les ambiances demandent la page : « Ouvre ploxi0n sur l'iPhone » si la voiture a lancé l'app seule).

## Risques, et ce qui reste à vérifier sur Xcode

- **Le Swift n'est pas compilé ici** (pas de Mac). Relu ligne par ligne, cible iOS 15, Swift 5. À regarder en premier si le build `[carplay]`
  échoue : `UISceneSession.Role.carTemplateApplication`, `CPNowPlayingTemplate.shared` (`isUpNextButtonEnabled`, `isAlbumArtistButtonEnabled`),
  `CPListItem.isPlaying`, `CPInterfaceController.pop(to:animated:completion:)`, les observations KVO (`AVPlayerItem.status`,
  `AVPlayer.timeControlStatus`). Ce qui est hors `#if PLOXI0N_CARPLAY` (`PloxiTelecommande`, `PloxiApple`, `musiqueLisibleVerrouille`) passe dans
  **chaque** build : c'est la partie à vérifier d'abord.
- **La revue d'Apple** : une app audio ne devrait montrer que de l'audio. L'onglet **Potes** (qui ouvre Plans) pourrait être refusé à la revue de
  l'App Store (TestFlight interne n'est pas revu). Si ça arrive : le retirer des builds App Store.
- **iPad** : avec `UIApplicationSupportsMultipleScenes`, une deuxième fenêtre de ploxi0n est possible (deux ponts Capacitor). Rare ; à surveiller.
- **Le fondu de 12 s** n'existe que dans le lecteur de l'iPhone (la page) ; le lecteur de la voiture enchaîne sans fondu. Possible plus tard
  (deux `AVPlayer` et leurs volumes : en natif, le volume se règle).
- **La bibliothèque est dans UserDefaults** (500 titres par liste au plus). Pour des milliers de titres : un fichier JSON à la place.
- Les sons déjà téléchargés restent « Complete » tant que l'app n'a pas été ouverte une fois iPhone déverrouillé avec ce build (le lancement
  les corrige).
- Quand la voiture joue, un autre son d'un ploxion (WebView) peut s'y mêler (même session) ; quand elle est en pause, un ploxion qui se met à
  jouer la remplace.
- `MPNowPlayingInfoCenter` est aussi écrit par WebKit quand un `<audio>` de la page joue : si « À l'écoute » montre parfois le titre d'un
  ploxion pendant que la voiture joue, c'est là qu'il faut regarder.
