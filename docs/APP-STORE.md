# Publier ploxi0n sur l'App Store (la sortie du 1er janvier 2027)

## Les deux sorties du 1er janvier 2027 (RS-7, 23.12)

RS-7 : « quand je dis sorti le 1er janvier, c'est sorti le 1er janvier pour le mode xeroction et pour le mode bion aussi […] le mode App Store, ce sera le mode bion ».

Puis, le même jour : « je vais pas le sortir publiquement le mode xeroction, ça sera juste dans ma page d'installation du xerboxion […] uniquement les gens que j'ai invités pourront avoir le lien pour la
version xeroction […] la version publique actuelle de TestFlight, c'est censé être xeroction pour ceux qui sont amis ou qui ont reçu un code d'invitation, et sinon c'est le lien pour le TestFlight du mode bion ».

| | **le mode bion** | **le mode xeroction** |
| --- | --- | --- |
| c'est quoi | ce dont on est sûr : 31 ploxions qui marchent seuls | tout, et ce qu'on essaie |
| pour qui | tout le monde | **sur invitation** : les amis de RS-7, ou qui a reçu un code |
| où, iPhone | l'App Store, 1.0 ; avant, son lien TestFlight | TestFlight, 2.x : le lien public d'aujourd'hui |
| où, Android | plus tard | l'APK, derrière la même porte |
| le prix | gratuit le 1er janvier, 2 CHF dès le 2 | gratuit : TestFlight ne vend rien |
| ça dure | tant qu'il est en vente | **90 jours par build** : le 355 s'éteint vers le 23 mars, il faut en renvoyer un avant |

**Le mode bion s'ouvre sur l'accueil normal** (RS-7, 23.12). L'écran au téléphone couché, qui s'appelait aussi « mode bion », est un ploxion à part : « Écran couché ».

