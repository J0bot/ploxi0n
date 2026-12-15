// ◺◿ LES KOINS REMPLACENT LE DOCK ET LE HUD (0.89, prototype). RS-7 (22.10, son carnet : docs/KOINS.md, docs/look/references/koins-0*.jpg) :
// « la base des koins sur téléphone » : deux koins (des triangles emboîtés) dans les coins du bas de l'écran ; ils GRANDISSENT (petits, moyens,
// grands) jusqu'à devenir, en bas, deux carrés de deux cases : à gauche le trion (au-dessus) et le wormion, à droite le xer et le portion ;
// « les koins remplacent les dock/hud ». Et la barre des glyphes du carnet, ⧗ ○ △ □ ◇, avec le ✕ du xeroction.
// Le lexique, tel que noté sur la page (à confirmer par RS-7, docs/KOINS.md) :
//   xeroction ✕  user, params              → toi : le compte et les réglages
//   tsoin ⧗      record, rejouer, play     → noter un tsoin (le journal à l'appui long)
//   wormion ○    émotionnel, temps, niveau de réel → le temps : ce que tu avais ouvert (⧉)
//   trion △      les koins                 → le koin du ion
//   portion □    rationnel, fractale, types de réel → la carte de tout le xerboxion
//   ploxion ◇    les ploxions              → l'accueil
//   xer ⊠        (« xer ? » sur le carnet) → mes xers
// (0.99.47, RS-7 : « je veux pas trois tailles de koin, je veux une animation du koin qui s'agrandit et qui se transforme en koin ouvert pour
// avoir l'écran avec le portion et le wormion ») UN toucher : le triangle du coin grandit et S'OUVRE en carré, les cases apparaissent dans son
// ouverture (un clip-path : triangle → carré, réglé par --k de 0 à 1), la barre descend. Glisser vers le haut suit le doigt (--k au doigt) ;
// lâcher après 40 % ouvre, avant referme. Toucher ailleurs, ou une case : il se referme (l'animation à l'envers). ‹ et ▁ sont dans la barre.
// (0.99.47) LE XER : la case ⊠ change de xer (organique, chill-tekk, xerboxion, xeroction : les modes ; en mode koin, l'en-tête de l'accueil et
// ses onglets de modes s'effacent) ; appui long : mes xers. LE TRION (le koin du ion) : « ici, maintenant » (proposition, docs/KOINS.md).
// (0.99.57, RS-7 : « plutôt ça l'inspi », le koin ouvert du chill-tekk du labo) : LA BANDE ENTRE LES KOINS = la barre des glyphes, toujours
// là, en trapèze (ses bouts suivent l'hypoténuse des deux koins) : ‹ › ⧗ ○ △ □ ◇ ✕ ⓘ ▁. Dans un ploxion, elle tient lieu de sa barre (‹ retour,
// ▁ minimiser, ◇ encadré : tu es dans un ploxion). Les koins restent dans leurs coins ; le koin ouvert = quatre cases en tunnel (des cadres
// emboîtés), un grand glyphe chacune : △ le trion, l'hypercube du xer, ○ le wormion, □ le portion.
import { glyphe as G } from './glyphes.js';
import { creerPadWormion, creerPadPortion } from './pads.js';   // ○ □ (0.92) le wormion et le portion : des trackpads
export const PADS = { wormion: true, portion: true };   // (0.92) ces cases-là sont des trackpads
export const ETAPES = 2;   // (0.99.47) 0 fermé · 1 ouvert (une seule animation entre les deux, plus de tailles intermédiaires)
export const OUVRIR_A = 0.4;   // glisser : au-delà de 40 % du chemin, lâcher ouvre
export const CASES = { gauche: [['trion', 'koins'], ['wormion', 'temps'], ['portions', 'reglages']], droite: [['hypercube', 'xer'], ['portion', 'carte'], ['tsoin', 'gestes'], ['reseau', 'xion']] };   // ⌁ (0.99.105) le VPN du xion   // ⧗● (0.99.96) enregistrer un tsoin de gestes (RS-7 : « un bion et un koin »)   // (0.99.57) le xer : l'hypercube ; (0.99.67) ⊞ les réglages en koins
export const BARRE = [['retour', 'retour', '‹'], ['suivante', 'suivante', '›'], ['tsoin', 'tsoin', ''], ['wormion', 'temps', ''], ['trion', 'koins', ''], ['portion', 'carte', ''], ['ploxion', 'accueil', ''], ['xeroction', 'toi', ''], ['quoi', 'quoi', 'ⓘ'], ['minimiser', 'minimiser', '▁']];
const NOMS = { xer: 'ton xer (appui long : mes xers)', koins: 'le koin du ion', temps: 'le temps (ce que tu avais ouvert)', xers: 'mes xers', carte: 'tout le xerboxion', tsoin: 'noter un tsoin', gestes: 'enregistrer un tsoin (tes gestes, rejouables)', xion: 'le xion (le VPN de tes appareils)', accueil: 'les ploxions', toi: 'toi (compte, réglages)', retour: 'retour', suivante: 'le ploxion suivant', minimiser: 'minimiser', quoi: 'c\'est quoi ça ? (touche quelque chose)', reglages: 'réglages (les réglages en koins)' };
// un koin de coin : un triangle rectangle (l'angle droit dans le coin de l'écran) et ses triangles emboîtés.
// (0.99.7, RS-7 : « les koins bien collés aux coins de l'écran, ça gobe les coins ») : l'angle droit tombe PILE dans le coin de l'écran ;
// c'est l'arrondi de l'iPhone qui le découpe (le koin gobe le coin) ; les triangles intérieurs rentrent pour rester dans l'arrondi (~55 px)
// (0.99.67, le mode xerboxion du 20.11 réconcilié, RS-7 #2120) avec les réglages des glyphes de l'alien (gl, voir glyphesAlien) : les contours
// imbriqués du bion jOSXerkoin (le koin k1, l'intérieur k2, le centre k3, réduits vers le centre du triangle ; le trait et le trait dedans)
const COIN = [[0, 100], [0, 0], [100, 100]], CENTRE = [100 / 3, 200 / 3];
const VERS = (k) => COIN.map(([x, y]) => (CENTRE[0] + (x - CENTRE[0]) * k).toFixed(2) + ',' + (CENTRE[1] + (y - CENTRE[1]) * k).toFixed(2)).join(' ');
export const TRI = (g, gl = null) => '<svg viewBox="0 0 100 100" aria-hidden="true">' + (g ? '<g transform="translate(100 0) scale(-1 1)">' : '<g>')
  + (gl ? '<polygon points="' + VERS(gl.k1) + '" stroke-width="' + gl.trait + '"/><polygon class="i" points="' + VERS(gl.k2) + '" stroke-width="' + gl.traitI + '"/>' + (gl.k3 > 0.01 ? '<polygon points="' + VERS(gl.k3) + '" class="f"/>' : '')
    : '<polygon points="0,100 0,0 100,100"/><polygon points="26,74 26,42 58,74"/><polygon points="34,66 34,55 45,66" class="f"/>') + '</g></svg>';
