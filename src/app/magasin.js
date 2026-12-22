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

/** les ploxions qui ne partent pas sur l'App Store (ni dans le pack, ni installés d'office) */
export const HORS_MAGASIN = ['coord', 'bother'];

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

/** les sujets de notification du build magasin : ni les builds, ni coord, ni bother */
export const sujetsDuBuild = (l, magasin = MAGASIN) => (magasin ? l.filter(([k]) => !['build', ...HORS_MAGASIN].includes(k)) : l);

/** l'index du pack embarqué, sans ce qui ne part pas sur l'App Store ; tout le pack est posé d'office : sans marketplace en ligne, l'accueil d'une
 *  nouvelle personne serait presque vide (la remarque de RS-B du 20.12 : 5 cases vides sur 9) */
export function filtrerPack(index, magasin = MAGASIN) {
  if (!magasin || !index) return index;
  const garder = (id) => !HORS_MAGASIN.includes(id);
  const id = (p) => (typeof p === 'string' ? p : p && p.id), ploxions = (index.ploxions || []).filter(p => garder(id(p)));
  return { ...index, base: [...new Set([...(index.base || []).filter(garder), ...ploxions.map(id)])], ploxions };
}

/** les nouveautés montrées dans l'app : sur l'App Store, seulement la note de la 1.0 */
export const NOTE_1_0 = { v: '1.0', titre: 'ploxi0n', points: [
  '◈ Tes ploxions sur ton iPhone : chacun fait une chose, tous se rangent dans ton boxion, sur le téléphone',
  '⧗ La machine à tsoins et le tsoin engine : ton temps, rangé, que tu revois en avant et en arrière',
  '✚ Tout reste chez toi : rien ne part sans que tu le demandes',
] };
export function nouveautesDuBuild(liste, magasin = MAGASIN) {
  return magasin ? [NOTE_1_0] : liste;
}