**Deux groupes dans TestFlight, un lien chacun** (App Store Connect › TestFlight ; c'est RS-7 qui le fait) :
1. Le groupe externe d'aujourd'hui devient « mode xeroction » : il ne reçoit que les 2.x (le 355). Lui mettre une limite de places (« Tester Limit ») : un lien TestFlight marche pour toute personne qui l'a, un
   ami peut le faire suivre, et Apple ne sait pas vérifier un code.
2. Un nouveau groupe externe « mode bion », avec son lien : il ne reçoit que les 1.0. Son premier build passe à la revue bêta d'Apple.
Un build mis dans le mauvais groupe refait « j'ai plus rien, vraiment rien » (23.12) : 1.0 = bion, 2.x = xeroction, toujours.

**La page d'installation** (elle n'est dans aucun dépôt que l'agent ploxi0n peut lire ; à faire avec RS-B) : elle montre à tous le lien du mode bion. Le lien du mode xeroction et l'APK **ne sont jamais dans la
page** : le serveur ne les donne qu'après avoir vérifié un ami connecté ou un code. Un code sert une fois, ou un nombre de fois choisi, et se retire. À partir du 1er janvier, le lien du mode bion est
celui de l'App Store.

**Pour l'APK**, une chose avant tout : **la clé fixe** (docs/ANDROID.md). Sans elle, aucune mise à jour ne se pose par-dessus : chacun devrait désinstaller, et perdre ses données. Il faut la créer
**avant** le premier APK donné à quelqu'un, et ne jamais la perdre.

### Le mode bion : ce qui est sûr, ce qui attend un vrai iPhone
La règle de RS-7, passée par RS-B le 23.12 : « c'est seulement les trucs qui sont vraiment sûrs que ça marche parfaitement. Si ça marche pas, on le met pas, simplement ».
- **Sûrs (19)** : que de l'app, essayés bouton par bouton (768) : journal-tsoins, tsoins-gestes, passe, epsylaeu, minuteur, horloge, synthe, piano, ambiances, couleurs, clickion, xp, cube-interieur,
  atelier-peaux, mes-xers, systeme, notifs, gestion, reglages-app.
- **À voir sur un vrai iPhone (12)**, parce qu'ils parlent à la caméra, à la radio ou à une autre app : tout est dans le **build 355**.

| ploxion | le geste qui suffit |
| --- | --- |
| scanner | viser une boîte de conserve, puis un appareil : il les nomme |
| autour | « me situer » : des lieux vrais, à la bonne distance |
| sante | autoriser : les pas du jour sont ceux de l'app Santé |
| galerie | les photos arrivent, une s'ouvre en grand |
| contacts, appel, appel-video | importer, appeler quelqu'un, puis FaceTime |
| proche | avec un deuxième téléphone : se voir, un message dans chaque sens, mode avion compris |
| reveil | dans deux minutes, téléphone en silencieux et verrouillé : il sonne |
| controleur | une lampe HomeKit ou WLED s'allume |
| bion-1, l'écran couché | bion-1 allumé sur le même Wi-Fi : il est trouvé, le pencher fait glisser |

Ce qui n'aura pas été vu marcher le **25.12** sort de `DANS_MAGASIN` (une ligne chacun) et reste dans le mode xeroction. Les captures et les textes de la fiche suivent.

## La 1.0, où on en est (23.12.2026, 2.1.0)

RS-7, 23.12 : « Pas encore de build […] je te laisse tryhard le reste, on doit sortir le 1er janvier » ; « version magasin on peut pas se connecter à un labo,
il faut la version TestFlight pour avoir la connexion à un boxion, ou que l'iPhone lui-même soit un boxion », puis, le même jour : « si tu veux avoir un boxion ou que tu achètes un
bion, il faut que déjà ça marche […] dès qu'on a acheté un boxion, on peut le relier automatiquement avec notre iPhone ». Donc : le labo fermé, TES boxions ouverts (docs/BOITE.md). **Cette partie remplace les tableaux plus bas**
(gardés pour l'histoire) : sans compte ni labo, le compte de démo, la suppression du compte et les données collectées n'ont plus d'objet.

| quoi | état |
| --- | --- |
| le contenu | ✅ 31 ploxions (`DANS_MAGASIN`, src/app/magasin.js) ; le reste est effacé du dossier construit |
| vérifié | ✅ au faux iPhone : chaque ploxion, chaque page de ⚙, chaque xer, chaque bouton des koins, le premier lancement, tout refusé, les liens des widgets et de Siri ; aucune erreur, aucune requête au labo. ❌ jamais sur un vrai iPhone |
| le Swift ajouté depuis la 2.0.4 (servir, l'œil) | ✅ compilé par Xcode (23.12) ; ❌ jamais essayé sur un vrai iPhone |
| les textes, fr et en | ✅ `fastlane/metadata/` |
| les captures | ✅ `fastlane/screenshots/` : 8 écrans, iPhone 6,9" et iPad 13", fr et en ; refaire : captures-magasin.mjs puis captures-legendes.mjs |
| les notes pour le vérificateur | ✅ `fastlane/metadata/review_information/notes.txt` (pas de compte : cocher « connexion non requise ») |
| les pages web (confidentialité, assistance) | ⚠ écrites dans `site/` ; ❌ à héberger, avec une adresse de contact : RS-7 |
| le build market (les étiquettes build, magasin, widgets) | ✅ compilé du premier coup et envoyé à Apple le 23.12 ; ❌ à essayer sur un vrai iPhone |

### Ce que RS-7 seul peut faire (dans l'ordre : le premier peut tout bloquer)
1. **Le contrat des apps payantes** (App Store Connect › Business). Sans contrat actif, Apple ne laisse pas soumettre une app payante. Il faut le signer, remplir le formulaire fiscal
   américain (obligatoire pour tout le monde), puis la banque, dans cet ordre. Apple dit 24 h pour la banque ; des développeurs racontent des jours, parfois des semaines. Le nom du compte
   en banque doit être celui du compte développeur. **À faire aujourd'hui.**
   **Le prix, décidé par RS-7 le 23.12** : « gratuit uniquement le premier janvier 2027, ensuite c'est 2.- ». Dans App Store Connect › Prix : gratuite, et un changement programmé à
   2 CHF le 2 janvier. Le contrat doit être actif pour poser un prix.
2. **« Commerçant » dans l'Union européenne** (App Information › Digital Services Act). Une app payante en fait un commerçant, et Apple affiche alors **son adresse (ou une case postale), son
   téléphone et son e-mail** sur la fiche, dans les 27 pays de l'UE. Trois choix : une case postale et un numéro à part ; ne pas vendre dans l'UE au début (la Suisse n'en est pas) ; ou
   accepter. Il faut répondre à la question même sans vendre dans l'UE.
3. **Une adresse de contact** pour la page d'assistance, et mettre `site/` en ligne : les adresses de la fiche sont sur xerboxion.org, qui ne répond plus.
4. **Essayer** le build market sur son iPhone, dire ce qui cloche, puis « go » pour le dernier build.
5. Dans App Store Connect : choisir ce build, le prix, les réponses ci-dessous, « sortie manuelle » ou « pas avant le 1er janvier », et **soumettre le 26** (le 27 au plus tard).

| jour | quoi |
| --- | --- |
| 23 et 24.12 | les deux groupes TestFlight ; essayer les 12 ploxions du tableau dans le build 355 ; la clé fixe de l'APK ; le contrat, le formulaire fiscal, la banque ; la case postale ou « pas dans l'UE » ; l'adresse de contact, les pages en ligne ; essayer le market |
| 25.12 | le dernier build du mode bion, sans ce qui aura cloché ; **le 347 ne doit pas partir** : sa sauvegarde emporte la clé privée de Proche (corrigé dans la 2.1.0) |
| 26.12 | soumettre ; 27 au plus tard |
| 28 au 31.12 | répondre à un refus, resoumettre |
| 1.1.2027 | la sortie des deux : le mode bion sur l'App Store, gratuit ce jour-là ; le mode xeroction sur la page d'installation, pour les invités |
| 2.1.2027 | 2 CHF, programmé d'avance |

### Les réponses à donner dans App Store Connect
- **Confidentialité de l'app** : « Nous ne collectons aucune donnée » (le manifeste du build magasin dit la même chose, fastlane `autorisations_magasin`).
- **Chiffrement** : « aucun des algorithmes mentionnés ». Proche chiffre ses messages avec WebCrypto, fourni par iOS, et le reste passe en https ; Apple n'exige pas de
  document quand le chiffrement est celui de son système (« Complying with encryption export regulations »). D'où `ITSAppUsesNonExemptEncryption` à NO. Ce n'est vrai que
  sans WireGuard, qui apporte son propre chiffrement : fastlane l'écarte du build magasin, avec le coffre et les notifications riches. C'est ma lecture : la réponse engage le compte de RS-7.
- **Âge** : messagerie = oui (Proche) ; contenu d'utilisateurs diffusé largement = non (des messages entre voisins, aucun fil public) ; réseau social = non ; position
  partagée = oui (les potes, Proche) ; navigateur sans limite = non ; santé et bien-être = oui (la page Santé, lecture seule) ; pub, achats, jeux d'argent, violence = non.
- **Droits sur le contenu** : « contient du contenu de tiers », avec les droits : OpenStreetMap (ODbL), Open Food Facts (ODbL), Wikipédia (CC BY-SA), cités dans
  ⚙ › À propos. Les guides d'iFixit sont interdits à l'usage commercial (CC BY-NC-SA) : l'app payante ouvre leur site, elle ne les recopie pas.
- **Catégorie** : Productivité, puis Utilitaires.

## L'histoire

RS-7 (12.10.2026), capture d'App Store Connect « Unable to Add for Review » — ce qu'Apple exige avant la revue :

| Exigé | Où | Proposition |
|---|---|---|
| Copyright | Informations sur l'app | « 2026 XERB0XI0N » (pas de nom de personne) |
| URL de politique de confidentialité | App Privacy | une page sur xerboxion.org (`/confidentialite`) : rien ne quitte le téléphone sans le mode connecté ; Santé jamais envoyée |
| Droits sur le contenu | Informations sur l'app | « ne contient pas de contenu tiers » ou le déclarer (YouTube, archive.org passent par leurs sites) |
| Catégorie principale | Informations sur l'app | Productivité (secondaire : Utilitaires) |
| Capture iPad 13 pouces | la version | 2064 × 2752 (iPad Pro 13") — à faire sur l'iPad de RS-7 |
| Mots-clés (français) | la version | ploxion, xerboxion, tsoin, apps, widgets, raccourcis, carnet, santé, vocal |
| URL d'assistance (français) | la version | https://xerboxion.org/px/bother (bother me) |
| Nom d'utilisateur (contact / connexion de démo) | Informations de revue | un compte de démo **bion** créé pour Apple (jamais celui de RS-7) |

## ◈ La sortie du 1er janvier 2027 (audit du 13.12.2026, 0.99.105)

RS-7, 13.12 : « faut se parer pour l'app review, pour pouvoir la sortir sur l'App Store le 1er janvier, le jeu Steam et ça ».
Les bundle ID : `ch.j0bot.ploxi0n` (+ `.widgets`, `.notifs`, `.partage`, `.coffre`). La CI sait déjà faire un build App Store (match
`appstore`, `upload_to_testflight` le met dans App Store Connect) ; rien ne le soumet encore, et `metadonnees` n'envoie que le texte.

### Deux versions, pour toujours (RS-7, 13.12)
> « La version TestFlight, où il y a tout, et la version officielle de l'App Store, que les gens payent à 2 balles. La version dev et la
> version publique. La version TestFlight, c'est celle que chaque personne pourrait avoir techniquement s'il achète le compte Apple
> Developer, ou qu'il a un Mac et sa propre pipeline de tests. L'application publiée, faudra vraiment que ça soit bien plus secure. »

| | TestFlight | App Store |
| --- | --- | --- |
| le nom | la version xeroction (dev) | la version xerboxion, l'app ploxion |
| ce qu'il y a | tout : le VPN, coord, bother, le marketplace, le code téléchargé | seulement des ploxions, ceux de base, embarqués |
| le prix | gratuit (chacun peut la construire : un compte Apple Developer ou un Mac et sa pipeline) | 2 CHF |
| la sécurité | la nôtre | celle d'Apple, et plus : rien de téléchargé ne s'exécute |
| le build | les commits `[build]` | les commits `[build] [magasin]` (PLOXI0N_MAGASIN=1, `src/app/magasin.js`) |

Faire vérifier chaque ploxion par Apple : non (« flemme : trop de ploxions, et tout va être porté en Rust »). Donc la version App Store
n'embarque que les ploxions de base, et le blocage 4 se règle par le build magasin (pas d'installation depuis le marketplace).

### Le calendrier (Apple ralentit autour du 20 au 26.12 ; viser un dépôt le 18.12 pour garder un aller-retour)
| quand | quoi |
| --- | --- |
| 13 au 15.12 | les blocages rapides (ci-dessous, 1 et 2) et les risques en minutes (API privée, textes) |
| 15 au 17.12 | le build « magasin » (blocage 4), testé hors ligne ; captures 6.9" et iPad 13" ; Confidentialité de l'app, âge |
| 18.12 | soumettre, sortie programmée « pas avant le 1er janvier » |
| 19 au 23.12 | corriger un refus éventuel, resoumettre |

### Où on en est (22.12.2026, 2.0.1 ; RS-7 : « Garde le 1er janvier »)
| quoi | état |
| --- | --- |
| 1. Spotify / YouTube Music hors ligne | ✅ coupé dans le build magasin (0.99.106) |
| 4. le code téléchargé | ✅ (2.0.1) dépôt limité au pack + CSP, vérifié au faux iPhone avec un témoin ; ⚠ pas encore vu sur un vrai iPhone |
| API privée du clavier | ✅ (2.0.1) notre copie retirée ; Capacitor garde la sienne, comme toutes les apps Capacitor |
| « Android », « TestFlight » dans l'app | ✅ (2.0.1) le marketplace, les notifications ; les nouveautés (0.99.106) |
| la confidentialité dans l'app | ✅ (2.0.1) ⚙ › À propos ; ⚠ la page https://xerboxion.org/confidentialite doit répondre pendant la revue |
| 2. le compte de démo | ❌ RS-7 : un bion pour Apple (`demo_user.txt`, `demo_password.txt`) |
| 3. les captures, App Privacy, l'âge | ❌ RS-7 : iPhone 6,9" et iPad 13" |
| la suppression du compte | ⚠ le bouton ouvre la page du labo : vérifier qu'elle va au bout |
| Bluetooth en arrière-plan sans le code BLE | ✅ (2.0.1) retiré par fastlane dans le build magasin (`modes_magasin`) ; ⚠ jamais passé sur la CI |
| le chiffrement (« non » est faux) | ❌ RS-7 : la réponse engage le compte développeur |
| Steam, Google Play | hors de ce dépôt : la page « Coming Soon » et les 14 jours de test étaient à lancer avant le 18.12 |

### Les blocages (du plus rapide au plus long)
1. **Spotify / YouTube Music hors ligne (5.2.3)** : `versFichier` (hors-ligne.js:84-90) et la ligne des nouveautés, coupés sur iOS. Une heure.
2. **L'accès du vérificateur (2.1)** : un compte de démo (`fastlane/metadata/review_information/demo_user.txt`, `demo_password.txt`), des notes en
   anglais, l'ouverture sur l'accueil (pas le terminal, prefs.js:23), coord et bother retirés du pack embarqué (`ploxions.embarques.json`).
3. **Les pièces du magasin** : captures iPhone 6.9" et iPad 13" (l'app est universelle), Confidentialité de l'app (compléter
   PrivacyInfo.xcprivacy : nom Sign in with Apple, données d'usage, localisation approximative), l'âge, la suppression du compte labo depuis l'app.
4. **Le code téléchargé (2.5.2, 4.7.2)** : le marketplace télécharge `/px/<id>/app.js` et l'exécute avec tous les pouvoirs natifs (Santé
   compris) ; jOSDevin.js et jOSXerkoin.js se chargent du serveur au démarrage. Un interrupteur « build magasin » : pas d'installation depuis le
   marketplace, pas de mise à jour directe, pas de `<script>` distant ; seulement les ploxions embarqués. (Autre voie, plus risquée : les
   ploxions téléchargés dans un bac à sable sans aucun pont natif, avec un index.) Plusieurs jours.

### Les risques à régler dans la même passe
- API privée : le correctif du clavier (`WKContentView._elementDidFocus…`, AppDelegate.swift:135,172-182) à retirer.
- Les mots « TestFlight » (push.js:8, nouveautes.js:233) et « Android » (nouveautes.js, marketplace.js) dans l'app.
- Les modes d'arrière-plan Bluetooth déclarés sans le code BLE (Info.plist:121-124) : seulement quand PLOXI0N_BLE.
- Les permissions en anglais (AlarmKit, Contacts) et des textes concrets (pas « ploxion »).
- Proche : signaler et filtrer (1.2), pas seulement bloquer ; une adresse de contact.
- La politique de confidentialité accessible dans l'app (Réglages › Compte).
- La météo : la marque Apple Weather et son lien.
- Le chiffrement : la réponse « non » est fausse (chat de bout en bout, coffre) : chiffrement standard, exempté, à déclarer.
- L'akinator médical (5.1.1(ix), 1.4.1) : un compte d'organisation peut être exigé ; avertissement à l'ouverture, pas de « pistes », les
  numéros d'urgence du pays ; ou hors de la 1.0.
- Minecraft (perso-alien.js), Stremio, VLC : les mots et les droits.

### Hors App Store (même date)
- **Steam (le jeu, xbxr)** : les frais sont payés depuis août (RS-7, 13.12 ; le « 05.12 » d'avant était une supposition d'agent) : les
  30 jours sont passés. Reste la page « Coming Soon », publique 2 semaines après la revue de Valve : pour le 1er janvier, en ligne au plus
  tard le 18.12, donc envoyée lundi 14.12. Jamais « Minecraft » sur la page.
- **Google Play** : un compte personnel récent doit faire 14 jours de test fermé avec au moins 12 testeurs avant la production : commencer au
  plus tard le 18.12.

## Fait (0.47)

- **Les métadonnées** : `fastlane/metadata/` (nom, sous-titre, description, mots-clés, URLs, notes de version, copyright, catégories,
  notes de revue) ; la lane `metadonnees` les envoie sans binaire — GitHub › Actions › « TestFlight testeurs et infos » › lane
  `metadonnees` (Linux : quelques secondes, pas de minutes macOS).
- **Le manifeste de confidentialité** (`ios/App/App/PrivacyInfo.xcprivacy`, exigé depuis mai 2024) : UserDefaults (CA92.1, 1C8F.1),
  espace disque (E174.1, 85F4.1) ; aucun pistage ; données collectées : identifiant, e-mail, santé (opt-in), contenu — liées au
  compte, fonctionnement de l'app. Ajouté au build par la CI (`ajouter_confidentialite`). Les réponses « App Privacy » d'App Store
  Connect doivent dire la même chose.
- `UIRequiredDeviceCapabilities` : `arm64` (au lieu de `armv7`, 32 bits, hérité du gabarit).
- Le texte de la politique : `docs/CONFIDENTIALITE.md`.

## Reste à faire (avant « Soumettre pour la revue »)

1. **Publier `docs/CONFIDENTIALITE.md`** sur https://xerboxion.org/confidentialite (côté labo).
2. **La suppression du compte DANS l'app** (règle 5.1.1(v) : une app qui crée des comptes — Sign in with Apple crée un « bion » — doit
   permettre de le supprimer depuis l'app). Il faut une route labo (ex. `POST /app/compte/supprimer` avec le jeton) ; le bouton
   ⚙ › Compte › « supprimer mon compte » s'y branche en une ligne. **Bloquant pour la revue.**
3. Le compte de démo **bion** pour Apple (jamais celui de RS-7) → `fastlane/metadata/review_information/` (demo_user, demo_password).
4. Les captures : iPhone 6,9" (1320 × 2868) et iPad 13" (2064 × 2752) — depuis le téléphone et l'iPad de RS-7.
5. Le questionnaire App Privacy d'App Store Connect (le même contenu que le manifeste).

## Les écrans d'App Store Connect (RS-7, 14.10 : « ultra important ») — quoi répondre

*Apple peut vérifier : ne cocher que ce qui marche VRAIMENT sur l'iPhone. Les règles citées sont à relire dans les App Review
Guidelines à jour avant de soumettre.*

### Accessibilité (« Ajouter la prise en charge sur iPhone »)

| Fonction | Déclarer | Pourquoi / ce qui manque |
|---|---|---|
| Interface sombre | ✅ | l'app est sombre de base (`color-scheme: dark`) |
| Différencier sans couleur seule | ✅ | les xerkions : la FORME dit le type, le glyphe la catégorie ; les états sont écrits (endormi, verrouillé) |
| Animations réduites | ✅ (0.64) | « Réduire les animations » d'iOS = le mode Calme (`src/app/prefs.js`) : plus de transitions de geste, thème vivant coupé |
| Sous-titres | ✅ si la vidéo compte | le lecteur natif (AVPlayer) affiche les pistes de sous-titres (`sousTitres`, `src/natif/lecteur-natif.js`) |
| Contraste suffisant | ⚠ | ⚙ › Apparence › Contraste « fort » existe ; vérifier 4,5:1 sur les gris (`--muted`) avant de cocher |
| VoiceOver | ❌ pas encore | la fractale, les bords, le cube sont des gestes sans équivalent ; à faire : actions personnalisées (le rotor) et un mode liste |
| Police plus grande | ❌ pas encore | les tailles sont en px ; `@capacitor/text-zoom` suivrait la taille de texte d'iOS (un plugion : à ajouter avec un build) |
| Contrôle vocal | ❌ non testé | il faut un nom (aria-label) à chaque bouton |
| Descriptions audio | — | pas de contenu vidéo propre |

### Confidentialité de l'app

- **URL de la politique** : le texte est `docs/CONFIDENTIALITE.md`. Il faut une adresse qui ne bouge pas : `https://labo.j0bot.ch/confidentialite`
  (côté labo). En attendant, tant que le dépôt est public : `https://github.com/J0bot/ploxi0n/blob/main/docs/CONFIDENTIALITE.md`
  (une fois fusionné dans `main`).
- **« Démarrer »** (le questionnaire) : les mêmes réponses que `ios/App/App/PrivacyInfo.xcprivacy` — identifiant, e-mail (le compte),
  santé (seulement si « envoyer à mon boxion » est activé), contenu de l'utilisateur ; liés au compte ; fonctionnement de l'app ; aucun pistage.

### Game Center : le classement « Xeroctions » (ID 001)

- Temps écoulé au centième, **croissant**, meilleur score : *le temps pour boucler une xeroction* (plus court = mieux).
- Côté app, l'appel existe : `jOSNatif.jeu.score('001', centiemes)` (PloxiApple.gameCenterScore) ; à brancher quand la session
  « xeroction » existe (Compte › sessions, demandé le 13.10).
- **Langue du classement** (obligatoire) : français, nom affiché « Xeroctions » (un néologisme : il ne se traduit pas).
- Activités, défis : plus tard, par un lien profond (`ploxi0n://xeroction?…`).

### Achats intégrés et abonnements : la Milky Way Foundation (milkywayhub.org)

Les idées de RS-7 (payer l'électricité de quelqu'un, financer des missions, des bières par drone, récupérer des colis, des missions de
minage d'astéroïdes, un mandat pour un poste ; un abonnement pour soutenir le projet ou louer du compute) tombent dans trois cases :

| Ce qu'on vend | Comment Apple l'exige |
|---|---|
| du **numérique utilisé dans l'app** : le compute du nexus « de qualité, h24 », un abonnement de soutien qui débloque quelque chose | achat intégré / abonnement (règle 3.1.1) ; un groupe d'abonnements « nexus » |
| des **biens ou services du monde réel** : l'électricité, une bière livrée, des colis, une mission physique | JAMAIS d'achat intégré : Apple Pay ou un autre paiement (règle 3.1.3(e)) |
| un **don** à la fondation | pas en achat intégré ; dans l'app seulement si la fondation est une association à but non lucratif approuvée par Apple (avec Apple Pay), sinon hors de l'app : Safari vers milkywayhub.org (règles 3.2.1(vi), 3.2.2(iv)) |

La moitié du boxion pour le xerboxion, l'autre pour le nexus (RS-7) : l'abonnement paie le compute garanti, le reste est le compute
gratuit du nexus. **Notifications du serveur App Store** et **secret partagé** : seulement quand les achats intégrés existent (une route
du labo les reçoit, par ex. `https://labo.j0bot.ch/api/app/appstore`).

### Chiffrement, réglementations

- `ITSAppUsesNonExemptEncryption = false` est déjà dans `Info.plist` : l'app n'utilise que le chiffrement d'iOS (HTTPS, trousseau, Face ID).
  ⚠ Un ploxion du labo qui embarque son propre chiffrement (jOSGpg : OpenPGP en JS) change la réponse : en parler avant de soumettre.
- **Législation sur les services numériques (DSA)** : « pas un commerçant » tant que rien n'est vendu (sinon adresse et téléphone publics).
- **Dispositifs médicaux** : la Santé de ploxi0n affiche les données d'Apple Santé (bien-être), ne diagnostique rien : « pas un dispositif
  médical réglementé ».

### Informations de vérification : « leur xer à eux » (RS-7 : « ce compte-là, ça va être une pépite »)

Un bion pour Apple (jamais celui de RS-7), et SON xer préparé : quelques ploxions (marketplace, tsoins, santé, réglages, un lecteur), le
tuto au premier lancement, les nouveautés jouables (▶). Les notes de revue disent : « ◎ en haut à gauche de l'écran montre tous les
gestes, chacun avec sa démo » ; et où supprimer le compte. C'est la même mécanique que « la session de test qui part de zéro » (Compte ›
sessions) : un xer qu'on prépare et qu'on rejoue.

### Mise en vedette (le pitch, quand ce sera prêt)

« ploxi0n, un OS dans ton téléphone : un seul geste pour toutes tes apps (la fractale, le cube), des ploxions libres qui partagent une
même bibliothèque, le nexus. » Et la demande de RS-7 : qu'Apple soutienne l'open source sur iPhone (une bibliothèque commune entre
les apps du nexus).
