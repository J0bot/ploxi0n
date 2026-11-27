// @bion jOSBoxionMaille — le boxion sans serveur, première marche : donner une collection d'un téléphone à l'autre par Proche, sans internet | api: decouper, recoller, fusionnerParId, COLLECTIONS
// ⬡ (0.99.75, extrapolation 4 « le boxion sans serveur » ; docs/SEPTAX.md § 4). Si le serveur tombe, le xerboxion continue entre les gens : une
// collection du boxion (tes tsoins, ton thème) part en morceaux par Proche (MultipeerConnectivity, le Bluetooth), l'autre téléphone la
// RECOLLE, te la PROPOSE, et ne la fusionne qu'avec ton accord (par id : ce qui est déjà chez toi reste, le neuf s'ajoute). Jamais les contacts des autres, jamais le septax.
// Pur, sans DOM : testé (tests/boxion-maille.test.mjs). La suite (une extension de Maille v1, un nœud du labo pair parmi les pairs) : la doc.

export const TAILLE = 6000;   // un morceau : même tout échappé (×2), il reste sous la limite d'un paquet de Proche (TAILLE_MAX 16000)
/** les collections qu'on peut donner (une liste blanche : ni contacts, ni septax, ni réglages privés) */
export const COLLECTIONS = { tsoins: 'tes tsoins (le journal)', theme: 'ton thème vivant (ui/theme)' };

/** découper un objet en morceaux : { id, n, parts: [texte] } */
export function decouper(obj, taille = TAILLE, id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)) {
  const s = JSON.stringify(obj); const parts = [];
  for (let i = 0; i < s.length; i += taille) parts.push(s.slice(i, i + taille));
  if (!parts.length) parts.push('null');
  return { id, n: parts.length, parts };
}

/** le recolleur : ajouter(morceau { id, i, n, part }) → l'objet quand il est complet, sinon null ; les morceaux incomplets expirent */
export function recolleur({ maintenant = () => Date.now(), duree = 5 * 60e3 } = {}) {
  const enCours = new Map();
  return {
    ajouter(m) {
      if (!m || typeof m.id !== 'string' || !Number.isInteger(m.i) || !Number.isInteger(m.n) || m.n < 1 || m.n > 400 || m.i < 0 || m.i >= m.n || typeof m.part !== 'string') return null;
      const t = maintenant(); for (const [k, v] of enCours) if (t - v.t > duree) enCours.delete(k);
      const e = enCours.get(m.id) || { t, n: m.n, parts: new Array(m.n).fill(null), recus: 0 };
      if (e.n !== m.n) return null;
      if (e.parts[m.i] == null) { e.parts[m.i] = m.part; e.recus++; } e.t = t; enCours.set(m.id, e);
      if (e.recus < e.n) return null;
      enCours.delete(m.id);
      try { return JSON.parse(e.parts.join('')); } catch (er) { return null; }
    },
    enCours: () => enCours.size,
  };
}
export const recoller = (parts) => { try { return JSON.parse(parts.join('')); } catch (e) { return null; } };

/** fusionner deux listes d'entrées par id ; une entrée déjà là reste (la locale fait foi), les nouvelles arrivent → { liste, nouvelles } */
export function fusionnerParId(locale, distante, cleDe = (x) => x && x.id) {
  const vus = new Set((locale || []).map(cleDe).filter(Boolean)), nouvelles = [];
  for (const x of distante || []) { const k = cleDe(x); if (k && !vus.has(k)) { vus.add(k); nouvelles.push(x); } }
  return { liste: [...(locale || []), ...nouvelles], nouvelles };
}
