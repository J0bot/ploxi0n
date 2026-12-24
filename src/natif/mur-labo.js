// @bion mur-labo — un seul mur entre l'app et les serveurs du labo : fermé de base, rien de toi n'y part | api: creerMur, juger, estLabo
// ⬡ (2.0.4, RS-7 22.12 : « toutes les données qu'on input dans ploxion qui sont personnelles restent sur l'app et sont pas envoyées à un labo »).
// Le mur est posé AVANT tout le reste (main.js, la première ligne du démarrage), aux seules portes de sortie qui existent : le HTTP du pont natif
// (CapacitorHttp), fetch, XMLHttpRequest, sendBeacon, WebSocket, EventSource. Le code natif (Swift, Java) ne parle jamais au labo lui-même.
//
// FERMÉ (de base, et pour toutes les installations d'avant) :
//   - aucune écriture, aucun jeton, aucune lecture de tes données, aucune adresse qui parle de toi (une recherche, une tuile de carte : elle dit
//     où tu regardes) ;
//   - passe encore, SANS jeton : le code et le catalogue des ploxions, leurs images, leurs polices (les mêmes pour tout le monde).
// OUVERT (⚙ › Réseau, ou en te connectant au labo : c'est toi qui le demandes) : comme avant.
// SANS INVITATION (2.3.0, src/natif/acces-labo.js) : toujours fermé, et la partie publique vient de xerboxion.org (labos.js, PUBLICS), jamais de labo.j0bot.ch ; seul passe chez lui le retour
// d'une connexion que la personne a demandée. Le social (api.) suit sa propre règle : c'est un autre serveur, avec ses propres comptes.
// Toujours permis, parce que c'est un geste à toi vers quelqu'un : bother me (chiffré de bout en bout), le social si tu y as un compte, et
// révoquer ton jeton. Tes boxions à toi (⚙ › Boxions) ne sont pas le labo, même s'ils ont une adresse là-bas.
const HOTES = /(^|\.)(j0bot\.ch|xerboxion\.org)$/i;
export const estLabo = (hote) => HOTES.test(String(hote || ''));

// ce qui est le même pour tout le monde : le registre, le code, les images ; jamais /px/boxion (tes données), jamais /px/tuile (où tu es)
const DONNEES_PUBLIQUES = /^\/px\/(registry|xerkions|icones|formes|versions|changelog|quetes)\.json$|^\/cubions\.json$|^\/px\/marketplace\/populaires\.json$|^\/downloads\/[a-z0-9._-]+\.json$/i;
const CODE = /^\/px\/(bion-app\/[A-Za-z0-9_-]+\.js|(?!boxion\b|tuile\b|miroir\b)[a-z0-9][a-z0-9-]{0,63}(\/app\.(js|css))?)$/;
const FICHIER = /^\/(px\/(?!boxion\/|tuile\/|miroir\/)[a-z0-9-]+\/|js\/|css\/|fonts\/|img\/|images\/|icons\/|sons\/|vendor\/|build\/|data\/|bions\/|wasm\/|objets\/)[A-Za-z0-9_./-]+\.(js|css|json|wasm|stl|png|jpe?g|webp|gif|svg|ico|ttf|otf|woff2?|mp3|ogg|wav|m4a|glb|gltf|bin|txt)$/;
const SONDE = /^\/(favicon\.ico|healthz)?$/;
const CLES_PERMISES = new Set(['ids', 'maj', 'v', 't', '_']);   // une version, un casse-cache, la liste des ploxions à comparer
// des gestes explicites, vers quelqu'un
const GESTES = [/^\/api\/app\/bother(\/|$)/, /^\/api\/app\/deconnexion$/];

