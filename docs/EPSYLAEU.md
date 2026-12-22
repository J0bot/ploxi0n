# L'epsylaeu : tous les tsoins en un instant (2.0.7)

RS-7, 22.12.2026 : « trier tout, partout : par catégorie, par RS, par complexité, par ligne de code […] voir la fractale avec toutes les données : les endroits dans
le mappion de ce moment-là, le son qui a été écouté à ce moment-là. Faudrait tout voir en fait, c'est ça le concept. »

- Le cerveau : `rust/ploxi-coeur/src/epsylaeu.rs` (relier, trier, placer). Pur : pas de réseau, pas d'horloge. Il peut servir tel quel dans le xer de Rosa.
- L'écran : `src/lot/epsylaeu.js`. Les sources : `src/bions/epsylaeu-sources.js`. Les moments d'un dépôt git : `node tools/epsylaeu.mjs [dépôt] [sortie.json]`.

Livrés avec l'app : `nexus.json` (ce dépôt) et `labo.json` (les 1087 moments du PC, faits par RS-B avec `tsoin-engine epsylaeu`, le 22.12).

## La forme

Un hexagone, le cubion vu de face, sur une trame de trions. Un secteur par groupe. Toucher un secteur y plonge : il redevient un hexagone entier, trié autrement.
La même forme à toutes les échelles, jusqu'à un moment seul. La couleur est la catégorie, toujours. La forme du point est le genre. Plein : en Rust, ou vécu.
Ce qu'on ne sait pas est un groupe à lui (« sans lieu », « en silence ») : un trou se voit, il n'est jamais deviné.

## Le format « epsylaeu v1 »

Un document JSON, dans le boxion (espace `epsylaeu`, n'importe quelle clé) : ploxi0n les prend tous. Il arrive donc par la redondance, sans build.

```json
{ "v": 1, "source": "le labo",
  "moments": [{ "id": "labo/horloge", "t": 1781000000000, "g": "ploxion", "n": "Horloge", "f": "temps", "r": "RS-1", "l": 420, "c": 33, "e": "rust", "la": 46.52, "lo": 6.63 }],
  "lieux":   [{ "a": 1781000000000, "d": 1781003600000, "la": 46.52, "lo": 6.63 }, { "t": 1781000000000, "la": 46.52, "lo": 6.63 }],
  "sons":    [{ "t": 1781000000000, "d": 200000, "ti": "Un titre", "ar": "Un artiste" }] }
```

| champ | ce que c'est |
|---|---|
| `id`, `t` | obligatoires : un nom unique, l'instant en millisecondes |
| `g` | `ploxion`, `bion`, `outil`, `commande`, `commit`, `tsoin`, `version` |
| `f` | la catégorie : `systeme`, `jeu`, `son`, `temps`, `savoir`, `lieux`, `parler`, `faire`, `autre` |
| `r` | qui : `RS-1`, `RS-B`, `xerxion 1`… |
| `l`, `c` | les lignes ; la complexité (combien de fois le code choisit : `if`, `for`, `&&`, `?`…) |
| `fi` | pour un commit : les fichiers touchés. Ses lignes sont celles qu'il a écrites, comptées à part : c'est le même code que les bions |
| `e` | l'état : `rust`, `js`, `natif`, `porté` (par Rosa, à relire), `trou` |

Le lieu d'un moment : la visite qui le contient, sinon le point le plus proche, à 45 minutes au plus. Le son : celui qui jouait, ou qui vient de finir (5 minutes).
Les lieux et les sons de RS-7 restent sur son téléphone et dans ses boxions. Jamais dans ce dépôt.
