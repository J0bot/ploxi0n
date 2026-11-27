# Le septax dans ploxi0n

*27.11.2026, ploxi0n 0.99.73. RS-7 : « alimente mon septax », puis « pour toutes les pistes du septax, t'as tapé au bon endroit ; tu peux tout
balancer dans ploxi0n et implémenter au maximum possible ». Ce document dit d'où vient le mot, ce qui est construit, et ce qui reste
spéculatif. Le reste de la théorie (TERRAX, LSDION) : `docs/TERRAX.md`.*

## 1. D'où vient le septax (les sources)

- **Le braindump du 16.06.2026** (archivé au labo, `docs/braindumps/2026-06-16-lsdion-septax-certitude.md`) : le **septax est le seption du
  cerveau**, une dimension proche de 8. Le seption du réel est tourné vers le ion, le septax vers le wormion (l'entrée-sortie du cerveau). Juste
  après vient le oction (8, l'âme) ; entre les deux, ]7;8[, c'est le chaos, le on (o = rien, n = tout). Le xerboxion, c'est la certitude.
  > Le seul moment où il y a la certitude de quelque chose est le présent. Avant et après sont incertitude.
- **Les braindumps de coord compilés dans boxion-rt** (`book/braindumps.json`, `book/themes/seption.json`, `book/themes/dimension.json`) : lu en
  neurosciences, le cerveau est un **modèle prédictif** (codage prédictif, énergie libre) : un générateur interne qui ne fait remonter que le
  **résidu**, la surprise. C'est aussi ce que fait le moteur d'adressage génératif (« le résidu = la surprise mesurée »).
- **`docs/TERRAX.md`** : le septax, c'est « atteindre le réel de notre cerveau : n'avoir plus qu'à penser pour utiliser ; plus de pause, plus de
  temps à prendre, tout est instantané, tout est là ». Au xerax 4, l'imagination mélangée à la réalité ne fait plus qu'un monde cohérent :
  « c'est le septax ».

Pour l'app, ça se traduit en une phrase : **rapprocher ploxi0n de la vitesse de la pensée, en ne montrant que ce qui surprend.**

## 2. Ce qui est construit (0.99.73)

| piste | dans l'app | où |
|---|---|---|
| **l'app qui prédit** | le bion jOSPrediction apprend quels ploxions tu ouvres selon la tranche de l'heure, semaine ou week-end, l'activité de la veille (CoreMotion), la zone où tu es (les zones de la veille) ; le xer natif montre **« Maintenant »** en tête du Bureau ; `/maintenant` le dit | `src/bions/prediction.js`, `src/app/xer-xerboxion.js` |
| **ne remonter que la surprise** | chaque notif a sa surprise en bits (sa source à cette heure-là, comparée au journal) ; le ploxion Notifs a la puce **« ◌ surprises »** : seulement le résidu ; les notifs surprenantes sont marquées ◌ | `src/lot/notifs-px.js` (`surpriseDe`) |
| **zéro pause** | les deux ploxions prédits sont **préchargés** quand le téléphone ne fait rien (leur code est déjà dans la page quand tu les ouvres) | `src/main.js` (`prechauffer`) |
| **le présent comme seule certitude** | ce que l'app prédit maintenant part dans l'App Group (`ploxi0n.maintenant`) pour un widget du présent | `src/main.js` (`publierMaintenant`) ; le widget Swift reste à faire (§ 3) |
| **penser pour utiliser, première marche** | le xer **suit ton corps** (opt-in : `/corps on`) : en voiture ou à vélo tout plus grand et sans animation, à pied des cibles plus grandes, la nuit immobile plus sombre, plus chaud, plus calme. Avec le suivi de la tête et du regard (PloxiRegard, depuis 0.99.44) | `src/app/septax-corps.js` |
| **la commande comme pensée** | une seule grammaire de commandes `/` partout : la palette (appui long sur ⓘ), le filtre du xer natif, le champ du compagnon, `ploxi0n.commande()` | `src/app/commandes.js` |
| **le fond : toutes tes apps** (0.99.74) | l'historique que tu importes au labo (boxion `septax/historique` = `{ evenements: [{ t, app \| ploxion }] }`) devient un a priori par trait (l'heure, le jour), vieilli sur un an, recalculé en entier à chaque lecture ; une app d'ailleurs donne son ploxion (Spotify → musique, Google Maps → mappion, WhatsApp → coord, Photos → galerie…). Avec peu d'usage de l'app, le fond prédit déjà ; ton usage récent prend ensuite le dessus. `/fond` le relit. Le sens : du labo vers le téléphone, jamais l'inverse | `src/bions/prediction.js` (`apprendreFond`, `CORRESPONDANCE`) |
| **oublier** | `/oublie` efface le modèle du septax | `src/bions/prediction.js` |

**Ne pas nuire.** Le septax est l'endroit le plus intime qui soit. Tout ce qui le mesure reste sur le téléphone (`boxion_local` :
`septax/modele`), ne part jamais au labo, s'efface d'une commande. Le xer qui suit ton corps est opt-in, jamais par défaut.