/** le jugement d'une requête : 'passe' (telle quelle) · 'nu' (sans jeton) · 'non' ; pur */
// (2.3.0) la partie publique de xerboxion.org : lire une page du wiki, sans compte
const PAGE_PUBLIQUE = /^\/wiki(\/[A-Za-z0-9%._~-]+){0,3}$/;
const PORTE = /^\/api\/app\/(jeton|deconnexion)$/;
export function juger({ url, methode = 'GET', base = 'http://localhost/' }, { ouvert = false, miens = [], social = false, ferme = false, sansLabo = false } = {}) {
  let u; try { u = new URL(String(url), base); } catch (e) { return 'passe'; }
  if (!estLabo(u.hostname) || !/^(https?|wss?):$/.test(u.protocol)) return 'passe';
  if (miens.some((m) => u.href === m || u.href.startsWith(m.replace(/\/+$/, '') + '/'))) return 'passe';
  if (ferme) return /^(GET|HEAD)$/i.test(String(methode || 'GET')) && !u.search && u.pathname === '/healthz' ? 'nu' : 'non';   // … sauf « qui es-tu ? », sans rien dire de toi : xerboxion.org est un boxion Nexus (RS-7 23.12)
    // ⬡ (2.0.9) le build de l'App Store : pas de labo du tout, même le code public
  if (sansLabo) { if (PORTE.test(u.pathname)) return 'passe'; ouvert = false; }
  if (ouvert) return 'passe';
  const p = u.pathname, m = String(methode || 'GET').toUpperCase();
  if (/^api\./i.test(u.hostname)) return social && /^\/api\/v1\//.test(p) ? 'passe' : /^\/api\/v1\/auth\//.test(p) ? 'passe' : 'non';   // le social : ton compte là-bas, tes messages à tes amis
  if (!sansLabo && GESTES.some((g) => g.test(p))) return 'passe';
  if (m !== 'GET' && m !== 'HEAD') return 'non';
  if (sansLabo && PAGE_PUBLIQUE.test(p) && [...u.searchParams].every(([k, v]) => k === 'fragment' && v === '1')) return 'nu';
  for (const k of u.searchParams.keys()) if (!CLES_PERMISES.has(k)) return 'non';
  return DONNEES_PUBLIQUES.test(p) || CODE.test(p) || FICHIER.test(p) || SONDE.test(p) ? 'nu' : 'non';
}

const sansJeton = (h) => { const o = {}; const it = h && typeof h.forEach === 'function' && !Array.isArray(h) ? (() => { const x = {}; h.forEach((v, k) => { x[k] = v; }); return x; })() : Array.isArray(h) ? Object.fromEntries(h) : h || {}; for (const k in it) if (!/^(authorization|cookie|x-ploxi0n|x-xer-jeton|x-csrf-token)$/i.test(k)) o[k] = it[k]; return o; };

