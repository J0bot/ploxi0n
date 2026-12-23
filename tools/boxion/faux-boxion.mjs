// Un FAUX BOXION au contrat exact (docs/BOXION-V1.md), avec les manies des vrais et toutes les pannes : pour tests/redondance.test.mjs, et pour
// essayer sans serveur. style « rust » : les clés triées ; « php » : un objet vide devient []. Dates à la seconde, comme les vrais.
import { preuveDe, quiDe } from '../../src/natif/chemins.js';
export function creerFauxBoxion({ adresses = null, nexus = false, id, nom = id, tout = true, style = 'rust', horloge = () => Date.now(), decalage = 0, cle = 'cle-' + id } = {}) {
  const docs = new Map(), nett = (s, m) => { const x = String(s == null ? '' : s).replace(/[^a-z0-9_-]/gi, '_'); return (x === '' || x === '0' ? 'x' : x).slice(0, m); };
  const manie = (v) => { if (v === null || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(manie); const k = Object.keys(v); if (!k.length && style === 'php') return []; return Object.fromEntries((style === 'rust' ? k.sort() : k).map(i => [i, manie(v[i])])); };
  const S = { id, nom, docs, panne: null, appels: 0, cle, decalage, connecte: true, adresses, nexus,
    /** GET /healthz?qui=&defi= : qui il est, et la preuve qu'il connaît cette clé (docs/BOXION-V1.md, « Plusieurs adresses ») */
    async sante(q, hote) { return { ok: true, nom, ...(S.nexus ? { nexus: true } : {}), ...(S.adresses && q.get('defi') && q.get('qui') === await quiDe(S.cle) ? { preuve: await preuveDe(S.cle, q.get('defi'), hote) } : {}) }; },
    vider() { docs.clear(); }, sauvegarde() { return new Map(docs); }, restaurer(m) { docs.clear(); for (const [k, v] of m) docs.set(k, v); },
    contenu(ns, key) { const d = docs.get(nett(ns, 40) + '__' + nett(key, 80)); return d ? JSON.parse(d).data : undefined; },
    repondre(methode, chemin, corps, jeton = cle) {
      if (chemin === '/healthz' && S.panne !== 'mort') return { status: 200, data: { ok: true, nom } };
      if (jeton !== S.cle) return { status: 401, data: { ok: false } };
      const u = new URL(chemin, 'http://b'), q = u.searchParams, iso = () => new Date(Math.floor((horloge() + S.decalage) / 1000) * 1000).toISOString().replace('.000Z', '+00:00');
      if (S.adresses && methode === 'GET' && u.pathname === '/px/boxion/adresses') return { status: 200, data: { adresses: S.adresses } };
      const k = (a, b) => nett(a, 40) + '__' + nett(b, 80);
      if (methode === 'GET' && u.pathname === '/px/boxion/load') { const d = docs.get(k(q.get('ns'), q.get('key'))); return { status: 200, data: d ? JSON.parse(d) : { item: null } }; }
      if (methode === 'GET' && u.pathname === '/px/boxion/list') return { status: 200, data: { items: [...docs.values()].map(x => { const d = JSON.parse(x); return { ns: d.ns, key: d.key, name: d.name, size: x.length, savedAt: d.savedAt }; }).filter(d => !q.get('ns') || d.ns === q.get('ns')) } };
      if (methode === 'POST' && u.pathname === '/px/boxion/save') { const ns = nett(corps.ns, 40), key = nett(corps.key, 80), d = { ns, key, name: corps.name || key, data: manie(corps.data === undefined ? null : corps.data), savedAt: iso() }, x = JSON.stringify(d); if (x.length > 8e6) return { status: 413, data: { ok: false, error: 'trop volumineux' } }; docs.set(ns + '__' + key, x); return { status: 200, data: { ok: true, savedAt: d.savedAt, item: d } }; }
      if (methode === 'POST' && u.pathname === '/px/boxion/del') { docs.delete(k(corps.ns, corps.key)); return { status: 200, data: { ok: true } }; }
      return { status: 404, data: null };
    },
    /** ce que voit l'app : { id, nom, tout, pret, connecte, appel } ; panne : null | 'mort' | 'muet' (jamais de réponse) | 'portail' (du HTML en 200) | 500 | 'apres' (il écrit, mais la réponse se perd) */
    client(jeton = cle) {
      return { id, nom, tout, pret: () => S.connecte, connecte: () => S.connecte, appel: async (m, chemin, corps) => {
        S.appels++; await null; const c = corps == null ? corps : JSON.parse(JSON.stringify(corps));
        if (S.panne === 'mort') throw new Error('refusé'); if (S.panne === 'muet') return new Promise(() => {}); if (S.panne === 'portail') return { status: 200, data: null }; if (typeof S.panne === 'number') return { status: S.panne, data: null };
        const x = S.repondre(m, chemin, c, jeton); if (S.panne === 'apres') throw new Error('coupé en route'); return JSON.parse(JSON.stringify(x));
      } };
    } };
  return S;
}
