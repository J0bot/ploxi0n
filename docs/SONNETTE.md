# La sonnette : un boxion qui joint ses téléphones, app fermée (2.2.0)

RS-7, 23.12 : « c'est la notification, ouais, il faut faire ça. Le projet Firebase, c'est mort, jamais de la vie ».

Ton boxion fait sonner tes téléphones : un appel de ploxi0n à ploxi0n, ou une note. Pas de compte, pas de numéro, pas de Google. La voix et l'image vont d'un téléphone à l'autre (WebRTC, chiffré) ; le boxion ne fait que sonner et présenter.

- **Référence** : `tools/boxion/sonnette.mjs` (en mémoire, Node). **Tests** : `tests/sonnette.test.mjs` (dont un faux Apple en HTTP/2), `node tools/boxion/essai-appel.mjs` (un vrai appel entre deux navigateurs), `parcours-sonnette.mjs` (l'app).
- **La moitié du téléphone est faite. Celle du boxion en Rust reste à écrire** (RS-B).

## Les routes
Sous `/px/boxion/sonnette`, avec la clé de l'appareil comme les autres (`docs/BOXION-V1.md`). Un boxion sans sonnette répond `404` : l'app le dit, et rien d'autre ne change.

| Route | Corps | Réponse |
| --- | --- | --- |
| `POST /appareils` | `{id, nom, plateforme: "ios"\|"android"\|"web", jeton?, voip?}` | `{ok, n, ice}` ; se redéclarer remplace ; `422` si l'id (8 à 64 lettres, chiffres, tirets) ou un jeton (hexadécimal) est mauvais |
| `GET /appareils` | | `{appareils: [{id, nom, plateforme, vu, ecoute}]}`, **jamais les jetons** |
| `POST /oublier` | `{id}` | `{ok}` ; sa file et ses jetons s'en vont |
| `POST /envoyer` | `{a: id\|"tous", de, type, …}` | `{ok, remis, n}` ; `404` s'il n'est pas là, `413` au-delà de 64 Ko |
| `GET /ecoute?id=&de=&attente=` | | `{n, l: […]}` : les messages dont `n` dépasse `de` ; s'il n'y en a pas, la réponse **attend** jusqu'à `attente` secondes (55 au plus) |

Quatre types, chacun avec sa durée de vie :

| type | champs | gardé |
| --- | --- | --- |
| `note` | `titre, texte, ouvrir?, sujet?, params?` | 7 jours |
| `appel` | `appel` (un uuid), `nom, video?` | 45 secondes : un vieil appel ne sonne pas |
| `signal` | `appel, d` : la présentation WebRTC, le boxion ne la lit pas | 2 minutes |
| `fin` | `appel, raison?` | 2 minutes |

`n` monte toujours, pour tout le boxion. `ice` : les serveurs STUN ou TURN du boxion (`[]` : les deux téléphones sont sur le même réseau, ou sur le VPN du xion).

L'écoute longue **ne doit pas bloquer le reste du boxion** : autant de fils (ou de tâches) que d'appareils.

## Réveiller un iPhone
Apple seul peut le faire. Le boxion détient la clé `.p8` (docs/PUSH.md, « La clé ») : jamais dans l'app, dans git ni dans une adresse.

- **`appel`** : toujours, vers le jeton `voip`. `apns-topic: ch.j0bot.ploxi0n.voip`, `apns-push-type: voip`, `apns-priority: 10`, `apns-expiration` : maintenant + 30 s. Corps : `{appel, de, nom, video, n}`.
- **`note`** : vers `jeton`, `apns-topic: ch.j0bot.ploxi0n`, `alert`, le corps de docs/PUSH.md. Pas si cet appareil a une écoute ouverte : l'app est devant.
- **`fin` et `signal` : jamais un push.** iOS coupe une app qui reçoit un push d'appel sans montrer d'appel.
- `410`, `BadDeviceToken`, `Unregistered` : oublier ce jeton.

## Ce que fait le téléphone
- Rien ne s'inscrit avant **« être joignable »** (Appel › de ploxi0n à ploxi0n). « Ne plus être joignable » efface tout, des deux côtés.
- **App ouverte** : elle écoute elle-même (`src/bions/sonnette.js`).
- **iPhone fermé** : `PloxiSonnette` (Plugions.swift). PushKit réveille, CallKit sonne comme un vrai appel. L'adresse et la clé du boxion sont au trousseau. Refuser répond à l'autre sans ouvrir l'app.
- **Android fermé** : `SonnetteService`, un service au premier plan avec sa notification visible, garde l'écoute ouverte. Il demande à rester éveillé (batterie) et l'écran d'appel, une fois.
- **La clé ne part jamais à l'aveugle**, app fermée non plus : en `https`, le certificat ; en `http`, la preuve de `docs/BOXION-V1.md` (« Plusieurs adresses ») d'abord, à chaque question. Un boxion sans `https` qui ne sait pas prouver qui il est ne sonne qu'app ouverte. `tests/liens-appel.test.mjs`, et `SonnetteTest` sur un vrai Android (`uneAutreMachine…`).
- **Un lien ne fait rien tout seul** : `ploxi0n://px/appel?sonne=…` n'est cru que si le téléphone dit que cet appel sonne vraiment.
- **L'appel** : `src/lot/appel-xb.js`. Répondu sans être reliés en 30 secondes : il s'arrête, le micro se ferme. Le micro et la caméra ne s'ouvrent qu'au toucher. Fini, il devient un tsoin.

## Pas encore
- Aucun essai sur un vrai téléphone : ni CallKit, ni PushKit, ni le service Android une nuit entière.
- Deux téléphones sur deux réseaux différents, sans le VPN du xion, ont besoin d'un STUN, parfois d'un TURN, dans `ice`.
- Appeler quelqu'un d'un autre boxion : il faudrait un lien d'appel qu'on donne et qu'on retire. À décider.
