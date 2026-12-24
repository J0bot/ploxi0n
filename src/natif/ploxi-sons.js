// @bion ploxi-sons — la musique sur le téléphone : un son descend droit dans les fichiers de l'app, vérifié, et se joue sans réseau | api: creerPloxiSons, cheminSon, estSon
// ♫ (2.0.12, RS-7 : « 4 ratés, le téléphone refuse de le garder » ; la cause trouvée par RS-B : le cache d'iOS n'accepte que http et https, l'app est en capacitor://).
// (2.3.1, RS-7 24.12 : « règle le problème de musique, ça fait trop longtemps que ça marche pas […] le dl d'un son passe pas ») Quatre blocages, l'un derrière l'autre :
//   1. le lecteur du labo range ses sons dans l'API Cache, et iOS la refuse en capacitor:// ; 2. l'app lisait le son comme du TEXTE : il arrivait vide ; 3. un son gardé ne se jouait plus
//   dès que le labo était coupé ; 4. le pont ci-dessous attendait une moitié écrite par RS-B, jamais mise en ligne. Réparé ici, sans rien attendre du labo :
//   descendre(url)  le téléchargeur natif écrit le fichier, la page ne voit pas passer un octet ; il est vérifié (un son, entier) avant de compter
//   installerCache  « caches.open('xb-musique-hl-v1') » du lecteur du labo mène ici : demander un son le fait descendre ; son bouton ⇣ marche tel quel
// La page de la musique (labo, public/js/musique.js) peut aussi lui passer ses sons elle-même : window.ploxiSons = { garder(url, blob) → promesse, adresse(url) → texte | null }.
//   où       Library/NoCloud/sons : iOS ne les efface pas de lui-même, et ils ne partent pas dans la sauvegarde iCloud (Apple refuse les apps qui l'alourdissent)
//   comment  par morceaux de 768 Ko, dans un fichier « .part », renommé seulement quand il est entier : une coupure ne laisse jamais une moitié de chanson
//   la liste en mémoire, relue au démarrage et comparée au dossier : un fichier disparu rend null ; adresse() répond tout de suite
const DOSSIER = 'sons', MORCEAU = 768 * 1024;   // un multiple de 3 : les morceaux en base64 se collent sans trou
const EXT = { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'video/mp4': 'm4a', 'audio/aac': 'aac', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/flac': 'flac', 'audio/ogg': 'ogg', 'audio/webm': 'webm' };
const nomDe = (url) => { let a = 2166136261 >>> 0, b = 5381; for (let i = 0; i < url.length; i++) { const c = url.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; } return a.toString(36) + b.toString(36); };
/** l'adresse d'un son, sans l'origine de l'app : capacitor://localhost/px/boxion/file/12 et /px/boxion/file/12 sont le même */
export const cheminSon = (u) => String((u && u.url) || u || '').replace(/^(?:(?:capacitor|ionic):\/\/localhost|https?:\/\/localhost(?::\d+)?)(?=\/)/i, '');
export const estSon = (c) => /^\/(px\/boxion\/file\/[^/?#]+$|fs\/read\?path=)/.test(c);
/** le cache du bouton ⇣ de Musique (labo, public/js/musique.js) */
export const CACHE_LABO = 'xb-musique-hl-v1';
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
/** ce qu'iOS et Android disent en anglais quand ça rate, en une phrase pour RS-7 (la page l'affiche telle quelle) */
const dire = (e) => { const m = String((e && e.message) || e || ''); return new Error(/space|ENOSPC|full|disk/i.test(m) ? 'plus de place sur le téléphone' : /offline|connect|network|timed? ?out|host|internet/i.test(m) ? 'pas de réseau' : /^Error downloading file/i.test(m) ? 'le labo n\'a pas donné ce son' : m || 'le téléphone n\'a pas gardé ce son'); };   // jamais l'adresse : elle est signée

/** source(chemin) → Promise<{ url, headers }> : où le prendre (lève une phrase claire si on ne peut pas) ; voir({ url, headers }) → Promise<{ status, type, octets }> (HEAD)
 *  fs() → Promise<{ Filesystem, Directory }> ; convertir(uri) → l'adresse que <audio> sait lire (Capacitor.convertFileSrc) ; boxion garde la liste */
export function creerPloxiSons({ fs, convertir, boxion, source = null, voir = async () => null }) {
  const gardes = new Map();   // url → { nom, octets, type, le }
  let racine = '', file = Promise.resolve(), sur = false; const ecrireListe = () => (sur ? boxion.put('hors-ligne', 'sons', Object.fromEntries(gardes)).catch(() => {}) : null);
  const F = async () => { const { Filesystem, Directory } = await fs(); return { S: Filesystem, directory: Directory.LibraryNoCloud, passage: Directory.Cache }; };
  // (2.1.0, RS-B 23.12) la liste illisible n'est pas une liste vide : avant, une lecture ratée au démarrage effaçait toute la musique. Sans liste sûre, rien n'est effacé ni réécrit
  // ce jour-là ; et sans liste du tout, seuls les « .part » s'en vont.
  const relire = async () => {
    const { S, directory } = await F(); await S.mkdir({ path: DOSSIER, directory, recursive: true }).catch(() => {}); racine = String((await S.getUri({ path: DOSSIER, directory })).uri || '').replace(/\/+$/, '');
    const brut = await boxion.get('hors-ligne', 'sons'), l = brut && typeof brut === 'object' ? brut : {}, la = new Map(((await S.readdir({ path: DOSSIER, directory })).files || []).map((f) => [typeof f === 'string' ? f : f.name, f && f.size]));
    let change = false; for (const [url, x] of Object.entries(l)) { const t = x && la.has(x.nom) ? la.get(x.nom) : null; if (t !== null && (t === undefined || t === x.octets)) gardes.set(cheminSon(url), x); else change = true; }
    const connus = new Set([...gardes.values()].map((x) => x.nom)); for (const n of la.keys()) if (n.endsWith('.part') || (brut && !connus.has(n))) await S.deleteFile({ path: DOSSIER + '/' + n, directory }).catch(() => {});   // les « .part » d'une coupure, et ce que la liste a oublié
    sur = true; if (change) await ecrireListe();
  };
  const pret = relire().catch(() => {});
  async function poser(url, blob) {
    await pret; if (!sur) await relire().catch(() => { throw new Error('le téléphone n\'arrive pas à relire sa musique : réessaie'); }); if (gardes.has(url)) return; if (!blob || !(blob.size > 0)) throw new Error('le son est vide'); const { S, directory } = await F(), type = String(blob.type || '').split(';')[0].toLowerCase(), nom = nomDe(url) + '.' + (EXT[type] || 'mp3'), part = DOSSIER + '/' + nom + '.part';
    try {
      for (let i = 0; i < blob.size; i += MORCEAU) { const data = b64(new Uint8Array(await blob.slice(i, i + MORCEAU).arrayBuffer())); if (i === 0) await S.writeFile({ path: part, data, directory, recursive: true }); else await S.appendFile({ path: part, data, directory }); }
      const t = await S.stat({ path: part, directory }); if (t && t.size != null && +t.size !== blob.size) throw new Error('le son n\'est pas arrivé en entier'); await S.deleteFile({ path: DOSSIER + '/' + nom, directory }).catch(() => {}); await S.rename({ from: part, to: DOSSIER + '/' + nom, directory, toDirectory: directory });
    } catch (e) { await S.deleteFile({ path: part, directory }).catch(() => {}); throw dire(e); }
    gardes.set(url, { nom, octets: blob.size, type, le: Date.now() }); await ecrireListe();
  }
  /** le son, du labo au téléphone, sans passer par la page. Le téléchargeur natif ne connaît pas Library/NoCloud (il range dans Documents sans rien dire) : il écrit dans le cache, on déplace */
  async function descendreUn(url) {
    await pret; const k = cheminSon(url); if (gardes.has(k)) return true; if (!sur) await relire().catch(() => { throw new Error('le téléphone n\'arrive pas à relire sa musique : réessaie'); }); if (gardes.has(k)) return true;
    if (!source) throw new Error('pas de labo ici'); const a = await source(k); if (!a || !a.url) throw new Error('le labo n\'a pas donné ce son');
    const t = await voir(a).catch(() => null), type = String((t && t.type) || '').split(';')[0].trim().toLowerCase();
    if (t && (t.status === 401 || t.status === 403)) throw new Error('le labo ne te reconnaît pas : reconnecte-toi (⚙ › Compte)'); if (t && (t.status === 404 || t.status === 410)) throw new Error('ce son n\'est plus dans ta bibliothèque');
    if (/^text\/html/.test(type)) throw new Error('le labo a répondu une page, pas un son : reconnecte-toi (⚙ › Compte)'); if (type && !/^(audio\/|video\/mp4|application\/(octet-stream|ogg))/.test(type)) throw new Error('ce n\'est pas un son (' + type + ')');
    const { S, directory, passage } = await F(), nom = nomDe(k) + '.' + (EXT[type] || 'mp3'), part = 'son-' + nom + '.part';
    try {
      await S.downloadFile({ url: a.url, headers: a.headers || {}, path: part, directory: passage }); const f = await S.stat({ path: part, directory: passage }), n = f && f.size != null ? +f.size : 0;
      if (!(n > 0)) throw new Error('le son est vide'); if (t && t.octets > 0 && n !== t.octets) throw new Error('le son n\'est pas arrivé en entier'); if (!type && n < 20000) throw new Error('le labo n\'a pas donné ce son');
      await S.deleteFile({ path: DOSSIER + '/' + nom, directory }).catch(() => {}); await S.rename({ from: part, to: DOSSIER + '/' + nom, directory: passage, toDirectory: directory });
      gardes.set(k, { nom, octets: n, type, le: Date.now() }); await ecrireListe(); return true;
    } catch (e) { await S.deleteFile({ path: part, directory: passage }).catch(() => {}); throw dire(e); }
  }
  const enRoute = new Map();   // le même son demandé deux fois ne descend qu'une fois ; un à la fois
  function descendre(url) { const k = cheminSon(url); if (gardes.has(k)) return Promise.resolve(true); if (!enRoute.has(k)) { const p = file.then(() => descendreUn(k)); file = p.catch(() => {}); enRoute.set(k, p); p.catch(() => {}).then(() => enRoute.delete(k)); } return enRoute.get(k); }
  /** l'API Cache, pour le seul cache du bouton ⇣ : le demander, c'est le faire descendre ; raté, la raison arrive telle quelle à l'écran */
  function cache(W) {
    return { match: async (u) => (estSon(cheminSon(u)) && await descendre(u) ? new W.Response(null, { status: 200 }) : undefined), put: async (u, r) => garderTout(cheminSon(u), await r.blob()), delete: (u) => oublier(cheminSon(u)), keys: async () => { await pret; return [...gardes.keys()].map((k) => ({ url: W.location.origin + k })); } };
  }
  function installerCache(W) {
    const vrai = W.caches, appeler = (f, d) => (...a) => (vrai && vrai[f] ? vrai[f](...a) : Promise.resolve(d)); if (vrai && vrai.__ploxi) return;
    const faux = { open: (n) => (n === CACHE_LABO ? Promise.resolve(cache(W)) : appeler('open')(n)), has: (n) => (n === CACHE_LABO ? Promise.resolve(true) : appeler('has', false)(n)), delete: (n) => (n === CACHE_LABO ? vider().then(() => true) : appeler('delete', false)(n)), keys: appeler('keys', []), match: appeler('match'), __ploxi: true };
    try { Object.defineProperty(W, 'caches', { configurable: true, value: faux }); } catch (e) { /* le cache du navigateur reste */ }
  }
  const garderTout = (url, blob) => { const p = file.then(() => poser(cheminSon(url), blob)); file = p.catch(() => {}); return p; };
  async function oublier(url) { await pret; const k = cheminSon(url), x = gardes.get(k); if (!x) return false; const { S, directory } = await F(); gardes.delete(k); await S.deleteFile({ path: DOSSIER + '/' + x.nom, directory }).catch(() => {}); await ecrireListe(); return true; }
  async function vider() { await pret; const n = gardes.size; for (const url of [...gardes.keys()]) await oublier(url); return n; }
  const uri = (url) => { const x = gardes.get(cheminSon(url)); return x && racine ? racine + '/' + x.nom : null; };
  return {
    pret, descendre, installerCache, uri,
    /** un son à la fois : deux gros fichiers en base64 en même temps feraient déborder la mémoire de la page */
    garder: garderTout,
    adresse(url) { const u = uri(url); return u ? convertir(u) : null; },
    etat: () => ({ n: gardes.size, octets: [...gardes.values()].reduce((s, x) => s + x.octets, 0) }),
    oublier, vider,
  };
}
