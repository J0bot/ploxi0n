# Les xerbions peuvent-ils tourner sur l'iPhone ? (22.12.2026)

RS-7 : « il faut que tu checkes si les xerbions pourraient tourner sur iOS ». Un xerbion : un organe, un modèle (RS-B). La réponse courte :
**oui pour presque tous, sauf le grand cerveau.** Ce qui décide n'est pas la vitesse, c'est la mémoire.

## Ce qui a été mesuré

Dans Chromium, sans carte graphique, sur un serveur (Xeon à 2,1 GHz, un seul fil). **Pas encore sur un iPhone** : le banc de l'app le fera (Banc › « les xerbions »).

| quoi | taille | temps | freiné ×4 |
|---|---|---|---|
| un réseau en Rust, 0,2 million de poids | 0,8 Mo | 0,02 ms | 0,2 ms |
| un réseau en Rust, 3 millions de poids | 12 Mo | 0,65 ms | 3,3 ms |
| un réseau en Rust, 12,6 millions de poids | 50 Mo | 3 ms | 31 ms |
| reconnaître une image (1000 choses) | 7 Mo | 65 ms | 303 ms |
| trouver les objets d'une image (80 choses) | 4,6 Mo | 85 ms | 368 ms |
| ouvrir les yeux du scanner la première fois | 21 Mo | 1 à 1,4 s | |

## Le verdict, par taille

| xerbion | où il tourne | verdict |
|---|---|---|
| **minuscule** : un par ploxion, entraîné sur les tsoins (le plan de RS-B), jusqu'à 50 Mo | WebAssembly, dans la page | ✓ partout, sans build natif, sans qu'on le sente |
| **petit** : les yeux, la mémoire par le sens, la voix, 5 à 300 Mo | WebAssembly ; plus vite avec WebGPU ou Core ML | ✓ le scanner le fait déjà |
| **moyen** : parler ou décrire une image, 0,5 à 2 milliards de poids, 0,4 à 1,5 Go en 4 bits | en natif seulement (Core ML ou Metal) | ◇ possible, à la limite sur 6 Go de mémoire |
| **grand** : le cerveau actuel de Rosa, 35 milliards de poids, 22 Go | le PC | ✗ jamais sur un téléphone ; il lui parle par le xion |

## Ce qu'iOS impose

- **La mémoire.** Une page web a son propre plafond : des développeurs rapportent environ 2 Go, et le droit « mémoire augmentée » n'y change rien. L'app native en a plus, et
  ploxi0n a déjà ce droit (`App.entitlements`). Donc : au-delà de quelques centaines de Mo, un xerbion doit être natif.
- **WebGPU** est allumé de base dans Safari 26. Pour une app comme la nôtre (WKWebView), une réponse d'Apple sur son forum va dans le même sens, mais je n'ai pas trouvé la note
  officielle, et des plantages sont signalés sur iPhone 15. À essayer, avec le WebAssembly derrière.
- **En arrière-plan, rien ne calcule.** Un xerbion pense quand l'app est à l'écran.
- **L'App Store** interdit de télécharger du code. Des poids sont des données, mais je n'ai pas trouvé d'Apple qui le confirme noir sur blanc : les embarquer reste le plus sûr.

## Ce qu'Apple donne déjà

- **Vision**, sur tous les iPhone : reconnaître plus de mille choses, lire un texte, lire un code-barres. Zéro Mo. Le scanner s'en sert (`PloxiOeil`).
- **Foundation Models**, le modèle de langage d'Apple : seulement à partir de l'iPhone 15 Pro. Il accepte des images depuis iOS 27, d'après des développeurs. **Pas sur un iPhone 14.**

## Un seul code Rust, est-ce que ça tient ?

Oui, et c'est le bon plan. Le même Rust tourne sur le PC, en WebAssembly dans la page, et en natif sur l'iPhone (`aarch64-apple-ios` : `ploxi-coeur` s'y compile déjà à chaque
version). Une seule règle : **un xerbion reçoit des nombres et rend des nombres**. Pas de fichier, pas de réseau, pas d'horloge : comme les ploxions du bac de Rosa.

## Ce qui manque pour trancher le reste

La liste des xerbions de RS-B, avec leur taille et leur mémoire en marche (la chambre en 3D, l'image en 64 et 256, le mouvement). Et une mesure sur le vrai iPhone.
