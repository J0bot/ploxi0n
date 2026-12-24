# Boxion v1 : le contrat entre ploxi0n et un boxion

*22.12.2026, 2.0.3. RS-7 : « je veux terminer toute la partie boxion, pck on a plus le labo.j0bot.ch, et je veux faire des tests de redondance ».*

Un boxion garde tes documents. ploxi0n en connaît **plusieurs à la fois**, écrit dans tous, et marche sans aucun. N'importe quelle machine qui
répond à ce contrat en est un. Le code du téléphone : `src/boxion-local/redondance.js`. Le magasin en Rust existe déjà : `boxion-kv` (boxion-rt).

## Les routes (celles du labo, à l'identique)

| route | réponse |
| --- | --- |
| `GET /healthz` | `200`, sans clé ; `{"ok":true,"nom":"…"}` pour dire son nom (facultatif : un simple `ok` va aussi) |
| `POST /px/boxion/save` `{ns, key, name?, data?}` | `{ok:true, savedAt, item}` ; `413` trop gros (8 Mo) ; `422` noms absents ou trop longs |
| `GET /px/boxion/load?ns=&key=` | le document `{ns, key, name, data, savedAt}` tel quel, ou `{item:null}` |
| `GET /px/boxion/list[?ns=]` | `{items:[{ns, key, name, size, savedAt}]}` |
| `POST /px/boxion/del` `{ns, key}` | `{ok:true}`, même s'il n'y était pas |

Les noms sont nettoyés par le serveur : `[^a-z0-9_-]` devient `_`, 40 caractères pour `ns`, 80 pour `key`.

**Une absence se dit `200 {item:null}`, jamais `404`.** Un 404, un 5xx, du HTML, un délai dépassé : pour le téléphone, c'est une panne, pas un « rien ».

## La clé

