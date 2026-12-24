# Plusieurs labos (2.2.1)

RS-7, 24.12 : « labo.j0bot.ch est de retour, fais en sorte que l'application puisse accéder de nouveau au xerboxion.org, et que si labo.j0bot.ch tombe, ça utilise un autre labo de
xerboxion.org mais garde toutes les données similaires ».

## Ce que fait l'app (posé : `src/natif/labos.js`, `tests/labos.test.mjs`, `tools/faux-iphone/parcours-labos.mjs`)

- **La liste**, fermée et en https : `labo.j0bot.ch`, `www.xerboxion.org`, `xerboxion.org`. Personne ne peut y ajouter une adresse à distance.
- **Il tombe** (pas de réponse, 502, 503, 504, 52x, et une sonde qui échoue) : l'app passe au premier qui répond. Une lecture en cours est refaite chez lui ; un message envoyé ne l'est
  jamais, il serait peut-être en double. Dès que `labo.j0bot.ch` répond, il reprend.
- **La sonde** : `GET /api/app/moi` sans jeton. Un labo a des comptes : il répond 401 en JSON. Un Nexus, qui ne garde rien de personne (`docs/BOXION-V1.md`), répond autre chose : ton
  jeton n'y va pas. Un remplaçant est resondé toutes les dix minutes avant de le recevoir.
- **Les documents** (`jOSBoxion`) : pour l'app, c'est un seul labo dont le serveur peut changer. Elle y laisse une marque au hasard à chaque accord. Le remplaçant a la marque : c'est la même
  machine sous un autre nom, rien ne repart. Il ne l'a pas : l'app ne croit aucune suppression et lui rend tout ce que garde ce téléphone. Pareil au retour du premier. Une version battue va
  dans la corbeille.
- **Un labo qui ne connaît pas ton compte** ne reçoit rien, ne cache rien, passe en dernier, et ne te déconnecte pas.
- **Le labo reste coupé jusqu'à un geste** : la carte « Le labo est de retour », ou ⚙ › Réseau. Ce qui est écrit, changé ou effacé pendant la coupure est mis de côté et part à ce moment-là.
- La version App Store n'a aucun labo.

**Ce que l'app ne peut pas faire** : donner au remplaçant ce que ce téléphone n'a jamais ouvert. Seule une copie de serveur à serveur le peut (plus bas, points 2 et 4).

## L'état des serveurs, vu le 24.12

`labo.j0bot.ch` et `www.xerboxion.org` ont la même adresse IP et les mêmes données : **un seul labo, deux noms**. Le second sauve d'une panne du nom, pas d'une panne de la machine.
Les autres noms de `xerboxion.org` ont une adresse, mais aucune connexion https n'aboutit. `xerboxion.org` tout court n'a pas pu être essayé.

## Ce qu'il faut pour un vrai deuxième labo

1. Une autre machine, chez un autre fournisseur ou sur un autre réseau, derrière `www.xerboxion.org` ou `xerboxion.org`, avec un certificat valide.
2. **Les mêmes comptes et les mêmes jetons** (les tables des utilisateurs et des jetons, recopiées du premier). Sans ça, il répond 401 et ne sert qu'à lire ce qui est public.
3. `GET /api/app/moi` : 401 en JSON sans jeton. Les quatre routes de `docs/BOXION-V1.md`. Le registre et le code des ploxions (`/px/…`).
4. **La copie du reste, d'un serveur à l'autre** : les fichiers, coord, le wiki, les tsoins partagés. L'app ne garde d'accord que les documents du compte ; elle ne peut pas recopier le reste.

Un autre nom que ces deux-là : l'ajouter à `LABOS`, dans `src/natif/labos.js`.
