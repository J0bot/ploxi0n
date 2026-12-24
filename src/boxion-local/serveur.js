// @bion serveur — ton téléphone est un boxion : il répond aux autres appareils à toi, avec ce qu'il garde ; une clé par appareil | api: creerServeur
// ⬡ (2.0.5, RS-7 22.12 : « avec ploxi0n, on a déjà un labo local qu'on peut serve ; si on se co avec le vpn on peut avoir une adresse ipv6, ou
// juste un dns qui pointe vers notre boxion portable »). Le natif (PloxiServeur : Swift, Java) ne fait que porter les octets ; TOUT ce qui décide
// est ici, sans réseau, donc testé en entier (tests/serveur.test.mjs). Le contrat : docs/BOXION-V1.md, le même que n'importe quel boxion.
//
//   GET  /healthz                         sans clé : { ok, nom } (RS-B 22.12 : un boxion dit son nom)
//   GET  /xion                            sans clé : qui je suis ({ nom, sorte, boxion }), rien de toi
//   POST /apparier { code, nom }          un code à 6 chiffres, montré sur le téléphone, 2 minutes, un seul usage → { cle }
//   /px/boxion/{save,load,list,del}       avec la clé de l'appareil
//   GET  /, /assets/…                     sans clé : ploxi0n lui-même (l'app, pas tes données), si tu l'as permis : ton labo local dans un navigateur
//
// Éteint de base ; allumé par ton geste. Une mauvaise clé ou un mauvais code : 10 essais, puis cette adresse attend 5 minutes.

import { bienIci, preuveDe, quiDe } from '../natif/chemins.js';
import { estTemoin } from './redondance.js';
const NS = (n) => 'box:' + n;
const TAILLE_MAX = 8.2e6, ESSAIS = 10, ATTENTE = 5 * 60e3, VIE_CODE = 2 * 60e3;
const nett = (s, m) => { const x = String(s == null ? '' : s).replace(/[^a-z0-9_-]/gi, '_'); return (x === '' || x === '0' ? 'x' : x).slice(0, m); };
/** comparer sans dire où ça diffère */
const pareil = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };
export const creerCle = (alea) => { const u = alea(24); let s = ''; for (const o of u) s += 'abcdefghjkmnpqrstuvwxyz23456789'[o % 31]; return s; };

/**
 * donnees = { charger(ns, key), enregistrer(ns, key, data, name), effacer(ns, key), lister(ns) } : la redondance du téléphone (ce qu'un autre appareil
 *   écrit ici repart aussi dans tes autres boxions) ; pages(chemin) → { type, corps | corps64 } | null : les fichiers de l'app ; alea(n) → octets.
 */
