// ▦ LE PLOXION GALERIE (0.99.74, RS-7 : « pas que les contacts de l'iPhone, je veux aussi voir toute ma galerie »). Toute la photothèque de
// l'iPhone (PloxiGalerie : Photos d'iOS, en lecture) dans le xerboxion :
//   - la grille par mois, les plus récentes d'abord ; les vignettes chargées seulement quand elles passent à l'écran (par paquets de 60) ;
//   - les puces : tout · vidéos · favoris · avec un lieu · « ce jour-là » (le même jour, les années d'avant) ;
//   - en grand : glisser ou ‹ › ; la date, le lieu (⌖ Plans) ; ⇪ partager ; ⬡ dans mon boxion (connecté : le FS du labo, Photos/).
// Les photos restent dans Photos : la galerie ne modifie rien, ne supprime rien, n'envoie rien sans ton geste.
// Les fonctions pures (grouper, filtrer, ceJourLa) sont testées (tests/galerie.test.mjs).
// ◈ (29.11, RS-7 « dans la galerie de ploxi0n je veux avoir aussi la détection de glyphes ») : la puce « glyphes » regarde tes photos, les plus
// récentes d'abord, DANS le téléphone (le bion jOSCahier3D du labo : un dessin au stylo sur papier, là où les traits s'emboîtent) et ne garde que
// celles où il y a des glyphes ; en grand, « ◭ 3d » lève le glyphe de la photo. Ce qui a été regardé reste noté (localStorage) : rien n'est revu.

import { direRefus } from '../app/refus.js';
import { plugion, imageDe } from '../natif/plugion.js';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const PUCES = [['tout', '▦', 'tout'], ['videos', '▷', 'vidéos'], ['favoris', '♥', 'favoris'], ['lieux', '⌖', 'avec un lieu'], ['cejour', '◷', 'ce jour-là'], ['glyphes', '◈', 'glyphes']];
const PAGE = 1500, PAR_DESSIN = 240, PAQUET = 60;

/** « ce jour-là » : même jour et même mois, une année d'avant */
export function ceJourLa(t, maintenant) { const d = new Date(t), m = new Date(maintenant); return d.getDate() === m.getDate() && d.getMonth() === m.getMonth() && d.getFullYear() < m.getFullYear(); }
/** filtrer les éléments selon la puce */
export function filtrer(items, puce, maintenant = Date.now(), glyphes = null) {
  if (puce === 'glyphes') return items.filter(x => x.type !== 'video' && glyphes && glyphes.has(x.id));
  if (puce === 'videos') return items.filter(x => x.type === 'video');
  if (puce === 'favoris') return items.filter(x => x.fav);
  if (puce === 'lieux') return items.filter(x => Number.isFinite(x.lat) && Number.isFinite(x.lng));
  if (puce === 'cejour') return items.filter(x => ceJourLa(x.t, maintenant));
  return items;
}
/** grouper par mois (les éléments arrivent déjà du plus récent au plus ancien) → [{ cle, titre, debut }] (debut : l'index du premier) */
export function grouper(items, puce) {
  const out = []; let der = '';
  items.forEach((x, i) => { const d = new Date(x.t), k = puce === 'cejour' ? String(d.getFullYear()) : d.getFullYear() + '-' + d.getMonth();
    if (k !== der) { der = k; out.push({ cle: k, debut: i, titre: puce === 'cejour' ? 'il y a ' + (new Date().getFullYear() - d.getFullYear()) + ' an' + (new Date().getFullYear() - d.getFullYear() > 1 ? 's' : '') + ' · ' + d.getFullYear() : d.toLocaleDateString('fr-CH', { month: 'long', year: 'numeric' }) }); } });
  return out;
}

/**
 * plugin : PloxiGalerie (lister, vignettes, original) ou null ; convertir(chemin) → une adresse pour <img>/<video> (Capacitor.convertFileSrc) ;
 * partager(File) ; versBoxion(File, chemin) → bool | null ; carte({ lat, lng }) ; maintenant()
 */
/** ce qui a été regardé : { id: nombre de glyphes (0 = aucun) } ; les plus anciens oubliés au-delà de max */
export function noterVu(vus, id, n, max = 20000) { vus[id] = n; const k = Object.keys(vus); if (k.length > max) for (const x of k.slice(0, k.length - max)) delete vus[x]; return vus; }
/** les photos à regarder : des images, pas encore vues, dans l'ordre (les plus récentes d'abord) */
export function aRegarder(items, vus, n) { const out = []; for (const x of items) { if (x.type !== 'video' && !(x.id in vus)) { out.push(x); if (out.length >= n) break; } } return out; }

