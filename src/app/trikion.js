// @bion trikion — les planches du Figma « trikion » de RS-7 : les lire, les tracer sur une toile, en faire un glyphe dont chaque trait a sa profondeur | api: lirePlanches, tracer, svgDe, chargerTrikion
// ▣ (2.5.0, RS-7 25.12 : « il faut qu'on continue de faire le xer pour le seption […] tous les glyphes du trikion ») Ses vecteurs, mis en traits par RS-1. Le format : `@nom ratio`, puis `F` (fermé)
// ou `L` (ouvert) et ses points de 0 à 100, `T` une touche. « Chaque vecteur est une couche, l'emboîtement est la profondeur » (RS-B, 14.12) : ici, la profondeur d'un trait vient de sa taille.
import { MAGASIN } from './magasin.js';
/** le texte → Map nom → { nom, ratio, traits: [{ ferme, pts, p }], touches } ; p : 0 le plus grand (devant), 1 le plus petit (au fond) */
export function lirePlanches(texte) {
  const m = new Map(); let c = null; const pts = (s) => s.trim().split(/\s+/).map((q) => q.split(',').map(Number)).filter((q) => q.length === 2 && q.every(Number.isFinite));
  for (const brut of String(texte || '').split('\n')) {
    const l = brut.trim(); if (!l || l[0] === '#') continue;
    if (l[0] === '@') { const [nom, r] = l.slice(1).split(/\s+/); c = /^[a-z0-9-]{1,40}$/.test(nom || '') ? { nom, ratio: Number(r) > 0 ? Number(r) : 1, traits: [], touches: [] } : null; if (c) m.set(nom, c); }
    else if (!c) continue; else if (/^[FL] /.test(l)) { const p = pts(l.slice(2)); if (p.length > 1) c.traits.push({ ferme: l[0] === 'F', pts: p, p: 0 }); }
    else if (l[0] === 'T') c.touches.push(l.slice(2).trim());
  }
  for (const x of m.values()) { const t = x.traits.map((t) => { const a = t.pts.map((q) => q[0]), b = t.pts.map((q) => q[1]); return Math.max(Math.max(...a) - Math.min(...a), Math.max(...b) - Math.min(...b)); }), g = Math.max(...t, 1), p = Math.min(...t, g); x.traits.forEach((q, i) => { q.p = g > p ? (g - t[i]) / (g - p) : 0; }); }
  return m;
}
/** sur une toile 2D, centrée en (x, y), `large` points au plus grand côté ; glisse : de combien le fond suit le doigt (la profondeur) */
export function tracer(c, planche, x, y, large, { glisse = [0, 0], ouvre = 1 } = {}) {
  if (!planche) return; const w = planche.ratio >= 1 ? large : large * planche.ratio, h = planche.ratio >= 1 ? large / planche.ratio : large; c.beginPath();
  for (const t of planche.traits) { const k = ouvre + (1 - ouvre) * t.p, dx = glisse[0] * t.p, dy = glisse[1] * t.p; t.pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](x + dx + (q[0] / 100 - 0.5) * w * k, y + dy + (q[1] / 100 - 0.5) * h * k)); if (t.ferme) c.closePath(); } c.stroke();
}
/** un glyphe SVG ; chaque trait porte sa profondeur (--p), le CSS la fait glisser */
export function svgDe(planche, cls = '') {
  if (!planche) return ''; const h = 100 / planche.ratio, H = planche.ratio >= 1 ? h : 100, W = planche.ratio >= 1 ? 100 : 100 * planche.ratio, f = (v) => +v.toFixed(1);
  return '<svg class="px-g px-tk' + (cls ? ' ' + cls : '') + '" viewBox="0 0 ' + f(W) + ' ' + f(H) + '" aria-hidden="true">' + planche.traits.map((t) => '<path style="--p:' + t.p.toFixed(2) + '" d="M' + t.pts.map((q) => f(q[0] * W / 100) + ' ' + f(q[1] * H / 100)).join('L') + (t.ferme ? 'Z' : '') + '"/>').join('') + '</svg>';
}
let promesse = null;
/** les planches, chargées à la première demande (elles ne pèsent pas sur l'ouverture de l'app) */
export function chargerTrikion() { return (promesse = promesse || (MAGASIN ? Promise.resolve({ PLANCHES: '' }) : import('./trikion-planches.js')).then((m) => lirePlanches(m.PLANCHES)).catch(() => { promesse = null; return new Map(); })); }
