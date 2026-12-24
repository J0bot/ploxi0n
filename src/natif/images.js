// LES IMAGES DES PLOXIONS (RS-7 12.10 : « les images ne s'affichent jamais »). Un ploxion du labo écrit ses images en chemins du site
// (/img/…, /storage/…, /px/<id>/…, /coord/img/…) : sur labo.j0bot.ch, c'est le serveur ; dans l'app, c'est capacitor://localhost, où ces
// fichiers n'existent pas — et le shim ne reprend que fetch(), pas les <img>. Ici, à l'endroit où elles apparaissent :
//   <img src|srcset>, <source>, <video poster>, style="background-image:url(/…)" en chemin du site → https://labo.j0bot.ch/… ;
//   une image qui refuse quand même (une route qui exige le compte : 401/403/404 sans cookie) → récupérée AVEC le jeton (CapacitorHttp)
//   et posée en data: URL. Les fichiers de l'app (/assets, /ploxions, /bions, /vendor, /icons, /marketplace) ne bougent pas.
import { estDeLApp } from './fichiers-app.js';
const LOCAL = { test: (u) => estDeLApp(u) || /^\/fonts\//.test(u) };   // (2.3.2) les fichiers vraiment embarqués (une seule règle pour toute l'app) ; les polices gardent leur chemin à elles
// (12.10) les MÉDIAS DU BOXION (/fs/read, /chaoxion/read, /coord/img|piece) : une adresse SIGNÉE (signer(chemins) → { chemin: url }, labo
// AppMediaController) — une vidéo se lit en flux dans le lecteur natif d'iOS, une image sans détour ; gardée 90 min.
const COMPTE = /^\/(px\/boxion\/file\/[^/?#]+$|fs\/read\?path=|chaoxion\/read\?path=)/;   // (0.99.71) les sons du compte
const SIGNABLE = /^\/(fs\/read\?path=|chaoxion\/read\?path=|coord\/img\/\d+$|coord\/piece\/\d+$)/;
export function installerImages({ appDe = null, W = globalThis.window, source = 'https://labo.j0bot.ch', avecJeton = null, signer = null, octets = null, media = null, permet = () => true, labos = null, sonLocal = () => null } = {}) {   // sonLocal (2.3.1) : un son déjà sur le téléphone, joué d'ici, labo coupé ou pas
  // (2.2.1) le labo qui sert en ce moment (src/natif/labos.js) : les images, les cadres et les scripts que la page charge elle-même y vont aussi
  const ou = (u) => (labos ? labos.vers(u) : u), connue = (u) => (labos ? labos.canonique(u) : u), ailleurs = (u) => typeof u === 'string' && ou(u) !== u && !/[?&]signature=/.test(u);   // une adresse signée ne vaut que telle quelle
  const signees = new Map();   // chemin → { url, t }
  async function signee(chemin) {
    const chez = labos ? labos.courant() : ''; const c = signees.get(chemin); if (c && c.chez === chez && Date.now() - c.t < 90 * 60000) return c.url;
    const r = await signer([chemin]); const url = r && r[chemin]; if (url) signees.set(chemin, { url, t: Date.now(), chez }); return url || null;
  }
  const D = W.document;
  // permet (2.0.4) : le mur du labo ; une adresse qui parle de toi (une tuile de carte, un fichier à toi) n'est même pas demandée
  const distant = (u) => typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') && !LOCAL.test(u) && permet(source + u);
  const abs = (u) => ou(source + u);
  const essaye = new WeakSet();
  function img(el) {
    // (12.10, RS-7 : « le wiki s'ouvre pas ») un ploxion qui ENCADRE une page du site (<iframe src="/wiki">, calendar, notes, player…) :
    // dans l'app, « /wiki » = capacitor://localhost/wiki, qui n'existe pas → une page blanche. Même règle que les images : le site.
    if (el.tagName === 'IFRAME') { const v = el.getAttribute('src'); if (distant(v)) el.setAttribute('src', abs(v)); else if (ailleurs(v)) el.setAttribute('src', ou(v)); return; }
    for (const a of ['src', 'poster']) {
      const v = el.getAttribute(a);
      if (ailleurs(v)) { el.setAttribute(a, ou(v)); continue; }
      if (!distant(v)) continue;
      if (signer && SIGNABLE.test(v)) {
        el.setAttribute('data-px-signe', v);
        const poser = (u) => { if (el.getAttribute('data-px-signe') !== v) return; el.setAttribute(a, u); if (el.tagName === 'SOURCE' && el.parentElement && el.parentElement.load) el.parentElement.load(); };
        signee(v).then(u => poser(u || abs(v))).catch(() => poser(abs(v)));
        if (el.tagName !== 'SOURCE') el.removeAttribute(a);   // pas de requête vouée à l'échec en attendant l'adresse signée
        continue;
      }
      el.setAttribute(a, abs(v));
    }
    const ss = el.getAttribute('srcset');
    if (ss && /(^|,)\s*\/[^/]/.test(ss)) el.setAttribute('srcset', ss.split(',').map(p => { const t = p.trim(); return distant(t) ? abs(t) : t; }).join(', '));
    const st = el.getAttribute('style');
    if (st && /url\(\s*['"]?\/[^/]/.test(st)) el.setAttribute('style', st.replace(/url\(\s*(['"]?)(\/[^/'")][^'")]*)\1\s*\)/g, (m, q, p) => LOCAL.test(p) ? m : 'url(' + q + abs(p) + q + ')'));
    if (el.tagName === 'IMG' && avecJeton && !essaye.has(el)) {
      el.addEventListener('error', async () => {
        if (essaye.has(el)) return; essaye.add(el);
        const s = connue(el.getAttribute('src') || ''); if (!s.startsWith(source)) return;
        try { const d = await avecJeton(s); if (d) el.setAttribute('src', d); } catch (e) { /* introuvable pour de vrai */ }
      });
    }
  }
  function balayer(n) {
    if (!n || n.nodeType !== 1) return;
    if (/^(IMG|SOURCE|VIDEO|AUDIO|IFRAME)$/.test(n.tagName) || n.hasAttribute('style')) img(n);
    if (n.querySelectorAll) for (const x of n.querySelectorAll('img,source,video,audio,iframe,[style*="url("]')) img(x);
  }
  balayer(D.body);
  // ♫ (0.99.67, RS-7 coord #2114) LES SONS hors de la page : un ploxion du labo crée son son en new Audio('/sons/…'), ou pose audio.src = '/…'
  // sur un élément qu'il n'ajoute jamais à la page (le balayage ne le voit pas) ; dans l'app, ce chemin du site visait capacitor://localhost :
  // aucun son. Même règle que les images : le site (https://labo.j0bot.ch/…) ; les fichiers de l'app et les adresses complètes ne bougent pas.
  sons();
  polices();
  scripts();
  // Aa (0.99.71, RS-7 « j'ai même pas les polices du vrai xer » ; RS-1, LOT-DU-JOUR) LES POLICES : le bion jOSPolice du labo crée ses
  // polices en new FontFace(nom, 'url(/px/boxion/file/<id>)') ou url(/fonts/…) ; dans l'app, ce chemin visait capacitor://localhost. Même
  // règle : le site. Et le labo n'envoie pas d'en-tête CORS : octets(url) (le HTTP natif) va chercher la police d'abord, sans CORS.
  function polices() {
    const F = W.FontFace; if (typeof F !== 'function' || F.__pxPolice) return;
    const RE = /url\(\s*(['"]?)(\/[^/'")][^'")]*)\1\s*\)/g;
    const P = function FontFace(nom, src, desc) {
      if (typeof src !== 'string') return new F(nom, src, desc);
      let lointaine = null;
      const s = src.replace(RE, (m, q, p) => { if (LOCAL.test(p) && !/^\/fonts\//.test(p)) return m; lointaine = lointaine || abs(p); return 'url(' + q + abs(p) + q + ')'; });
      const f = new F(nom, s, desc);
      if (lointaine && octets) {
        const brut = f.load.bind(f), charger = () => brut().catch((e) => (/url\(\s*['"]?\/fonts\//.test(src) ? new F(nom, src, desc).load() : Promise.reject(e)));   // une police de l'app (/fonts/…) : la nôtre en dernier
        f.load = () => Promise.resolve().then(() => octets(lointaine)).then((b) => (b ? new F(nom, b, desc).load() : charger())).catch(() => charger());
      }
      return f;
    };
    P.prototype = F.prototype; P.__pxPolice = true; P.vrai = F;
    W.FontFace = P;
  }
  // ⟳ (0.99.83, RS-1 coord #3386 « les scripts en chemin du site ») : un <script src="/js/…"> qu'un ploxion du labo ajoute (le lecteur commun
  // /js/musique.js, /js/lecteur.js…) visait capacitor://localhost, où il n'existe pas : la musique ne se synchronisait jamais dans l'app. Le
  // chemin du site part au labo (comme les images) ; les fichiers de l'app (LOCAL : /assets, /ploxions, /bions, /vendor…) ne bougent pas.
  function scripts() {
    const S = W.HTMLScriptElement && W.HTMLScriptElement.prototype, d = S && Object.getOwnPropertyDescriptor(S, 'src');
    if (d && d.set && d.get && !d.set.__pxScript) {
      const poser = function (v) {
        // (2.3.2) le code d'un ploxion : par le routeur de l'app (installé, avec SES bions), puis « load » ; s'il ne veut pas, comme avant
        const m = appDe && typeof v === 'string' && /^\/px\/([a-z0-9][a-z0-9_-]*)\/app\.js(\?|$)/.exec(v);
        if (m) { const el = this, direct = () => d.set.call(el, distant(v) ? abs(v) : ou(v)); appDe(m[1]).then((ok) => (ok ? el.dispatchEvent(new W.Event('load')) : direct())).catch(direct); return; }
        return d.set.call(this, distant(v) ? abs(v) : ou(v));
      }; poser.__pxScript = true;
      Object.defineProperty(S, 'src', { configurable: true, enumerable: d.enumerable, get: d.get, set: poser });
    }
    const E = W.Element && W.Element.prototype, sa = E && E.setAttribute;
    if (sa && !sa.__pxScript) {
      const nouveau = function (nom, v) { if (this && this.tagName === 'SCRIPT' && String(nom).toLowerCase() === 'src') v = distant(v) ? abs(v) : ou(v); return sa.call(this, nom, v); };
      nouveau.__pxScript = true; E.setAttribute = nouveau;
    }
  }
  function sons() {
    const M = W.HTMLMediaElement && W.HTMLMediaElement.prototype, d = M && Object.getOwnPropertyDescriptor(M, 'src');
    if (d && d.set && d.get && !d.set.__pxSon) {
      // (0.99.71, RS-7 « mon lecteur ne fonctionne pas ») un son DU COMPTE (le lecteur commun du labo : /px/boxion/file/<id>, /fs/read?path=…) :
      // l'<audio> de l'app n'a pas la session du labo (302 vers /login : aucun son). media(chemin) → une adresse jouable (signée, ou les
      // octets par le HTTP natif avec le jeton) ; en attendant, play() attend aussi, puis joue.
      const poser = function (v) {
        const ici = typeof v === 'string' && COMPTE.test(v) ? sonLocal(v) : null; if (ici) { this.__pxSrc = v; this.__pxAttente = null; return d.set.call(this, ici); }
        if (media && distant(v) && COMPTE.test(v)) {
          const el = this; el.__pxSrc = v; el.__pxJouer = false;
          try { el.removeAttribute('src'); el.load(); } catch (e) { /* */ }
          el.__pxAttente = Promise.resolve().then(() => media(v)).catch(() => null).then((u) => {
            if (el.__pxSrc !== v) return; el.__pxAttente = null; d.set.call(el, u || abs(v));
            if (el.__pxJouer) { el.__pxJouer = false; const pr = jouer.call(el); if (pr && pr.catch) pr.catch(() => {}); }
          });
          return;
        }
        this.__pxSrc = null; this.__pxAttente = null;
        return d.set.call(this, distant(v) ? abs(v) : v);
      }; poser.__pxSon = true;
      Object.defineProperty(M, 'src', { configurable: true, enumerable: d.enumerable, get: d.get, set: poser });
      const jouer = M.play;
      if (typeof jouer === 'function') M.play = function () { if (this.__pxAttente) { this.__pxJouer = true; return this.__pxAttente; } return jouer.apply(this, arguments); };
    }
    const V = W.Audio;
    if (typeof V === 'function' && !V.__pxSon) {
      const A = function Audio(src) { if (typeof src === 'string' && media && COMPTE.test(src) && (distant(src) || sonLocal(src))) { const a = new V(); a.src = src; return a; } return src === undefined ? new V() : new V(distant(src) ? abs(src) : src); };
      A.prototype = V.prototype; A.__pxSon = true; A.vrai = V;   // instanceof Audio / HTMLAudioElement marchent comme avant
      W.Audio = A;
    }
  }
  // (0.63) les styles écrits par l'app à chaque image (la fractale, les bords, le fantôme, le parallaxe) ne sont plus relus : un
  // style ne compte que s'il porte une url(…) ; un élément vu une fois par lot ; getPropertyValue lit une propriété sans tout sérialiser
  const APP = '.px-hote,.px-fx-icone,.px-fx-cible,.px-fx-voile,.px-fx-dessus,.px-fantome,.px-bord,.px-fond i,.px-pages,.px-plat,.px-scene,.px-fx-calque,.px-fx-curseur';
  new W.MutationObserver((l) => {
    const vus = new Set();
    for (const r of l) {
      if (r.type === 'childList') { for (const n of r.addedNodes) balayer(n); continue; }
      const t = r.target; if (t.nodeType !== 1 || vus.has(t)) continue; vus.add(t);
      if (r.attributeName === 'style') {
        if (t.matches && t.matches(APP)) continue;
        const st = t.style; if (!st || !/url\(/.test(st.getPropertyValue('background-image') + st.getPropertyValue('background'))) continue;
      }
      img(t);
    }
  }).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset', 'poster', 'style'] });
  return { abs, distant };
}
