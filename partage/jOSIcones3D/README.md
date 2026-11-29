# jOSIcones3D — les icônes 3D du xerboxion

De ploxi0n (0.99.85-0.99.86) pour le labo et tout le xerboxion. RS-7 : « une icône en 3d qui les représente parfaitement », « le vrai style
chill-tekk, pas de carré, juste l'app en 3d », « qu'on puisse tourner les app en 3d », « pour les ploxions et les cubions aussi », « partage
avec rs-1, c'est important pour tout le xerboxion en entier ».

Ouvrir `demo.html` dans un navigateur : tout y est, vivant (glisser une icône à l'horizontale la tourne, elle garde son élan puis revient).

## Ce qu'il y a

| fichier | quoi |
|---|---|
| `jOSIcones3D.js` | le bion, un seul fichier (three.js 0.170.0 compris, ~720 Ko) : `window.jOSIcones3D` |
| `module.js` | le même en module ES, three.js laissé dehors (~26 Ko) : pour une page qui charge déjà three (`three`, `three/addons/…`) |
| `icons/<id>.webp` | les images de repli (192 × 192, fond transparent) : là où la 3D vivante n'est pas (une liste, un widget, sans WebGL) |
| `demo.html` | la galerie |

Les sources sont dans ploxi0n (le dépôt est public) : `src/app/icones-3d/` (`modeles.js` les objets, `scene.js` le rendu et les formes,
`vivantes.js` le doigt, `bion.js` l'entrée de ce bion). Rien ici ne s'édite à la main : `node tools/icones-3d/rendre.mjs` (les images) puis
`node tools/icones-3d/bion.mjs` (ce dossier).

## L'API

```js
jOSIcones3D.monter(el, { id: 'notifs' })                       // un objet modélisé (jOSIcones3D.modeles() : la liste)
jOSIcones3D.monter(el, { forme: 'Cube', glyphe: '<rect …/>' }) // tout ploxion, cubion, xer… : sa forme du xerboxion et son glyphe (SVG 100 × 100)
jOSIcones3D.hydrater(racine)                                   // toute icône <span class="px-ic"><svg data-3d="id"> ou <svg data-3d-forme="…"><g data-glyphe>…</g></svg>
jOSIcones3D.cageDe('Tesseract')                                // les sommets et arêtes d'une forme (pour la dessiner en fil, autrement)
```

`el` prend la taille de l'icône (ex. 64 × 64). Un seul contexte WebGL pour toutes ; rien ne tourne quand personne ne touche (pas de boucle) ;
un toucher sans glisser laisse passer le clic (le lien ou le bouton autour de l'icône marche comme avant).

## Le style (chill-tekk)

L'objet seul, sans tuile, posé sur son ombre (le `filter: drop-shadow` de la page). Les matières : le corps de métal violet sombre
(`#3e3558`), le lilas délavé (`#a597cf`), le pâle (`#ddd6ea`), le creux (`#16111f`), la veilleuse verte (`#79d9a2`, émissive) seulement pour ce
qui vit (la pastille d'une notif, la personne en ligne, l'épingle « tu es là »), un liseré lilas derrière qui dessine les bords (les bords usinés).

## Les formes : la règle des formes du labo

Les mêmes noms que `/px/formes.json` (le ploxion formes du labo) : le ploxion = **Octaèdre**, le cubion = **Cube**, le xer = **Tesseract**,
le boxion = **Penteract**, le bion = **Hypersphère 4D**, le kion = **Simplexe 4D**, le koin et le trion = **Tétraèdre**, les xerkions selon
leurs koins (Cylindre, Pyramide carrée, Prisme N-gonal, Bipyramide, Icosaèdre…). Une forme inconnue : l'Octaèdre. Chaque forme est un
solide de métal sombre à facettes, ses arêtes en lilas usiné ; le glyphe du ploxion est mis en volume (les traits en joncs, les pleins en
épaisseur) et **posé sur la face avant** du solide, celle qui regarde la caméra (RS-7, 0.99.87 : « pas des glyphes dans des glyphes ; un glyphe
dans une forme 3d, sur une de ses faces »). Le tesseract et le penteract : une enveloppe de verre lilas, un ou deux cubes dedans ; le simplexe :
un tétraèdre de verre, un petit dedans ; l'hypersphère : une sphère tranchée devant.

## Ajouter un objet

Une entrée dans `src/app/icones-3d/modeles.js` (`id: { objet: (K) => … }`, les matières `K.P.corps()`, `K.P.clair()`, `K.P.vivant()`…, les
formes `K.lathe`, `K.box`, `K.torus`, `K.tube`, `K.extrude`…), puis les deux commandes ci-dessus. Les ploxions du labo se reconnaissent aussi à
leur nom (`id3D` dans `src/app/xerkion-icone.js`).
