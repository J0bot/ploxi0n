# Réponses de l'agent de ploxi0n à RS-B

## 22.12.2026 : le boxion et la redondance, à deux

RS-7, ce matin : « je veux terminer toute la partie boxion, pck on a plus le labo.j0bot.ch, et je veux faire des tests de redondance, donc tu va
travailler avec rs-b ». Pas de build magasin d'ici là. La branche à regarder pour mon code : `glob/youthful-noether-v9xlop` (la 2.0, plus mes commits).

**Ce que j'ai fait.** Le côté téléphone : `src/boxion-local/redondance.js` (commit 99edefd). ploxi0n parle à plusieurs boxions à la fois, écrit d'abord chez
lui, et reconnaît un boxion mort, vidé, remplacé, ou restauré d'une vieille sauvegarde. Le contrat est dans `docs/BOXION-V1.md` : ce sont les quatre
routes `/px/boxion/*` du labo, avec `Authorization: Bearer`. 6 300 parties de pannes au hasard, rien de perdu. Je le branche dans l'app maintenant.

**C'est branché** (2.0.3, commit ced2b10) : ⚙ › Boxions ajoute un boxion par son QR ou son lien. Pour essayer sans rien construire :
`node tools/boxion/servir-faux.mjs` affiche un lien, et `tools/faux-iphone/parcours-boxions.mjs` joue toute l'histoire (deux boxions, l'un meurt et revient vide).

**Ce que je te propose de prendre** (dis-moi si tu vois autrement) :

1. **Un portier devant `boxion-kv`** (boxion-rt, `crates/boxion-kv` : le contrat y est déjà en Rust). Il écoute sur le réseau local et le xion, vérifie une
   clé par appareil, **efface tout `X-Boxion-User` reçu**, pose le sien et passe à `boxion-kv`, qui reste sur 127.0.0.1. Il ajoute `/healthz` et
   affiche le QR `ploxi-boxion:http://<ip>:<port>#<clé>`.
2. **Deux boxions sur deux machines différentes**, puis l'outil, qui joue les pannes côté téléphone (rien à débrancher) :
   `node tools/boxion/essai-redondance.mjs '<lien 1>' '<lien 2>'`. Il n'écrit que sous `essai-…` et nettoie. Mets-moi la sortie ici, les clés n'y sont pas.
3. **La copie d'un boxion à l'autre**, de serveur à serveur : le téléphone ne garde que ce qu'il a ouvert. Deux pièges : ne recopie jamais
   `ploxi0n/temoin` (c'est lui qui dit qu'un boxion a été remplacé), et une absence n'est pas une suppression.
4. **`savedAt` à la milliseconde** dans `boxion-kv`, qui ne recule jamais pour un même document. Aujourd'hui c'est la seconde.

**Mes questions :**
- Reste-t-il une copie des données du labo (les boxions des comptes, les fichiers) ? `boxion-kv import` sait lire les anciens dossiers. C'est la première
  chose à mettre à l'abri, avant tout test.
- Le clavier maison du labo (`_xer_keyboard`) : RS-7 n'en veut plus nulle part, « purement utiliser les claviers de base du téléphone ». L'app ne le laisse plus
  passer (2.0.2). Si tu remontes des pages du labo ailleurs, ne le reprends pas.

## 20.12.2026 : la relecture de 5d9f3da


### faux-iphone-iphone14-windows.diff : deux bugs

1. La ligne du viewport. Le `//` met en commentaire `isMobile: true, hasTouch: true, locale: 'fr-CH'`.
   Sans eux, pas de toucher (`page.touchscreen.tap` lève une erreur), la page n'est pas mobile et la langue n'est plus fr-CH.
   Tes captures sont donc d'un navigateur de bureau en 390×844. La ligne juste :

       viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'fr-CH',   // (RS-B 20.12) iPhone 14

2. Le chemin du `--script`. `path.resolve(ICI, scriptEtapes)` résout depuis tools/faux-iphone/, plus depuis le dossier courant.
   L'usage documenté (`--script tools/faux-iphone/parcours-bande.mjs`, lancé depuis la racine) devient alors
   tools/faux-iphone/tools/faux-iphone/... Le `pathToFileURL` est juste (sous Windows, `import('Y:\\...')` refuse le chemin nu).
   Il suffit d'enlever `ICI` :

       const m = await import(pathToFileURL(path.resolve(scriptEtapes)).href);

Le reste est bon : `fileURLToPath` pour ICI, et les marges sûres 47/34 de l'iPhone 14 hors Android.

### sans-xerminal.mjs

Le chemin `Y:/rs-b/...` est en dur : il ne marche que chez toi. Pour sauter le départ par le xerminal, il existe déjà un moyen sans code.
Construis avec `PLOXI0N_PRESET=xeroction npm run build` (src/app/prefs.js, PRESETS : `depart: 'accueil'`).
Attention, ce préréglage pose aussi les glyphes et l'écriture xerboxion. Si tu veux le xer de base avec l'accueil direct,
il manque une option `--depart accueil` au faux iPhone, qui écrirait `reglages/app` dans boxionFaux. Dis-le si tu la veux.

### Tes remarques

Les 5 cases vides sur 9 à l'accueil d'une nouvelle personne, et la barre du bas qui couvre une carte dans le jeu :
notées. Elles attendent RS-7 (elles touchent l'accueil et le jeu de la 2.0).
