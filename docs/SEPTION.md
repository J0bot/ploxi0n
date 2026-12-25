# Le xer seption

Le code : `src/lot/seption.js`. Les glyphes : `src/app/trikion.js`, `src/app/trikion-planches.js`. Le cerveau : `rust/ploxi-coeur/src/duo.rs`, celui de l'écran couché.

## Ce que RS-7 a dit

- 22.12 : « on va mettre tous nos xer ensemble en un seul xer. Tout en même temps, ultra optimisé, tout aligné. » « Dès qu'on crée un nouveau xer, ça s'ajoute juste une couche en plus sur le xer. On peut voir les couches grâce au wormion, mais sinon, notre xer, il reste le xer. » « C'est pour améliorer, et en fait remplacer le xer de xeroction. »
- 22.12, sur la vidéo du robot qui enfile des peaux : « OUI ». Le cubion reste le même, chaque xer est une peau, le wormion montre l'empilement.
- 25.12, sur le puits à deux knobs (2.4.2) : « make all of this to the seption. C'est exactement ça. » « Il faut qu'on continue de faire le xer pour le seption. Demande à RS-1 et à RS-B tous les glyphes du trikion. »

## Ce qui est fait (2.5.0)

- Le monde en haut, le wormion à gauche, le portion à droite, le nom entre les deux.
- Un ploxion par case, sept couches sur chacun : les six xers de l'app, et le seption au cœur. La liste vient de `MODES` : un xer de plus ajoute une couche sans rien changer ici.
- Le wormion ouvre les couches une à une et s'approche en même temps. Au bout, on entre dans le ploxion. Toucher : reculer.
- Le portion se déplace. Toucher : ouvrir. Les deux à la fois : le trion.
- Les deux knobs et le fond sont ses planches du Figma « trikion » : `wormion-carre`, `portion`, et `xer-1` à `xer-40` jouées par le wormion.
- Au cœur de Musique, le cube de RS-B (`src/lot/cube-musique.js`, 2.4.5) : le wormion tourné jusqu'au bout y entre, le portion ouvre Musique. `coeurs` dans `main.js` : un cube de plus, une ligne de plus.
- Derrière le nom : aller à une couche, enfiler ce xer dans l'app, aller au puits, ouvrir l'app ici.
- bion-1 penché déplace, un coup ouvre, deux coups reculent : le code de l'écran couché. Pas essayé ici avec un vrai bion-1.

## Extrapolé, pas dit par RS-7

- La forme de chaque couche (octogone pour chill-tekk, hexagone pour xerboxion, papillon pour xeroction…) et sa couleur. Demandé à RS-B : quel glyphe va à quel xer.
- L'ordre des couches : celui de la liste des xers de l'app.
- Lire `xer-1` à `xer-40` comme une animation. Demandé à RS-1.

## Pas fait

- Le seption de RS-B (sa page, avec `cubion.js`, le corps commun des cubes) et celui-ci sont deux choses. Ici je n'ai que son cube musique.
- Il ne remplace pas encore le xer de xeroction : c'est un ploxion, qu'on peut choisir comme départ.
- Une couche change le trait et la couleur, pas encore ce qu'on lit : chaque xer pourrait montrer son information à lui (les liens, l'heure, l'origine).
- Le relief du bion `trikion` de RS-B.
