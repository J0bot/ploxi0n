# Les plugions : ce qui est fait, ce qui manque (23.12.2026, build 355)

RS-7, 23.12 : « j'aimerais que tu me dises tout ce qui me manque pour réussir à avoir la fin de tous les plugions ».

## 1. Écrits, mais éteints dans le 355
| plugion | ce qui manque | qui |
| --- | --- | --- |
| Proche en Bluetooth, iPhone ↔ Android et PC (`PloxiBLE`) | l'étiquette `[ble]`. Il était dans les builds lancés à la main jusqu'au 15.11 ; ceux d'après l'ont perdu | l'agent : prêt pour le prochain build |
| le lecteur VLC (MKV, DTS, sous-titres) | l'étiquette `[vlc]` ; même histoire | l'agent : prêt |
| CarPlay (la musique dans la voiture) | accordé par Apple le 02.12 ; cocher « CarPlay Audio App » sur `ch.j0bot.ploxi0n` (Additional Capabilities), puis `[carplay]` | RS-7 |
| « partager avec ploxi0n » depuis les autres apps | cocher le groupe `group.ch.j0bot.ploxi0n` sur l'identifiant `ch.j0bot.ploxi0n.partage` ; le build du 02.12 a échoué sans | RS-7 |

## 2. Dans le 355, mais aucun ploxion ne s'en sert encore
Les treize nouveaux ne vivent que dans la page Plugions (la recherche de l'iPhone, elle, est branchée). À faire par l'agent ; ce sont des pages, donc sans nouveau build une fois la section 4 finie :
agenda → Calendrier et Réveil · papier et détourer → Scanner et Galerie · dictée → les tsoins et le xerbot · traduction → Proche et Scanner · MIDI et toucher → Synthé, Piano · capteurs → Autour, Bion ·
distance → Proche · crayon → les notes · lieux → Mappion et Autour · filmer → le banc et les gestes · câble → bion-1 (Android).

## 3. Pas écrits
| plugion | ce qu'il faut | qui |
| --- | --- | --- |
| les appels sur l'écran verrouillé (CallKit) | écrire ; pour sonner app fermée, un serveur qui envoie le push (la clé APNs et le labo) | l'agent, puis RS-7 et RS-B |
| SharePlay (à plusieurs dans FaceTime) | cocher « Group Activities » sur l'identifiant | RS-7, puis l'agent |
| talkie-walkie (Push to Talk) | cocher la case, et le même serveur de push | RS-7, RS-B, l'agent |
| les suggestions du Journal | cocher la case | RS-7, puis l'agent |
| le temps d'écran (Family Controls) | une demande à Apple, acceptée ou non | RS-7 |
| l'app Apple Watch | une app à part | à décider |
| un clavier ploxi0n pour toutes les apps ; créer des images (Image Playground) ; se rafraîchir app fermée | rien, sauf l'écrire | l'agent |
| Android : l'AR (ARCore), Android Auto, la voix hors ligne par sons reconnus | rien, sauf l'écrire | l'agent |
| Android : les notifications app fermée | un projet Firebase et son `google-services.json` en secret GitHub `GOOGLE_SERVICES_JSON` | RS-7, puis l'agent |

## 4. Pour ne plus refaire de build
La moitié du téléphone est dans le 355. Il manque celle du boxion (docs/BOXION-V1.md, « La partie web de ploxi0n ») : RS-B. Un plugion de la section 3 demandera toujours un build.

## 5. Ce que personne d'autre ne peut faire : essayer
Aucun des nouveaux n'a tourné sur un vrai iPhone, ni l'APK sur un vrai Android. La page Plugions › « essayer » à chaque ligne.

## Impossible, pour tout le monde
Lire les SMS, les appels passés ou les notifications des autres apps sur iPhone ; bloquer ou piloter une autre app ; parler à une carte par le câble USB de l'iPhone ; faire tourner l'app sans fin en arrière-plan.
