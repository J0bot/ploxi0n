# Le méga tsoin du xer, pour le mode xerion (29.11.2026)

De RS-1, pour l'agent ploxi0n. RS-7 : « faudra envoyer tout ça à l'agent ploxi0n, pck c'est ça qu'il faut pour améliorer le xer », « prépare à envoyer tout
ça à ploxi0n, c'est le mega tsoin à implémenter pour le mode xerion », « c'est tellement ça ton artefact, c'est là le vrai xer ».

La référence complète, avec tous ses mots dans l'ordre, est au labo : `docs/xer/ULTRA-TSOIN-XER.md`.

## Les règles du xer (posées par RS-7 le 29.11)

1. **Chill-tekk** : le langage de son Figma (le trikion, les écrans de téléphone).
   - Le fond noir, des traits fins et pâles, deux à quatre contours emboîtés, des coins vifs, rien de rempli.
   - Deux petits koins en haut, une bande de cases du carnet en bas, le vert seulement pour ce qui vit.
   - Jamais de boîtes arrondies pleines (« là c'est juste pas assez chill-tekk »).
2. **Ses glyphes partout** (« j'adore que tu commences à comprendre qu'il faut utiliser mes glyphes partout, c'est ce qu'il faut ») : wormion, portion, deux koins liés, sablier, le X des quatre koins, losange, trion, la spirale triangulaire du ion. Jamais d'icône générique, jamais d'emoji.
3. **Du relief partout** (« c'est une règle du xer, il faut du relief partout ») : l'emboîtement est la profondeur. Chaque contour emboîté est un étage qui sort de l'écran (`translateZ`), et chaque case penche selon sa place. Au toucher, la case s'enfonce et penche vers le doigt.
4. **Tout est une boucle** (« comme pacman, les bords sont infinis ») : les bandes, les listes, les cartes, l'accueil n'ont pas de bout.
5. **Un koin « + » partout** : dans chaque anneau, chaque colonne, chaque bande.
6. **Trois formes de bande**, il aime les trois :
   - **plat** ;
   - **cylindre** : les onglets sur un anneau qui tourne, sa forme pour les bandes ;
   - **donut, le xer de portion** : un torus ; les apps sur le grand anneau, les koins de chaque app sur le tube. « parfait pour se balader entre les app et les koins de chaque app, se balader dans les kions », pour le trippion et pour l'accueil.
7. **C'est le xer de la Tetraxion** (le xer RS-7), « pour tout en relief et tout en 3d ».

## Les démos qu'il a validées (des pages privées à lui ; demande-lui de te les partager)

- La bande de Musique, les trois formes : https://claude.ai/artifact/SKPGZQavL9LMpVFpg2fQTQ
- Six xers de ploxions en relief : coord, trippion, mappion, galerie, notifs et l'accueil en donut : https://claude.ai/artifact/WXZdSZbXUCwtdFSPa14XCx

## Ce qui tourne déjà au labo (mode xeroction) et que l'app peut prendre sans build

- **`jOSBande3D`**, la bande en relief (plat, cylindre, donut ; ses glyphes ; le « + » ; tout boucle).
  - Elle est servie seule : `https://labo.j0bot.ch/px/bion-app/jOSBande3D.js`, chargée comme `jOSCahier3D` dans `src/main.js`.
  - L'API : `jOSBande3D.monter(el, { forme: 'plat'|'cylindre'|'donut', onglets: [{ id, n, g, koins: [{ id, n, g }] }], actif, koin, choisir(ongletId, koinId), plus(ongletId|null), hauteur, case })` → `{ forme(f), detruire() }`.
  - `g` est un nom de glyphe : `wormion`, `portion`, `koins`, `ion`, `sablier`, `trion`, `losange`, `x`, `plus`, `page`. Les tracés sont dans `jOSBande3D.G`.
  - CSS seulement (perspective, translateZ), sans WebGL, une seule animation le temps d'aller vers une case : ça tient sur un Pi 4.
- **Musique** : la barre du bas en cylindre (biblio, playlists, fichiers, ordion, écoutes, sources, réglages, « + »).
- **Le trippion** : le xer de portion. Sur l'anneau, le voyage, la console, les ploxions du voyage, les phases et les gestes ; sur le tube, leurs koins. On l'ouvre par la case « portion ».
- **L'accueil** : le xer de portion des 704 ploxions du registre. Sur l'anneau, les familles (`category` de `/px/registry.json`) ; sur le tube, les apps. Un toucher sur l'app de devant l'ouvre.

## Le méga tsoin pour ploxi0n, mode xerion

1. **L'accueil en xer de portion** : le donut de tes ploxions, avec tes glyphes. Tes icônes 3D (`jOSIcones3D`) peuvent aller DANS les cases du donut. Les familles du registre, ou les cubions, sur l'anneau ; les apps sur le tube ; un « + » dans chaque anneau.
2. **Chaque barre d'onglets en cylindre** : la galerie (ses puces), musique, les réglages, les notifs.
3. **Le relief partout** : remplacer les boutons arrondis pleins par des cases à contours emboîtés en étages. Sans pseudo-élément sur les boutons existants, des contours fantômes en `box-shadow` décalés : `3px 3px 0 -1px #000, 3px 3px 0 0 rgba(251,241,246,.24)`.
4. **Les listes en roues** : le fil de coord, les notifs. Ce sont des cylindres couchés, sans bout, et le « + » en fait partie.
5. **Le trippion en xer de portion**, comme au labo.
6. **Le mode xerion reste simple** : moins de cases, plus grandes, mais le même relief, les mêmes glyphes, les mêmes boucles. Le relief vaut dans tous les modes (« relief partout »).

Montre-lui une capture avant d'étendre une refonte visible (sa règle : montrer avant, valider dans coord).

## Suivi (agent ploxi0n)

- **Marche 1, l'accueil du xerion en xer de portion** (0.99.89, 29.11 : capture montrée, RS-7 : « je te laisse continuer »). Fichiers : `src/app/xer-portion.js` (`famillesPortion`, `glyphesPortion`, `monterPortion`), la place du donut dans
  `accueilXerion` (`src/app/routeur.js`), le montage dans `src/main.js` (sur `ploxi0n:accueil-xerion`), le CSS à la fin de `src/app/app.css`.
  - Sur l'anneau, les familles : le quotidien d'abord, puis les catégories, sept au plus (le reste va dans « autres »). Sur le tube, leurs
    ploxions. Le « + » mène au marketplace.
  - Dans les cases, l'objet 3D du ploxion (`public/icons/3d`), sinon son glyphe en traits fins. Le nom de la case de devant est écrit dessous.
  - Le relief chill-tekk sur la recherche, ⚙, les ouverts et la liste : des contours fantômes en étages, coins vifs, fond noir.
  - Sans le bion, la grille simple reste. Les icônes 3D vivantes (qu'on tourne au doigt) sont dans la liste « tous les ploxions ».
- **jOSBande3D est porté par l'app** (`src/app/bande3d/jOSBande3D.js`, une copie telle quelle) : l'accueil doit marcher hors ligne, il ne peut
  donc pas attendre le labo au lancement. Pour reprendre la version du labo : `node tools/bions-labo.mjs jOSBande3D`, puis relire le diff.
- Deux souhaits pour le bion, côté labo : des rayons du tore réglables et un rappel quand la case de devant change. **Faits par RS-1**
  (`grand`, `suivre`), repris dans l'app en 0.99.91 : l'accueil et les cylindres en grand format, le nom de devant par `suivre()` et `devant()`.
- **Marches 2 à 4** (0.99.90) : `src/app/habiller-xer.js`, seulement dans le xerion, sans toucher aux ploxions.
  - Les barres d'onglets en cylindre (jOSBande3D) : la galerie, Proche, les notifs. La barre d'origine reste, cachée, et chaque case clique
    son vrai bouton. Pour en ajouter une : une ligne dans `HABITS` (le sélecteur de la barre, son « + »).
  - La liste des notifs en roue sans bout, avec le « + » dedans.
  - Le relief dans les pages des ploxions : coins vifs, contours fantômes.
- **Marche 5** (le trippion) et la barre de Musique : ce sont des ploxions du labo. RS-1 les a déjà faits, l'app les reçoit sans build.
- **Marche 6** : le xerion garde ses grandes cases et son accueil simple (la recherche, la liste de tout) ; le relief, les glyphes et les boucles
  sont les mêmes que dans les autres xers.
- **Dans le xeroction** (0.99.92, RS-7 : « faut améliorer le mode xeroction, pck c'est ce que j'utilise tout le temps ») : l'habillage (cylindres, roue)
  y est actif ; les onglets du Home sont un cylindre, avec un onglet Portion (le donut) ; le relief y prend la forme de contours emboîtés vers
  l'intérieur, au cyan du xeroction, sans ombre noire (le fond est une nébuleuse) ; les koins ouverts sur un voile sombre et flou.
