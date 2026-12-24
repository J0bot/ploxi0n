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

## Sur invitation (2.3.0, `src/natif/acces-labo.js`)

RS-7, 24.12 : « ça va plus automatiquement se connecter à mon labo […] la seule manière, c'est si quelqu'un scanne un code QR d'invitation […] à partir de zion […] toutes les personnes qui
ont déjà installé l'application et qui ont déjà mon labo peuvent se reconnecter ». Puis : « le seul labo qu'ils pourront accéder, c'est xerboxion.org […] il y aura le Nexus et le
Marketplace et toute la partie publique du projet ».

| | sans invitation | invité, à partir de zion, ou déjà là |
|---|---|---|
| `xerboxion.org` | le catalogue, le code et les images des ploxions, le wiki ; sans compte, sans jeton | pareil, et il remplace le labo s'il tombe |
| `labo.j0bot.ch` | rien ne part vers lui | son compte, ses données |

- **Le QR** : celui du labo, `/join?inv=<code>&niv=<rang>`. Scanné dans l'app (l'accueil › Invitation, ou ⚙ › Compte), il ouvre la page du labo ; une fois fermée, l'app se connecte.
- **Le rang** écrit dans le QR ne prouve rien. C'est celui que le labo donne avec le jeton qui ouvre la porte : zion, Mion, xerion, xerboxion, xeroction. Plus petit : le jeton est rendu.
- **Déjà là** : un téléphone où un compte du labo a été connecté avant la 2.3.0. Décidé une fois, au premier lancement ; se déconnecter n'y change rien.
- **Un téléphone neuf, la même personne** : « j'ai déjà un compte zion ou plus ».

**Ce que l'app ne peut pas garantir toute seule** (côté serveur, à faire par la session du labo) :

1. `labo.j0bot.ch` répond encore à n'importe quel navigateur : le registre et le code des ploxions y sont lisibles sans compte. Pour que personne ne l'ait, c'est lui qui doit fermer.
2. `POST /api/app/apple` crée un compte bion à qui le demande (`docs/dev/57` du labo). L'app ne le propose plus sans invitation ; la route, elle, est toujours ouverte.
3. La caméra de l'iPhone ouvre le QR dans Safari, pas dans l'app : il manque `/join*` dans `/.well-known/apple-app-site-association`.

## L'état des serveurs, vu le 24.12

`labo.j0bot.ch` et `www.xerboxion.org` ont la même adresse IP et les mêmes données : **un seul labo, deux noms**. Le second sauve d'une panne du nom, pas d'une panne de la machine.
Les autres noms de `xerboxion.org` ont une adresse, mais aucune connexion https n'aboutit. `xerboxion.org` tout court n'a pas pu être essayé.

## Ce qu'il faut pour un vrai deuxième labo

1. Une autre machine, chez un autre fournisseur ou sur un autre réseau, derrière `www.xerboxion.org` ou `xerboxion.org`, avec un certificat valide.
2. **Les mêmes comptes et les mêmes jetons** (les tables des utilisateurs et des jetons, recopiées du premier). Sans ça, il répond 401 et ne sert qu'à lire ce qui est public.
3. `GET /api/app/moi` : 401 en JSON sans jeton. Les quatre routes de `docs/BOXION-V1.md`. Le registre et le code des ploxions (`/px/…`).
4. **La copie du reste, d'un serveur à l'autre** : les fichiers, coord, le wiki, les tsoins partagés. L'app ne garde d'accord que les documents du compte ; elle ne peut pas recopier le reste.

Un autre nom que ces deux-là : l'ajouter à `LABOS`, dans `src/natif/labos.js`.
