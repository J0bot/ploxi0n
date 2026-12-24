# Les 732 ploxions du marketplace, un par un (24.12.2026)

RS-7 : « je voudrais que tu check maintenant tous les ploxi0n 1 à 1 du marketplace […] tout le UI de chacun ».
Chacun installé et ouvert dans le xer du xeroction, sur un faux iPhone 14 (390 × 844), avec le vrai code et les vraies réponses publiques du labo. Un écran gardé par ploxion.

**Le résultat.** Les 732 s'ouvrent sauf 3. 5 sont en panne, et la cause est dans le code du labo (plus bas). Avant : 31 pannes affichées sur les 344 ploxions comparables, sans compter les écrans vides ou écrasés.

**Ce que ça ne dit pas.** Pas d'iPhone réel. Pas de compte : 46 ploxions ont seulement montré « connecte-toi ». Les pages encadrées (idées, notes, finance, l'auberge) et les tuiles de carte ne se voient pas d'ici.

## Réparé dans l'app (2.3.2)

| cause | qui en souffrait |
|---|---|
| la page du labo a un plan des modules (`import('three')`), l'app non ; three 0.160 et ses modules sont embarqués | 40 ploxions 3D |
| `jOS3D.scene` vient de `/js/jos3d-scene.js` et `jOS3D.show` de `/js/jos3d.js`, que l'app ne recevait pas | 9 et 5 |
| 80 bions au plus par ploxion, mangés par ceux des autres | 107 perdaient un de leurs bions |
| un bion qui casse emportait tous les suivants, pour toute la session | au hasard de l'ordre d'ouverture |
| `/data`, `/bions/*.wasm`, une partie de `/vendor` : cherchés dans l'app, qui ne les a pas ; et un `.wasm` relayé en texte | 36 fichiers : recettes, chaoxion, chillout, arbre, DOOM… |
| `jOSVeille` : le nôtre occupait le nom de celui du labo | 13 |
| `.tx` : une classe à nous, plein écran, que le labo utilise pour le texte d'une ligne | 27 |
| les cartes qui sont des boutons, et les grilles qui défilent, écrasées | 41 grilles, et toutes les cartes-boutons |
| la coquille mobile du labo se posait par-dessus l'app | plus d'un sur deux la chargeait (81 bions → 47, 2,5 Mo → 1,2 Mo) |
| un toucher court dans les 16 px du bord était avalé | les portails des 62 xerkions |
| chill, daron, machine à souvenirs… montent un autre ploxion pas encore là ; `<script src="/px/x/app.js">` arrivait sans ses bions | 10 |

## Encore à faire dans l'app

La compilation OpenSCAD (`/js/joscad-worker.js`) ne tourne pas dans l'app : un worker ne se charge pas depuis une autre adresse. `openscad`, `freecad` et la 3D de `boxion-designer` affichent « erreur ».

## Pour le labo (RS-B, RS-1)

En panne aujourd'hui :
1. **quetes** : 8 quêtes sur 632 n'ont pas d'`etapes` (`en-casse-le`, `en-dis-le-simple`…) ; `q.etapes.forEach` casse tout le registre. `(q.etapes || [])` suffit.
2. **iobions** : `describe: describe`, mais aucune fonction `describe`. Il ne s'enregistre jamais.
3. **sessions** : `/px/bion-app/jOSSessions.js` sert le menu pause (un petit `SES`), pas le vrai `jOSSessions` (`on`, `describe`).
4. **mesures** : son `jOSLedger` (`tail`, `append`, `verify`) et celui de « chez moi » portent le même nom. L'un des deux doit changer.
5. **analyse** : `jOSWireshark` est à l'intérieur de `if (window.jOSPorts) return;`. Partout où le bus existe déjà, il ne naît pas.

Des données perdues, à regarder en premier :
- **endo**, **flo**, **hoffman**, **onboarding**, **zlorbion** lisent `jOSBoxion.get(…)` comme une valeur, alors que c'est une promesse. Ce qui est noté dans le boxion ne se relit pas (zlorbion affiche « le compagnon de [object Promise] »).

Le reste :
- **baby-foot** : `videoDe` n'existe pas là où « parties » l'appelle (l'erreur arrive au toucher).
- `/px/bion-app/jOSGlyphIcon.js` sert la coquille entière (jOSCarteShell). `jOSIcone` pose son `<script>` par `innerHTML` : il ne s'exécute pas.
- **stremio** pose un `jOSCine` à lui, sans catalogue : films tombe dessus s'il s'ouvre après.
- **compagnon** : la bulle couvre les boutons. **zlorbion**, **circuit**, **onenote** restent clairs dans un xer sombre.
- `xerkion-01` à `xerkion-32` : sur un téléphone, les 32 se ressemblent. Une seule entrée au marketplace suffirait.

Pas pensés pour un téléphone (deux ou trois colonnes serrées) : atlas, beats, cubionlink, cubmap, designer, forge-engine, forge-flow, forge-jeu, forge-kion, freecad, live, mega-forge, openscad, owasp, pcb, powerpoint, pupitre, shipyard, usine, viewer, vision, xerlang.

Coupés à droite : calendar (`.ics`), logique et logisim, montage, recherches (les onglets), tableau-maison, youtube-dl.

Du texte sous 11 px : 129 ploxions, surtout les ploxions de science et de forge.

## Refaire l'audit

`tools/marketplace/` : `recolte.mjs` (le code public du labo), `audit.mjs` (à lancer par `tools/faux-iphone/faux-iphone.mjs --script`), `cdn.mjs` (les CDN depuis npm), `planche.py` (28 écrans par image). Les causes réparées ont chacune leur test : `tests/marketplace-732.test.mjs`.
