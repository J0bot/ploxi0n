# Les plugions : ce qui est fait, ce qui manque (23.12.2026, après la 2.2.0)

RS-7, 23.12 : « j'aimerais que tu me dises tout ce qui me manque pour réussir à avoir la fin de tous les plugions », puis : « active tout […] lance pas de build maintenant […] branche tout et montre-moi ».

## 1. Le prochain build les a tous
`[build]` suffit (2.2.0) : tout est allumé d'office dans la version complète. Ces cinq-là n'étaient pas dans le 355 :
| plugion | reste |
| --- | --- |
| Proche en Bluetooth, iPhone ↔ Android et PC (`PloxiBLE`) | rien |
| le lecteur VLC (MKV, DTS, sous-titres) | rien |
| « partager avec ploxi0n » depuis les autres apps | rien : le groupe est coché (RS-7, 23.12) |
| CarPlay (la musique dans la voiture) | le build demande la capacité à Apple lui-même ; s'il refuse, la case « CarPlay Audio App » |
| SharePlay (`PloxiEnsemble`), les moments du Journal (`PloxiJournal`) | pareil : « Group Activities », « Journaling Suggestions » |

Une case qui manque ne casse plus le build : le plugion sort, le reste part, et le journal du build dit laquelle cocher.

## 2. Branchés dans leurs ploxions (2.2.0)
| plugion | où |
| --- | --- |
| agenda | **Agenda** (nouveau), le réveil de demain, le widget Agenda |
| papier | Scanner (une feuille : lire, traduire, PDF, imprimer), un tsoin ; détourer : Scanner et Galerie |
| langue | Scanner (une étiquette, une feuille), Proche (un message), Autour (le nom des sons) |
| sons | la dictée dans un tsoin ; les sons nommés dans Autour (iPhone) |
| midi, toucher | Synthé et Piano ; le rythme dans la main |
| capteurs | la pression dans Autour ; la tête tord le Synthé (écouteurs) |
| lieux | Autour : chercher, prévenir en arrivant |
| distance | Proche, une fois acceptée des deux côtés |
| dessin | un tsoin |
| ensemble (SharePlay) | Proche : les mêmes messages, la même basse, avec des amis loin, pendant un appel FaceTime |
| montre | l'app Apple Watch (`ios/App/PloxionMontre`) : le présent, dire un tsoin, la journée ; ses tsoins arrivent même si le téléphone était loin |
| journal | un tsoin : un moment que l'iPhone propose (lieu, musique, photo, l'heure où il a eu lieu) |
| écran | filmer avec les gestes ; les Ambiances sur une enceinte |
| câble | bion-1 (Android) |
| sonnette | Appel : être joignable app fermée, par ton boxion, sans Google (docs/SONNETTE.md) ; il manque la moitié du boxion (RS-B) et la clé `.p8` chez lui (RS-7) |
| recherche | les ploxions dans la recherche de l'iPhone (2.1.0) |

## 3. À écrire (décidé par RS-7 le 23.12)
Image Playground, l'AR d'Android (ARCore), Android Auto.

## Jamais (RS-7, 23.12)
Un clavier ploxi0n : toujours le clavier du téléphone. Firebase. Le temps d'écran.

## 4. Pour ne plus refaire de build
La moitié du téléphone est dans le 355. Il manque celle du boxion (docs/BOXION-V1.md, « La partie web de ploxi0n ») : RS-B. Un plugion de la section 3 demandera toujours un build.

## 5. Ce que personne d'autre ne peut faire : essayer
Aucun n'a tourné sur un vrai iPhone, ni l'APK sur un vrai Android. La page Plugions › « essayer » à chaque ligne, puis les ploxions de la section 2.

## Impossible, pour tout le monde
Lire les SMS, les appels passés ou les notifications des autres apps sur iPhone ; bloquer ou piloter une autre app ; parler à une carte par le câble USB de l'iPhone ; faire tourner l'app sans fin en arrière-plan.