export function creerServeur({ boxion, donnees, pages = null, nom = () => 'ploxi0n', sorte = 'telephone', alea = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n)), maintenant = () => Date.now(), surAppareil = () => {}, adresses = () => [] }) {
  let appareils = []; const cles = new Map(), fautes = new Map(); let code = null, servirPages = false;
  const pret = (async () => { const l = await boxion.get('redon', 'appareils').catch(() => null); for (const a of Array.isArray(l) ? l : []) { const c = await boxion.get('redon-cles', 'pour-' + a.id).catch(() => null); if (c) { appareils.push(a); cles.set(a.id, String(c)); } } servirPages = (await boxion.get('redon', 'servir-pages').catch(() => null)) === true; })();
  const garder = () => boxion.put('redon', 'appareils', appareils);
  const json = (statut, o) => ({ statut, entetes: { 'Content-Type': 'application/json; charset=utf-8' }, corps: JSON.stringify(o) });
  const non = (statut, message) => json(statut, { ok: false, error: message });

  function banni(de) { const f = fautes.get(de); return !!f && f.n >= ESSAIS && maintenant() < f.jusqua; }
  function faute(de) { const f = fautes.get(de) || { n: 0, jusqua: 0 }; if (f.jusqua && maintenant() > f.jusqua) f.n = 0; f.n++; f.jusqua = maintenant() + ATTENTE; fautes.set(de, f); if (fautes.size > 500) fautes.delete(fautes.keys().next().value); }

  /** (2.0.9) « est-ce bien toi ? » : la preuve qu'on connaît la clé de qui demande, sans la dire (src/natif/chemins.js) ; seulement à une adresse à soi */
  async function preuve(qui, defi, hote, ici) { if (!/^[0-9a-f]{12}$/.test(qui || '') || !/^[0-9a-f]{16,64}$/.test(defi || '') || !bienIci(hote, ici)) return {}; for (const a of appareils) if (!a.droit && await quiDe(cles.get(a.id)) === qui) return { preuve: await preuveDe(cles.get(a.id), defi, hote) }; return {}; }
  async function ajouterAppareil(n, { droit = '' } = {}) { const a = { ...(droit ? { droit } : {}), id: 'a' + maintenant().toString(36) + creerCle(alea).slice(0, 4), nom: String(n || 'un appareil').slice(0, 40), le: maintenant(), vu: 0 }, cle = creerCle(alea); appareils.push(a); cles.set(a.id, cle); await boxion.put('redon-cles', 'pour-' + a.id, cle); await garder(); surAppareil(); return { ...a, cle }; }

  /** une requête { methode, chemin, entetes (clés en minuscules), corps, de } → { statut, entetes, corps | corps64 } ; ne lève jamais */
  async function repondre(q) {
    try { return await traiter(q); } catch (e) { return non(500, 'le téléphone a raté cette demande'); }
  }
  async function traiter({ methode, chemin, entetes = {}, corps = '', de = '?', ici = '' }) {
    await pret; const m = String(methode || 'GET').toUpperCase(); let u; try { u = new URL(String(chemin), 'http://boxion'); } catch (e) { return non(400, 'adresse illisible'); }
    const p = u.pathname, q = u.searchParams, lire = m === 'GET' || m === 'HEAD';
    // une page web d'ailleurs, ouverte chez toi, ne doit pas pouvoir parler à ton téléphone à ta place (ni par un nom de domaine qui change d'adresse)
    const hote = String(entetes.host || '').toLowerCase(), origine = String(entetes.origin || '');
    if (origine && origine !== 'null' && origine !== 'http://' + hote) return non(403, 'cette page n\'est pas d\'ici');
    if (hote && !/^(\[[0-9a-f:.]+\]|\d+\.\d+\.\d+\.\d+|localhost|[a-z0-9-]+(\.(local|xion|internal|home\.arpa))?)(:\d+)?$/.test(hote) && !noms().includes(hote.replace(/:\d+$/, ''))) return non(421, 'ce nom n\'est pas le mien');
    if (p === '/healthz' && lire) return { statut: 200, entetes: { 'Content-Type': 'application/json' }, corps: JSON.stringify({ ok: true, nom: String(nom()).slice(0, 40), ...(await preuve(q.get('qui'), q.get('defi'), hote, ici)) }) };
    if (p === '/xion' && lire) return json(200, { nom: nom(), sorte, boxion: 1, apparier: !!codeVivant() });
    if (banni(de)) return non(429, 'trop d\'essais : attends cinq minutes');
    if (String(corps || '').length > TAILLE_MAX) return non(413, 'trop volumineux');
    if (p === '/apparier') {
      if (m !== 'POST') return non(405, 'POST'); let c = {}; try { c = JSON.parse(corps || '{}') || {}; } catch (e) { return non(422, 'corps JSON requis'); }
      const v = codeVivant(); if (!v || !pareil(c.code, v.code)) { faute(de); if (v && ++v.rates >= 5) code = null; return non(403, v ? 'ce n\'est pas le bon code' : 'aucun code en cours : demande-le sur le téléphone'); }
      code = null; const a = await ajouterAppareil(c.nom); fautes.delete(de); return json(200, { ok: true, cle: a.cle, nom: nom() });
    }
    if (p === '/xer') {   // ◈ (2.0.7) le xer de xerxion 1 (src/natif/xerxion.js) : une clé à part, qui n'ouvre que lui
      const jeton = (/^Bearer (\S+)$/.exec(entetes.authorization || '') || [])[1]; let moi = null; if (jeton) for (const a of appareils) if (a.droit === 'xerxion' && pareil(jeton, cles.get(a.id))) moi = a;
      if (!moi || !xer) { if (jeton) faute(de); return non(401, 'la clé de xerxion 1 est requise'); } fautes.delete(de); if (maintenant() - moi.vu > 60e3) { moi.vu = maintenant(); garder().catch(() => {}); surAppareil(); }
      if (lire) { const texte = q.get('texte') === '1', r = await xer({ methode: 'GET', texte }, moi.nom); return texte ? { statut: 200, entetes: { 'Content-Type': 'text/plain; charset=utf-8' }, corps: r } : json(200, r); }
      if (m !== 'POST') return non(405, 'GET ou POST'); let c = null; try { c = JSON.parse(corps || '{}'); } catch (e) { return non(422, 'corps JSON requis'); } return json(200, await xer({ methode: 'POST', corps: c }, moi.nom));
    }
    if (p.startsWith('/px/boxion/')) {
      const jeton = (/^Bearer (\S+)$/.exec(entetes.authorization || '') || [])[1]; let moi = null; if (jeton) for (const a of appareils) if (!a.droit && pareil(jeton, cles.get(a.id))) moi = a;
      if (!moi) { if (jeton) faute(de); return non(401, 'la clé de cet appareil est requise'); }
      fautes.delete(de); if (maintenant() - moi.vu > 60e3) { moi.vu = maintenant(); garder().catch(() => {}); surAppareil(); }
      if (m === 'GET' && p === '/px/boxion/adresses') return json(200, { adresses: adresses() });   // (2.0.9) où le joindre aussi : la maison, le VPN, son nom
      if (m === 'GET' && p === '/px/boxion/load') { const ns = q.get('ns'), key = q.get('key'); if (!ns || !key) return non(422, 'ns et key requis'); const d = await retrouver(ns, key); return json(200, d || { item: null }); }
      if (m === 'GET' && p === '/px/boxion/list') return json(200, { items: await lister(q.get('ns')), ...(q.get('effaces') === '1' ? { effaces: await effaces(q.get('ns')) } : {}) });
      if (m === 'POST' && (p === '/px/boxion/save' || p === '/px/boxion/del')) {
        let c; try { c = JSON.parse(corps || ''); } catch (e) { return non(422, 'corps JSON requis'); }
        if (!c || typeof c.ns !== 'string' || typeof c.key !== 'string' || !c.ns || !c.key) return non(422, 'ns et key requis'); if (c.ns.length > 40 || c.key.length > 80 || (c.name != null && String(c.name).length > 160)) return non(422, 'ns/key/name trop longs');
        // le témoin d'un autre appareil parle de CE téléphone : gardé à part, jamais copié dans tes autres boxions (chacun a le sien)
        if (estTemoin(nett(c.ns, 40), nett(c.key, 80))) { const k = nett(c.key, 80); if (p.endsWith('/del')) { await boxion.del('redon', 'mon-' + k); return json(200, { ok: true }); } const d = { ns: 'ploxi0n', key: k, name: c.name || k, data: c.data, savedAt: new Date(maintenant()).toISOString() }; await boxion.put('redon', 'mon-' + d.key, d); return json(200, { ok: true, savedAt: d.savedAt, item: d }); }
        const [ns, key] = await vraiNom(c.ns, c.key);
        if (p === '/px/boxion/del') { await donnees.effacer(ns, key, { attendre: false }); return json(200, { ok: true }); }
        await donnees.enregistrer(ns, key, c.data === undefined ? null : c.data, c.name || key, { attendre: false }); const d = await boxion.get(NS(ns), key); return json(200, { ok: true, savedAt: d.savedAt, item: publier(d, ns, key) });
      }
      return non(404, 'cette route n\'existe pas ici');
    }
    if (lire && pages && servirPages) { const f = await pages(p === '/' ? '/index.html' : p); if (f) return { statut: 200, entetes: { 'Content-Type': f.type, 'Cache-Control': p === '/' ? 'no-cache' : 'max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }, ...(f.corps64 != null ? { corps64: f.corps64 } : { corps: f.corps }) }; }
    return non(404, 'rien ici');
  }
  // ce que les autres voient : les noms nettoyés, comme sur tout boxion ; « a b » d'ici se retrouve par « a_b »
  const publier = (d, ns, key) => ({ ns: nett(ns, 40), key: nett(key, 80), name: d.name || key, data: d.data === undefined ? null : d.data, savedAt: d.savedAt || null });
  async function vraiNom(ns, key) {
    if (await boxion.get(NS(ns), key)) return [ns, key]; const n = nett(ns, 40), k = nett(key, 80);
    for (const { key: e } of await boxion.list('box-index')) if (nett(e, 40) === n) for (const { key: c } of await boxion.list(NS(e))) if (nett(c, 80) === k) return [e, c];
    return [ns, key];
  }
  // seulement ce que CE téléphone garde : répondre par ce qu'un autre boxion dit ferait tourner les demandes en rond
  async function retrouver(ns, key) { if (estTemoin(nett(ns, 40), nett(key, 80))) return boxion.get('redon', 'mon-' + nett(key, 80)); const [a, b] = await vraiNom(ns, key), d = await boxion.get(NS(a), b); return d ? publier(d, a, b) : null; }
  /** ce qui a été effacé, et quand (le `?effaces=1` de RS-B : son boxion ne ressuscite pas un document) */
  async function effaces(ns) { const l = await boxion.list('redon-effaces').catch(() => []), out = []; for (const x of l) { const d = x && x.data !== undefined ? x.data : await boxion.get('redon-effaces', x && (x.key || x.id || x)).catch(() => null); if (d && d.ns && d.key && (!ns || d.ns === ns)) out.push({ ns: d.ns, key: d.key, effaceLe: new Date(d.le || 0).toISOString() }); } return out; }
  async function lister(ns) {
    const out = []; for (const { key: e } of await boxion.list('box-index')) { if (ns && nett(e, 40) !== nett(ns, 40)) continue; for (const { key: c } of await boxion.list(NS(e))) { const d = await boxion.get(NS(e), c); if (d) out.push({ ns: nett(e, 40), key: nett(c, 80), name: d.name || c, size: JSON.stringify(d.data === undefined ? null : d.data).length, savedAt: d.savedAt || null }); } }
    return out.sort((x, y) => (String(x.savedAt) < String(y.savedAt) ? 1 : -1));
  }
  const codeVivant = () => (code && maintenant() < code.jusqua ? code : null);
  let mesNoms = [], xer = null; const noms = () => mesNoms;

  return {
    brancherXer(f) { xer = f; },
    pret, repondre, appareils: () => appareils.map((a) => ({ ...a })), ajouterAppareil,
    /** un code à 6 chiffres, 2 minutes, un seul usage, 5 essais */
    nouveauCode() { const u = alea(4), n = ((u[0] << 24) | (u[1] << 16) | (u[2] << 8) | u[3]) >>> 0; code = { code: String(n % 1000000).padStart(6, '0'), jusqua: maintenant() + VIE_CODE, rates: 0 }; return { code: code.code, jusqua: code.jusqua }; },
    async retirerAppareil(id) { appareils = appareils.filter(a => a.id !== id); cles.delete(id); await boxion.del('redon-cles', 'pour-' + id); await garder(); surAppareil(); },
    /** les noms de domaine à toi qui pointent vers ce téléphone (ton DNS) */
    nommer(l) { mesNoms = (l || []).map(x => String(x).toLowerCase()); },
    async permettrePages(v) { servirPages = !!v; await boxion.put('redon', 'servir-pages', servirPages); return servirPages; }, pagesPermises: () => servirPages,
  };
}
