// ⬡ (0.99.106, 13.12.2026) le build « magasin » : celui qui part sur l'App Store le 1er janvier. RS-7 : « faut se parer pour l'app review,
// pour pouvoir la sortir sur l'App Store le 1er janvier ». La CI le pose quand le message du commit contient « [magasin] » (PLOXI0N_MAGASIN,
// Vite le grave dans l'app) ; tes builds TestFlight de tous les jours restent tels quels. L'audit (docs/APP-STORE.md) dit ce qu'il retire :
//   · les titres Spotify / YouTube Music changés en fichiers (règle 5.2.3) ;
//   · coord (l'écran d'admin) et bother (le tableau des testeurs) du pack embarqué ;
//   · le départ par le terminal : l'app s'ouvre sur l'accueil ;
//   · les nouveautés de développement (TestFlight, Android) : une seule note, celle de la 1.0 ;
//   · (2.0.1) LE CODE TÉLÉCHARGÉ (règles 2.5.2, 4.7) : rien qui vient du réseau ne s'exécute. Deux barrières :
//       1. le dépôt (src/marketplace/depot.js, magasin: true) n'installe, ne met à jour et ne lance que les ploxions embarqués dans l'app ;
//       2. la page (CSP_MAGASIN, posée par vite.config.js) refuse tout <script> d'ailleurs et tout cadre d'ailleurs, sauf les lecteurs.
//     Les pages du labo s'ouvrent dans le navigateur d'iOS (SFSafariViewController), qui n'a aucun pont natif.
/* global __PLOXI0N_MAGASIN__ */
export const MAGASIN = typeof __PLOXI0N_MAGASIN__ !== 'undefined' && __PLOXI0N_MAGASIN__ === true;

/**
 * LA 1.0 (2.0.9, RS-7 23.12 : « je te laisse tryhard le reste, on doit sortir le 1er janvier »). Une liste BLANCHE : ce qui n'est pas ici ne part pas. Le tri :
 *   · tout marche seul, sur le téléphone, sans compte et sans labo (il est éteint) : donc ni compte de démo, ni suppression de compte, ni données collectées ;
 *   · rien qui demande le PC ou les machines de RS-7 (Rosa, xerxion 1, les xerbots, le xion, la blouse), que personne d'autre n'a encore ; un boxion et un bion,
 *     si : « si tu veux avoir un boxion ou que tu achètes un bion, il faut que déjà ça marche » (RS-7 23.12) ;
 *   · pas de navigateur libre (il ferait passer l'app à 17 ans et plus), pas d'images satellite d'Esri (leurs droits), pas de musique mise en fichiers ;
 *   · pas d'écran d'essai ni de catalogue vide (chill-synth, langues, récits, la map, le marketplace).
 * En ajouter un : une ligne ici, puis `tools/faux-iphone/parcours-audit-magasin.mjs`.
 */
export const DANS_MAGASIN = new Set(['scanner', 'epsylaeu', 'journal-tsoins', 'tsoins-gestes', 'passe', 'autour', 'sante', 'galerie', 'contacts', 'appel', 'appel-video', 'proche', 'reveil', 'minuteur', 'horloge', 'controleur',
  'synthe', 'piano', 'ambiances', 'couleurs', 'clickion', 'xp', 'bion-1', 'mode-bion', 'cube-interieur', 'atelier-peaux', 'mes-xers', 'systeme', 'notifs', 'gestion', 'reglages-app']);
/** LE NOM DES DEUX VERSIONS (RS-7 23.12 : « sorti le 1er janvier pour le mode xeroction et pour le mode bion aussi […] le mode App Store, ce sera le mode bion ») :
 *  le mode bion = l'App Store, ce dont on est sûr ; le mode xeroction = la complète (TestFlight, l'APK), où l'on essaie,
 *  sur invitation : ses amis, ou un code. La version App Store ne dit jamais où la trouver */
export const nomEdition = (magasin = MAGASIN) => (magasin ? 'mode bion' : 'mode xeroction');
/** une liste de ploxions (des { id }, ou des id) → ce qui part dans ce build */
export const duBuild = (l, magasin = MAGASIN) => (magasin ? l.filter((p) => DANS_MAGASIN.has(typeof p === 'string' ? p : p && p.id)) : l);
/** les xers de la 1.0 : ceux qui marchent sans le labo (organique et xerboxion montrent ses koins, xerbot ses robots) */
export const XERS_MAGASIN = ['xerion', 'chill-tekk', 'xeroction'];
export const xersDuBuild = (l, cle = (x) => (Array.isArray(x) ? x[0] : x), magasin = MAGASIN) => (magasin ? l.filter((x) => XERS_MAGASIN.includes(cle(x))) : l);
/** l'accueil du xerion dans la 1.0 : six anneaux de quatre à six ploxions, le scanner devant. Rangés par le labo, il n'y en avait qu'un ou deux par anneau, et
 *  l'anneau qui boucle montrait cinq fois le même (la capture du 23.12) ; [id, nom, glyphe du donut, ploxions] */