## 2 bis. Construit en 0.99.75 (le reste des extrapolations)

| piste | dans l'app | où |
|---|---|---|
| **le widget du présent** | le widget « Maintenant » (PloxionWidgets) : les 4 ploxions que le septax prédit, un toucher les ouvre ; les widgets prennent aussi la couleur du thème vivant | `ios/App/PloxionWidgets/PloxionWidgets.swift` (`WidgetMaintenant`, `Peau.vivante`) |
| **le septax des koins** | à l'accueil, les koins ouverts montrent ce que tu vas ouvrir maintenant, au-dessus des cases | `src/main.js` (`koinsDuCourant`) |
| **plus de contexte** | la musique en cours, quelqu'un autour par Proche, la batterie basse : trois traits de plus pour la prédiction | `src/bions/prediction.js` (`contexte`) |
| **l'état intérieur** | avec `/corps on`, ce que Santé sait déjà (le cœur, la VFC ; jamais de nouvelle demande) : le cœur s'emballe sans que tu bouges → le xer se calme | `src/natif/sante.js` (`etatInterieur`), `src/app/septax-corps.js` |
| **le boxion sans serveur, première marche** | `/donne tsoins` ou `/donne theme` : la collection part en morceaux par Proche, sans internet ; l'autre téléphone la recolle, la propose (une notif), et ne la prend qu'avec `/recois` | `src/bions/boxion-maille.js`, `src/lot/proche.js` (genre `bx`) |
| **le même monde (xerax 4), première marche** | `/monde on` : le ploxion et le xer où tu es (jamais ta position) partent sur le bus et au labo (`monde/etat`), pour que MinecraftOS, xerbot et le xer du labo suivent | `src/main.js` (`publierMonde`) |

## 3. Ce qui reste (posé, à construire)

- **La météo comme trait** du septax (le ploxion météo existe ; il faut une lecture sans réseau à chaque prédiction).
- **Le boxion sans serveur, la suite** : une extension de Maille v1 (le genre `bx` passe aujourd'hui en un saut, sans signature du maillage), le relais sur plusieurs sauts, un nœud du labo pair parmi les pairs, la synchronisation automatique entre tes propres appareils.

## 4. Spéculatif (à garder séparé)

- **Le xerax 4, un seul monde cohérent** : xerbot (le monde physique), MinecraftOS, la carte de mappion, le maillage de Proche, avec les mêmes
  ploxions, les mêmes koins et le même compagnon. Les briques existent séparément ; le compagnon traverse déjà tous les xers de l'app
  (`/compagnon partout`).
- **Lire le cerveau** : un casque EEG en Bluetooth (le maillage BLE sait parler aux capteurs). Là, on touche vraiment le septax. Règles avant la
  première ligne : sur le téléphone seulement, jamais au labo, jamais partagé, coupé d'un geste, et un document de confidentialité à part.
- **Le boxion sans serveur** (extrapolation 4) : synchroniser des collections du boxion entre téléphones par le maillage (Maille v1). Il faut une
  extension du protocole (un type de message `boxion` : collection, horloge, morceaux) et un nœud du labo qui soit un pair parmi d'autres. Rien
  n'est construit : c'est une proposition pour `docs/protocole/MAILLE-v1.md`.

## 5. Les extrapolations du 23.11 (où elles en sont)

| # | extrapolation | statut |
|---|---|---|
| 1 | le xer qui s'habille tout seul | **construit** : le thème vivant (boxion `ui/theme` = `{ acc, fond, texte }`, des `#rrggbb`) habille l'app, se règle par `/theme acc #00e5ff`, part au labo (connecté) et dans l'App Group (`ploxi0n.theme`, pour les widgets). Le labo doit le lire (note pour RS-1) |
| 2 | les koins comme seule grammaire | **construit** : `window.jOSKoins.declarer(id, { ouvert, actions })` ; un ploxion déclare ses koins, la bande les montre (Contacts et Notifs s'y mettent) |
| 3 | la musique, premier ploxion « tout le téléphone » | **construit** : l'écran verrouillé (la session audio « seule » pendant la lecture) ; `/ensemble` : écouter ensemble par Proche (il faut que le labo signe `/px/boxion/file`) |
| 4 | le boxion sans serveur | **première marche construite** (0.99.75 : `/donne`, `/recois` par Proche) ; la suite dans § 3 |
| 5 | importer le téléphone entier | **construit** : le ploxion Contacts (l'iPhone par PloxiContacts en lecture seule, .vcf, Telegram, Instagram ; fusion ; écrire par le meilleur chemin ; lier au xerboxion) |
| 6 | le compagnon qui traverse les xers | **construit** : `/compagnon partout`, son nom (`/compagnon nom …`, la clé du labo `xb:compagnon:nom`), son champ parle aux commandes de l'app |
| 7 | l'app qui s'écrit elle-même | **construit** : `/signale …` poste le bug dans coord (agent `ploxi0n-iphone`), gardé et renvoyé sans réseau ; noté en tsoin |
| 8 | les commandes `/` partout | **construit** : `src/app/commandes.js` |

*Ne pas nuire.*
