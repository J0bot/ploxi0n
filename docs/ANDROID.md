# ploxi0n sur Android

*0.99.32 (07.11). RS-7 : « sur android il faut que l'appli ploxion soit utilisable comme launcher, genre comme appli de base ; comme ça t'utilises
que le xerboxion sur ton android, tu peux avoir un android sans rien et juste l'appli ploxion ».*

## Avoir l'APK

1. Rien à faire : chaque push sur une branche `glob/**` qui touche l'app (src, android, les dépendances) construit l'APK tout seul
   (GitHub › Actions › **Android APK**). Un tag `v*` aussi. Le bouton « Run workflow » n'apparaît que quand ce fichier est sur `main`.
2. L'artefact `ploxi0n-<version>-apk` (en bas de la page du run) : un zip qui contient `app-debug.apk`.
3. Sur le téléphone : ouvrir l'APK, autoriser « installer des applis inconnues » pour le navigateur ou les fichiers.

Sans clé fixe, chaque APK est signé d'une clé neuve : Android refuse de le poser par-dessus le précédent (il faut désinstaller, donc faire une sauvegarde avant).

### La clé fixe (RS-7 seul la crée ; à faire une fois, avant de donner l'APK à quelqu'un)
Dans un terminal qui a `openssl` (Git Bash sur Windows, ou n'importe quel Linux) :

```sh
openssl req -x509 -newkey rsa:4096 -sha256 -days 18250 -nodes -subj "/CN=ploxi0n" -keyout ploxi0n.pem -out ploxi0n.crt
openssl pkcs12 -export -name ploxi0n -inkey ploxi0n.pem -in ploxi0n.crt -out ploxi0n.p12     # il demande un mot de passe : le garder
base64 -w0 ploxi0n.p12 > ploxi0n.txt
```

Puis GitHub › le dépôt › Settings › Secrets and variables › Actions › New repository secret, deux fois : `ANDROID_KEYSTORE` (le contenu de `ploxi0n.txt`) et `ANDROID_KEYSTORE_PASSWORD` (le mot de passe).
**Garder `ploxi0n.p12` et son mot de passe en deux endroits sûrs** : perdue, plus aucune mise à jour ne se pose sur les téléphones déjà servis. Puis effacer `ploxi0n.pem` et `ploxi0n.txt`. Jamais dans le
dépôt, jamais dans une conversation. L'APK suivant la prend tout seul ; le Play Store voudra la même.

## ploxion comme écran d'accueil (launcher)

- Dans l'app : ouvrir le ploxion **Applis** (⌂) › « en faire l'écran d'accueil ». Android 10+ ouvre sa fenêtre « appli d'accueil » ; avant,
  ce sont les réglages. À la main : Paramètres › Applis › Applis par défaut › Appli d'accueil › ploxi0n.
- Ensuite : le bouton maison (ou le geste) ramène à l'accueil du xer ; le bouton retour ferme ce qui flotte, puis le ploxion ouvert, puis
  ne fait plus rien (on ne quitte pas un écran d'accueil).
- **Applis** liste toutes les applis du téléphone (chercher sans accents, toucher = ouvrir, appui long = ses réglages Android). C'est la sortie
  vers ce qui n'est pas encore un ploxion (le téléphone, l'appareil photo, les paramètres).
- Revenir en arrière : Paramètres › Applis › Appli d'accueil › l'ancien launcher. Rien n'est verrouillé.

Le natif : `android/app/src/main/AndroidManifest.xml` (l'`activity-alias` `.Accueil` avec la catégorie HOME, `<queries>` pour voir les
applis), `MainActivity.java` (le bouton maison → l'événement `ploxiAccueil`), `PloxiAccueil.java` (estAccueil, choisir, applis, lancer,
reglages). Le JS : `src/natif/accueil-natif.js` (le bion jOSAccueil, le bouton retour), `src/lot/applis.js` (le ploxion).

## Ce qui marche, ce qui ne marche pas (encore)

| | |
|---|---|
| ✅ | Tout le JS de l'app : le xer, les ploxions, le labo, le boxion local (SQLite), les réglages, le banc |
| ✅ | Les plugions Capacitor (26) : position, caméra, NFC, Wi-Fi, Bluetooth (bluetooth-le), Santé (Health Connect), notifications locales, biométrie, partage… |
| ⚠ | Le push : il faut un projet **Firebase** et son `google-services.json` dans `android/app/` (à créer par RS-7) ; d'ici là il est coupé sur Android |
| ✅ | **(2.1.0) Les plugions de l'iPhone, en Java, avec le même contrat** : contacts, galerie (et le lieu des photos), vocal et transcription (Android 13), ondes Bluetooth, réveil (une vraie alarme, elle survit au redémarrage), « partager avec ploxi0n », l'œil du scanner (texte et codes), la veille et la balade (une notification toujours visible), les pas, le lecteur (MKV, HLS, sous-titres, petite fenêtre), la lampe, le QR, la capture d'un xer, l'écran verrouillé, les activités en direct (une notification), l'icône du xeroction |
| ✅ | **(2.1.0) Les nouveaux, des deux côtés** : agenda, langue (reconnaître, traduire), papier (scanner, PDF, imprimer, détourer, garder), capteurs, dictée mot après mot, haptique fine, MIDI, filmer l'écran, lieux |
| ✅ | **(2.1.0) Ce qu'Android a en plus** : le câble USB (bion-1, les cartes), l'infrarouge, ploxi0n en petite fenêtre, le temps par app, quatre tuiles de réglages rapides (tsoin, vocal, scanner, balade), deux widgets (ploxions épinglés, valeurs) |
| ✗ | Seulement sur l'iPhone : HomeKit, Shazam, Apple Music, la météo d'Apple, Game Center, l'AR native (ARKit, RoomPlan), le suivi du regard, la distance UWB, le crayon d'Apple, nommer les sons, le modèle du téléphone (Apple Intelligence), CarPlay. L'app le dit en clair |

Garde-fou : un plugion de l'app ne s'appelle qu'après `ploxiIci('Ploxi…')`. Vérifier avec le faux iPhone :
`node tools/faux-iphone/faux-iphone.mjs http://localhost:4173/ build/fa --android --script tools/faux-iphone/parcours-android.mjs`.

## Plus loin

- **Le mode kiosque** : un téléphone qui n'a QUE ploxion, sans sortie (Device Owner + lock task, posé une fois par `adb`). Possible, à décider.
- **Le xerboxion en entier sur Android** (« avec xb ») : à préciser (une ROM ? xerboxion-core ?).

## Le téléphone, un appareil xb (0.99.33)

Le ploxion **Appareil xb** (▸) fait du téléphone un appareil de ton labo, comme un Pi avec `xb agent` (même protocole que le CLI xb) :

1. « appairer ce téléphone » : un code s'affiche et la page d'approbation du labo s'ouvre ; vérifie le code, approuve. Le jeton (droit `atelier`
   seulement) va dans le trousseau, jamais dans une URL.
2. « allumer l'agent » : le téléphone apparaît dans le labo › ◈ appareils et dans le « où » du terminal xb, tant que l'app est ouverte.
   « allumé au lancement de l'app » pour qu'il s'allume tout seul.
3. Depuis le labo : `xb ouvrir <ploxion | url>`, `xb mode kiosque <url>` (plein écran), `xb mode aucun`, `xb scanner` (le Bluetooth, là où il
   est compilé), `xb notifier "…"`, `xb infos`, `xb sante`. Le téléphone refuse tout le reste (et le labo voit le refus) ; le journal du
   ploxion montre tout ce qu'il a fait.
4. « oublier ce labo » efface le jeton du téléphone ; révoque-le aussi sur le labo (Réglages › Données › jetons).

Avec le launcher, c'est le téléphone « xerboxion seulement » : l'écran d'accueil est le xer, et le labo peut le piloter comme un écran en kiosque.

Note pour le labo : le sondage de l'appairage passe le secret d'enrôlement dans l'URL (`/px/miroir/enroler/<id>?secret=…`), comme le CLI ;
un en-tête serait plus propre (à changer des deux côtés en même temps).
