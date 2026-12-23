// @bion sauvegarde — tout ce que ce téléphone garde, en un fichier à toi, et le chemin du retour | api: exporter, lireSauvegarde, reprendre
// ⬡ (2.0.9) La version App Store ne se relie à aucun autre boxion : le téléphone est le seul endroit où vivent tes données. S'il se perd, tout se perd avec
// lui. D'où ce fichier : tu le ranges où tu veux (Fichiers, un PC, une clé), et n'importe quel ploxi0n le reprend.
//   { ploxi0n: 'sauvegarde', v: 1, le, version, kv: [[ns, key, valeur, maj]], logs: [[log, t, entry]] }
// Jamais dedans : les clés de tes boxions, celles des appareils qui viennent chez toi, et ton compte. Le coffre vit dans le trousseau d'iOS : il n'y est pas non plus.
export const JAMAIS = new Set(['redon', 'redon-cles', 'compte', 'redon-corbeille', 'boxion-a-pousser']);
const SECRET = /(^|[-_. ])(jeton|token|cle|cles|secret|passe|password)([-_. ]|$)/i;
const dedans = (ns, key) => !JAMAIS.has(ns) && !SECRET.test(ns) && !SECRET.test(key);

export async function exporter(boxion, { version = '', le = new Date().toISOString() } = {}) {
  const { kv, logs } = await boxion.tout();
  return { ploxi0n: 'sauvegarde', v: 1, le, version, kv: kv.filter((x) => dedans(x.ns, x.key)).map((x) => [x.ns, x.key, x.valeur, x.maj]), logs: logs.map((x) => [x.log, x.t, x.entry]) };
}
/** l'écrire et ouvrir la feuille de partage ; → une phrase */
export async function envoyerSauvegarde({ W = globalThis.window, boxion, version = '' }) {
  const d = await exporter(boxion, { version }), nom = 'ploxi0n-' + d.le.slice(0, 10) + '.json'; await W.jOSNatif.envoyer(new W.File([JSON.stringify(d)], nom, { type: 'application/json' }), { titre: nom }); return d.kv.length + ' fiches, ' + d.logs.length + ' moments';
}
/** le texte d'un fichier → la sauvegarde, ou une erreur qui dit quoi */
export function lireSauvegarde(texte) {
  let d = null; try { d = JSON.parse(texte); } catch (e) { throw new Error('ce fichier n\'est pas une sauvegarde de ploxi0n'); }
  if (!d || d.ploxi0n !== 'sauvegarde' || !Array.isArray(d.kv) || !Array.isArray(d.logs)) throw new Error('ce fichier n\'est pas une sauvegarde de ploxi0n');
  if (d.v !== 1) throw new Error('cette sauvegarde vient d\'une version plus récente de ploxi0n');
  return d;
}
/** remettre : rien n'est effacé ici ; une même fiche : la plus récente gagne ; un même moment n'est pas noté deux fois → { fiches, moments } */
export async function reprendre(boxion, d) {
  const ici = await boxion.tout(), maj = new Map(ici.kv.map((x) => [x.ns + '\u0000' + x.key, x.maj])), vus = new Set(ici.logs.map((x) => x.log + '\u0000' + x.t + '\u0000' + JSON.stringify(x.entry)));
  const kv = d.kv.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string' && dedans(x[0], x[1]) && x[2] != null && !(maj.get(x[0] + '\u0000' + x[1]) >= (+x[3] || 0))).map(([ns, key, valeur, m]) => ({ ns, key, valeur, maj: +m || 0 }));
  const logs = d.logs.filter((x) => { if (!Array.isArray(x) || typeof x[0] !== 'string' || !Number.isFinite(x[1])) return false; const k = x[0] + '\u0000' + x[1] + '\u0000' + JSON.stringify(x[2]); if (vus.has(k)) return false; vus.add(k); return true; }).sort((a, b) => a[1] - b[1]).map(([log, t, entry]) => ({ log, t, entry }));
  await boxion.remettre({ kv, logs }); return { fiches: kv.length, moments: logs.length };
}
