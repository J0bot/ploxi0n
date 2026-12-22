// @bion redondance — tes données dans plusieurs boxions à la fois, le téléphone d'abord ; un boxion peut mourir, revenir, ou être remplacé | api: creerRedondance, empreinte, assainir, adresseBoxion
// ⬡ RS-7 22.12 : « je veux terminer toute la partie boxion, parce qu'on a plus le labo.j0bot.ch, et je veux faire des tests de redondance ».
// Avant, il n'y avait qu'UN boxion (le labo), et c'est lui qui avait raison : mort, il faisait attendre chaque lecture ; revenu vide, il
// disait « rien » et l'app cachait ce que le téléphone gardait encore. Ici, il y a N boxions, au même contrat (docs/BOXION-V1.md).
//
// Les règles, dans l'ordre :
//   1. LE TÉLÉPHONE D'ABORD. On écrit ici, puis on copie ; sans aucun boxion, tout marche.
//   2. RIEN NE SE PERD. Une version battue (deux appareils ont écrit chacun de leur côté) ou effacée ailleurs va dans la corbeille ; une version
//      REMPLACÉE par celle d'un autre appareil est gardée aussi (les dernières de chaque document) : rien ne dit que l'autre avait vu la nôtre.
//   3. UN BOXION MORT NE FAIT ATTENDRE QU'UNE FOIS (le disjoncteur) : ensuite on ne lui parle plus pendant 15 s, 30 s… 5 min au plus.
//   4. UNE ABSENCE N'EST PAS UNE SUPPRESSION. On la croit seulement si ce boxion avait bien notre version, et s'il est toujours LE MÊME :
//      chacun garde un témoin (ploxi0n/temoin : un numéro au hasard, et un compteur qui ne fait que monter). Témoin absent ou changé = boxion
//      vidé ou remplacé ; compteur qui recule = une vieille sauvegarde restaurée : dans les deux cas, on lui rend tout ce qu'il devait avoir.
//   5. UNE CLÉ NE VA QU'À SON BOXION. Le jeton du labo n'est jamais envoyé ailleurs, ni l'inverse.
//
// Une « base » par boxion et par document : l'empreinte de la dernière version que lui et nous avions en commun. C'est elle qui dit QUI a
// changé (lui, nous, les deux) ; les dates (l'horloge du serveur, celle du téléphone) ne servent qu'à départager un vrai conflit.
//
// boxion_local : box:<ns>/<clé> les documents (le format du labo) · redon-base:<id> · redon-file:<id> (ce qui attend ce boxion) ·
//                redon/temoin:<id> · redon-corbeille · redon-avant (les versions remplacées) · redon-effaces (l'empreinte de ce qu'on a effacé)

const NS_BOX = (ns) => 'box:' + ns;
export const TEMOIN = { ns: 'ploxi0n', key: 'temoin' };
export const CORBEILLE_MAX = 300, AVANT_PAR_DOC = 10, AVANT_MAX = 400, AVANT_GROS = 200e3;   // un gros document (plus de 200 Ko) ne garde que ses 2 dernières versions

/** le nettoyage des noms que fait le serveur (PHP et Rust, à l'identique) : « carte é » et « carte__ » sont le même document chez lui */
export function assainir(s, max) { const x = String(s == null ? '' : s).replace(/[^a-z0-9_-]/gi, '_'); return (x === '' || x === '0' ? 'x' : x).slice(0, max); }
const cleDe = (ns, key) => assainir(ns, 40) + '__' + assainir(key, 80);