/** (0.99.67) les réglages des glyphes faits dans le ploxion alien (localStorage xb:alien:glyphes, comme jOSXerkoin.regler) ; null s'il n'y en a pas */
export function glyphesAlien(W = globalThis.window) {
  let p = null; try { p = JSON.parse(W.localStorage.getItem('xb:alien:glyphes') || 'null'); } catch (e) { p = null; }
  if (!p || typeof p !== 'object') return null;
  const n = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };   // les bornes et les défauts de jOSXerkoin.regler
  return { k1: n(p.k1, 0.6, 0.99, 0.92), k2: n(p.k2, 0.2, 0.9, 0.55), k3: n(p.k3, 0, 0.5, 0.2), rond: n(p.rond, 0, 30, 3), trait: n(p.trait, 0.6, 5, 2.2), traitI: n(p.traitI, 0.3, 4, 1.5) };
}

/** actions = { koins, temps, xers, carte, tsoin, accueil, toi, retour, minimiser, journal } → fonctions ; actif() : l'option est choisie */
// (15.11.2026, RS-7 : « mon système de glyphes doit être modulaire ») fonds = { portion: (el) => arreter, wormion: … } : un MODULE posé derrière
// une case (la fractale du trippion dans le portion) ; monté à l'ouverture du koin, arrêté à la fermeture.
// (0.99.67) glyphes() : les réglages de l'alien pour dessiner les deux koins (main.js : en mode xerboxion), ou null (le dessin d'avant) ; relus
// à chaque poser() et à chaque changement de ploxion : un réglage changé dans l'alien redessine les koins au retour
export function creerKoins({ W = globalThis.window, actif = () => false, actions = {}, vibrer = () => {}, calme = () => false, fonds = {}, glyphes = () => null }) {
  const D = W.document;
  let racine = null, etape = { gauche: 0, droite: 0 }, cacher = 0, modesOuverts = false, reglagesOuverts = false, arrets = [], dessin = '';
  let obs = null, courantPeint;
  const lireGlyphes = () => { try { return glyphes() || null; } catch (e) { return null; } };
  /** les deux koins redessinés si les réglages des glyphes ont changé */
  function peindreKoins() {
    const gl = lireGlyphes(), d = gl ? JSON.stringify(gl) : '';
    if (!racine || d === dessin) return; dessin = d;
    for (const c of ['gauche', 'droite']) { const b = racine.querySelector('[data-koin="' + c + '"]'); if (b) b.innerHTML = TRI(c === 'droite', gl); }
  }
  const surCourant = () => { peindreCourant(); peindreKoins(); };
  /** ◇ dans la bande : le glyphe du ploxion ouvert (encadré par le CSS), sinon celui des ploxions ; actions.courant() → { id, nom, svg } | null */
  function peindreCourant() {
    const b = racine && racine.querySelector('.px-koin-barre [data-koin-a="accueil"]'); if (!b) return;
    let c = null; try { c = actions.courant ? actions.courant() : null; } catch (e) { c = null; }
    const k = c ? c.id : ''; if (k === courantPeint) return; courantPeint = k;
    b.innerHTML = c && c.svg ? c.svg : G('ploxion');
    b.classList.toggle('px-kb-dans', !!c);
    b.setAttribute('aria-label', c ? (c.nom || c.id) + ' · l\'accueil' : NOMS.accueil);
  }
  const attendre = (f, ms) => (W.setTimeout ? W.setTimeout(f, ms) : setTimeout(f, ms));
  function faire(k) {
    if (k === 'xer') { if (actions.modes) { montrerModes(!modesOuverts); return; } k = 'xers'; }   // la case xer : les xers (les modes), sur place ; sinon mes xers
    if (k === 'reglages' && actions.reglages) { montrerReglages(!reglagesOuverts); return; }   // ⊞ (0.99.67) la case réglages : les réglages en koins, sur place
    const f = actions[k]; replier(); if (f) { vibrer('selection'); try { f(); } catch (e) { /* */ } }
  }
  /** ⊠ les xers dans les cases : un toucher change de mode ; la case xer referme */
  function montrerModes(on) {
    if (!racine) return; modesOuverts = !!on;
    const z = racine.querySelector('.px-koin-modes'); if (!z) return;
    if (on) {
      const l = actions.modes() || [];
      z.innerHTML = l.map(m => '<button type="button" data-koin-mode="' + m.id + '" data-neurone' + (m.on ? ' class="on" aria-current="true"' : '') + ' aria-label="xer ' + m.nom + '">' + G(m.glyphe) + '<small>' + m.nom + '</small></button>').join('');
      vibrer('fx-cran');
    }
    z.hidden = !on; racine.classList.toggle('px-koins-modes', !!on);
  }
  /** ⊞ (0.99.67, RS-7 coord #2203) les réglages en koins : une grille de koins (actions.reglages() → [{ id, glyphe, nom, on, etat }]) qu'un toucher
   *  bascule (actions.basculerReglage(id) → 'fermer' quand il ouvre une page) ; ⊞ tous les réglages au bout */
  function montrerReglages(on) {
    if (!racine) return; reglagesOuverts = !!on;
    const z = racine.querySelector('.px-koin-reglages'); if (!z) return;
    if (on) {
      if (modesOuverts) montrerModes(false);
      let l = []; try { l = actions.reglages() || []; } catch (e) { l = []; }
      z.innerHTML = l.map(r => '<button type="button" data-koin-reg="' + r.id + '" data-neurone' + (r.on ? ' class="on" aria-pressed="true"' : '') + ' aria-label="' + r.nom + (r.etat ? ' : ' + r.etat : '') + '">' + G(r.glyphe) + '<small>' + r.nom + '</small>' + (r.etat ? '<em>' + r.etat + '</em>' : '') + '</button>').join('');
    }
    z.hidden = !on; racine.classList.toggle('px-koins-reglages', !!on);
  }
  function poser() {
    const on = !!actif();
    D.documentElement.classList.toggle('px-koins', on);
    if (!on) { D.documentElement.classList.remove('px-koins-ouv'); if (obs) { obs.disconnect(); obs = null; } W.removeEventListener('ploxi0n:courant', surCourant); if (racine) { racine.remove(); racine = null; } return; }
    if (racine) { peindreKoins(); return; }
    const gl = lireGlyphes(); dessin = gl ? JSON.stringify(gl) : '';
    racine = D.createElement('div'); racine.className = 'px-koins-r'; racine.setAttribute('data-neurones', '');   // 〰 (0.93) les cases et la barre : des neurones
    racine.innerHTML = ['gauche', 'droite'].map(c => '<button type="button" class="px-koin px-koin-' + c + '" data-koin="' + c + '" data-etape="0" aria-label="koin ' + c + '">' + TRI(c === 'droite', gl) + '</button>'
      + '<div class="px-koin-cases px-koin-cases-' + c + '" data-cases="' + c + '" hidden>' + CASES[c].filter(([, k]) => (k !== 'reglages' || actions.reglages) && (k !== 'gestes' || actions.gestes) && (k !== 'xion' || actions.xion)).map(([g, k]) => (PADS[g]
        ? '<div class="px-koin-pad px-koin-pad-' + g + '" data-pad="' + g + '" data-neurone role="slider" aria-label="' + NOMS[k] + ' (trackpad)"><span class="px-pad-g">' + G(g) + '</span>' + (g === 'wormion' ? '<i data-pad-a></i>' : '<i data-pad-p></i>') + '<i data-pad-onde></i><b data-pad-l></b><small data-pad-s></small></div>'
        : '<button type="button" data-koin-a="' + k + '" data-neurone aria-label="' + NOMS[k] + '">' + G(g) + '<small>' + NOMS[k].split(' (')[0] + '</small><em data-koin-sous="' + k + '"></em></button>')).join('') + '</div>').join('')
      + '<div class="px-koin-modes" data-neurone hidden></div><div class="px-koin-reglages" data-neurone hidden></div><div class="px-koin-xerkoin" data-neurone hidden></div>'
      + '<nav class="px-koin-barre" data-neurone>' + BARRE.map(([g, k, t]) => '<button type="button" data-koin-a="' + k + '" data-court="' + ({ koins: 'koin', carte: 'map', quoi: 'quoi ?', minimiser: '▁' }[k] || k) + '" aria-label="' + NOMS[k] + '">' + (t || G(g)) + '</button>').join('') + '</nav>'
      + '<div class="px-koin-voile" hidden></div>';
    D.body.appendChild(racine);
    // ▭ (0.99.60, RS-7 : « améliore le xer ») LA BANDE, BARRE D'ACCUEIL : ◇ montre le ploxion où tu es (son glyphe, encadré) ; glisser vers le
    // haut sur la bande = minimiser (comme la barre d'accueil d'iOS), vers la droite = le ploxion d'avant, vers la gauche = le suivant
    peindreCourant();
    const R = D.getElementById('ploxi0n'); if (R && W.MutationObserver) { obs = new W.MutationObserver(surCourant); obs.observe(R, { attributes: true, attributeFilter: ['class'] }); }
    W.addEventListener('ploxi0n:courant', surCourant);
    const nav = racine.querySelector('.px-koin-barre'); let g0 = null, glisseBande = false;
    // la fin du geste peut tomber hors de la bande (le doigt monte) : écoutée sur la fenêtre, sans capturer le pointeur (les boutons gardent leur toucher)
    const finGeste = (e) => {
      if (!g0) return; const dx = e.clientX - g0.x, dy = e.clientY - g0.y; g0 = null;
      const geste = -dy > 28 && -dy > Math.abs(dx) ? 'minimiser' : Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4 ? (dx > 0 ? 'precedente' : 'suivante') : null;
      if (!geste) return; glisseBande = true; replier(); vibrer(geste === 'minimiser' ? 'fx-arrivee' : 'selection');
      const f = actions[geste]; if (f) { try { f(); } catch (er) { /* */ } }
    };
    nav.addEventListener('pointerdown', (e) => { g0 = { x: e.clientX, y: e.clientY }; glisseBande = false; W.addEventListener('pointerup', finGeste, { once: true }); });
    nav.addEventListener('pointercancel', () => { g0 = null; });
    nav.addEventListener('click', (e) => { if (glisseBande) { glisseBande = false; e.stopPropagation(); e.preventDefault(); } }, true);
    // un toucher : le koin s'ouvre (ou se referme) ; glisser vers le haut : il suit le doigt, lâcher décide
    for (const b of racine.querySelectorAll('[data-koin]')) {
      let y0 = null, glisse = false, k = 0;
      b.addEventListener('pointerdown', (e) => { y0 = e.clientY; glisse = false; k = 0; try { b.setPointerCapture(e.pointerId); } catch (er) { /* */ } });
      b.addEventListener('pointermove', (e) => {
        if (y0 == null) return; const d = y0 - e.clientY; if (!glisse && d < 12) return;
        if (!glisse) { glisse = true; montrer(true); racine.classList.add('px-koins-glisse'); }
        k = Math.max(0, Math.min(1, d / Math.max(120, (W.innerHeight || 800) * 0.4))); racine.style.setProperty('--k', k.toFixed(3));
      });
      const lacher = () => { if (y0 == null) return; y0 = null; if (!glisse) return; racine.classList.remove('px-koins-glisse'); racine.style.removeProperty('--k'); ouvrir(b.getAttribute('data-koin'), k >= OUVRIR_A ? 1 : 0); };
      b.addEventListener('pointerup', lacher); b.addEventListener('pointercancel', lacher);
      b.addEventListener('click', (e) => { e.stopPropagation(); if (glisse) { glisse = false; return; } const c = b.getAttribute('data-koin'); ouvrir(c, etape[c] ? 0 : 1); });
    }
    racine.addEventListener('click', (e) => {
      const rg = e.target.closest('[data-koin-reg]');
      if (rg) {
        e.stopPropagation(); vibrer('selection');
        let res = null; try { res = actions.basculerReglage ? actions.basculerReglage(rg.getAttribute('data-koin-reg')) : null; } catch (er) { res = null; }
        if (reglagesOuverts) montrerReglages(true);   // tout de suite (« vérifier » : … le temps de la réponse), puis à la fin
        Promise.resolve(res).then((r) => { if (r === 'fermer') { montrerReglages(false); replier(); } else if (reglagesOuverts) montrerReglages(true); })
          .catch(() => { if (reglagesOuverts) montrerReglages(true); });
        return;
      }
      const m = e.target.closest('[data-koin-mode]'); if (m) { e.stopPropagation(); const id = m.getAttribute('data-koin-mode'); montrerModes(false); replier(); vibrer('selection'); if (actions.choisirMode) { try { actions.choisirMode(id); } catch (er) { /* */ } } return; }
      const xa = e.target.closest('.px-koin-xerkoin [data-a]'); if (xa) { e.stopPropagation(); const z = racine.querySelector('.px-koin-xerkoin'); if (z && z.__x && z.__x.lancer) { vibrer('selection'); z.__x.lancer(+xa.getAttribute('data-a')); } replier(); return; }
      const a = e.target.closest('[data-koin-a]'); if (a) { e.stopPropagation(); if (a.dataset.appuiLong === '1') { a.dataset.appuiLong = ''; return; } faire(a.getAttribute('data-koin-a')); }
    });
    // ⊠ l'appui long sur la case xer : mes xers
    const cx = racine.querySelector('[data-cases] [data-koin-a="xer"]'); let tx = 0;
    if (cx) {
      cx.addEventListener('pointerdown', () => { tx = attendre(() => { tx = 0; cx.dataset.appuiLong = '1'; montrerModes(false); replier(); vibrer('appui'); if (actions.xers) actions.xers(); }, 520); });
      const stop = () => { if (tx) { W.clearTimeout(tx); tx = 0; } };
      cx.addEventListener('pointerup', stop); cx.addEventListener('pointercancel', stop); cx.addEventListener('pointerleave', stop);
    }
    racine.querySelector('.px-koin-voile').addEventListener('click', () => replier());
    // ○ □ (0.92) les trackpads : le wormion fait défiler le temps (ce que tu avais ouvert), le portion glisse dans la fractale
    creerPadWormion({ W, el: racine.querySelector('[data-pad="wormion"]'), vibrer, liste: () => (actions.listeTemps ? actions.listeTemps() : []),
      choisir: (id) => { replier(); if (actions.aller) actions.aller(id); }, toucher: () => faire('temps') });
    creerPadPortion({ W, el: racine.querySelector('[data-pad="portion"]'), vibrer, toucher: () => faire('carte'),
      faire: (d) => { replier(); const f = { gauche: actions.precedente, droite: actions.suivante, haut: actions.carte, bas: actions.accueil }[d]; if (f) { vibrer('fx-arrivee'); try { f(); } catch (e) { /* */ } } } });
    // l'appui long sur le tsoin de la barre : le journal (record → rejouer)
    const ts = racine.querySelector('.px-koin-barre [data-koin-a="tsoin"]'); let t = 0;
    let ts0 = null;
    ts.addEventListener('pointerdown', (e) => { ts0 = { x: e.clientX, y: e.clientY }; t = W.setTimeout(() => { t = -1; replier(); vibrer('appui'); if (actions.journal) actions.journal(); }, 520); });
    // (0.99.60) l'appui long s'annule dès que le doigt bouge (un glissement sur la bande) ou quitte le bouton, pas seulement au relâcher dessus
    const annulerTs = () => { if (t > 0) { W.clearTimeout(t); t = 0; } };
    ts.addEventListener('pointerup', annulerTs); ts.addEventListener('pointerleave', annulerTs); ts.addEventListener('pointercancel', annulerTs);
    ts.addEventListener('pointermove', (e) => { if (ts0 && Math.hypot(e.clientX - ts0.x, e.clientY - ts0.y) > 12) annulerTs(); });
    // / (0.99.73) l'appui long sur ⓘ : la palette des commandes (« /ouvre mappion », « /mode xerbot », « /tsoin … »)
    const qu = racine.querySelector('.px-koin-barre [data-koin-a="quoi"]');
    if (qu) { let tq = 0, q0 = null; const annulerQ = () => { if (tq > 0) { W.clearTimeout(tq); tq = 0; } };
      qu.addEventListener('pointerdown', (e) => { q0 = { x: e.clientX, y: e.clientY }; tq = W.setTimeout(() => { tq = -1; qu.dataset.appuiLong = '1'; replier(); vibrer('appui'); if (actions.commandes) actions.commandes(); }, 520); });
      qu.addEventListener('pointerup', annulerQ); qu.addEventListener('pointerleave', annulerQ); qu.addEventListener('pointercancel', annulerQ);
      qu.addEventListener('pointermove', (e) => { if (q0 && Math.hypot(e.clientX - q0.x, e.clientY - q0.y) > 12) annulerQ(); }); }
    ts.addEventListener('click', (e) => { if (t === -1) { e.stopPropagation(); e.preventDefault(); t = 0; } }, true);
  }
  /** les cases et le voile dans le DOM (cachés à la fin de la fermeture, pour que l'animation se joue dans les deux sens) */
  function montrer(on) {
    if (cacher) { W.clearTimeout(cacher); cacher = 0; }
    const els = [...racine.querySelectorAll('[data-cases]'), racine.querySelector('.px-koin-voile')];   // (0.99.57) la barre, elle, reste : c'est la bande entre les koins
    if (on) { for (const x of els) x.hidden = false; return; }
    // (22.11, RS-7 coord #2234) le format du koin ouvert (data-ouvert) part avec lui : resté posé, « compact » gardait la bande montée au-dessus
    // du bas, koins fermés (la bande flottait sur l'accueil et les réglages, un fond noir vide dessous)
    const fin = () => { cacher = 0; if (!racine || etape.gauche) return; for (const x of els) x.hidden = true; racine.removeAttribute('data-ouvert'); montrerModes(false); montrerReglages(false); };
    if (calme()) fin(); else cacher = attendre(fin, 420);
  }
  /** ouvrir (1) ou fermer (0) les koins : les deux s'ouvrent ensemble en deux carrés */
  function ouvrir(c, n) {
    if (!racine) return;
    n = n ? 1 : 0;
    etape.gauche = etape.droite = n;
    D.documentElement.classList.toggle('px-koins-ouv', !!n);
    for (const k of ['gauche', 'droite']) racine.querySelector('[data-koin="' + k + '"]').setAttribute('data-etape', String(n));
    if (n) {
      // (15.11, RS-7 : « le xerkoin c'est aussi la partie qu'on voit quand on ouvre un koin… optimiser selon l'app, pas besoin de prendre autant de
      // place ») : le FORMAT du koin ouvert, choisi par app dans le xerkoin : grand (2×2) · compact (une rangée) · bande (le xerkoin + la barre) · mini (la barre)
      let mode = 'grand'; try { mode = (actions.ouvert && actions.ouvert()) || 'grand'; } catch (e) { mode = 'grand'; } racine.setAttribute('data-ouvert', mode);
      montrer(true);
      for (const em of racine.querySelectorAll('[data-koin-sous]')) { const f = actions['sous_' + em.getAttribute('data-koin-sous')]; let t = ''; try { t = f ? String(f() || '') : ''; } catch (e) { t = ''; } em.textContent = t; }
      // la classe au tour suivant : les cases viennent d'apparaître, la transition (triangle → carré) part de --k = 0
      attendre(() => { if (racine && etape.gauche) racine.classList.add('px-koins-ouverts'); }, 16);
      // ◩ (15.11, RS-7 : « une symbiose entre les koins de xer et les koins de ploxion, un koin c'est un koin ») : le xerkoin du ploxion
      // courant (sa bande, ses actions en koins liés : bion jOSXerkoin) juste au-dessus des cases ; un toucher lance l'action
      if (actions.xerkoin) { const z = racine.querySelector('.px-koin-xerkoin'); Promise.resolve(actions.xerkoin()).then((x) => { if (!z || !racine || !etape.gauche) return; if (!x || !x.html) { z.hidden = true; return; }
        z.innerHTML = x.html; z.hidden = false; z.__x = x; const m0 = racine.getAttribute('data-ouvert'); if (m0 === 'mini') { z.hidden = true; return; }
        // (30.11, RS-7 sur Musique : le xerkoin passait sous la barre) posé au-dessus de la barre ou des cases, puis REPOSÉ quand elles ont fini de monter
        // (la barre monte de la zone sûre + 12 px à l'ouverture en « bande » : mesuré trop tôt, le xerkoin restait dessous)
        const placer = () => { if (!racine || z.hidden) return; const c0 = (m0 === 'bande') ? racine.querySelector('.px-koin-barre') : racine.querySelector('[data-cases]:not([hidden])') || racine.querySelector('[data-cases]'); const r = c0 ? c0.getBoundingClientRect() : null; if (r && r.top > 0) z.style.bottom = Math.round((W.innerHeight || 800) - r.top + 10) + 'px'; };
        placer(); attendre(placer, 460); }).catch(() => {}); }
      if (!arrets.length) for (const g of Object.keys(fonds)) { const el = racine.querySelector('[data-pad="' + g + '"]') || racine.querySelector('[data-cases] [data-koin-a="' + g + '"]'); if (el && typeof fonds[g] === 'function') { try { arrets.push(fonds[g](el)); } catch (e) { /* */ } } }
    } else { racine.classList.remove('px-koins-ouverts'); montrer(false); const zx = racine.querySelector('.px-koin-xerkoin'); if (zx) zx.hidden = true; for (const a of arrets) { try { if (a) a(); } catch (e) { /* */ } } arrets = []; }
    vibrer(n ? 'fx-cran' : 'selection');
  }
  function replier() { if (racine && (etape.gauche || etape.droite)) ouvrir('gauche', 0); else { if (modesOuverts) montrerModes(false); if (reglagesOuverts) montrerReglages(false); } }
  return { poser, ouvrir, replier, etape: () => ({ ...etape }), actif: () => !!racine };
}
