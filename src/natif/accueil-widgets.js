// @bion widgets-accueil — ce que les widgets de l'écran d'accueil montrent : le soleil (lever, coucher, 14 jours), la météo, le tempion | api: soleil, joursSoleil, meteoCompacte, creerWidgetsAccueil, RESSENTIS
// ✦ (0.99.97, RS-7 : « j'aimerais remplacer tout mon écran par des widgets ploxi0n […] horloge, tempion, lever et coucher de soleil, on a un
// ploxion météo aussi, on a le mappion, on a tout pour avoir le home screen »). Les widgets (PloxionWidgets.swift) ne calculent rien : l'app écrit
// dans ses Préférences, l'AppDelegate copie dans l'App Group (au passage en arrière-plan), les widgets lisent :
//   « ploxi0n.soleil »  { lieu, lat, lng, jours: [{ j, lever, coucher }] }  — calculé ICI, sans réseau (l'algorithme de l'Almanac for Computers)
//   « ploxi0n.meteo »   { temp, ressentie, ciel, symbole, min, max, pluie, jours: [{ j, min, max, symbole }], le }  — WeatherKit (jOSNatif.meteo)
//   « ploxi0n.tempion » { ressenti, texte, le, derniers: [{ r, le }] }  — le temps tel que tu le vis (le ploxion Tempion du labo) : ◁ ralentit,
//                       ▷ accélère, ▢ s'arrête, ↻ boucle ; les boutons du widget ouvrent ploxi0n://tempion/<ressenti>, l'app en fait un tsoin
const RAD = Math.PI / 180;
export const RESSENTIS = [['ralentit', 'ralentit', '◁'], ['accelere', 'accélère', '▷'], ['arrete', 's\'arrête', '▢'], ['boucle', 'boucle', '↻']];

/** le lever et le coucher du soleil du jour LOCAL de « date » (à la minute près ; null : nuit polaire ou jour polaire) */
export function soleil(lat, lng, date = new Date()) {
  const y = date.getFullYear(), mo = date.getMonth(), d = date.getDate(), minuit = Date.UTC(y, mo, d), midi = new Date(y, mo, d, 12).getTime();
  const N = Math.round((minuit - Date.UTC(y, 0, 0)) / 864e5), lngH = lng / 15;
  const calc = (lever) => {
    const t = N + ((lever ? 6 : 18) - lngH) / 24, M = 0.9856 * t - 3.289;
    let L = M + 1.916 * Math.sin(M * RAD) + 0.020 * Math.sin(2 * M * RAD) + 282.634; L = ((L % 360) + 360) % 360;
    let RA = Math.atan(0.91764 * Math.tan(L * RAD)) / RAD; RA = ((RA % 360) + 360) % 360;
    RA = (RA + (Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90)) / 15;
    const sinDec = 0.39782 * Math.sin(L * RAD), cosDec = Math.cos(Math.asin(sinDec));
    const cosH = (Math.cos(90.833 * RAD) - sinDec * Math.sin(lat * RAD)) / (cosDec * Math.cos(lat * RAD));
    if (cosH > 1 || cosH < -1) return null;
    const H = (lever ? 360 - Math.acos(cosH) / RAD : Math.acos(cosH) / RAD) / 15, T = H + RA - 0.06571 * t - 6.622;
    let ms = minuit + ((((T - lngH) % 24) + 24) % 24) * 3600e3;
    while (ms - midi > 12 * 3600e3) ms -= 864e5;   // ramené au jour local (les fuseaux loin de Greenwich)
    while (midi - ms > 12 * 3600e3) ms += 864e5;
    return new Date(ms);
  };
  return { lever: calc(true), coucher: calc(false) };
}
const jourIso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
/** les n prochains jours, en millisecondes (ce que lit le widget) */
export function joursSoleil(lat, lng, depuis = new Date(), n = 14) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(depuis.getFullYear(), depuis.getMonth(), depuis.getDate() + i, 12), s = soleil(lat, lng, d);
    out.push({ j: jourIso(d), lever: s.lever ? s.lever.getTime() : null, coucher: s.coucher ? s.coucher.getTime() : null });
  }
  return out;
}
const JOURS_FR = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
const arrondi = (x) => (typeof x === 'number' && isFinite(x) ? Math.round(x) || 0 : null);   // jamais « -0° »
/** la réponse de WeatherKit (PloxiApple.meteo) → ce que lit le widget */
export function meteoCompacte(m, maintenant = Date.now()) {
  if (!m || typeof m.temperature !== 'number') return null;
  const jours = (Array.isArray(m.jours) ? m.jours : []).slice(0, 7).map((j) => { const d = new Date(j.date); return { j: isNaN(d) ? '' : JOURS_FR[d.getDay()], min: arrondi(j.min), max: arrondi(j.max), symbole: String(j.symbole || 'cloud'), pluie: typeof j.pluie === 'number' ? Math.round(j.pluie * 100) : null }; });
  return { temp: arrondi(m.temperature), ressentie: arrondi(m.ressentie), ciel: String(m.condition || ''), symbole: String(m.symbole || 'cloud'),
    min: jours[0] ? jours[0].min : null, max: jours[0] ? jours[0].max : null, pluie: jours[0] ? jours[0].pluie : null, vent: arrondi(m.vent), jours, le: maintenant };
}