export const ANNEAUX = [['regarder', 'regarder', 'losange', ['scanner', 'epsylaeu', 'autour', 'galerie', 'couleurs']], ['temps', 'le temps', 'sablier', ['journal-tsoins', 'reveil', 'minuteur', 'horloge', 'sante', 'passe']], ['son', 'le son', 'wormion', ['synthe', 'ambiances', 'piano', 'tsoins-gestes']],
  ['parler', 'parler', 'koins', ['proche', 'contacts', 'appel', 'appel-video']], ['jouer', 'jouer', 'ion', ['clickion', 'xp', 'cube-interieur', 'controleur', 'bion-1', 'mode-bion']], ['regler', 'régler', 'trion', ['reglages-app', 'atelier-peaux', 'mes-xers', 'notifs', 'systeme', 'gestion']]];
/** un lien (un widget, Siri, une icône d'écran d'accueil) vers un ploxion qui ne part pas : où l'on va à la place ; sinon, l'accueil */
export const VERS_MAGASIN = { tempion: 'horloge', pomodoro: 'minuteur', calendrier: 'reveil', mappion: 'epsylaeu', notes: 'journal-tsoins', vocaux: 'journal-tsoins' };
/** le numéro que la personne lit : celui de la fiche (fastlane VERSION_MAGASIN) ; dedans, tout suit package.json */
export const versionDite = (v, magasin = MAGASIN) => (magasin ? '1.0' : v);
/** les pages de ⚙ qui n'existent pas dans la 1.0 : le compte, le labo ; et celles qui parlent à qui fabrique des ploxions, ou d'un lecteur vidéo que rien n'ouvre */
export const HORS_REGLAGES = ['compte', 'reseau', 'lecteur', 'bions', 'natif'];
/** ce que vite.config.js efface du dossier construit, et les fichiers de code qu'il vide : les ploxions en Rust (l'akinator médical, les robots, les écrans de
 *  la machine de RS-7 : un seul wasm, on ne peut pas y choisir), le journal de fabrication (des centaines de phrases de RS-7), les pages du navigateur */
export const HORS_DOSSIER = ['natifs', 'puits', 'balade', 'cube', 'epsylaeu', 'navigateur', 'marketplace', 'oeil/mesure.wasm', 'vendor/js'];   // vendor/js : openpgp, webtorrent, xlsx… aucun ploxion de la 1.0 ne s'en sert
export const HORS_CODE = { 'src/app/tsoins-nexus.js': () => 'export const COMMITS = [];\nexport const PALIERS_EXISTENCE = [];\n', 'src/app/nouveautes.js': (c) => c.replace(/export const NOUVEAUTES = \[[\s\S]*?\n\];/, 'export const NOUVEAUTES = [];') };

/** la politique de sécurité de la page, dans le build magasin seulement. « unsafe-inline » et « unsafe-eval » : le routeur pose le code des
 *  ploxions EMBARQUÉS dans la page (routeur.executer) ; ce qui compte, c'est qu'aucune adresse distante n'est une source de script. */
export const CSP_MAGASIN = [
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'",
  "worker-src 'self' blob:",
  "frame-src 'self' blob: data: https://labo.j0bot.ch/app/yt/ https://www.youtube.com/embed/ https://www.youtube-nocookie.com/embed/ https://open.spotify.com/embed/",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');
/** les balises que vite.config.js pose en tête de index.html */
export const balisesMagasin = (actif) => (actif ? [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP_MAGASIN }, injectTo: 'head-prepend' }] : []);

/** la politique de confidentialité : la même adresse dans l'app et sur la fiche de l'App Store (tests/magasin.test.mjs les compare) */
export const CONFIDENTIALITE = 'https://xerboxion.org/confidentialite';
/** … et l'assistance : la page de la fiche, et le lien de « signaler » dans Proche */
export const ASSISTANCE = 'https://xerboxion.org/assistance';
/** un boxion : en acheter un, faire le sien (site/boxion.html). Un lien, jamais un achat ici : la vente n'est pas ouverte, et un objet ne passe pas par Apple */
export const PAGE_BOXION = 'https://xerboxion.org/boxion';

/** les sujets de notification du build magasin : ni les builds, ni coord, ni bother */
export const sujetsDuBuild = (l, magasin = MAGASIN) => (magasin ? l.filter(([k]) => !['build', 'coord', 'bother'].includes(k)) : l);

/** l'index du pack embarqué, sans ce qui ne part pas sur l'App Store ; tout le pack est posé d'office : sans marketplace en ligne, l'accueil d'une
 *  nouvelle personne serait presque vide (la remarque de RS-B du 20.12 : 5 cases vides sur 9) */
export function filtrerPack(index, magasin = MAGASIN) {
  if (!magasin || !index) return index;
  const garder = (id) => DANS_MAGASIN.has(id);
  const id = (p) => (typeof p === 'string' ? p : p && p.id), ploxions = (index.ploxions || []).filter(p => garder(id(p)));
  return { ...index, base: [...new Set([...(index.base || []).filter(garder), ...ploxions.map(id)])], ploxions };
}

/** les nouveautés montrées dans l'app : sur l'App Store, seulement la note de la 1.0 */
export const NOTE_1_0 = { v: '1.0', titre: 'ploxi0n', points: [
  '◎ Pointe un objet : ce que c\'est, sa notice, comment le réparer. Reconnu sur ton téléphone',
  '⧗ Tes tsoins : note ce que tu vis, et revois tout d\'un coup dans l\'epsylaeu',
  '⬡ Tout reste chez toi : pas de compte, rien ne part sans que tu le demandes',
] };
export function nouveautesDuBuild(liste, magasin = MAGASIN) {
  return magasin ? [NOTE_1_0] : liste;
}