/**
 * glyphesBion() → Promise<jOSCahier3D> (le bion du labo, /px/bion-app/jOSCahier3D.js) ; analyser(dataUrl) → Promise<{ dessin, zones }> (par défaut : le bion)
 */
export function creerGalerie({ W = globalThis.window, plugin = null, convertir = (c) => c, partager = null, versBoxion = null, carte = null, vibrer = () => {}, maintenant = () => Date.now(), glyphesBion = null, analyser = null } = {}) {
  const D = W.document;
  let items = [], total = 0, limite = false, charge = false, erreur = '', puce = 'tout', vus = [], montres = 0, grand = -1, peindre = () => {};
  const cssEsc = (s) => (W.CSS && W.CSS.escape ? W.CSS.escape(s) : String(s).replace(/["\\]/g, '\\$&'));
  const vign = new Map();   // id → data: URL (les 900 dernières)
  const garderVign = (id, u) => { vign.set(id, u); if (vign.size > 900) vign.delete(vign.keys().next().value); };
  // ---- ◈ les glyphes de tes photos ----
  const K_GLY = 'xb:galerie:glyphes';
  let vusG = {}; try { vusG = JSON.parse(W.localStorage.getItem(K_GLY) || '{}') || {}; } catch (e) { vusG = {}; }
  const avecGlyphes = () => new Set(Object.keys(vusG).filter(id => vusG[id] > 0));
  let chercheG = false, garderT = 0;
  const garderG = () => { W.clearTimeout(garderT); garderT = W.setTimeout(() => { try { W.localStorage.setItem(K_GLY, JSON.stringify(vusG)); } catch (e) { /* plein */ } }, 800); };
  const analyse = analyser || (async (u) => {
    const G = await glyphesBion(); const img = new W.Image();
    await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = u; });
    return G.glyphes(img, { taille: 800 });
  });
  async function chercherGlyphes() {
    if (chercheG || !plugin || (!glyphesBion && !analyser)) return; chercheG = true;
    try {
      while (puce === 'glyphes' && !(W.document && W.document.hidden)) {
        const lot = aRegarder(items, vusG, 4); if (!lot.length) break;
        const r = await plugin.vignettes({ ids: lot.map(x => x.id), taille: 800 }); const v = (r && r.vignettes) || {};
        for (const x of lot) {
          let n = 0; try { const b = v[x.id]; if (b) { const g = await analyse('data:image/jpeg;base64,' + b); n = g && g.dessin ? (g.zones || []).length : 0; } } catch (e) { n = 0; }
          noterVu(vusG, x.id, n);
          await new Promise(ok => W.setTimeout(ok, 0));   // laisser respirer la page
        }
        garderG(); peindre('glyphes');
      }
    } catch (e) { /* la suite à la prochaine ouverture de la puce */ } finally { chercheG = false; W.clearTimeout(garderT); try { W.localStorage.setItem(K_GLY, JSON.stringify(vusG)); } catch (e) { /* plein */ } peindre('glyphes'); }
  }
  async function charger() {
    if (charge || !plugin) return; charge = true;
    try {
      let debut = 0;
      for (;;) {
        const r = await plugin.lister({ debut, n: PAGE }); total = (r && r.total) || 0; limite = !!(r && r.limite);
        const l = (r && r.items) || []; items = items.concat(l); debut += l.length; peindre(true);
        if (!l.length || debut >= total) break;
      }
    } catch (e) { erreur = direRefus(e, 'tes photos', 'Photos'); peindre(true); }
  }
  // les vignettes : une file, des paquets de 60, seulement celles à l'écran
  let file = [], enCours = false;
  async function vider() {
    if (enCours || !file.length || !plugin) return; enCours = true;
    try {
      while (file.length) {
        const ids = file.splice(0, PAQUET).filter(id => !vign.has(id)); if (!ids.length) continue;
        const r = await plugin.vignettes({ ids, taille: 240 }); const v = (r && r.vignettes) || {};
        for (const [id, b] of Object.entries(v)) { const u = 'data:image/jpeg;base64,' + b; garderVign(id, u); for (const im of D.querySelectorAll('[data-g-id="' + cssEsc(id) + '"] img')) im.src = u; }
      }
    } catch (e) { /* la suite au prochain défilement */ } finally { enCours = false; }
  }
  const demander = (id) => { if (!vign.has(id) && !file.includes(id)) { file.push(id); W.setTimeout(vider, 30); } };

  function mount(hote) {
    let vivant = true, obs = null, fin = null;
    hote.innerHTML = '<div class="px-page px-gl"><p class="px-grave">▦ galerie</p><nav class="px-gl-puces" data-gl-puces></nav><p class="px-sous" data-gl-info></p><div data-gl-corps></div><div class="px-gl-fin" data-gl-fin></div></div>';
    const $ = (s) => hote.querySelector(s);
    if (W.IntersectionObserver) obs = new W.IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { const id = e.target.getAttribute('data-g-id'); if (id) { demander(id); obs.unobserve(e.target); } } }, { root: null, rootMargin: '600px 0px' });
    const cellule = (x, i) => { const u = vign.get(x.id); return '<button type="button" class="px-gl-c" aria-label="' + (x.type === 'video' ? 'vidéo' : 'photo') + (x.t ? ' du ' + new Date(x.t).toLocaleDateString('fr-CH', { day: 'numeric', month: 'long', year: 'numeric' }) : '') + '" data-g-i="' + i + '" data-g-id="' + esc(x.id) + '"><img alt=""' + (u ? ' src="' + u + '"' : '') + '>' + (x.type === 'video' ? '<span class="px-gl-v">▷ ' + Math.round(x.duree || 0) + ' s</span>' : '') + (x.fav ? '<span class="px-gl-f">♥</span>' : '') + '</button>'; };
    function ajouter() {   // les cellules suivantes, PAR_DESSIN à la fois (une galerie de 30 000 photos ne met pas 30 000 boutons d'un coup)
      const corps = $('[data-gl-corps]'), grp = grouper(vus, puce), jusqu = Math.min(vus.length, montres + PAR_DESSIN); let html = '';
      for (let i = montres; i < jusqu; i++) { const g = grp.find(g => g.debut === i); if (g) html += (i ? '</div>' : '') + '<h3 class="px-gl-m">' + esc(g.titre) + '</h3><div class="px-gl-g">'; else if (i === montres && montres) html += '<div class="px-gl-g">'; html += cellule(vus[i], i); }
      if (html) html += '</div>';
      corps.insertAdjacentHTML('beforeend', html); montres = jusqu;
      if (obs) for (const c of corps.querySelectorAll('.px-gl-c:not([data-vu])')) { c.setAttribute('data-vu', '1'); if (!vign.has(c.getAttribute('data-g-id'))) obs.observe(c); }
      else for (const x of vus.slice(Math.max(0, montres - PAR_DESSIN), montres)) demander(x.id);
    }
    peindre = (tout) => {
      if (!vivant) return;
      $('[data-gl-puces]').innerHTML = PUCES.map(([k, g, n]) => '<button type="button" data-gl-puce="' + k + '"' + (k === puce ? ' class="on"' : '') + '>' + g + ' ' + esc(n) + '</button>').join('');
      const nVus = Object.keys(vusG).length, nImg = items.filter(x => x.type !== 'video').length;
      $('[data-gl-info]').textContent = puce === 'glyphes' && plugin ? '◈ ' + avecGlyphes().size + ' photo' + (avecGlyphes().size > 1 ? 's' : '') + ' avec des glyphes · ' + Math.min(nVus, nImg) + ' / ' + nImg + ' regardées' + (chercheG ? ' · je regarde…' : '') + ' (dans le téléphone, rien ne part)' : !plugin ? 'la galerie de l\'iPhone : dans l\'app sur l\'iPhone' : erreur ? erreur
        : !items.length && !total ? (charge ? 'je lis Photos…' : '') : (filtrer(items, puce, maintenant()).length + ' / ' + total + (limite ? ' · accès limité : Réglages › ploxi0n › Photos › Toutes les photos' : '') + (items.length < total ? ' · je lis encore…' : ''));
      if (tout === 'glyphes' && puce === 'glyphes') { const avant = vus.length; vus = filtrer(items, puce, maintenant(), avecGlyphes()); if (vus.length !== avant) { $('[data-gl-corps]').innerHTML = ''; montres = 0; ajouter(); } }
      if (tout === true || tout === 'puce') { vus = filtrer(items, puce, maintenant(), avecGlyphes()); if (tout === 'puce' || montres === 0 || montres < PAR_DESSIN) { $('[data-gl-corps]').innerHTML = ''; montres = 0; ajouter(); } }
      if (!vus.length && plugin && charge && items.length) $('[data-gl-corps]').innerHTML = '<p class="px-sous">' + (puce === 'cejour' ? 'aucune photo ce jour-là, les années d\'avant' : puce === 'glyphes' ? (chercheG ? 'je regarde tes photos…' : 'pas encore de glyphe dans tes photos') : 'rien ici') + '</p>';
    };
    if (W.IntersectionObserver) { fin = new W.IntersectionObserver((es) => { if (es.some(e => e.isIntersecting) && montres < vus.length) ajouter(); }, { rootMargin: '900px 0px' }); fin.observe($('[data-gl-fin]')); }
    hote.addEventListener('click', (e) => {
      const p = e.target.closest('[data-gl-puce]'); if (p) { puce = p.getAttribute('data-gl-puce'); vibrer('selection'); peindre('puce'); if (puce === 'glyphes') chercherGlyphes(); return; }
      const c = e.target.closest('[data-g-i]'); if (c) { vibrer('fx-arrivee'); ouvrirGrand(+c.getAttribute('data-g-i')); }
    });
    peindre(true); charger();
    return { unmount() { vivant = false; if (obs) obs.disconnect(); if (fin) fin.disconnect(); fermerGrand(); peindre = () => {}; hote.innerHTML = ''; } };
  }

  // ---- en grand ----------------------------------------------------------------------------------------------------------------------
  let voile = null, courantF = null, decoupe = '';
  function fermerGrand() { if (voile) { voile.remove(); voile = null; } grand = -1; courantF = null; }
  async function ouvrirGrand(i) {
    const x = vus[i]; if (!x) return; grand = i; courantF = null; zonesGrand = null;
    if (!voile) {
      voile = D.createElement('div'); voile.className = 'px-gl-grand'; D.body.appendChild(voile);
      let x0 = null;
      voile.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
      voile.addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 60 && !e.target.closest('button,video')) ouvrirGrand(grand + (dx < 0 ? 1 : -1)); });
      voile.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-glg]'); if (!b) return; const k = b.getAttribute('data-glg'), y = vus[grand];
        if (k === 'fermer') { fermerGrand(); return; }
        if (k === 'av' || k === 'ap') { ouvrirGrand(grand + (k === 'ap' ? 1 : -1)); return; }
        if (k === 'carte' && carte && y) { carte({ lat: y.lat, lng: y.lng, nom: 'photo du ' + new Date(y.t).toLocaleDateString('fr-CH') }); return; }
        if (k === 'g3d' && glyphesBion) { ouvrir3D(b.getAttribute('data-z')); return; }
        if (k === 'detourer') { const m = voile.querySelector('[data-glg-media] img:not(.flou)'), D1 = plugion('papier', W); if (!m || !D1) { info('la photo arrive…'); return; } info('◩ je cherche les bords…');
          try { const r = await D1.detourer({ image: await imageDe(m.src, { W, max: 2000, qualite: 0.92 }) }); decoupe = r.base64; m.src = 'data:image/png;base64,' + decoupe; m.classList.add('damier'); b.setAttribute('data-glg', 'garder-decoupe'); b.textContent = '⤓ dans Photos'; info('◩ ' + r.l + ' × ' + r.h); vibrer('succes'); } catch (er) { info('⚠ ' + ((er && er.message) || er)); } return; }
        if (k === 'garder-decoupe') { try { await plugion('papier', W).garder({ image: decoupe }); info('✓ dans Photos'); vibrer('succes'); } catch (er) { info('⚠ ' + ((er && er.message) || er)); } return; }
        const f = await fichier(); if (!f) { info('pas encore lue'); return; }
        if (k === 'partager' && partager) { try { await partager(f); } catch (er) { /* annulé */ } return; }
        if (k === 'boxion' && versBoxion) { info('j\'envoie…'); const ok = await versBoxion(f, 'Photos/' + f.name).catch(() => false); info(ok === null ? 'pas de boxion relié' : ok ? '⬡ dans ton boxion (Photos)' : 'pas envoyée'); vibrer(ok ? 'succes' : 'erreur'); }
      });
    }
    const date = new Date(x.t), lieu = Number.isFinite(x.lat);
    voile.innerHTML = '<div class="px-gl-g-haut"><button type="button" data-glg="fermer">✕</button><span>' + esc(date.toLocaleDateString('fr-CH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + date.toLocaleTimeString('fr-CH', { hour: '2-digit', minute: '2-digit' })) + '</span></div>'
      + '<div class="px-gl-g-media" data-glg-media>' + (vign.get(x.id) ? '<img class="flou" src="' + vign.get(x.id) + '" alt="">' : '') + '</div>'
      + '<div class="px-gl-g-bas"><button type="button" data-glg="av">‹</button>' + (lieu ? '<button type="button" data-glg="carte">⌖ lieu</button>' : '') + (partager ? '<button type="button" data-glg="partager">⇪ partager</button>' : '') + (x.type !== 'video' && plugion('papier', W) ? '<button type="button" data-glg="detourer">◩ détourer</button>' : '') + (versBoxion ? '<button type="button" data-glg="boxion">⬡ boxion</button>' : '') + (glyphesBion && x.type !== 'video' ? '<button type="button" data-glg="g3d">◭ 3d</button>' : '') + '<button type="button" data-glg="ap">›</button></div><div class="px-gl-g-bas" data-glg-zones></div><p class="px-gl-g-info" data-glg-info></p>';
    if (!plugin) return;
    try {
      const r = await plugin.original({ id: x.id }); if (grand !== i || !voile) return;
      const src = convertir(r.chemin), m = voile.querySelector('[data-glg-media]');
      m.innerHTML = r.type === 'video' ? '<video src="' + esc(src) + '" controls playsinline autoplay></video>' : '<img src="' + esc(src) + '" alt="">';
      courantF = { src, nom: String(r.chemin).split('/').pop(), type: r.type };
    } catch (e) { info((e && e.message) || 'cette photo ne s\'ouvre pas'); }
  }
  const info = (t) => { const p = voile && voile.querySelector('[data-glg-info]'); if (p) p.textContent = t; };
  // ◭ le glyphe de la photo en 3D : les zones calculées sur l'image entière (la vignette est un carré recadré), la plus forte d'abord
  let zonesGrand = null;
  async function ouvrir3D(z) {
    const m = voile && voile.querySelector('[data-glg-media] img:not(.flou)'); if (!m || !m.complete || !m.naturalWidth) { info('la photo arrive…'); return; }
    try {
      const G = await glyphesBion(); info('◈ je cherche les glyphes…');
      if (!zonesGrand) { const g = G.glyphes(m); zonesGrand = g.dessin ? g.zones : []; }
      const i = Math.max(0, Math.min(zonesGrand.length - 1, +z || 0)), zone = zonesGrand[i];
      const r = voile.querySelector('[data-glg-zones]'); if (r) r.innerHTML = zonesGrand.length > 1 ? zonesGrand.map((x, j) => '<button type="button" data-glg="g3d" data-z="' + j + '"' + (j === i ? ' class="on"' : '') + '>◭ ' + (j + 1) + '</button>').join('') : '';
      info(zonesGrand.length ? zonesGrand.length + ' glyphe' + (zonesGrand.length > 1 ? 's' : '') + ' dans cette photo' : 'pas de glyphe trouvé : toute la photo en 3d');
      G.ouvrir(zone ? G.decouper(m, zone) : m, { titre: zone ? '◭ glyphe ' + (i + 1) : '◭ la photo en 3d' });
    } catch (e) { info('le 3d ne répond pas'); }
  }
  async function fichier() {
    if (!courantF) return null;
    try { const b = await (await W.fetch(courantF.src)).blob(); return new W.File([b], courantF.nom, { type: b.type || (courantF.type === 'video' ? 'video/quicktime' : 'image/jpeg') }); } catch (e) { return null; }
  }

  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.galerie = { manifest: { id: 'galerie', name: 'Galerie', icon: '▦' }, mount }; }
  return { mount, charger, items: () => items.slice(), total: () => total, ouvrirGrand, fermerGrand,
    ploxion: { id: 'galerie', nom: 'Galerie', icone: '▦', interne: true, description: 'Toute ta galerie (photos et vidéos de l\'iPhone) dans le xerboxion : par mois, ce jour-là, en grand, dans ton boxion' } };
}
