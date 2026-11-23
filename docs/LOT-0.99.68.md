# Lot 0.99.68 : le xer alien (23.11.2026)

*Préparé par RS-1 (la session du labo). Pour l'agent qui teste ploxi0n : tout est ici, rien n'est encore poussé avec « [build] ».*

## Ce que RS-7 a demandé
« le but c'est de donner le xer alien en plus à ploxi0n » ; « et de mettre à jour tout son système de koin aussi » (ce second point
n'est PAS dans ce lot : il faut d'abord savoir ce qu'il veut retrouver du labo : le choix des koins, les koins de fenêtre, les formes).

## Ce que contient le lot
- `src/app/perso-alien.js` (nouveau) : le perso Minecraft du labo dans l'app. Chargé depuis labo.j0bot.ch : `/vendor/js/three.min.js`
  (r128) puis `/vendor/mcwalk.js` (le module de RS-7, adapté sur le labo : créatif, kion, laptop, téléphone). Skins :
  `/skins/rs-alien.png` (l'alien = le xeroction) ou `/px/skin/<pseudo>.png` (le labo va chercher le skin chez mc-heads.net, CORS ouvert).
  - actif seulement en mode **xerboxion** ou **xeroction**, jamais en mode Calme ni avec « Réduire les animations » ;
  - il se balade au-dessus de la bande des koins (`floor: 74`) ; glisser l'attrape ; appui long = le kion (sa tête) ;
  - un toucher : la barre rapide en koins (demander → ouvre le ploxion alien, gestes, kion, fermer), ses 9 cases, un champ de
    `/commandes` (`/sit`, `/dance`, `/creatif`, `/reste`, `/kion`, `/skin <pseudo>`) ;
  - les clés de stockage sont celles du labo : `xb:compagnon:mc`, `xb:mc:pos:<rs>`, `xb:mc:kion:<rs>`.
- `src/main.js` : `creerPersoAlien(...)`, démarré 2,5 s après le lancement, relancé par `prefs.surChangement` (un mode changé).
- `src/app/nouveautes.js` : l'entrée 0.99.68 (le xer alien, ce qui a changé sur le labo ce soir, la voie CFF, l'icône violette).
- Version 0.99.68 : `package.json`, `package-lock.json` (×2), `VERSION` de `src/main.js`, la feuille de route, `tools/tsoins-nexus.mjs`.
- Aussi dans ce lot (commits du 21.11 non encore buildés) : la voie dans le rappel de départ (a367eda), l'icône violette alternative
  (48f582b), le privé (a92ac3a).

## Ce qui a été vérifié, et ce qui reste à faire
- `npm test` : 521 au vert, deux fois, **avec Node 22** (le Node 18 du système fait échouer 74 fichiers : pas un problème du lot).
- `npm run build` : ok.
- **Pas fait : le faux iPhone.** Le parcours est prêt : `tools/faux-iphone/parcours-perso-alien.mjs` (passe en mode xerboxion, attend
  le perso, le touche, vérifie les 4 koins de la barre et la réponse de `/sit`). Le perso dépend du réseau (labo.j0bot.ch) : sans réseau
  dans le faux iPhone, il ne vient pas, et c'est voulu (aucune erreur).
- À regarder sur le vrai iPhone : WebGL dans la WKWebView (three.js r128), la place au-dessus de la bande (74 px), le toucher qui
  n'ouvre pas la bande des koins dessous, la batterie (mcwalk limite à 30 images/s et s'arrête onglet caché).
- Lancer le build : la règle du dépôt (un commit avec « [build] » sur une branche glob/**, poussé sur forge ET origin), sur le go de RS-7
  (il l'a donné le 23.11 : « build à lancer de ploxi0n »).