/** l'empreinte d'un contenu : la même quel que soit l'ordre des clés (Rust les trie), et {} = [] (PHP rend [] pour un objet vide) */
export function empreinte(v) {
  const c = (x) => {
    if (x === null || typeof x !== 'object') return JSON.stringify(x === undefined ? null : x);
    if (Array.isArray(x)) return x.length ? '[' + x.map(c).join(',') + ']' : '∅';
    const k = Object.keys(x).filter(i => x[i] !== undefined).sort(); return k.length ? '{' + k.map(i => JSON.stringify(i) + ':' + c(x[i])).join(',') + '}' : '∅';
  };
  const s = c(v); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); a = Math.imul(a ^ ch, 2654435761); b = Math.imul(b ^ ch, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return s.length.toString(36) + '-' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** « ploxi-boxion:http://10.77.3.4:8756#clé » (le QR d'un boxion) → { url, cle }. http seulement chez toi (réseau local, xion) ; ailleurs https. */
/** ici : l'origine de la page, quand elle vient elle-même de ce boxion (src/natif/servir.js) : on lui parle déjà */
export function adresseBoxion(texte, { ici = '' } = {}) {
  const m = /^(?:ploxi-boxion:)?(https?:\/\/[^#\s]+)#(\S{8,512})$/.exec(String(texte || '').trim()); if (!m) return null;
  let u; try { u = new URL(m[1]); } catch (e) { return null; }
  if (u.username || u.password || u.search) return null;
  const h = u.hostname.toLowerCase(), prive = h === 'localhost' || /\.local$/.test(h) || /^(127|10)\.\d+\.\d+\.\d+$/.test(h) || /^192\.168\.\d+\.\d+$/.test(h) || /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(h) || /^169\.254\.\d+\.\d+$/.test(h)
    || /^\[(f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):[0-9a-f:.]*\]$/.test(h) || /^[a-z0-9-]+\.(xion|internal|home\.arpa)$/.test(h);   // l'IPv6 de chez toi (fd…, fe80…), les noms du xion
  if (u.protocol === 'http:' && !prive && u.origin !== ici) return null;
  return { url: u.origin + u.pathname.replace(/\/+$/, ''), cle: m[2] };
}

/**
 * boxions() → [{ id, nom, tout, pret(), appel(methode, chemin, corps, { delai }) → { status, data } }], dans l'ordre où on les lit.
 *   tout  : true = ton boxion à toi, il reçoit tout ce que ce téléphone garde ; false = un compte sur un serveur partagé (le labo) : seulement
 *           ce qui vient de ce compte, ou ce qu'on écrit pendant qu'on y est connecté (jamais les données de quelqu'un d'autre).
 *   pret(): a-t-on le droit de lui parler maintenant (en ligne, connecté) ?
 */
export function creerRedondance({ boxion, boxions = () => [], maintenant = () => Date.now(), delai = 6000, hasard = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2), surEtat = () => {} }) {
  const sante = new Map();   // id → { pannes, jusqua, vu, refus, erreur }
  const sd = (b) => { if (!sante.has(b.id)) sante.set(b.id, { pannes: 0, jusqua: 0, vu: 0, refus: false, erreur: '', temoin: false }); return sante.get(b.id); };
  const enc = encodeURIComponent;
  const joignable = (b) => { try { return b.pret() && maintenant() >= sd(b).jusqua; } catch (e) { return false; } };
  const erreurDe = (m) => Object.assign(new Error(m), { redondance: true });

  // ---- parler à un boxion : un délai toujours, et une réponse qui n'a pas la forme du contrat est une PANNE (un portail Wi-Fi, un domaine repris) ----
  async function parler(b, methode, chemin, corps, forme, ms = delai) {
    const s = sd(b); let r, t = 0;
    try {
      r = await Promise.race([b.appel(methode, chemin, corps, { delai: ms }), new Promise((_, ko) => { t = setTimeout(() => ko(erreurDe('délai')), ms + 500); })]);
      if (!r || !(r.status >= 200 && r.status < 300)) { const e = erreurDe('HTTP ' + (r && r.status)); e.status = r && r.status; e.data = r && r.data; throw e; }
      if (!r.data || typeof r.data !== 'object' || !forme(r.data)) throw erreurDe('réponse inattendue');
    } catch (e) {
      s.erreur = String((e && e.message) || e).slice(0, 120);
      if (e && [409, 413, 422].includes(e.status)) throw e;   // il est vivant : c'est ce document qu'il refuse
      s.refus = !!e && (e.status === 401 || e.status === 403); s.pannes++; s.temoin = false;
      s.jusqua = maintenant() + (s.refus ? 10 * 60e3 : Math.min(5 * 60e3, 15e3 * 2 ** (s.pannes - 1)));
      try { surEtat(); } catch (er) { /* */ }
      throw e;
    } finally { clearTimeout(t); }
    const revient = s.pannes > 0 || !s.vu; Object.assign(s, { pannes: 0, jusqua: 0, vu: maintenant(), refus: false, erreur: '' });
    if (revient) try { surEtat(); } catch (er) { /* */ }
    return r.data;
  }
  const estDoc = (d) => 'data' in d || 'savedAt' in d;
  /** le document d'un boxion, ou null (absent) */
  async function lireDe(b, ns, key, ms) {
    const d = await parler(b, 'GET', '/px/boxion/load?ns=' + enc(ns) + '&key=' + enc(key), null, (x) => 'item' in x || estDoc(x), ms);
    const it = 'item' in d && !('data' in d) ? d.item : d; return it && typeof it === 'object' ? it : null;
  }

  // ---- les petits registres ----
  const NB = (b) => 'redon-base:' + b.id, NF = (b) => 'redon-file:' + b.id;
  const baseDe = (b, c) => boxion.get(NB(b), c), poserBase = (b, c, v) => (v ? boxion.put(NB(b), c, v) : boxion.del(NB(b), c));
  const attend = (b, c) => boxion.get(NF(b), c), sortir = (b, c) => boxion.del(NF(b), c);
  /** op « del » : h = l'empreinte de la version effacée. On n'efface chez lui que CELLE-LÀ, jamais une autre qu'on n'aurait pas vue */
  const enFile = (b, ns, key, op = 'save', h = null) => boxion.put(NF(b), cleDe(ns, key), { ns, key, op, ...(op === 'del' ? { h } : {}), le: maintenant() });
  const localDe = (ns, key) => boxion.get(NS_BOX(ns), key);
  /** la version que ce boxion et nous avons en commun : son empreinte, la date qu'il lui a donnée, où en était son compteur */
  const commun = (b, c, ns, key, h, s) => poserBase(b, c, { ns, key, h, s: s || null, n: sd(b).n || 0 });
  let compteur = 0;
  const heure = () => String(maintenant()).padStart(14, '0') + '-' + String(++compteur).padStart(5, '0');
  async function garderAuPlus(ns, prefix, max) { const l = await boxion.list(ns, prefix ? { prefix } : {}); for (const x of l.slice(0, Math.max(0, l.length - max))) await boxion.del(ns, x.key); return l.length; }
  async function jeter(doc, raison, b) {
    const x = { doc, raison, de: b ? b.nom || b.id : '', le: maintenant() };
    if (raison !== 'remplacé') { await boxion.put('redon-corbeille', heure(), x); await garderAuPlus('redon-corbeille', '', CORBEILLE_MAX); return; }
    const p = cleDe(doc.ns, doc.key) + '@', gros = JSON.stringify(doc.data === undefined ? null : doc.data).length > AVANT_GROS;
    await boxion.put('redon-avant', p + heure(), x); await garderAuPlus('redon-avant', p, gros ? 2 : AVANT_PAR_DOC);
    const l = await boxion.list('redon-avant'); if (l.length > AVANT_MAX) for (const y of l.sort((u, v) => (u.maj || 0) - (v.maj || 0)).slice(0, l.length - AVANT_MAX)) await boxion.del('redon-avant', y.key);
  }
  async function ecrireIci(ns, key, doc) { await boxion.del('redon-effaces', cleDe(ns, key)); await boxion.put(NS_BOX(ns), key, { ...doc, ns, key }); boxion.put('box-index', String(ns), 1).catch(() => {}); }
  /** les autres boxions qui doivent recevoir ce qu'on vient d'apprendre */
  async function auxAutres(b, ns, key, op, h) { for (const a of boxions()) if (a.id !== b.id && (a.tout || await baseDe(a, cleDe(ns, key)))) await enFile(a, ns, key, op, h); }

  // deux verrous : « ce document, ici » (jamais de réseau dedans) et « ce document, chez ce boxion » (une lecture et un envoi qui se croisent ne se
  // marchent pas dessus ; un boxion mort ne bloque pas les autres). Toujours pris dans cet ordre : chez lui, puis ici.
  const verrous = new Map();
  function seul(c, f) { const p = (verrous.get(c) || Promise.resolve()).catch(() => {}).then(f); verrous.set(c, p); p.catch(() => {}).finally(() => { if (verrous.get(c) === p) verrous.delete(c); }); return p; }

  // ---- LE TÉMOIN : est-ce toujours le même boxion ? sinon tout ce qu'il devait avoir repart en file ----
  const temoinsEnCours = new Map();
  /** frais : on ne se fie pas à la dernière vérification (une absence est en jeu : il a pu être vidé il y a une seconde) */
  function verifierTemoin(b, { frais = false } = {}) {
    if (sd(b).temoin && !frais) return Promise.resolve(true);
    if (!temoinsEnCours.has(b.id)) temoinsEnCours.set(b.id, lireTemoin(b).finally(() => temoinsEnCours.delete(b.id)));
    return temoinsEnCours.get(b.id);
  }
  const ecrireTemoin = (b, id, n) => parler(b, 'POST', '/px/boxion/save', { ns: TEMOIN.ns, key: TEMOIN.key, name: 'le témoin de ploxi0n', data: { id, n, le: new Date(maintenant()).toISOString() } }, (x) => x.ok === true);
  async function lireTemoin(b) {
    const s = sd(b), connu = await boxion.get('redon', 'temoin:' + b.id), t = await lireDe(b, TEMOIN.ns, TEMOIN.key), d = (t && t.data) || {};
    let id = typeof d.id === 'string' ? d.id : null, n = +d.n || 0;
    if (!id) { id = hasard(); n = 1; await ecrireTemoin(b, id, n); }
    if (connu && (connu.id !== id || n < connu.n)) {   // un autre boxion, vidé, ou une vieille sauvegarde : tout ce qu'il devait avoir repart
      for (const { key: c } of await boxion.list(NB(b))) { const x = await baseDe(b, c); if (x && !(await attend(b, c)) && await localDe(x.ns, x.key)) await enFile(b, x.ns, x.key); await poserBase(b, c, null); }
    }
    if (!connu || connu.id !== id || connu.n !== n) await boxion.put('redon', 'temoin:' + b.id, { id, n, le: maintenant() });
    s.id = id; s.n = n; s.temoin = true; return true;
  }
  /** le compteur monte : tout ce qui a été copié AVANT ce battement pourra être cru effacé, si un jour il manque */
  async function battre(b) { const s = sd(b); await ecrireTemoin(b, s.id, s.n + 1); s.n++; await boxion.put('redon', 'temoin:' + b.id, { id: s.id, n: s.n, le: maintenant() }); }

  const chezLui = (b, c, f) => seul(b.id + ' ' + c, f);
  /** lire chez lui, et appliquer la règle ; une absence n'est crue qu'après un témoin tout frais */
  async function relire(b, ns, key, ms) {
    const c = cleDe(ns, key); await verifierTemoin(b);
    const R = await lireDe(b, ns, key, ms), base = R ? null : await baseDe(b, c); let temoinSur = false;
    if (base) { await verifierTemoin(b, { frais: true }); temoinSur = (base.n || 0) < sd(b).n; }   // son compteur a monté depuis notre copie : il l'a bien eue, puis perdue exprès
    return integrer(b, ns, key, R, { temoinSur });
  }

  // ---- LA RÈGLE : ce que ce boxion a (R, ou null) contre ce qu'on a ici → ce qu'il faut garder ----
  const integrer = (b, ns, key, R, o) => seul(cleDe(ns, key), () => regle(b, ns, key, R, o));
  async function regle(b, ns, key, R, { temoinSur = false } = {}) {
    const c = cleDe(ns, key), L = await localDe(ns, key), base = await baseDe(b, c), f = await attend(b, c);
    if (base && base.key !== key && L) return L;   // deux noms d'ici qui ne font qu'un chez lui : celui-ci reste sur le téléphone
    const hL = L ? empreinte(L.data) : null, hR = R ? empreinte(R.data) : null;
    if (R) {
      if (f && f.op === 'del') return null;   // effacé ici : l'envoi s'en occupe
      if (!L && ((await boxion.get('redon-effaces', c)) || {}).h === hR) { await enFile(b, ns, key, 'del', hR); return null; }   // la version qu'on a effacée ici, revenue d'une vieille sauvegarde
      if (!L) { await ecrireIci(ns, key, R); await commun(b, c, ns, key, hR, R.savedAt); await auxAutres(b, ns, key); return localDe(ns, key); }
      if (hL === hR) { await commun(b, c, ns, key, hL, R.savedAt); if (f) await sortir(b, c); return L; }
      const luiAussi = !base || base.h !== hR, nousAussi = !base || base.h !== hL;
      if (!luiAussi) { if (!f) await enFile(b, ns, key); return L; }
      if (base && base.s && Date.parse(R.savedAt || '') < Date.parse(base.s)) { await jeter({ ...R, ns, key }, 'sa date recule', b); await commun(b, c, ns, key, hR, R.savedAt); await enFile(b, ns, key); return L; }   // une vieille sauvegarde revenue, ou l'horloge du serveur a reculé : on garde la nôtre, la sienne se retrouve
      if (nousAussi) {   // chacun de son côté : la plus récente gagne, l'autre va dans la corbeille
        const tL = Date.parse(L.savedAt || '') || 0, tR = Date.parse(R.savedAt || '') || 0;
        if (tL > tR || (tL === tR && hL > hR)) { await jeter({ ...R, ns, key }, 'conflit', b); await commun(b, c, ns, key, hR, R.savedAt); await enFile(b, ns, key); return L; }
        await jeter(L, 'conflit', b);
      } else await jeter(L, 'remplacé', b);
      await ecrireIci(ns, key, R); await commun(b, c, ns, key, hR, R.savedAt); if (f) await sortir(b, c); await auxAutres(b, ns, key);
      return localDe(ns, key);
    }
    if (!L) { if (base) await poserBase(b, c, null); if (f) await sortir(b, c); return null; }
    if (base && base.h === hL && !f) {   // il l'avait, on n'y a pas touché, et c'est toujours lui : effacé depuis un autre appareil
      if (temoinSur) { await jeter(L, 'effacé ailleurs', b); await boxion.del(NS_BOX(ns), key); await boxion.put('redon-effaces', c, { ns, key, h: hL, le: maintenant() }); await poserBase(b, c, null); await auxAutres(b, ns, key, 'del', hL); return null; }
      await enFile(b, ns, key); return L;
    }
    if (b.tout || base || f) { if (!f && !(await attend(b, c))) await enFile(b, ns, key); return L; }
    return undefined;   // un serveur partagé qui ne connaît pas ce document : il n'a pas d'avis
  }

  // ---- envoyer UN document à UN boxion : on relit d'abord (si un autre appareil a écrit entre-temps, la règle tranche) ----
  async function pousserUn(b, c) {
    let f = await attend(b, c); if (!f) return false;
    await verifierTemoin(b);
    const { ns, key } = f, base = await baseDe(b, c);
    if (base && base.key !== key && await localDe(base.ns, base.key)) { await sortir(b, c); return false; }
    const R = await lireDe(b, ns, key);
    if (f.op === 'del' && !(await localDe(ns, key))) {
      const hR = R ? empreinte(R.data) : null;
      if (R && f.h && hR !== f.h && !(base && base.h === hR)) { await sortir(b, c); await integrer(b, ns, key, R); return false; }   // une version qu'on n'a jamais vue : la modification gagne sur l'effacement
      if (R && !f.h) await jeter({ ...R, ns, key }, 'effacé sans l\'avoir lu', b);
      if (R) await parler(b, 'POST', '/px/boxion/del', { ns, key }, (x) => x.ok === true);
      await poserBase(b, c, null); await sortir(b, c); return true;
    }
    await integrer(b, ns, key, R);
    f = await attend(b, c); if (!f) return true;   // il l'avait déjà, ou il avait mieux
    const L = await localDe(ns, key); if (!L) { await sortir(b, c); return false; }
    const h = empreinte(L.data), poids = JSON.stringify(L.data === undefined ? null : L.data).length;
    let rep;
    try { rep = await parler(b, 'POST', '/px/boxion/save', { ns, key, name: L.name || key, data: L.data === undefined ? null : L.data }, (x) => x.ok === true, delai + Math.round(poids / 50)); }
    catch (e) { if (e && (e.status === 413 || e.status === 422)) { await sortir(b, c); await boxion.put('redon', 'refus:' + b.id + ':' + c, { le: maintenant(), status: e.status, ns, key }); return false; } throw e; }
    await commun(b, c, ns, key, h, rep.savedAt);
    await seul(c, async () => { const N = await localDe(ns, key); if (N && empreinte(N.data) === h) await sortir(b, c); });   // réécrit ou effacé ici pendant l'envoi : il reste en file
    return true;
  }
  /** vide les files, boxion par boxion (en parallèle), document par document ; rend le nombre de copies faites */
  let enCours = null, encore = null;
  function pousser() {
    // un envoi tourne déjà : ce qui est arrivé en file derrière lui repart tout de suite après, pas au prochain tour
    if (enCours) return encore || (encore = enCours.then(() => { encore = null; return pousser(); }));
    enCours = Promise.all(boxions().filter(joignable).map(async (b) => {
      let n = 0;
      try { await verifierTemoin(b); for (const { key: c } of await boxion.list(NF(b))) { if (!joignable(b)) break; if (await chezLui(b, c, () => pousserUn(b, c))) n++; } } catch (e) { /* en panne : la file attend */ }
      return n;
    })).then(l => l.reduce((x, y) => x + y, 0)).finally(() => { enCours = null; });
    return enCours;
  }

  // ---- ce que jOSBoxion appelle ----
  async function charger(ns, key) {
    const c = cleDe(ns, key); let muet = false;
    for (const b of boxions()) {
      if (!joignable(b) || await attend(b, c)) continue;   // mort, ou il n'a pas encore notre dernière version : ce qu'il dirait est vieux
      const L = await localDe(ns, key), ms = L ? Math.min(delai, 4000) + Math.round(JSON.stringify(L.data === undefined ? null : L.data).length / 50) : delai * 2;
      try { const x = await chezLui(b, c, () => relire(b, ns, key, ms)); if (x === undefined) { muet = true; continue; } if (x) return x; }   /* « rien » chez lui, rien ici : il est peut-être neuf, on demande aux autres */ catch (e) { /* au suivant, puis la copie d'ici */ }
    }
    return muet && !boxions().some(b => b.tout) ? null : localDe(ns, key);   // seul le labo répond, et il ne connaît pas : pas les données d'un autre compte
  }
  /** envoyer à tous ceux qui sont là : on rend la main à la première copie faite, les autres continuent derrière */
  async function partout(c) {
    let copies = 0; const cibles = boxions().filter(joignable);
    if (cibles.length) await Promise.any(cibles.map((b) => chezLui(b, c, () => pousserUn(b, c)).then((ok) => { if (!ok) throw erreurDe('pas copié'); copies++; }))).catch(() => {});
    return copies;
  }
  /** attendre: false → rendre la main dès que c'est écrit ici (un autre appareil attend la réponse) ; les copies partent derrière */
  async function enregistrer(ns, key, data, name, { attendre = true } = {}) {
    const c = cleDe(ns, key);
    const doc = await seul(c, async () => {
      const avant = await localDe(ns, key), t = Math.max(maintenant(), (Date.parse((avant && avant.savedAt) || '') || 0) + 1);   // jamais une date qui recule
      const d = { ns, key, name: String(name || key).slice(0, 160), data: data === undefined ? null : data, savedAt: new Date(Math.min(t, maintenant() + 864e5)).toISOString() };
      await ecrireIci(ns, key, d);
      for (const b of boxions()) if (b.tout || (b.connecte ? b.connecte() : b.pret())) await enFile(b, ns, key);
      return d;
    });
    if (!attendre) { partout(c).catch(() => {}); return { ok: true, item: doc, savedAt: doc.savedAt, copies: 0 }; }
    const copies = await partout(c);
    const reste = (await Promise.all(boxions().map(b => attend(b, c)))).filter(Boolean).length;
    return { ok: true, item: doc, savedAt: doc.savedAt, copies, ...(reste ? { enAttente: true } : {}) };
  }
  async function effacer(ns, key, { attendre = true } = {}) {
    const c = cleDe(ns, key);
    await seul(c, async () => { const L = await localDe(ns, key), h = L ? empreinte(L.data) : null; await boxion.del(NS_BOX(ns), key); if (h) { await boxion.put('redon-effaces', c, { ns, key, h, le: maintenant() }); await garderAuPlus('redon-effaces', '', 2000); } for (const b of boxions()) { if (b.tout || await baseDe(b, c) || (b.connecte ? b.connecte() : b.pret())) await enFile(b, ns, key, 'del', h); } });
    const p = partout(c); if (attendre) await p; else p.catch(() => {});
    return { ok: true };
  }
  /** la liste : l'union de tous les boxions qui répondent et du téléphone (le plus récent de chaque), sans ce qu'on vient d'effacer */
  async function lister(ns) {
    const tous = boxions(), vus = new Map(), ajouter = (it) => { const c = cleDe(it.ns, it.key), x = vus.get(c); if (!x || String(it.savedAt || '') > String(x.savedAt || '') || it.ici) vus.set(c, { ...(x || {}), ...it }); };
    let entendu = false, premier; const pause = (ms) => new Promise(ok => setTimeout(ok, ms)), unRepond = new Promise(ok => { premier = ok; });
    const demandes = Promise.all(tous.filter(joignable).map(async (b) => { try { const d = await parler(b, 'GET', '/px/boxion/list' + (ns ? '?ns=' + enc(ns) : ''), null, (x) => Array.isArray(x.items), delai * 3); entendu = true; premier(); for (const it of d.items) if (!(it.ns === TEMOIN.ns && it.key === TEMOIN.key)) ajouter(it); } catch (e) { /* les autres, et le téléphone */ } }));
    await Promise.race([demandes, unRepond.then(() => pause(1500)), pause(delai)]);   // un mort ne fait pas attendre la liste des vivants
    const espaces = ns ? [String(ns)] : (await boxion.list('box-index')).map(x => x.key), perso = !entendu || tous.some(b => b.tout);
    for (const n of espaces) for (const { key } of await boxion.list(NS_BOX(n))) {
      const c = cleDe(n, key); if (!perso && !(await Promise.all(tous.map(b => baseDe(b, c).then(x => x || attend(b, c))))).some(Boolean)) continue;
      const d = await localDe(n, key); if (d) ajouter({ ns: n, key, name: d.name, size: JSON.stringify(d.data === undefined ? null : d.data).length, savedAt: d.savedAt, ici: true });
    }
    for (const b of tous) for (const { key: c } of await boxion.list(NF(b))) { const f = await attend(b, c); if (f && f.op === 'del') vus.delete(c); }
    return [...vus.values()].map(({ ici, ...x }) => x).sort((a, b) => (String(a.savedAt || '') < String(b.savedAt || '') ? 1 : -1));
  }

  /** remettre UN boxion d'accord avec ce téléphone : au lancement, à son retour, de temps en temps. Compare les listes, ne lit que ce qui diffère. */
  async function reconcilier(b, { max = 500 } = {}) {
    if (!joignable(b)) return null;
    await verifierTemoin(b);
    const d = await parler(b, 'GET', '/px/boxion/list', null, (x) => Array.isArray(x.items), delai * 4), chez = new Map(d.items.map(i => [cleDe(i.ns, i.key), i])), res = { lus: 0, envoyes: 0 };
    for (const { key: n } of await boxion.list('box-index')) for (const { key } of await boxion.list(NS_BOX(n))) {
      if (res.lus >= max || !joignable(b)) break;
      const c = cleDe(n, key), base = await baseDe(b, c), it = chez.get(c);
      if (await attend(b, c)) continue;
      if (!it && !base && !b.tout) continue;
      if (it && base && base.s === it.savedAt) continue;   // rien de neuf chez lui, et rien en file ici
      res.lus++;
      await chezLui(b, c, () => relire(b, n, key));   // absent de la liste ne suffit pas : on le demande
    }
    res.envoyes = await pousser(); if (joignable(b)) await battre(b); return res;
  }
  async function reconcilierTout() { const r = {}; await Promise.all(boxions().map(async (b) => { try { r[b.id] = await reconcilier(b); } catch (e) { r[b.id] = null; } })); return r; }

  return {
    charger, enregistrer, effacer, lister, pousser, reconcilier, reconcilierTout,
    /** ce que ce téléphone garde déjà appartient à ce compte (la mise à jour depuis l'app à un seul boxion, une fois) */
    async adopter(b) { for (const { key: n } of await boxion.list('box-index')) for (const { key } of await boxion.list(NS_BOX(n))) { const c = cleDe(n, key); if (!(await baseDe(b, c))) await poserBase(b, c, { ns: n, key, h: '?' }); } },
    /** ce qui attendait déjà un boxion (la file d'avant la 2.0.3) */
    remettreEnFile: (b, ns, key) => enFile(b, ns, key),
    async oublier(id) { for (const ns of ['redon-base:' + id, 'redon-file:' + id]) for (const { key } of await boxion.list(ns)) await boxion.del(ns, key); await boxion.del('redon', 'temoin:' + id); sante.delete(id); },
    /** ce qu'on peut reprendre, le plus récent d'abord ; remplaces : aussi les versions remplacées (d'un document : { ns, key }) */
    async corbeille({ remplaces = false, ns = null, key = null } = {}) {
      const out = [], p = ns && key ? cleDe(ns, key) + '@' : '';
      for (const [n, o] of [['redon-corbeille', {}], ...(remplaces || p ? [['redon-avant', p ? { prefix: p } : {}]] : [])]) for (const { key: k } of await boxion.list(n, o)) { const x = await boxion.get(n, k); if (x && (!p || cleDe(x.doc.ns, x.doc.key) + '@' === p)) out.push({ id: n + '/' + k, ...x }); }
      return out.sort((a, b) => b.le - a.le || (a.id < b.id ? 1 : -1));
    },
    /** la remettre : la version d'aujourd'hui part à son tour dans la corbeille */
    async reprendre(id) {
      const i = String(id).indexOf('/'), n = id.slice(0, i), k = id.slice(i + 1); if (!/^redon-(corbeille|avant)$/.test(n)) return false;
      const x = await boxion.get(n, k); if (!x) return false; const L = await localDe(x.doc.ns, x.doc.key);
      if (L && empreinte(L.data) !== empreinte(x.doc.data)) await jeter(L, 'remplacé', null);
      await enregistrer(x.doc.ns, x.doc.key, x.doc.data, x.doc.name); await boxion.del(n, k); return true;
    },
    async etat() { const out = []; for (const b of boxions()) { const s = sd(b); let pret = false; try { pret = !!b.pret(); } catch (e) { /* */ } out.push({ id: b.id, nom: b.nom || b.id, tout: !!b.tout, pret, vivant: pret && s.pannes === 0 && s.vu > 0, vu: s.vu, refus: s.refus, erreur: s.erreur, enAttente: (await boxion.list(NF(b))).length, copies: (await boxion.list(NB(b))).length }); } return out; },
    /** réessayer tout de suite (le bouton, le retour du réseau) */
    reveiller() { for (const s of sante.values()) { s.jusqua = 0; s.temoin = false; } },
  };
}
