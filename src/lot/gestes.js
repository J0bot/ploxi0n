// @bion gestes — l'enregistreur de tsoins de gestes (le format de la console xb du labo) : démarrer, étape, arrêter, garder, rejouer | api: creerGestes, selDe, tsoinDe, ACTIONS_REJEU
// ⧗● (0.99.96, RS-7 dans coord, relayé par RS-1 : « je peux pas faire des tsoins depuis ploxi0n, il faut activer ça avec l'agent ploxi0n, c'est juste
// un bion et un koin à ajouter »). Le même tsoin que xb.enregistrer / xb.arreter au labo (partials/_xb_console_bion) :
//   { v: 1, genre: 'gestes', nom, page, debut (ISO), duree_ms, etapes: [{ nom, ms }], actions: [{ t, f, args }] }
//   f : aller ['/px/<id>'] (le ploxion devant) · clicDans [sel, rx, ry] · saisir [sel, valeur] (jamais un mot de passe) · molette [sel, dx, dy] · etape [nom]
// Rejouable ici (rejouer) ET au labo (xb.rejouer) : mêmes noms, mêmes arguments. La pastille qui pilote l'enregistrement porte data-xb-hors (comme
// les koins du labo) : elle n'est pas un geste. Gardé : boxion local « tsoins-gestes/liste » ; connecté, au boxion du compte (« tsoins/<id> », là
// où l'akinator relit tes tsoins) ; appris tout de suite par l'akinator (apprendre, src/natif/vers-devin.js) ; une ligne dans ton journal ⧗ ; copié ou partagé pour coord.
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cssEsc = (W, v) => (W.CSS && W.CSS.escape ? W.CSS.escape(v) : String(v).replace(/["\\]/g, '\\$&'));
import { plugion } from '../natif/plugion.js';
export const ACTIONS_REJEU = ['aller', 'ouvrir', 'clicDans', 'clic', 'saisir', 'molette', 'etape'];

/** le sélecteur d'un élément, le plus court qui le désigne seul (un id, un data-…, sinon le chemin) — la règle du labo */
export function selDe(e, W = globalThis.window) {
  const D = W.document;
  if (!e || e === D.body) return 'body';
  if (e.id && /^[A-Za-z][\w-]*$/.test(e.id) && D.querySelectorAll('#' + e.id).length === 1) return '#' + e.id;
  for (let a = e, k = 0; a && k < 5; a = a.parentElement, k++) {
    for (let i = 0; a.attributes && i < a.attributes.length; i++) {
      const at = a.attributes[i];
      if (at.name.indexOf('data-') !== 0 || at.name === 'data-engine' || at.value.length > 60) continue;
      const s1 = at.value ? '[' + at.name + '="' + cssEsc(W, at.value) + '"]' : '[' + at.name + ']', full = a === e ? s1 : s1 + ' ' + e.tagName.toLowerCase();
      try { if (D.querySelector(full) === e) return full; } catch (x) { /* */ }
    }
  }
  const ch = []; for (let b = e; b && b !== D.body && b.parentElement; b = b.parentElement) ch.unshift(b.tagName.toLowerCase() + ':nth-child(' + ([].indexOf.call(b.parentElement.children, b) + 1) + ')');
  return 'body > ' + ch.join(' > ');
}
/** l'enregistrement en cours → le tsoin rendu (le format du labo) */
export function tsoinDe(enr, fin = Date.now()) {
  return { v: 1, genre: 'gestes', nom: enr.nom, page: enr.page, debut: new Date(enr.debut).toISOString(), duree_ms: fin - enr.debut, etapes: enr.etapes.slice(), actions: enr.actions.slice() };
}

/**
 * courant() → le ploxion devant ; ouvrir(id) ; boxion ; distant() → jOSBoxion connecté (ou null) ; journal(texte) → une ligne dans le journal ⧗ ;
 * copier(texte) ; partager(texte) ; vibrer ; vrai(ev) → un geste de toi (isTrusted ; les tests le simulent) ; apprendre(tsoin) → l'akinator
 */
export function creerGestes({ W = globalThis.window, boxion = null, courant = () => null, ouvrir = () => {}, distant = () => null, journal = null, copier = null, partager = null, vibrer = () => {}, vrai = (ev) => ev.isTrusted, apprendre = null } = {}) {
  const D = W.document;
  let enr = null, bas = null, pastille = null, tic = 0, devant = null, liste = [], hote = null, enRejeu = false;
  const pret = (async () => { if (!boxion) return; try { liste = (await boxion.get('tsoins-gestes', 'liste')) || []; } catch (e) { liste = []; } })();
  const garderListe = () => { if (boxion) boxion.put('tsoins-gestes', 'liste', liste).catch(() => {}); };
  const page = () => { const id = courant(); return id ? '/px/' + id : '/'; };
  const hors = (e) => !!(e && e.closest && e.closest('[data-xb-hors]'));

  function noter(f, args) { if (!enr) return; suivreDevant(); enr.actions.push({ t: Date.now(), f, args }); if (enr.actions.length > 5000) enr.actions.shift(); }
  // le ploxion devant a changé (un toucher, un geste de bord, la bande) : « aller », rejoué par routeurProxy.ouvrir ici, par xb.aller au labo
  function suivreDevant() { if (!enr) return; const p = page(); if (p !== devant) { devant = p; enr.actions.push({ t: Date.now(), f: 'aller', args: [p] }); } }
  const surBas = (ev) => { bas = { x: ev.clientX, y: ev.clientY }; };
  function surClic(ev) {
    if (!enr || !vrai(ev) || hors(ev.target)) return;
    if (bas && Math.abs(ev.clientX - bas.x) + Math.abs(ev.clientY - bas.y) > 6) return;   // un glisser (tourner une vue 3D) n'est pas un clic
    const e = ev.target, r = e.getBoundingClientRect();
    noter('clicDans', [selDe(e, W), r.width ? +((ev.clientX - r.left) / r.width).toFixed(4) : 0.5, r.height ? +((ev.clientY - r.top) / r.height).toFixed(4) : 0.5]);
  }
  function surSaisie(ev) {
    if (!enr || !vrai(ev)) return; const e = ev.target; if (!e || !('value' in e) || e.type === 'password' || hors(e)) return;   // jamais un mot de passe
    const sel = selDe(e, W), d = enr.actions[enr.actions.length - 1];
    if (d && d.f === 'saisir' && d.args[0] === sel) { d.args[1] = String(e.value); d.t = Date.now(); } else noter('saisir', [sel, String(e.value)]);
  }
  function surMolette(ev) {
    if (!enr || !vrai(ev) || hors(ev.target)) return;
    const k = ev.deltaMode === 1 ? 32 : ev.deltaMode === 2 ? 400 : 1, sel = selDe(ev.target, W), d = enr.actions[enr.actions.length - 1], t = Date.now();
    if (d && d.f === 'molette' && d.args[0] === sel && t - d.t < 300) { d.args[1] = Math.round(d.args[1] + ev.deltaX * k); d.args[2] = Math.round(d.args[2] + ev.deltaY * k); d.t = t; }
    else noter('molette', [sel, Math.round(ev.deltaX * k), Math.round(ev.deltaY * k)]);
  }
  function brancher(on) {
    const f = on ? 'addEventListener' : 'removeEventListener';
    D[f]('pointerdown', surBas, true); D[f]('click', surClic, true); D[f]('input', surSaisie, true); D[f]('change', surSaisie, true); D[f]('wheel', surMolette, { capture: true, passive: true });
  }

  // ---- la pastille : ● le chrono · ◆ une étape · ■ arrêter (data-xb-hors : elle n'est pas un geste) ----
  const chrono = () => { if (!enr) return ''; const s = Math.floor((Date.now() - enr.debut) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function peindrePastille() {
    if (!enr) { if (pastille) { pastille.remove(); pastille = null; } return; }
    if (!pastille) {
      pastille = D.createElement('div'); pastille.className = 'px-gs-pastille'; pastille.setAttribute('data-xb-hors', ''); pastille.setAttribute('role', 'status');
      pastille.innerHTML = '<span class="px-gs-rond"></span><b data-gs-chrono></b><small data-gs-n></small><button type="button" data-gs="etape" aria-label="une étape">◆</button><button type="button" data-gs="arreter" aria-label="arrêter le tsoin">■</button>';
      pastille.addEventListener('click', (e) => { const b = e.target.closest('[data-gs]'); if (!b) return; e.stopPropagation(); if (b.getAttribute('data-gs') === 'etape') etape(); else arreter(); });
      D.body.appendChild(pastille);
    }
    pastille.querySelector('[data-gs-chrono]').textContent = '● ' + chrono();
    pastille.querySelector('[data-gs-n]').textContent = enr.actions.length - 1 + ' gestes' + (enr.etapes.length ? ' · ' + enr.etapes.length + ' ◆' : '');
  }

  /** démarrer : le chrono part, chaque geste est noté */
  let filmer = false, film = null;   // ▣ (2.2.0) l'écran filmé avec les gestes : null | 'tourne' | le chemin
  function demarrer(nom) {
    if (enr || enRejeu) return false;
    film = null; if (filmer && plugion('ecran', W)) plugion('ecran', W).filmer({}).then(() => { film = 'tourne'; if (!enr) finirFilm(); }).catch(() => { film = null; });
    devant = page(); enr = { nom: String(nom || 'tsoin du ' + new Date().toLocaleString('fr-CH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })), page: devant, debut: Date.now(), actions: [{ t: Date.now(), f: 'aller', args: [devant] }], etapes: [] };
    brancher(true); tic = W.setInterval(() => { suivreDevant(); peindrePastille(); }, 1000); peindrePastille(); vibrer('selection');
    return true;
  }
  /** une étape : un temps intermédiaire (le speedrun) */
  function etape(nom) {
    if (!enr) return false; const ms = Date.now() - enr.debut, n = String(nom || 'étape ' + (enr.etapes.length + 1));
    enr.etapes.push({ nom: n, ms }); noter('etape', [n]); peindrePastille(); vibrer('selection'); return true;
  }
  async function finirFilm() { if (film !== 'tourne') return null; film = null; try { film = (await plugion('ecran', W).arreter()).chemin || null; } catch (e) { film = null; } const b = D.querySelector('[data-gs-f="film"]'); if (b) b.hidden = !film; return film; }
  /** arrêter : le tsoin rendu, et la feuille pour le nommer, le garder, l'envoyer, le rejouer */
  function arreter({ feuille = true } = {}) {
    if (!enr) return null;
    brancher(false); W.clearInterval(tic); const ts = tsoinDe(enr); enr = null; peindrePastille(); vibrer('succes');
    if (feuille) ouvrirFeuille(ts); finirFilm();
    return ts;
  }
  /** garder : sur le téléphone, au boxion du compte (connecté), une ligne dans le journal ⧗ */
  async function garder(ts) {
    await pret;
    const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), x = { id, ...ts };
    liste = [x, ...liste].slice(0, 200); garderListe();
    // (0.99.97, RS-7 : « surtout envoyer direct les tsoins à l'akinator ») : au devin tout de suite, et au boxion du compte dans « tsoins » (là où
    // l'akinator relit tes tsoins, de tous tes appareils)
    if (apprendre) { try { apprendre(ts); } catch (e) { /* */ } }
    const jb = distant(); if (jb && jb.set) { try { await jb.set('tsoins', id, ts, ts.nom); } catch (e) { /* la copie du téléphone fait foi */ } }
    if (journal) { try { await journal('⧗● ' + ts.nom + ' · ' + (ts.duree_ms / 1000).toFixed(1) + ' s · ' + ts.actions.length + ' gestes'); } catch (e) { /* */ } }
    if (hote) peindreListe();
    return id;
  }
  function oublier(id) { liste = liste.filter(x => x.id !== id); garderListe(); if (hote) peindreListe(); }

  function ouvrirFeuille(ts) {
    const f = D.createElement('div'); f.className = 'px-voile px-gs-voile'; f.setAttribute('data-xb-hors', '');
    f.innerHTML = '<div class="px-tiroir px-gs-feuille"><p class="px-ft">⧗● un tsoin de gestes</p><p class="px-sous">' + (ts.duree_ms / 1000).toFixed(1) + ' s · ' + ts.actions.length + ' gestes' + (ts.etapes.length ? ' · ' + ts.etapes.length + ' étapes' : '') + '</p>'
      + '<input data-gs-nom value="' + esc(ts.nom) + '" aria-label="son nom" enterkeyhint="done">'
      + '<div class="px-gs-acts"><button type="button" data-gs-f="garder">◆ garder</button><button type="button" data-gs-f="copier">⧉ copier</button>'
      + (partager ? '<button type="button" data-gs-f="partager">↗ partager</button>' : '') + '' + (plugion('papier', W) ? '<button type="button" data-gs-f="film" hidden>▣ le film dans Photos</button>' : '') + '<button type="button" data-gs-f="rejouer">▶ rejouer</button><button type="button" data-gs-f="jeter">✕ jeter</button></div></div>';
    D.body.appendChild(f);
    let garde = false;
    f.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-gs-f]'); if (!b && e.target !== f) return;
      ts.nom = String(f.querySelector('[data-gs-nom]').value || ts.nom).trim() || ts.nom;
      if (b && b.getAttribute('data-gs-f') === 'film') { try { await plugion('papier', W).garder({ chemin: film }); b.textContent = '✓ dans Photos'; } catch (er) { b.textContent = '⚠ ' + ((er && er.message) || er); } return; }
      const k = b ? b.getAttribute('data-gs-f') : 'garder';   // toucher à côté : gardé (rien ne se perd)
      if (k === 'jeter') { f.remove(); return; }
      if (!garde) { garde = true; await garder(ts); }
      if (k === 'copier' && copier) { try { await copier(JSON.stringify(ts)); b.textContent = '⧉ copié'; } catch (er) { /* */ } return; }
      if (k === 'partager' && partager) { try { await partager(JSON.stringify(ts)); } catch (er) { /* */ } return; }
      f.remove(); if (k === 'rejouer') rejouer(ts);
    });
  }

  // ---- rejouer (les mêmes gestes que xb au labo) ----
  const trouver = (sel) => { try { return D.querySelector(sel); } catch (e) { return null; } };
  function attendre(sel, ms = 8000) { const fin = Date.now() + ms; return new Promise((ok) => { (function boucle() { if (trouver(sel)) return ok(true); if (Date.now() > fin) return ok(false); W.setTimeout(boucle, 150); })(); }); }
  function pointeur(c, type, x, y) {
    const o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, pointerType: 'touch', button: 0, buttons: type === 'pointerdown' ? 1 : 0 };
    try { c.dispatchEvent(new W.PointerEvent(type, o)); } catch (e) { try { c.dispatchEvent(new W.MouseEvent(type.replace('pointer', 'mouse'), o)); } catch (e2) { /* */ } }
  }
  const GESTES = {
    aller(url) { const m = String(url || '').match(/\/px\/([a-z0-9][a-z0-9-]*)/); if (m) return ouvrir(m[1]); },
    ouvrir(id) { if (typeof id === 'string') return ouvrir(id); },
    async clicDans(sel, rx, ry) {
      if (!(await attendre(sel))) return; const e = trouver(sel), r = e.getBoundingClientRect(), x = r.left + r.width * (+rx || 0.5), y = r.top + r.height * (+ry || 0.5);
      pointeur(e, 'pointerdown', x, y); pointeur(e, 'pointerup', x, y);
      try { e.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y })); } catch (er) { e.click(); }
    },
    async clic(sel) { if (await attendre(sel)) trouver(sel).click(); },
    async saisir(sel, v) { if (!(await attendre(sel))) return; const e = trouver(sel); e.value = v; e.dispatchEvent(new W.Event('input', { bubbles: true })); e.dispatchEvent(new W.Event('change', { bubbles: true })); },
    async molette(sel, dx, dy) { if (!(await attendre(sel))) return; const e = trouver(sel); try { e.scrollBy(+dx || 0, +dy || 0); } catch (er) { /* */ } },
    etape() {}
  };
  /** rejouer un tsoin (les attentes d'origine, ≤ 5 s ; vitesse ×) ; → Promise<nombre de gestes joués> */
  function rejouer(ts, { vitesse = 1 } = {}) {
    const l = (ts && ts.actions) || []; if (!l.length || enRejeu || enr) return Promise.resolve(0);
    enRejeu = true; const v = Math.max(0.1, +vitesse || 1); let i = 0;
    return new Promise((fin) => {
      (function suivante() {
        if (i >= l.length) { enRejeu = false; vibrer('succes'); return fin(l.length); }
        const a = l[i++], att = i < l.length ? Math.min(5000, Math.max(0, (l[i].t - a.t) / v)) : 0;
        let r = null; try { if (ACTIONS_REJEU.includes(a.f) && GESTES[a.f]) r = GESTES[a.f](...(a.args || [])); } catch (e) { r = null; }
        Promise.resolve(r).then(() => W.setTimeout(suivante, att), () => W.setTimeout(suivante, att));
      })();
    });
  }

  // ---- le ploxion : tes tsoins de gestes ----
  function peindreListe() {
    const c = hote && hote.querySelector('[data-gs-liste]'); if (!c) return;
    c.innerHTML = liste.length ? liste.map(x => '<div class="px-gs-l"><span><b>' + esc(x.nom) + '</b><small>' + esc(new Date(x.debut).toLocaleString('fr-CH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) + ' · ' + (x.duree_ms / 1000).toFixed(1) + ' s · ' + x.actions.length + ' gestes</small></span>'
      + '<button type="button" data-gs-l="rejouer" data-id="' + esc(x.id) + '" aria-label="rejouer">▶</button><button type="button" data-gs-l="copier" data-id="' + esc(x.id) + '" aria-label="copier">⧉</button><button type="button" data-gs-l="oublier" data-id="' + esc(x.id) + '" aria-label="oublier">✕</button></div>').join('')
      : '<p class="px-sous">aucun encore. Touche ● (ou le koin ⧗● à droite), fais ton chemin dans ploxi0n, puis ■.</p>';
  }
  function mount(h) {
    hote = h;
    h.innerHTML = '<div class="px-page px-gs"><p class="px-grave">⧗● tsoins de gestes</p><p class="px-sous">tes gestes, notés et rejouables : l\'app les refait toute seule</p>'
      + '<button type="button" class="px-gros" data-gs-l="demarrer"><b>● enregistrer un tsoin</b><small>chaque toucher, chaque saisie (jamais un mot de passe), chaque ploxion ouvert ; ◆ une étape, ■ pour finir</small></button>'
      + (plugion('ecran', W) ? '<div class="px-bd-l"><button type="button" data-gs-l="filmer" aria-pressed="' + filmer + '"' + (filmer ? ' class="p"' : '') + '>▣ filmer l\'écran avec</button></div>' : '')
      + '<div data-gs-liste></div></div>';
    pret.then(peindreListe);
    h.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-gs-l]'); if (!b) return; const k = b.getAttribute('data-gs-l'), x = liste.find(y => y.id === b.getAttribute('data-id'));
      if (k === 'demarrer') { demarrer(); return; }
      if (k === 'filmer') { filmer = !filmer; b.classList.toggle('p', filmer); b.setAttribute('aria-pressed', String(filmer)); vibrer('selection'); return; }
      if (!x) return;
      if (k === 'rejouer') rejouer(x); else if (k === 'oublier') oublier(x.id);
      else if (k === 'copier' && copier) { const { id, ...ts } = x; try { await copier(JSON.stringify(ts)); b.textContent = '✓'; } catch (er) { /* */ } }
    });
    return { unmount() { hote = null; h.innerHTML = ''; } };
  }
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps['tsoins-gestes'] = { manifest: { id: 'tsoins-gestes', name: 'Tsoins de gestes', icon: '⧗' }, mount }; }

  return { pret, demarrer, etape, arreter, garder, rejouer, mount, enCours: () => !!enr, chrono, liste: () => liste.slice(),
    /** le koin : démarrer, ou arrêter si ça tourne */
    basculer: () => (enr ? arreter() : demarrer()),
    ploxion: { id: 'tsoins-gestes', nom: 'Tsoins de gestes', icone: '⧗', interne: true, cat: 'outils', description: 'Enregistre tes gestes dans ploxi0n (un tsoin rejouable) : garde-les, partage-les, rejoue-les' } };
}