- `Authorization: Bearer <clé>` à chaque requête (sauf `/healthz`). Mauvaise clé : `401`. Une clé par appareil, qu'on peut retirer.
- Jamais dans une adresse ni dans un journal. `X-Boxion-User` (l'identité de `boxion-kv`) ne vient **que** du portier, qui l'efface des requêtes reçues.
- `http` seulement chez toi (réseau local, le xion) ; partout ailleurs, `https`. ploxi0n refuse le reste.

## L'ajouter au téléphone

Un QR, ou un texte à coller : `ploxi-boxion:http://10.77.3.4:8756#<clé>` (la clé derrière le `#`, comme `ploxi-bion:`). Puis ⚙ › Boxions › ajouter.

## Ce que fait le téléphone

1. Il écrit chez lui, puis copie dans chaque boxion ; ce qui n'a pas pu partir attend, boxion par boxion.
2. Un boxion mort ne fait attendre qu'une fois ; ensuite 15 s, 30 s… 5 min sans lui parler.
3. Il pose un **témoin** dans chaque boxion : `ploxi0n/temoin-<ce téléphone>`, `{m, n}` (2.2.1 ; avant, `ploxi0n/temoin`, commun à tous). `m` est une marque au hasard, neuve à chaque
   accord. Le téléphone ne retrouve pas sa dernière marque : le boxion a été vidé, remplacé, restauré d'une vieille sauvegarde, ou une copie de sa base répond à sa place. Il lui rend
   tout ce qu'il devait avoir. **Une copie entre boxions ne doit pas recopier ces documents** : ni `temoin`, ni aucun `temoin-…`.
4. Il ne croit une suppression que si ce boxion avait bien sa version, et que son témoin a avancé depuis.
5. Conflit : la version la plus récente gagne, l'autre va dans la corbeille. Une version remplacée est gardée aussi.

## Ce qui manque aux serveurs d'aujourd'hui (facultatif, dans l'ordre d'utilité)

- **`savedAt` à la milliseconde**, et qui ne recule jamais pour un même document. À la seconde, deux écritures dans la même seconde se confondent.
- **Se copier entre eux.** Le téléphone ne garde que les documents qu'il a ouverts : une copie complète d'un boxion à l'autre se fait de serveur à serveur.
- **Des traces de suppression** (`{ns, key, effaceLe}` dans `list?effaces=1`), pour que cette copie sache distinguer « effacé » de « pas encore reçu ».

## Le téléphone en est un (2.0.5)

⚙ › Boxions › « Le servir à tes appareils » : ploxi0n répond à ce contrat, port 8730 (celui du cœur local d'un boxion), annoncé en Bonjour (`_xion._tcp`).
En plus du contrat : `GET /xion` (qui il est, sans clé), `POST /apparier {code, nom}` → `{cle}` (six chiffres montrés sur le téléphone, deux minutes, une seule
fois), et les pages de l'app si tu l'as permis. Il refuse une page web d'ailleurs (`Origin`) et un nom de domaine que tu ne lui as pas dit (`Host`).

**L'adresse par le VPN.** Dans le xion, un téléphone a toujours la même : `10.77.x.y`, tirée de sa clé. Un nom de domaine à toi peut pointer dessus
(un simple enregistrement `A`), et tu le dis à ploxi0n (« ton nom »). En IPv6, à poser par le hub, proposition : `fd77:10:77::/48`, l'adresse =
les 8 premiers octets de `sha256(clé publique en base64)`. Plus de collisions possibles, contrairement aux 64 000 adresses en `10.77`.

## Plusieurs adresses (2.0.9)

RS-7, 23.12 : « soit un boxion genre localement, ou soit on va utiliser un VPN pour se connecter à notre boxion, ou soit une adresse DNS publique ».

- `GET /px/boxion/adresses` (avec la clé) → `{"adresses":["http://192.168.1.20:8730","http://10.77.0.9:8730","https://moi.exemple.ch"]}`. `http` chez toi et par le VPN, `https`
  ailleurs ; six au plus. Le téléphone les garde, parle à celle qui répond, et redemande toutes les six heures.
- `GET /healthz?qui=<q>&defi=<d>` (sans clé) → en plus de `ok` et `nom`, `preuve`. `192.168.1.20` existe dans toutes les maisons : avant d'envoyer la clé à une adresse
  `http`, le téléphone vérifie que c'est bien ce boxion.
  ```
  E      = hexa( sha256(clé) )                                    l'empreinte : le boxion n'a pas à garder la clé en clair (RS-B)
  q      = les 12 premiers chiffres hexa de sha256("ploxi-qui|" + E)          d = 32 chiffres hexa au hasard
  preuve = hexa( sha256( hexa( sha256("ploxi-chemin|" + E + "|" + d + "|" + hote) ) ) )     hote = l'en-tête Host, tel quel
  ```
  **Ne répondre `preuve` que si `Host` est l'adresse où CETTE connexion est arrivée** (`socket.localAddress` et `localPort`), pas une adresse de sa liste. Sinon (trouvé par RS-B, 23.12) : une
  fausse machine en 192.168.1.20 chez quelqu'un d'autre répète les messages au vrai boxion par le VPN, il dit « 192.168.1.20, c'est moi », et le téléphone donne sa clé à la fausse.
  Un nom de domaine ne se prouve pas ici : en `https`, le certificat s'en charge.
- Facultatif. Un boxion sans ces deux réponses marche comme avant, avec une seule adresse.

Le code : `src/natif/chemins.js` ; côté boxion, `src/boxion-local/serveur.js` ; les essais, `tests/chemins.test.mjs`.

## Le Nexus : un boxion public qui partage et ne garde rien (2.0.9)

RS-7, 23.12 : « xerboxion.org, c'est un boxion public […] un boxion Nexus, et du coup, tu peux pas stocker des informations, mais il peut partager du coup des informations, genre
partager des boxions, etc. »

- **Posé.** Il le dit : `GET /healthz` → `{"ok":true,"nom":"…","nexus":true}`. ploxi0n le demande avant d'envoyer quoi que ce soit : ni clé, ni donnée ne partent vers un Nexus, et
  il ne se mélange pas aux boxions qui gardent tes copies. `save` et `del` doivent y répondre `405`.
- **À décider avec RS-7.** Ce qu'il partage au juste (« des boxions, etc. ») et qui peut y poser quelque chose. Un vrai labo sous ce nom, avec des comptes, n'est pas un Nexus : `docs/LABOS.md`.

## Les tests

- `node --test tests/redondance.test.mjs` : les pannes une par une, puis 300 parties au hasard (`PARTIES=301-6000` pour d'autres).
- `node tools/boxion/essai-redondance.mjs '<lien 1>' '<lien 2>'` : les mêmes pannes contre de **vrais** boxions. Les coupures sont faites côté téléphone ; rien
  à débrancher. Il écrit seulement sous `essai-…` et nettoie derrière lui.

## Pas encore couvert

Les fichiers (`/fs/write`, `/px/boxion/file…`), le compte, le marketplace et les mises à jour des ploxions passent encore par le labo.

## La partie web de ploxi0n (2.1.0, facultatif)

RS-7, 23.12 : « comme ça le build xeroction, on aura plus besoin d'en faire ». Le natif reste celui du build ; ses pages changent à chaque version. Un boxion peut en garder une copie et la
donner au téléphone, **quand la personne le demande** (ploxion « Plugions » › chercher › prendre). Jamais dans la version App Store.

| route | réponse |
| --- | --- |
| `GET /px/boxion/ploxi0n?defi=<hexa>` | `{version, preuve}` ; `404` s'il n'en a pas. Avec la clé, comme les autres |
| `GET /px/boxion/ploxi0n/<sha256>` | `{base64}` : le fichier qui a cette empreinte ; `404` sinon |

- `version` est un **texte**, rendu à l'octet près : `{"v":"2.1.3","natif":1,"le":…,"notes":[…],"fichiers":{"index.html":["<sha256>",<taille>],…}}`. `node tools/boxion/version-web.mjs` l'écrit
  à côté de `dist` (`dist-version.json`), après `npm run build`.
- `preuve = sha256(sha256("ploxi-maj|" + E + "|" + defi + "|" + sha256(version)))`, en hexa, `E` = l'empreinte de la clé de **cet** appareil (`sha256(clé)`, comme pour les adresses). La preuve
  couvre la liste, la liste couvre les fichiers : sur un Wi-Fi sans https, personne ne peut en glisser un autre.
- Le téléphone refuse une version plus ancienne, une version qui demande un natif qu'il n'a pas (`natif`), et celle qui vient de rater. Il recopie ce qui n'a pas changé : seuls les fichiers
  neufs voyagent. Si elle ne démarre pas deux fois de suite, il revient seul à celle du build. Un nouveau build la remplace toujours.
