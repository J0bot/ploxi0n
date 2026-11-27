// @bion jOSCorps — le xer qui suit ton corps (l'activité de la veille, l'heure) et le thème vivant (ui/theme, le même partout) | api: ajustements, varsTheme, creerCorps, creerThemeVivant
// ◌ (0.99.73, le septax : docs/SEPTAX.md, piste « penser pour utiliser ») : sans un toucher, le xer s'ajuste à ce que fait ton corps :
//   - en voiture ou à vélo : tout plus grand, moins d'animations (px-corps-route) ;
//   - à pied ou en courant : des cibles plus grandes (px-corps-marche) ;
//   - la nuit, immobile : plus sombre et plus chaud, plus calme (px-corps-nuit).
// Opt-in (« /corps on »), jamais par défaut ; rien ne part du téléphone.
// ✦ (0.99.73, extrapolation 1 « le xer qui s'habille tout seul ») le THÈME VIVANT : boxion « ui/theme » = { acc, fond, texte } (des couleurs
// #rrggbb seulement) habille l'app, le labo (RS-1 le lit), les widgets (App Group « ploxi0n.theme »). Changer une couleur à un endroit : tout suit.

const ROUTE = /voiture|vélo|velo|auto|cycl/i, MARCHE = /pied|marche|course|cour/i, IMMOBILE = /immobile|station|inconnu/i;

/** { activite, heure } → les classes du corps (une liste) */
export function ajustements({ activite = null, heure = 12, interieur = null } = {}) {
  const a = String(activite || ''), nuit = heure >= 22 || heure < 6;
  if (ROUTE.test(a)) return ['px-corps-route'];
  if (MARCHE.test(a)) return ['px-corps-marche'];
  if (interieur === 'agite') return ['px-corps-agite'];   // (0.99.75) le cœur s'emballe sans que tu bouges : le xer se calme, lui
  if (nuit && (!a || IMMOBILE.test(a))) return ['px-corps-nuit'];
  return [];
}
export const CLASSES = ['px-corps-route', 'px-corps-marche', 'px-corps-nuit', 'px-corps-agite'];

/** le corps branché : etat() → { activite } ; actif() → bool ; maintenant() → ms. Rejoue toutes les minutes ; → { appliquer, classes } */
export function creerCorps({ W = globalThis.window, etat = () => ({}), actif = () => false, maintenant = () => Date.now() } = {}) {
  const H = W.document.documentElement; let der = '';
  function appliquer() {
    const c = actif() ? ajustements({ activite: (etat() || {}).activite, interieur: (etat() || {}).interieur, heure: new Date(maintenant()).getHours() }) : [];
    const k = c.join(' '); if (k === der) return c; der = k;
    for (const x of CLASSES) H.classList.toggle(x, c.includes(x));
    return c;
  }
  const t = W.setInterval(appliquer, 60e3); appliquer();
  return { appliquer, classes: () => der.split(' ').filter(Boolean), arreter: () => W.clearInterval(t) };
}

const HEX = /^#[0-9a-f]{6}$/i;
/** un thème → les variables CSS sûres (des #rrggbb seulement : jamais de CSS injecté) */
export function varsTheme(t) {
  const out = {}; if (!t || typeof t !== 'object') return out;
  if (HEX.test(t.acc || '')) out['--acc'] = t.acc.toLowerCase();
  if (HEX.test(t.fond || '')) out['--fond-vivant'] = t.fond.toLowerCase();
  if (HEX.test(t.texte || '')) out['--texte'] = t.texte.toLowerCase();
  return out;
}

/** le thème vivant : boxion local (« ui/theme »), distant() → jOSBoxion (le labo, connecté) ; publier(json) → l'App Group (les widgets) */
export function creerThemeVivant({ W = globalThis.window, boxion, distant = () => null, publier = () => {} } = {}) {
  const H = W.document.documentElement; let theme = null, poses = [];
  function poser(t) {
    for (const k of poses) H.style.removeProperty(k);
    const v = varsTheme(t); poses = Object.keys(v);
    for (const [k, x] of Object.entries(v)) H.style.setProperty(k, x);
    H.classList.toggle('px-theme-vivant', poses.length > 0);
    theme = poses.length ? t : null;
    try { publier(JSON.stringify({ ...v, le: Date.now() })); } catch (e) { /* */ }
  }
  async function relire() {
    let t = await boxion.get('ui', 'theme').catch(() => null);
    const jb = distant(); if (jb && jb.load) { try { const r = await jb.load('ui', 'theme'); const d = r && r.data !== undefined ? r.data : r; if (d && typeof d === 'object') { t = d; await boxion.put('ui', 'theme', d).catch(() => {}); } } catch (e) { /* hors ligne : le dernier connu */ } }
    poser(t); return theme;
  }
  /** régler une couleur (« acc », « fond », « texte ») : ici, et au labo si connecté (le même thème partout) */
  async function regler(patch) {
    const t = { ...(theme || {}), ...patch }; for (const k of Object.keys(t)) if (t[k] == null || t[k] === '') delete t[k];
    if (Object.keys(patch).some(k => patch[k] && !HEX.test(patch[k]))) throw new Error('une couleur #rrggbb');
    await boxion.put('ui', 'theme', t).catch(() => {}); poser(t);
    const jb = distant(); if (jb && jb.save) { try { await jb.save('ui', 'theme', t, 'le thème vivant (ploxi0n)'); } catch (e) { /* il partira au prochain réglage */ } }
    return theme;
  }
  return { relire, regler, actuel: () => theme, effacer: () => regler({ acc: null, fond: null, texte: null }) };
}
