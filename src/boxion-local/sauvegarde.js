// @bion sauvegarde — tout ce que ce téléphone garde, en un fichier à toi, et le chemin du retour | api: exporter, lireSauvegarde, reprendre
// ⬡ (2.0.9) La version App Store ne se relie à aucun autre boxion : le téléphone est le seul endroit où vivent tes données. S'il se perd, tout se perd avec
// lui. D'où ce fichier : tu le ranges où tu veux (Fichiers, un PC, une clé), et n'importe quel ploxi0n le reprend.
//   { ploxi0n: 'sauvegarde', v: 1, le, version, kv: [[ns, key, valeur, maj]], logs: [[log, t, entry]] }
// Jamais dedans : les clés de tes boxions, celles des appareils qui viennent chez toi, et ton compte. Le coffre vit dans le trousseau d'iOS : il n'y est pas non plus.
// (2.1.0, RS-B 23.12) ni la clé privée de Proche : elle partait, son nom (« proche-maille-identite ») ne disait pas « clé ». Un nom ne suffit pas : on regarde aussi CE QUE
// c'est. Une clé privée (JWK : « kty » et « d »), où qu'elle soit, fait sauter la fiche ; un champ « jeton », « token », « mot de passe »… est vidé, le reste de la fiche passe.
export const JAMAIS = new Set(['redon', 'redon-cles', 'compte', 'redon-corbeille', 'boxion-a-pousser']);
const SECRET = /(^|[-_. ])(jeton|token|cle|cles|secret|passe|password|prive|privee|private|mdp)([-_. ]|$)/i;
const CHAMP = /(jeton|token|secret|password|motdepasse|mot_de_passe|(^|[-_.])mdp|private_?key|cle_?privee?|(^|[-_.])psk|api_?key|refresh|bearer)/i, CLE = Symbol('clé privée');
/** une valeur → la même, sans secret ; CLE si c'est une clé privée (la fiche entière saute) ; un texte qui contient du JSON (le localStorage d'un ploxion) est ouvert aussi */
export function sansSecret(v, fond = 0) {
  if (typeof v === 'string') { if (/-----BEGIN [A-Z ]*PRIVATE KEY/.test(v)) return CLE; if (v.length < 2e6 && /^\s*[[{]/.test(v)) { let o; try { o = JSON.parse(v); } catch (e) { return v; } const p = sansSecret(o, fond + 1); return p === CLE ? CLE : p === o ? v : JSON.stringify(p); } return v; }
  if (!v || typeof v !== 'object' || fond > 40 || ArrayBuffer.isView(v) || v instanceof ArrayBuffer) return v;
  if (!Array.isArray(v) && typeof v.kty === 'string' && typeof v.d === 'string') return CLE;
  let change = false; const s = Array.isArray(v) ? [] : {};
  for (const [k, x] of Object.entries(v)) { if (!Array.isArray(v) && typeof x === 'string' && x.length >= 8 && CHAMP.test(k)) { change = true; continue; } const p = sansSecret(x, fond + 1); if (p === CLE) return CLE; if (p !== x) change = true; if (Array.isArray(v)) s.push(p); else s[k] = p; }
  return change ? s : v;
}
const dedans = (ns, key) => !JAMAIS.has(ns) && !(ns === 'reglages' && key === 'proche-maille-identite') && !SECRET.test(ns) && !SECRET.test(key);

export async function exporter(boxion, { version = '', le = new Date().toISOString() } = {}) {
  const { kv, logs } = await boxion.tout();
  return { ploxi0n: 'sauvegarde', v: 1, le, version, kv: kv.filter((x) => dedans(x.ns, x.key)).map((x) => [x.ns, x.key, sansSecret(x.valeur), x.maj]).filter((x) => x[2] !== CLE), logs: logs.map((x) => [x.log, x.t, sansSecret(x.entry)]).filter((x) => x[2] !== CLE) };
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
  const kv = d.kv.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string' && dedans(x[0], x[1]) && x[2] != null && sansSecret(x[2]) !== CLE && !(maj.get(x[0] + '\u0000' + x[1]) >= (+x[3] || 0))).map(([ns, key, valeur, m]) => ({ ns, key, valeur, maj: +m || 0 }));
  const logs = d.logs.filter((x) => { if (!Array.isArray(x) || typeof x[0] !== 'string' || !Number.isFinite(x[1])) return false; const k = x[0] + '\u0000' + x[1] + '\u0000' + JSON.stringify(x[2]); if (vus.has(k)) return false; vus.add(k); return true; }).sort((a, b) => a[1] - b[1]).map(([log, t, entry]) => ({ log, t, entry }));
  await boxion.remettre({ kv, logs }); return { fiches: kv.length, moments: logs.length };
}
