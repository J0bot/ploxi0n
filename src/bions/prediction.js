// @bion jOSPrediction — le septax de l'app : prédire ce que tu vas ouvrir maintenant (heure, jour, activité, lieu), ne remonter que la surprise | api: contexte, apprendre, predire, surprise
// ◌ (0.99.73, RS-7 « alimente mon septax » ; docs/SEPTAX.md). Le septax = le seption du cerveau ; le cerveau y est tenu comme un modèle
// prédictif qui ne fait remonter que le résidu (la surprise). L'app fait pareil : elle apprend quels ploxions tu ouvres dans quel contexte
// (la tranche de l'heure, semaine ou week-end, l'activité de la veille, la zone où tu es), elle les propose AVANT que tu les cherches
// (« maintenant », dans le xer et les koins), et elle mesure la surprise (en bits) de ce qui arrive (une notif, un ploxion ouvert).
// Tout reste sur le téléphone (boxion_local « septax/modele ») : rien ne part au labo. Pur, sans DOM : testé (tests/prediction.test.mjs).

export const POIDS = { h: 0.4, j: 0.15, act: 0.25, zone: 0.2 };
export const DEMI_VIE = 21 * 864e5;   // un usage vieux de trois semaines compte moitié
const MAX_IDS = 80;

/** le contexte d'un instant : { h: tranche de 3 h (0..7), j: 'semaine' | 'weekend', act, zone } */
export function contexte(t, { activite = null, zone = null } = {}) {
  const d = new Date(t), wd = d.getDay();
  return { h: Math.floor(d.getHours() / 3), j: (wd === 0 || wd === 6) ? 'weekend' : 'semaine', act: activite ? String(activite).slice(0, 20) : null, zone: zone ? String(zone).slice(0, 40) : null };
}
const cles = (c) => Object.keys(POIDS).filter(k => c[k] != null).map(k => [k, k + ':' + c[k]]);
const vieillir = (v, dt) => v * Math.pow(0.5, Math.max(0, dt) / DEMI_VIE);

/** un modèle vide : { t (dernier apprentissage), g: { id: poids } (global), f: { 'h:3': { id: poids } } } */
export const vide = () => ({ v: 1, t: 0, g: {}, f: {} });

/** apprendre : `id` ouvert dans le contexte `c` à l'instant `t` → le modèle (modifié sur place, vieilli d'abord) */
export function apprendre(m, id, c, t) {
  if (!m || typeof id !== 'string' || !id) return m;
  const dt = m.t ? t - m.t : 0;
  if (dt > 0) {
    for (const k of Object.keys(m.g)) { m.g[k] = vieillir(m.g[k], dt); if (m.g[k] < 0.01) delete m.g[k]; }
    for (const f of Object.keys(m.f)) { const o = m.f[f]; for (const k of Object.keys(o)) { o[k] = vieillir(o[k], dt); if (o[k] < 0.01) delete o[k]; } if (!Object.keys(o).length) delete m.f[f]; }
  }
  m.t = Math.max(m.t || 0, t);
  m.g[id] = (m.g[id] || 0) + 1;
  for (const [, cle] of cles(c)) { const o = m.f[cle] = m.f[cle] || {}; o[id] = (o[id] || 0) + 1; }
  // borner : les MAX_IDS plus lourds seulement
  const ids = Object.keys(m.g); if (ids.length > MAX_IDS) { const garder = new Set(ids.sort((a, b) => m.g[b] - m.g[a]).slice(0, MAX_IDS)); for (const k of ids) if (!garder.has(k)) { delete m.g[k]; for (const f of Object.values(m.f)) delete f[k]; } }
  return m;
}

/** la probabilité de chaque id dans le contexte c : { id: p } (somme 1), un mélange des fréquences par trait (pondérées) et du global */
export function probas(m, c) {
  const ids = Object.keys((m && m.g) || {}); if (!ids.length) return {};
  const tot = (o) => Object.values(o || {}).reduce((s, x) => s + x, 0);
  const out = {}; let wTot = 0.1;
  const gT = tot(m.g); for (const id of ids) out[id] = 0.1 * (m.g[id] / gT);
  for (const [k, cle] of cles(c)) {
    const o = m.f[cle]; const T = tot(o); if (!T) continue;
    const w = POIDS[k] * Math.min(1, T / 3);   // un trait vu une ou deux fois pèse moins
    wTot += w; for (const id of ids) out[id] += w * ((o[id] || 0) / T);
  }
  for (const id of ids) out[id] /= wTot;
  return out;
}

/** les n plus probables maintenant : [{ id, p }] ; `sauf` : ceux à ne pas proposer (le ploxion ouvert) */
export function predire(m, c, n = 4, sauf = []) {
  const p = probas(m, c), ex = new Set(sauf);
  return Object.entries(p).filter(([id]) => !ex.has(id)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id, x]) => ({ id, p: Math.round(x * 1000) / 1000 }));
}

/** la surprise (en bits) de voir `id` dans le contexte c : −log2 p, lissée (un inconnu = la surprise d'un tirage parmi K+1) */
export function surprise(m, id, c) {
  const p = probas(m, c), K = Object.keys(p).length;
  const q = ((p[id] || 0) * K + 0.5) / (K + 1);   // lissage : jamais 0, jamais 1
  return Math.round(-Math.log2(q / Math.max(1, K)) * 100) / 100;
}

/** le prédicteur branché : boxion (get/put), contexte() → { activite, zone } ; noter(id), maintenant(n, sauf), surprise(id) */
export function creerPredicteur({ boxion, maintenant = () => Date.now(), ctx = () => ({}) } = {}) {
  let m = vide(), garde = null;
  const pret = boxion.get('septax', 'modele').then(v => { if (v && v.v === 1 && v.g) m = v; }).catch(() => {});
  const c = () => { let x = {}; try { x = ctx() || {}; } catch (e) { x = {}; } return contexte(maintenant(), x); };
  const garder = () => { clearTimeout(garde); garde = setTimeout(() => boxion.put('septax', 'modele', m).catch(() => {}), 1500); };
  return {
    pret,
    contexte: c,
    async noter(id) { await pret; apprendre(m, id, c(), maintenant()); garder(); },
    maintenant: (n = 4, sauf = []) => predire(m, c(), n, sauf),
    surprise: (id) => surprise(m, id, c()),
    modele: () => m,
    oublier: async () => { m = vide(); await boxion.put('septax', 'modele', m).catch(() => {}); },
  };
}