/**
 * ecrire(cle, texte) : les Préférences (→ l'App Group) ; position() → { lat, lng } ; meteo(pos) → la réponse de WeatherKit (ou null) ;
 * lieu() → le nom de là où tu es (une zone de mappion) ; boxion (le dernier lieu connu, le tempion)
 */
export function creerWidgetsAccueil({ boxion = null, ecrire = async () => {}, position = async () => null, meteo = null, lieu = () => '', maintenant = () => Date.now() } = {}) {
  let etat = { pos: null, meteoLe: 0, tempion: null };
  const pret = (async () => { if (!boxion) return; try { etat = { ...etat, ...((await boxion.get('reglages', 'widgets-accueil')) || {}) }; } catch (e) { /* */ } })();
  const garder = () => { if (boxion) boxion.put('reglages', 'widgets-accueil', etat).catch(() => {}); };
  let enCours = null;
  /** le soleil (toujours), la météo (toutes les 30 min au plus, ou forcée) ; → { soleil, meteo } */
  function maj({ force = false } = {}) {
    if (enCours) return enCours;
    enCours = (async () => {
      await pret;
      let pos = null; try { pos = await position(); } catch (e) { pos = null; }
      if (pos && typeof pos.lat === 'number' && typeof pos.lng === 'number') { etat.pos = { lat: +pos.lat.toFixed(3), lng: +pos.lng.toFixed(3) }; garder(); }
      pos = etat.pos;   // arrondie (~100 m) : assez pour le soleil
      const r = { soleil: null, meteo: null };
      if (!pos) return r;
      const nom = String((lieu && lieu()) || '').slice(0, 40);
      r.soleil = { lieu: nom, lat: pos.lat, lng: pos.lng, jours: joursSoleil(pos.lat, pos.lng, new Date(maintenant())) };
      await ecrire('ploxi0n.soleil', JSON.stringify(r.soleil)).catch(() => {});
      if (meteo && (force || maintenant() - (etat.meteoLe || 0) > 30 * 60e3)) {
        try { r.meteo = meteoCompacte(await meteo(pos), maintenant()); } catch (e) { r.meteo = null; }
        if (r.meteo) { r.meteo.lieu = nom; etat.meteoLe = maintenant(); garder(); await ecrire('ploxi0n.meteo', JSON.stringify(r.meteo)).catch(() => {}); }
      }
      return r;
    })().finally(() => { enCours = null; });
    return enCours;
  }
  /** ◷ le temps tel que tu le vis (le bouton du widget Tempion) ; → { ressenti, texte } (l'app en fait un tsoin) */
  async function ressenti(r) {
    await pret;
    const x = RESSENTIS.find(([k]) => k === r); if (!x) return null;
    const le = maintenant(), avant = (etat.tempion && etat.tempion.derniers) || [];
    etat.tempion = { ressenti: x[0], texte: 'le temps ' + x[1], glyphe: x[2], le, derniers: [{ r: x[0], le }, ...avant].slice(0, 8) };
    garder(); await ecrire('ploxi0n.tempion', JSON.stringify(etat.tempion)).catch(() => {});
    return { ressenti: x[0], texte: '◷ le temps ' + x[1] };
  }
  return { pret, maj, ressenti, etat: () => ({ ...etat }) };
}
