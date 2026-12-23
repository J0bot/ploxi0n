# La boîte : un boxion acheté se relie tout seul (v1)

RS-7, 23.12.2026 : « avec la version market, on puisse acheter un boxion, et dès qu'on a acheté un boxion, on peut le relier automatiquement avec notre iPhone ».

Dans l'app : `src/natif/boite.js` (`creerBoite`). Côté boxion, la référence : `boiteDuBoxion`, dans le même fichier ; en HTTP : `node tools/boxion/neuf.mjs`.
Les essais, avec un menteur et quelqu'un au milieu : `tests/boite.test.mjs`.

## Ce que voit la personne
1. Elle scanne la carte dans la boîte (⚙ › Boxions). C'est son seul geste.
2. Elle branche le boxion, sur le même Wi-Fi. L'app ouverte le trouve en moins de 20 secondes, le relie, le dit, et lui confie une copie de ses données.

Rien n'est attendu : l'app ne cherche rien, et iOS ne demande pas l'accès au réseau local.

## La carte
`ploxi-boite:XXXXX-XXXXX-XXXXX-XXXXX-XXXXX-X` : 26 lettres (Crockford, 130 bits), tirées au hasard pour CE boxion, à l'usine. Le même mot est écrit dans le boxion.
On peut aussi les taper. Le mot vit dans `redon-cles` sur le téléphone, jamais dans une sauvegarde, jamais dans une adresse.

## Le protocole, en HTTP sur le réseau local
Le boxion s'annonce en Bonjour `_xion._tcp`, comme avant.
```
id        = les 16 premiers chiffres hexa de SHA-256("ploxi-boite-id|" + mot)
K         = SHA-256("ploxi-boite-cle|" + mot)
preuve(q) = base64url( HMAC-SHA-256(K, q + "|" + a + "|" + b + "|" + hote) )

GET  /healthz                                        → { ok, nom, boite: id }        « boite » tant qu'il n'est à personne
POST /boite { id, a, hote }                          → { b, preuve: preuve("boxion") }
POST /boite { id, a, b, hote, nom, preuve: preuve("telephone") }  → { cle, nom }      puis ses autres adresses : BOXION-V1.md
```
`a` et `b` : 18 octets au hasard, en base64url. `hote` : l'adresse que le téléphone a tapée (« 192.168.1.20:8730 »).

Le boxion doit :
- refuser (421) si `hote` n'est pas l'adresse où CETTE connexion est arrivée (pas une adresse de sa liste : BOXION-V1.md) : sinon quelqu'un au milieu pourrait répéter les messages ;
- n'accepter un défi qu'une fois, pendant 60 s ; après cinq mauvaises preuves, se taire une minute (429) ;
- comparer les preuves en temps constant ;
- à la bonne preuve : tirer une clé d'accès NEUVE, effacer le mot, ne plus dire `boite`. La carte ne vaut plus rien, même pour qui l'a vendue ;
- rendre la MÊME réponse à la MÊME preuve pendant une minute (RS-B) : le Wi-Fi qui coupe au mauvais moment ne tue pas la carte, et ça n'ouvre rien à qui n'a pas le mot.

Le mot est effacé pour de bon : relier un autre téléphone demande une carte neuve, faite chez lui (`xb boxion boite`).

Ensuite, c'est un boxion comme les autres (docs/BOXION-V1.md). Comme eux, il est en http sur le réseau de la maison : qui écoute déjà ce Wi-Fi peut lire. Le prochain pas, pour
tous les boxions, est de chiffrer ce chemin.

## L'acheter depuis l'app (pas encore ouvert)
`boite.naitre()` tire le mot dans le téléphone et l'attend tout de suite. Il part avec la commande, dans le corps de la requête ; l'atelier l'écrit dans le boxion.
Il s'allume, et il est relié, sans carte. Il manque la boutique.
- Un boxion est un objet : Apple interdit l'achat intégré pour un objet, et ne prend rien dessus. Apple Pay, ou une page web.
- Tant qu'on ne peut rien acheter, l'app ne montre pas de bouton « acheter » (Apple refuse les boutons qui ne mènent à rien) : seulement « Un boxion, c'est quoi ? ».

## TestFlight, un compte Apple Developer
RS-7 : « que ça te propose de créer ton propre compte Apple Developer, ou de télécharger le TestFlight ». C'est sur la page web (`site/boxion.html`), pas dans l'app :
Apple refuse souvent une app du magasin qui envoie vers une version d'essai. Et ce n'est plus nécessaire pour relier un boxion : la version market le fait.
TestFlight apporte le reste : le marketplace, le VPN, Rosa, le code qui se télécharge.
