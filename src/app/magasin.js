// ⬡ (0.99.106, 13.12.2026) le build « magasin » : celui qui part sur l'App Store le 1er janvier. RS-7 : « faut se parer pour l'app review,
// pour pouvoir la sortir sur l'App Store le 1er janvier ». La CI le pose quand le message du commit contient « [magasin] » (PLOXI0N_MAGASIN,
// Vite le grave dans l'app) ; tes builds TestFlight de tous les jours restent tels quels. L'audit (docs/APP-STORE.md) dit ce qu'il retire :
//   · les titres Spotify / YouTube Music changés en fichiers (règle 5.2.3) ;
//   · coord (l'écran d'admin) et bother (le tableau des testeurs) du pack embarqué ;
//   · le départ par le terminal : l'app s'ouvre sur l'accueil ;
//   · les nouveautés de développement (TestFlight, Android) : une seule note, celle de la 1.0.
/* global __PLOXI0N_MAGASIN__ */
export const MAGASIN = typeof __PLOXI0N_MAGASIN__ !== 'undefined' && __PLOXI0N_MAGASIN__ === true;

/** les ploxions qui ne partent pas sur l'App Store (ni dans le pack, ni installés d'office) */
export const HORS_MAGASIN = ['coord', 'bother'];

/** l'index du pack embarqué, sans ce qui ne part pas sur l'App Store */
export function filtrerPack(index, magasin = MAGASIN) {
  if (!magasin || !index) return index;
  const garder = (id) => !HORS_MAGASIN.includes(id);
  return { ...index, base: (index.base || []).filter(garder), ploxions: (index.ploxions || []).filter(p => garder(typeof p === 'string' ? p : p && p.id)) };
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
