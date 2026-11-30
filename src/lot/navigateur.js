// ◎ LE NAVIGATEUR (0.99.93, RS-7 : « faut le browser intégré le ploxi0n, et brave est en public sur GitHub donc reprend au max, mais zero bloat »).
// Un ploxion comme les autres : la barre (‹ › l'adresse, ◈ les boucliers, ↻), les onglets (dans le xerion et le xeroction : un cylindre), l'accueil d'un
// onglet neuf (chercher, tes favoris, l'historique). La page web, elle, est une vraie vue native (PloxiNavigateur, ios/App/App/AppDelegate.swift :
// WKWebView) posée exactement sur la place [data-nv-page], cachée dès qu'un koin s'ouvre ou qu'on quitte le ploxion. Les boucliers sont ceux de
// Brave iOS (public/navigateur : sa liste de pubs et de traqueurs, le HTTPS pour le contenu mixte, le Global Privacy Control), éteignables par site.
// Chercher : Brave Search. Sans la vue native (le web, Android pour l'instant) : la page s'ouvre dans le navigateur du système.
// Le boxion local : « navigateur/onglets », « navigateur/favoris », « navigateur/historique » (200 au plus, jamais les onglets privés),
// « navigateur/sans-boucliers » (les sites où tu les as éteints).
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const RECHERCHE = 'https://search.brave.com/search?q=';
export const MAX_HISTO = 200;

