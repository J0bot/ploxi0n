// @bion boite — un boxion acheté se relie tout seul : la carte de sa boîte scannée une fois, puis il est reconnu dès qu'il s'allume chez toi | api: motDeBoite, creerBoite
// ⬡ (2.0.9, RS-7 23.12 : « avec la version market, on puisse acheter un boxion, et dès qu'on a acheté un boxion, on peut le relier automatiquement avec notre
// iPhone »). Dans la boîte, une carte : « ploxi-boite:XXXXX-XXXXX-… », un mot de 26 lettres, tiré au hasard pour CE boxion. Le téléphone le garde et attend ;
// le boxion, tant qu'il n'est à personne, dit de quelle boîte il sort (jamais le mot). Quand ils se voient sur le même réseau :
//   1. le téléphone lui lance un défi ; il prouve qu'il connaît le mot : un faux boxion n'a rien ;
//   2. le téléphone prouve à son tour ; le boxion lui donne une clé neuve et oublie le mot : la carte ne vaut plus rien.
// L'adresse est dans la preuve : quelqu'un au milieu qui répéterait les messages se trahit. Le protocole entier : docs/BOITE.md. Un achat fait DANS l'app
// marchera pareil : le mot naît alors ici (`naitre`) et part avec la commande.
import { bienIci } from './chemins.js';
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';   // Crockford : ni I, ni L, ni O, ni U ; à taper sans se tromper
const enc = new TextEncoder(), hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64 = (b) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** la carte (QR ou tapée) → le mot, 26 lettres ; null sinon */
export function motDeBoite(texte) {
  const t = String(texte || '').trim(), x = /^ploxi-boite:/i.test(t), m = t.replace(/^ploxi-boite:/i, '').toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return m.length === 26 && [...m].every((c) => ALPHABET.includes(c)) && (x || /[-\s]/.test(t) || t.length === 26) ? m : null;
}
export const ecrireMot = (m) => m.match(/.{1,5}/g).join('-');
export function outils(subtle) {
  const h = async (t) => new Uint8Array(await subtle.digest('SHA-256', enc.encode(t)));
  return {
    id: async (mot) => hex(await h('ploxi-boite-id|' + mot)).slice(0, 16),
    async preuve(mot, qui, a, b, hote) { const k = await subtle.importKey('raw', await h('ploxi-boite-cle|' + mot), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return b64(new Uint8Array(await subtle.sign('HMAC', k, enc.encode([qui, a, b, hote].join('|'))))); },
  };
}
const egal = (a, b) => { a = String(a || ''); b = String(b || ''); let d = a.length ^ b.length; for (let i = 0; i < b.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

/** requete({ methode, url, corps, delai }) → { status, json } ; chercher() → [{ hote, port }] (Bonjour) ; ajouter(lien, nom) → { ok, message } (mes-boxions) */
export function creerBoite({ W = globalThis.window, boxion, chercher = async () => [], requete, ajouter, surRelie = () => {}, crypto = W && W.crypto, maintenant = () => Date.now(), nomIci = () => 'ploxi0n', periode = 20000, reprise = 1500 }) {
  const O = outils(crypto.subtle), JOURS = 60, abonnes = new Set(); let attentes = [], enRonde = null, minuteur = 0;
  const alea = (n) => crypto.getRandomValues(new Uint8Array(n)), dire = () => { for (const f of abonnes) { try { f(); } catch (e) { /* */ } } };
  const garder = () => boxion.put('redon', 'boites', attentes.map(({ id, le }) => ({ id, le })));
  const pret = (async () => { for (const x of (await boxion.get('redon', 'boites').catch(() => null)) || []) { const mot = await boxion.get('redon-cles', 'boite:' + x.id).catch(() => null); if (mot && maintenant() - x.le < JOURS * 86400e3) attentes.push({ ...x, mot }); } })().catch(() => {});
  async function attendre(texte) {
    await pret; const mot = motDeBoite(texte); if (!mot) return { ok: false, message: 'ce n\'est pas la carte d\'un boxion' }; const id = await O.id(mot);
    if (!attentes.some((x) => x.id === id)) { attentes.push({ id, le: maintenant(), mot }); await boxion.put('redon-cles', 'boite:' + id, mot); await garder(); } dire(); demarrer(); ronde().catch(() => {});
    return { ok: true, id, message: 'c\'est noté : allume-le, sur le même Wi-Fi que ce téléphone, et il se reliera tout seul' };
  }
  async function oublier(id) { attentes = attentes.filter((x) => x.id !== id); await boxion.del('redon-cles', 'boite:' + id); await garder(); dire(); }
  /** un mot neuf, pour une commande passée depuis l'app : il part à la boutique dans le CORPS de la commande, jamais dans une adresse */
  async function naitre() { const u = alea(26); let m = ''; for (const x of u) m += ALPHABET[x & 31]; await attendre('ploxi-boite:' + m); return m; }
  /** se reconnaître, et recevoir la clé ; lève une phrase si l'autre n'est pas le bon */
  async function relier(x, { hote, port }) {
    const h = hote.includes(':') && hote[0] !== '[' ? '[' + hote + ']' : hote, ici = h + ':' + port, url = 'http://' + ici, a = b64(alea(18));
    const r = await requete({ methode: 'POST', url: url + '/boite', corps: { id: x.id, a, hote: ici }, delai: 5000 }), d = r && r.status === 200 && r.json; if (!d || typeof d.b !== 'string' || d.b.length < 16) throw new Error('il ne répond pas comme un boxion neuf');
    if (!egal(d.preuve, await O.preuve(x.mot, 'boxion', a, d.b, ici))) throw new Error('ce n\'est pas ton boxion : il ne connaît pas le mot de la carte');
    const corps = { id: x.id, a, b: d.b, hote: ici, nom: String(nomIci() || 'ploxi0n').slice(0, 40), preuve: await O.preuve(x.mot, 'telephone', a, d.b, ici) }; let f = null;
    for (let k = 0; k < 4 && !f; k++) { try { f = await requete({ methode: 'POST', url: url + '/boite', corps, delai: 5000 }); } catch (e) { if (k === 3) throw e; await new Promise((r) => W.setTimeout(r, reprise * (k + 1))); } }   // coupé en route : la même preuve, encore
    const g = f && f.status === 200 && f.json;
    if (!g || !/^[\x21-\x7e]{8,512}$/.test(String(g.cle || ''))) throw new Error('il n\'a pas donné sa clé');
    const y = await ajouter('ploxi-boxion:' + url + '#' + g.cle, typeof g.nom === 'string' ? g.nom : ''); if (!y.ok) throw new Error(y.message); await oublier(x.id); return g.nom || 'ton boxion';
  }
  /** un tour : qui s'annonce sur le réseau, et sort d'une de mes boîtes ? */
  function ronde() {
    return enRonde || (enRonde = (async () => {
      await pret; if (!attentes.length) return []; const faits = [];
      const l = await Promise.resolve(chercher()).catch(() => []); await Promise.all((l || []).slice(0, 24).map(async (s) => {
        try { const h = s.hote.includes(':') && s.hote[0] !== '[' ? '[' + s.hote + ']' : s.hote, r = await requete({ methode: 'GET', url: 'http://' + h + ':' + (s.port || 80) + '/healthz', delai: 2500 }), id = r && r.status === 200 && r.json && r.json.boite, x = attentes.find((y) => y.id === id); if (!x) return;
          const nom = await relier(x, { hote: s.hote, port: s.port || 80 }); faits.push(nom); surRelie({ nom }); }
        catch (e) { const x = attentes[0]; if (x) x.dit = String((e && e.message) || e); } }));
      dire(); return faits;
    })().finally(() => { enRonde = null; }));
  }
  /** tant qu'une boîte est attendue et que l'app est à l'écran : toutes les 20 s, et à chaque retour. Rien attendu : rien n'est cherché, iOS ne demande rien */
  const surVue = () => { if (!W.document.hidden && attentes.length) ronde().catch(() => {}); };
  function demarrer() { if (minuteur || !attentes.length) return; minuteur = W.setInterval(() => { if (!attentes.length) { W.clearInterval(minuteur); minuteur = 0; return; } surVue(); }, periode); }
  pret.then(() => { if (attentes.length) { demarrer(); W.setTimeout(surVue, 4000); } }); W.document.addEventListener('visibilitychange', surVue);
  return { pret, attendre, oublier, naitre, ronde, relier, attentes: () => attentes.map(({ id, le, dit }) => ({ id, le, dit: dit || '' })), ecouter: (f) => { abonnes.add(f); return () => abonnes.delete(f); }, arreter: () => { W.clearInterval(minuteur); W.document.removeEventListener('visibilitychange', surVue); } };
}

// ---- l'autre côté : ce que fait un boxion neuf (la référence, pour tools/boxion et pour qui en fabrique) ----
/** mot : celui de sa carte ; cle() → une clé d'accès neuve, gardée. recevoir(corps, { ici }) : ici = l'adresse à lui où CETTE connexion est arrivée (chemins.js, bienIci) */
export function boiteDuBoxion({ mot, crypto, cle, nom, maintenant = () => Date.now() }) {
  const O = outils(crypto.subtle); let vivant = mot, defi = null, rates = 0, jusqua = 0, redite = null;
  return {
    async annonce() { return vivant ? { boite: await O.id(vivant) } : {}; },
    /** POST /boite → [statut, corps] */
    async recevoir(c, { ici = '' } = {}) {
      // (RS-B 23.12) le Wi-Fi coupé juste après la bonne preuve : la même preuve reçoit la même réponse, une minute. Elle n'ouvre rien à qui n'a pas le mot
      if (redite && maintenant() < redite.jusqua && c && c.preuve && egal(c.preuve, redite.preuve) && bienIci(c.hote, ici)) return [200, redite.reponse];
      if (!vivant) return [410, { erreur: 'déjà relié' }]; if (maintenant() < jusqua) return [429, { erreur: 'attends une minute' }];
      if (!c || c.id !== await O.id(vivant) || typeof c.a !== 'string' || c.a.length < 16 || c.a.length > 64) return [404, { erreur: 'pas cette boîte' }]; if (!bienIci(c.hote, ici)) return [421, { erreur: 'cette adresse n\'est pas la mienne' }];
      if (!c.preuve) { defi = { a: c.a, hote: c.hote, b: b64(crypto.getRandomValues(new Uint8Array(18))), t: maintenant() }; return [200, { b: defi.b, preuve: await O.preuve(vivant, 'boxion', defi.a, defi.b, defi.hote) }]; }
      const d = defi; defi = null; const bon = d && d.a === c.a && d.b === c.b && d.hote === c.hote && maintenant() - d.t < 60e3 && egal(c.preuve, await O.preuve(vivant, 'telephone', d.a, d.b, d.hote));
      if (!bon) { if (++rates >= 5) { rates = 0; jusqua = maintenant() + 60e3; } return [403, { erreur: 'preuve refusée' }]; } if (!vivant) return [410, { erreur: 'déjà relié' }];
      vivant = null; const reponse = { cle: await cle(String(c.nom || 'un téléphone').slice(0, 40)), nom }; redite = { preuve: c.preuve, reponse, jusqua: maintenant() + 60e3 }; return [200, reponse];
    },
  };
}