/** pose le mur sur window ; ouvert() se lit à chaque requête ; miens() = les adresses de tes boxions */
/** labos (2.2.1, src/natif/labos.js) : la même porte choisit le labo qui sert, après le jugement du mur ; ses sondes passent dessous, sans jeton */
export function creerMur({ W = globalThis.window, ouvert = false, ferme = false, labos = null, sansLabo = false } = {}) {
  let ouverte = !!ouvert, sans = !!sansLabo, miens = () => []; const journal = []; let retenus = 0;
  const social = () => { try { return !!W.localStorage.getItem('jos_social_token'); } catch (e) { return false; } };
  const avis = (url, methode) => juger({ url, methode, base: (W.location && W.location.href) || 'http://localhost/' }, { ouvert: ouverte, miens: miens(), social: social(), ferme, sansLabo: sans });
  const retenir = (url, methode) => { retenus++; let p = ''; try { const u = new URL(String(url), 'http://localhost/'); p = u.hostname + u.pathname; } catch (e) { /* */ } journal.unshift({ t: Date.now(), methode: String(methode || 'GET').toUpperCase(), quoi: p.slice(0, 120) }); journal.length = Math.min(journal.length, 60); return new TypeError('retenu ici : le labo est ' + (sans ? 'sur invitation' : 'coupé') + ' (' + p.slice(0, 80) + ')'); };

  // l'en-tête « à cette adresse-là » (la copie d'un labo précis) ne sort jamais ; sans lui, labo.j0bot.ch devient le labo qui sert
  const avecJeton = (h) => !!h && Object.keys(h).some((k) => /^(authorization|x-xer-jeton)$/i.test(k)), aMoi = (url) => { const u = String(url); return miens().some((m) => u === m || u.startsWith(m.replace(/\/+$/, '') + '/')); };   // un boxion à toi sous le nom du labo : sa clé ne va qu'à lui
  const direct = (h) => !!h && Object.keys(h).some((k) => k.toLowerCase() === 'x-px-labo'), sansDirect = (h) => { const o = {}; for (const k in h) if (k.toLowerCase() !== 'x-px-labo') o[k] = h[k]; return o; };
  const entetesDe = (h) => (h && typeof h.forEach === 'function' && !Array.isArray(h) ? null : Array.isArray(h) ? null : h);
  // 1. le pont natif : tout CapacitorHttp y passe, d'où qu'il soit appelé
  const C = W.Capacitor; let sonde = null;
  if (C && !C.__murLabo) {
    for (const nom of ['nativePromise', 'nativeCallback']) {
      const brut = C[nom]; if (typeof brut !== 'function') continue;
      if (nom === 'nativePromise' && C.isNativePlatform && C.isNativePlatform()) sonde = (url, ms) => brut.call(C, 'CapacitorHttp', 'request', { url, method: 'GET', headers: { Accept: 'application/json' }, connectTimeout: ms, readTimeout: ms, disableRedirects: true, responseType: 'text' });
      C[nom] = function (plugin, methode, options, ...r) {
        if (plugin === 'CapacitorHttp' && options && options.url) {
          const m = options.method || (methode === 'request' ? 'GET' : methode), a = avis(options.url, m);
          if (a === 'non') { const e = retenir(options.url, m); if (nom === 'nativePromise') return Promise.reject(e); throw e; }
          if (a === 'nu') options = { ...options, headers: sansJeton(options.headers) };
          if (labos) {
            if (direct(options.headers)) options = { ...options, headers: sansDirect(options.headers) };
            else if (aMoi(options.url)) { /* tel quel */ }
            else if (nom === 'nativePromise') return labos.porter(options.url, m, (url) => brut.call(this, plugin, methode, { ...options, url }, ...r), { jeton: avecJeton(options.headers) });
            else options = { ...options, url: labos.vers(options.url) };
          }
        }
        return brut.call(this, plugin, methode, options, ...r);
      };
    }
    try { Object.defineProperty(C, '__murLabo', { value: true }); } catch (e) { /* */ }
  }
  // 2. le web : fetch, XMLHttpRequest, sendBeacon, WebSocket, EventSource
  const f = W.fetch && W.fetch.bind(W);
  if (f) W.fetch = (e, init) => {
    const url = typeof e === 'string' ? e : (e && e.url) || String(e), m = (init && init.method) || (e && typeof e === 'object' && e.method) || 'GET', a = avis(url, m);
    if (a === 'non') return Promise.reject(retenir(url, m));
    if (a === 'nu') { const o = { ...(init || {}), method: m, headers: sansJeton((init && init.headers) || (e && typeof e === 'object' && e.headers)), credentials: 'omit' }; return labos ? labos.porter(url, m, (u) => f(u, o)) : f(url, o); }
    if (labos && !(e && typeof e === 'object' && e.url)) {
      const h = entetesDe(init && init.headers); if (direct(h)) return f(e, { ...init, headers: sansDirect(h) });
      if (!aMoi(url)) return labos.porter(url, m, (u) => f(u, init), { jeton: avecJeton(h) });
    }
    return f(e, init);
  };
  const X = W.XMLHttpRequest && W.XMLHttpRequest.prototype;
  if (X && X.open) { const o = X.open; X.open = function (m, url, ...r) { if (avis(url, m) === 'non') throw retenir(url, m); return o.call(this, m, labos && !aMoi(url) ? labos.vers(url) : url, ...r); }; }
  const N = W.navigator; if (N && typeof N.sendBeacon === 'function') { const b = N.sendBeacon.bind(N); try { N.sendBeacon = (url, d) => { if (avis(url, 'POST') !== 'passe') { retenir(url, 'POST'); return false; } return b(url, d); }; } catch (e) { /* */ } }
  for (const nom of ['WebSocket', 'EventSource']) { const K = W[nom]; if (typeof K !== 'function') continue; try { W[nom] = new Proxy(K, { construct(T, args) { if (avis(args[0], 'POST') !== 'passe') throw retenir(args[0], nom); return new T(...args); } }); } catch (e) { /* */ } }

  if (labos) labos.brancher(sonde || (async (url, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await f(url, { headers: { Accept: 'application/json' }, credentials: 'omit', redirect: 'error', signal: c.signal }); return { status: r.status, data: await r.text() }; } finally { clearTimeout(t); } }));
  return {
    ouvert: () => ouverte, regler(v) { ouverte = !!v && !ferme; return ouverte; },
    /** (2.3.0) ce téléphone a-t-il le labo ? */
    inviter(v) { sans = !v && !ferme; return !sans; },
    /** les adresses de tes boxions : jamais le labo, même chez lui */
    exempter(g) { miens = g; },
    /** une image, une tuile (le navigateur les charge lui-même) : a-t-on le droit de la demander ? */
    permet: (url) => avis(url, 'GET') !== 'non',
    retenus: () => retenus, journal: () => journal.slice(),
  };
}