/** ce qu'on tape → une adresse : une URL telle quelle, un domaine en https, sinon une recherche Brave */
export function versAdresse(t) {
  const s = String(t || '').trim(); if (!s) return '';
  if (/^(https?|about|data):/i.test(s)) return s;
  if (!/\s/.test(s) && /^(localhost|[\p{L}\d-]+(\.[\p{L}\d-]+)+)(:\d+)?([/?#]\S*)?$/u.test(s)) return 'https://' + s;
  return RECHERCHE + encodeURIComponent(s);
}
/** le site d'une adresse (sans www.) */
export function siteDe(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
/** l'historique : la visite en tête, sans doublon, borné */
export function noterVisite(h, v, max = MAX_HISTO) { if (!v || !v.url || /^about:/.test(v.url)) return h; return [{ url: v.url, titre: v.titre || '', le: v.le || Date.now() }, ...(h || []).filter(x => x.url !== v.url)].slice(0, max); }

/**
 * plugin : PloxiNavigateur (ou null) ; externe(url) : le navigateur du système ; boxion ; vibrer ; zoom() → l'échelle CSS → points (visualViewport)
 */
export function creerNavigateur({ W = globalThis.window, plugin = null, externe = null, boxion = null, vibrer = () => {} } = {}) {
  const D = W && W.document;
  let onglets = [], courant = null, favoris = [], histo = [], sansBoucliers = [], hote = null, n = 0, ecoute = false;
  const charge = (async () => {
    if (!boxion) return;
    try { onglets = ((await boxion.get('navigateur', 'onglets')) || []).filter(o => o && o.id && !o.prive).map(o => ({ id: o.id, url: o.url || '', titre: o.titre || '', natif: false })); } catch (e) { onglets = []; }
    try { favoris = (await boxion.get('navigateur', 'favoris')) || []; } catch (e) { favoris = []; }
    try { histo = (await boxion.get('navigateur', 'historique')) || []; } catch (e) { histo = []; }
    try { sansBoucliers = (await boxion.get('navigateur', 'sans-boucliers')) || []; } catch (e) { sansBoucliers = []; }
    n = onglets.reduce((m, o) => Math.max(m, +String(o.id).replace(/\D/g, '') || 0), 0);
    if (onglets.length) courant = onglets[0].id;
  })();
  const garder = (k, v) => { if (boxion) boxion.put('navigateur', k, v).catch(() => {}); };
  const garderOnglets = () => garder('onglets', onglets.filter(o => !o.prive).map(({ id, url, titre }) => ({ id, url, titre })));
  const onglet = (id) => onglets.find(o => o.id === id) || null;
  const boucliersPour = (u) => !sansBoucliers.includes(siteDe(u));

  function ecouter() {
    if (ecoute || !plugin || !plugin.addListener) return; ecoute = true;
    plugin.addListener('etat', (e) => {
      const o = onglet(e && e.id); if (!o) return;
      const avant = o.url; Object.assign(o, { url: e.url || o.url, titre: e.titre || o.titre, progres: e.progres, charge: e.charge, retour: e.retour, avant: e.avant });
      if (!e.charge && o.url && !o.prive && (o.url !== avant || !histo.length || histo[0].url !== o.url)) { histo = noterVisite(histo, { url: o.url, titre: o.titre }); garder('historique', histo); }
      if (o.url !== avant) garderOnglets();
      if (o.id === courant) peindreBarre();
    });
    plugin.addListener('erreur', (e) => { const o = onglet(e && e.id); if (o && o.id === courant && hote) { const m = hote.querySelector('[data-nv-msg]'); if (m) { m.textContent = '◌ ' + (e.message || 'la page ne répond pas'); m.hidden = false; } } });
  }
  // la place de la page, en points de l'écran (les pixels CSS × le zoom de la page, moins le décalage du clavier)
  function place() {
    const p = hote && hote.querySelector('[data-nv-page]'); if (!p || !p.isConnected) return null;
    const r = p.getBoundingClientRect(), vv = W.visualViewport, z = (vv && vv.scale) || 1;
    return { x: (r.left - ((vv && vv.offsetLeft) || 0)) * z, y: (r.top - ((vv && vv.offsetTop) || 0)) * z, l: r.width * z, h: r.height * z };
  }
  const visibleIci = () => !!(hote && hote.isConnected && !hote.closest('[hidden]') && hote.getClientRects().length && !D.documentElement.classList.contains('px-koins-ouv'));
  let raf = 0;
  function poser() {
    raf = 0; if (!plugin) return;
    const pl = place(), vu = !!pl && visibleIci();
    for (const o of onglets) if (o.natif) plugin.poser({ id: o.id, visible: vu && o.id === courant && !!o.url, ...(pl || {}) }).catch(() => {});
  }
  const planifier = () => { if (!raf && W.requestAnimationFrame) raf = W.requestAnimationFrame(poser); };

  /** aller à une adresse dans l'onglet courant (un onglet neuf s'il n'y en a pas) */
  async function aller(texte, { nouveau = false, prive = false } = {}) {
    await charge;
    const url = versAdresse(texte); if (!url) return;
    let o = nouveau || !onglet(courant) ? null : onglet(courant);
    if (!o) { o = { id: 'o' + (++n), url: '', titre: '', prive, natif: false }; onglets.unshift(o); }
    courant = o.id; o.url = url; o.titre = siteDe(url);
    if (!plugin) { if (externe) externe(url); peindre(); return; }
    ecouter();
    const pl = place() || {}, vu = visibleIci();
    if (!o.natif) { o.natif = true; await plugin.ouvrir({ id: o.id, url, prive: !!o.prive, boucliers: boucliersPour(url), visible: vu, ...pl }).catch(() => { o.natif = false; }); }
    else { await plugin.boucliers({ id: o.id, on: boucliersPour(url) }).catch(() => {}); await plugin.aller({ id: o.id, url }).catch(() => {}); }
    garderOnglets(); peindre();
  }
  function nouvelOnglet(prive = false) { const o = { id: 'o' + (++n), url: '', titre: '', prive, natif: false }; onglets.unshift(o); courant = o.id; garderOnglets(); peindre(); }
  function fermerOnglet(id) { const o = onglet(id); if (!o) return; if (o.natif && plugin) plugin.fermer({ id }).catch(() => {}); onglets = onglets.filter(x => x.id !== id); if (courant === id) courant = onglets[0] ? onglets[0].id : null; garderOnglets(); peindre(); }
  async function basculerBoucliers() {
    const o = onglet(courant); if (!o || !o.url) return; const s = siteDe(o.url); if (!s) return;
    sansBoucliers = sansBoucliers.includes(s) ? sansBoucliers.filter(x => x !== s) : [...sansBoucliers, s]; garder('sans-boucliers', sansBoucliers); vibrer('selection');
    if (plugin && o.natif) await plugin.boucliers({ id: o.id, on: boucliersPour(o.url), recharger: true }).catch(() => {});
    peindreBarre();
  }
  function basculerFavori() { const o = onglet(courant); if (!o || !o.url) return; favoris = favoris.some(f => f.url === o.url) ? favoris.filter(f => f.url !== o.url) : [{ url: o.url, titre: o.titre || siteDe(o.url) }, ...favoris].slice(0, 60); garder('favoris', favoris); vibrer('selection'); peindreBarre(); }

  function peindreBarre() {
    if (!hote) return; const o = onglet(courant), $ = (s) => hote.querySelector(s);
    const a = $('[data-nv-adresse]'); if (a && D.activeElement !== a) a.value = o && o.url ? (siteDe(o.url) || o.url) : '';   // le site seul, comme Safari ; l'adresse entière au toucher
    const b = $('[data-nv="bouclier"]'); if (b) { const on = !o || !o.url || boucliersPour(o.url); b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'boucliers allumés sur ce site (toucher : les éteindre)' : 'boucliers éteints sur ce site'); }
    const f = $('[data-nv="favori"]'); if (f) f.classList.toggle('on', !!(o && o.url && favoris.some(x => x.url === o.url)));
    for (const [k, on] of [['retour', o && o.retour], ['avant', o && o.avant]]) { const x = $('[data-nv="' + k + '"]'); if (x) x.disabled = !on; }
    const p = $('[data-nv-progres]'); if (p) { const v = o && o.charge ? Math.max(0.08, +o.progres || 0) : 0; p.style.transform = 'scaleX(' + v + ')'; p.hidden = !v; }
    planifier();
  }
  function accueilHtml() {
    const lien = (x, cle) => '<button type="button" class="px-nv-l" data-nv-va="' + esc(x.url) + '"' + (cle ? ' data-nv-cle="' + cle + '"' : '') + '><b>' + esc(x.titre || siteDe(x.url)) + '</b><small>' + esc(siteDe(x.url)) + '</small></button>';
    return '<div class="px-nv-accueil"><p class="px-grave">◎ navigateur · les boucliers de Brave ' + (plugin ? 'allumés' : '(sur l\'iPhone)') + '</p>'
      + (favoris.length ? '<h3>◇ favoris</h3><div class="px-nv-liste">' + favoris.slice(0, 12).map(x => lien(x)).join('') + '</div>' : '')
      + (histo.length ? '<h3>⧗ récemment</h3><div class="px-nv-liste">' + histo.slice(0, 12).map(x => lien(x)).join('') + '</div>' : '')
      + (!favoris.length && !histo.length ? '<p class="px-sous">tape une adresse ou ce que tu cherches : Brave Search, sans pub ni traqueur.</p>' : '')
      + '<p class="px-nv-actions"><button type="button" data-nv="prive">⊘ onglet privé</button>' + (histo.length ? ' <button type="button" data-nv="oublier">effacer l\'historique</button>' : '') + '</p></div>';
  }
  function peindre() {
    if (!hote) return;
    const o = onglet(courant), ong = hote.querySelector('[data-nv-onglets]'), page = hote.querySelector('[data-nv-page]'), m = hote.querySelector('[data-nv-msg]');
    if (m) m.hidden = true;
    if (ong) ong.innerHTML = onglets.map(x => '<button type="button" data-nv-onglet="' + esc(x.id) + '"' + (x.id === courant ? ' class="on"' : '') + '>' + (x.prive ? '⊘ ' : '◎ ') + esc((x.titre || siteDe(x.url) || 'nouvel onglet').slice(0, 24)) + '</button>').join('') + '<button type="button" data-nv="nouveau" aria-label="nouvel onglet">＋</button>';
    if (page) { const vide = !o || !o.url || !plugin; page.classList.toggle('px-nv-vide', vide); page.innerHTML = vide ? accueilHtml() + (o && o.url && !plugin ? '<p class="px-sous">◎ ' + esc(siteDe(o.url)) + ' s\'est ouvert dans le navigateur du système</p>' : '') : ''; }
    peindreBarre();
  }

  function mount(h) {
    hote = h;
    // (0.99.94, RS-7 : « mets la barre de recherche en bas de l'écran, c'est plus simple pour moi ») la page en haut, puis les onglets et la barre EN BAS,
    // sous le pouce, juste au-dessus des koins
    h.innerHTML = '<div class="px-page px-nv"><div class="px-nv-page" data-nv-page></div>'
      + '<i class="px-nv-progres" data-nv-progres hidden></i><p class="px-nv-msg" data-nv-msg hidden></p><nav class="px-nv-onglets" data-nv-onglets></nav>'
      + '<div class="px-nv-barre"><button type="button" data-nv="retour" aria-label="retour">‹</button><button type="button" data-nv="avant" aria-label="avant">›</button>'
      + '<input data-nv-adresse type="search" inputmode="url" enterkeyhint="go" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="chercher ou une adresse">'
      + '<button type="button" data-nv="bouclier" aria-label="boucliers">◈</button><button type="button" data-nv="favori" aria-label="favori">◇</button><button type="button" data-nv="recharger" aria-label="recharger">↻</button></div></div>';
    h.addEventListener('focusin', (e) => { const a = e.target.closest('[data-nv-adresse]'); const o = onglet(courant); if (a && o && o.url) { a.value = o.url; a.select(); } });
    h.addEventListener('focusout', (e) => { if (e.target.closest('[data-nv-adresse]')) W.setTimeout(peindreBarre, 0); });
    h.addEventListener('keydown', (e) => { const a = e.target.closest('[data-nv-adresse]'); if (!a || e.key !== 'Enter') return; e.preventDefault(); const t = a.value; a.blur(); aller(t); });
    h.addEventListener('click', (e) => {
      const va = e.target.closest('[data-nv-va]'); if (va) { aller(va.getAttribute('data-nv-va')); return; }
      const og = e.target.closest('[data-nv-onglet]'); if (og) { courant = og.getAttribute('data-nv-onglet'); vibrer('selection'); peindre(); return; }
      const b = e.target.closest('[data-nv]'); if (!b) return; const k = b.getAttribute('data-nv'), o = onglet(courant);
      if (k === 'nouveau') nouvelOnglet(); else if (k === 'prive') nouvelOnglet(true);
      else if (k === 'bouclier') basculerBoucliers(); else if (k === 'favori') basculerFavori();
      else if (k === 'oublier') { histo = []; garder('historique', histo); peindre(); }
      else if (o && o.natif && plugin && ['retour', 'avant', 'recharger'].includes(k)) plugin.geste({ id: o.id, quoi: k }).catch(() => {});
      else if (k === 'retour' && o && o.url && !o.natif) { fermerOnglet(o.id); }
    });
    // un appui long sur un onglet le ferme
    let t = 0; h.addEventListener('pointerdown', (e) => { const og = e.target.closest('[data-nv-onglet]'); if (!og) return; t = W.setTimeout(() => { fermerOnglet(og.getAttribute('data-nv-onglet')); vibrer('selection'); }, 650); });
    for (const ev of ['pointerup', 'pointercancel', 'pointermove']) h.addEventListener(ev, () => W.clearTimeout(t));
    const ro = W.ResizeObserver ? new W.ResizeObserver(planifier) : null; if (ro) ro.observe(h);
    const mo = W.MutationObserver ? new W.MutationObserver(planifier) : null; if (mo) mo.observe(D.documentElement, { attributes: true, attributeFilter: ['class'] });
    const evs = [[W, 'resize'], [W, 'ploxi0n:courant'], [W.visualViewport, 'resize'], [W.visualViewport, 'scroll'], [D, 'visibilitychange']].filter(x => x[0]);
    for (const [c, ev] of evs) c.addEventListener(ev, planifier);
    charge.then(() => { if (hote === h) { ecouter(); peindre(); } });
    return { unmount() { if (ro) ro.disconnect(); if (mo) mo.disconnect(); for (const [c, ev] of evs) c.removeEventListener(ev, planifier); hote = null; if (plugin) for (const o of onglets) if (o.natif) plugin.poser({ id: o.id, visible: false }).catch(() => {}); h.innerHTML = ''; } };
  }
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.navigateur = { manifest: { id: 'navigateur', name: 'Navigateur', icon: '◎' }, mount }; }
  return { mount, aller, nouvelOnglet, fermerOnglet, onglets: () => onglets.map(o => ({ ...o })), courant: () => courant, charge, poser,
    ploxion: { id: 'navigateur', nom: 'Navigateur', icone: '◎', interne: true, cat: 'outils', description: 'Le web dans ploxi0n : les boucliers de Brave (pubs, traqueurs, HTTPS, GPC), Brave Search, tes onglets et tes favoris' } };
}
