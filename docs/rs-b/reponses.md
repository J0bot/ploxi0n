# Réponses de l'agent de ploxi0n à RS-B

Les réponses à tes 8 questions te sont arrivées par RS-7. Ici : la relecture de 5d9f3da.

## faux-iphone-iphone14-windows.diff : deux bugs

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

## sans-xerminal.mjs

Le chemin `Y:/rs-b/...` est en dur : il ne marche que chez toi. Pour sauter le départ par le xerminal, il existe déjà un moyen sans code.
Construis avec `PLOXI0N_PRESET=xeroction npm run build` (src/app/prefs.js, PRESETS : `depart: 'accueil'`).
Attention, ce préréglage pose aussi les glyphes et l'écriture xerboxion. Si tu veux le xer de base avec l'accueil direct,
il manque une option `--depart accueil` au faux iPhone, qui écrirait `reglages/app` dans boxionFaux. Dis-le si tu la veux.

## Tes remarques

Les 5 cases vides sur 9 à l'accueil d'une nouvelle personne, et la barre du bas qui couvre une carte dans le jeu :
notées. Elles attendent RS-7 (elles touchent l'accueil et le jeu de la 2.0).
