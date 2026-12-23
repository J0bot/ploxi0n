// @bion scanner — pointer un objet : ce que c'est, tout ce qu'on en sait, comment s'en servir, le réparer ; et lui apprendre les tiens | api: creerScanner
// ◎ (2.0.8, RS-7 22.12 : « il faut que le téléphone ça soit genre un appareil scanner qui détecte les objets et trouve les instructions pour n'importe quoi et
// donne toutes les infos d'un objet, c'est un xerbion de zinzin »). Composé :
//   les yeux    src/natif/oeil.js : sur le téléphone, sans réseau ; aucune image ne sort jamais
//   le cerveau  rust/ploxi-coeur/src/objet.rs : croise le code, l'étiquette, ce qui se voit et ce que tu as appris ; plusieurs regards d'accord, ou « je ne sais pas »
//   le monde    src/lot/scanner-sources.js : quand tu le demandes, un NOM part (jamais l'image) vers Wikipédia, Open Food Facts, Open Library, iFixit
//   ta mémoire  l'espace « objets » du téléphone : un nom, l'empreinte, ta note. Appris une fois, il le reconnaît
// La caméra ne s'allume que par ton geste, et s'éteint dès qu'il a trouvé, qu'on s'en va, ou au bout d'une minute.
import { glyphe } from '../app/glyphes.js';
import { MAGASIN } from '../app/magasin.js';
import { lienNotice } from './scanner-sources.js';
import { creerPapier } from './papier.js';
import { plugion } from '../natif/plugion.js';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const SORTES = { connu: 'à toi', livre: 'un livre', produit: 'un produit', modele: 'un appareil', chose: 'une chose', marque: 'une marque', inconnu: 'je ne sais pas' };
const MAX_REGARDS = 5, VEILLE = 60e3;

/** coeur() → Promise<{ appel }> ; oeil : creerOeil ; sources : creerSourcesObjet ; boxion ; ouvrirLien(url) ; tsoin({ texte, ploxion }) */
export function creerScanner({ W = globalThis.window, coeur, oeil, sources, boxion, ouvrirLien = () => {}, tsoin = async () => {}, vibrer = () => {}, maintenant = () => Date.now(), reparerIci = !MAGASIN, apercu = null }) {
  const D = W && W.document;
  async function mesObjets() { const l = await boxion.list('objets').catch(() => []), out = []; for (const { key } of l) { const o = await boxion.get('objets', key).catch(() => null); if (o && o.nom) out.push({ id: key, ...o }); } return out; }
  /** apprendre : un nom, des empreintes (huit au plus, les dernières) ; le même nom complète le même objet */
  async function apprendre(nom, vs, plus = {}) { const n = String(nom || '').trim().slice(0, 80); if (!n) throw new Error('donne-lui un nom'); const deja = (await mesObjets()).find((o) => o.nom.toLowerCase() === n.toLowerCase()), id = deja ? deja.id : 'o' + maintenant().toString(36) + Math.random().toString(36).slice(2, 5), { id: _, ...avant } = deja || {}; await boxion.put('objets', id, { ...avant, ...plus, nom: n, vs: [...((deja && deja.vs) || []), ...vs.filter(Boolean)].slice(-8), le: (deja && deja.le) || maintenant() }); return id; }

  function monter(h) {
    let vivant = true, C = null, flux = null, regards = [], cru = null, objets = [], boucle = 0, depuis = 0, dit = '', dernier = '', fige = false, feuille = '', enVol = false, decoupe = '';
    const papier = creerPapier({ W, apercu, tsoin: (t) => tsoin({ ...t, ploxion: 'scanner' }), surChange: () => peindre() });   // ▤ (2.2.0)
    h.innerHTML = '<div class="px-sc"><div class="px-sc-vue"><video data-sc-video playsinline muted></video><canvas data-sc-image hidden></canvas><svg viewBox="-50 -58 100 116" aria-hidden="true"><path d="M0-54 47-27V27L0 54-47 27V-27Z"/><path d="M0-36 31-18V18L0 36-31 18V-18Z"/></svg><p data-sc-vif aria-live="polite"></p></div><div class="px-sc-bas" data-sc-bas></div></div>';
    const $ = (s) => h.querySelector(s), video = $('[data-sc-video]'), image = $('[data-sc-image]'), bas = $('[data-sc-bas]'), vif = $('[data-sc-vif]'), vue = $('.px-sc-vue');
    const b = (a, t, c = '', x = '') => '<button type="button" data-sc="' + a + '"' + (c ? ' class="' + c + '"' : '') + x + '>' + t + '</button>';

    // ---- la caméra : par ton geste, et pas plus longtemps que nécessaire ----
    function eteindre() { W.clearTimeout(boucle); if (flux) for (const t of flux.getTracks()) { try { t.stop(); } catch (e) { /* */ } } flux = null; try { video.srcObject = null; } catch (e) { /* */ } vue.classList.remove('vif'); }
    function figer(source) { const l = source.videoWidth || source.naturalWidth || source.width, k = source.videoHeight || source.naturalHeight || source.height; if (!l) return; image.width = l; image.height = k; const g = image.getContext && image.getContext('2d'); if (g) g.drawImage(source, 0, 0); image.hidden = false; video.hidden = true; }
    async function allumer() {
      eteindre(); regards = []; cru = null; feuille = ''; dit = ''; dernier = ''; fige = false; image.hidden = true; video.hidden = false; vif.textContent = 'j\'ouvre les yeux…'; peindre(true);
      try { flux = await W.navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } } }); if (!vivant) { eteindre(); return; } video.srcObject = flux; await video.play(); vue.classList.add('vif'); await oeil.ouvrir(); objets = await mesObjets(); depuis = maintenant(); vif.textContent = 'montre-moi un objet'; tourner(); }
      catch (e) { eteindre(); dit = /NotAllowed|Permission/i.test(String(e && (e.name || e))) ? 'la caméra est refusée : Réglages › ploxi0n › Appareil photo' : '⚠ ' + String((e && e.message) || e); vif.textContent = ''; peindre(); }
    }
    async function tourner() {
      if (!vivant || !flux || fige) return; if (D.hidden || maintenant() - depuis > VEILLE) { eteindre(); vif.textContent = 'je me suis rendormi'; peindre(); return; }
      if (video.readyState >= 2 && !enVol) { enVol = true; try { await voir(video); } catch (e) { vif.textContent = '⚠ ' + String((e && e.message) || e).slice(0, 90); } enVol = false; }
      if (vivant && flux && !fige) boucle = W.setTimeout(tourner, 220);
    }
    async function voir(source) {
      const r = await oeil.regarder(source); if (!vivant) return; const k = r.v && objets.length ? C.appel('objet.reconnaitre', { v: r.v, connus: objets.map((o) => ({ id: o.id, nom: o.nom, vs: o.vs || [] })) }) : { net: false, l: [] }; regards = [...regards, { ...r, connus: k.net ? [k.l[0]] : [] }].slice(-MAX_REGARDS);
      const c = C.appel('objet.croire', { regards: regards.map(({ v, ...x }) => x) }); vif.textContent = c.quoi === 'inconnu' ? ((c.sinon || []).slice(0, 2).map((x) => x.nom + ' ?').join('  ') || 'je regarde…') : c.nom;
      // deux fois de suite la même chose : trouvé (un code vérifié : tout de suite)
      const cle = c.quoi + c.nom, sur = c.quoi === 'livre' || c.quoi === 'produit' || (cle === dernier && c.quoi !== 'inconnu' && c.quoi !== 'marque' && regards.length >= 3); dernier = cle; cru = c; if (sur) trouver(source);
    }
    function trouver(source) { fige = true; figer(source); eteindre(); vif.textContent = ''; vibrer('succes'); peindre(); }

    // ---- la fiche ----
    function peindre(attend = false) {
      if (!vivant) return; if (papier.ouvert()) { bas.innerHTML = papier.html(); return; } if (attend || (flux && !fige)) { bas.innerHTML = b('arreter', 'c\'est bon, dis-moi ce que tu vois', 'p'); return; }
      if (!cru || (!fige && !regards.length)) { bas.innerHTML = '<p class="px-sc-t">Montre-moi un objet</p><p class="px-sous">Je le reconnais ici, sur ton téléphone. Aucune image ne sort. Son étiquette ou son code m\'aident beaucoup.</p>' + (dit ? '<p class="px-sous">' + esc(dit) + '</p>' : '') + b('allumer', 'ouvrir l\'œil', 'p') + (papier.dispo() ? b('papier', 'une feuille de papier') : '') + '<label class="px-sc-photo">une photo<input type="file" accept="image/*" data-sc-photo></label>' + (objets.length ? '<p class="px-sous">Je connais ' + objets.length + ' objet' + (objets.length > 1 ? 's' : '') + ' à toi : ' + objets.slice(0, 8).map((o) => esc(o.nom)).join(', ') + (objets.length > 8 ? '…' : '') + '</p>' : ''); return; }
      const c = cru, ne = c.quoi === 'inconnu', o = c.quoi === 'connu' && objets.find((x) => x.id === c.id);
      bas.innerHTML = '<p class="px-sc-s">' + SORTES[c.quoi] + (ne ? '' : ' · sûr à ' + Math.round(c.sur * 100) + ' %') + '</p><p class="px-sc-t">' + (ne ? 'Je ne sais pas encore' : esc(c.nom)) + '</p><p class="px-sous">' + esc(c.pourquoi) + '</p>' + (o && o.note ? '<p class="px-sc-note">' + esc(o.note) + '</p>' : '')
        + ((c.sinon || []).filter((x) => x.nom !== c.nom).length ? '<div class="px-sc-puces">' + (c.sinon || []).filter((x) => x.nom !== c.nom).map((x) => b('plutot', esc(x.nom) + ' ?', '', ' data-n="' + esc(x.nom) + '" data-en="' + esc(x.en) + '"')).join('') + '</div>' : '')
        + (ne ? '' : '<div class="px-bd-l">' + b('infos', 'tout savoir', 'p') + b('servir', 's\'en servir') + b('reparer', 'le réparer') + '</div>')
        + (ecrit().length || plugion('papier', W) ? '<div class="px-bd-l">' + (ecrit().length && plugion('langue', W) ? b('traduire', 'traduire ce qui est écrit') : '') + (plugion('papier', W) ? b('detourer', 'le détourer') : '') + '</div>' : '')
        + (feuille ? '<div class="px-sc-feuille">' + feuille + '</div>' : '')
        + '<form class="px-bd-l" data-sc-apprendre><input type="text" maxlength="80" autocomplete="off" placeholder="' + (ne ? 'dis-moi ce que c\'est' : 'donne-lui un nom') + '" aria-label="lui donner un nom"><button type="submit">apprendre</button></form>' + (o ? '<form class="px-bd-l" data-sc-note><input type="text" maxlength="300" autocomplete="off" placeholder="une note : où il est rangé, ses piles…" value="' + esc(o.note || '') + '" aria-label="ta note"><button type="submit">noter</button></form>' : '')
        + (dit ? '<p class="px-sous">' + esc(dit) + '</p>' : '') + '<div class="px-bd-l">' + b('allumer', 'un autre objet') + (ne ? '' : b('garder', 'garder ce tsoin')) + (o ? b('oublier', 'l\'oublier', 'danger') : '') + '</div>';
    }
    /** ce qui est écrit dessus, vu par les yeux du téléphone */
    const ecrit = () => { const m = new Map(); for (const r of regards) for (const t of r.textes || []) if (/\p{L}{2}/u.test(t)) m.set(t, 1); return [...m.keys()].slice(0, 30); };
    const carte = (x) => '<article>' + (x.image ? '<img src="' + esc(x.image) + '" alt="" referrerpolicy="no-referrer" loading="lazy">' : '') + '<h4>' + esc(x.titre) + '</h4>' + (x.texte ? '<p>' + esc(x.texte) + '</p>' : '') + (x.faits || []).map(([k, v]) => '<p><small>' + esc(k) + '</small> ' + esc(v) + '</p>').join('') + (x.lien ? b('lien', 'source : ' + esc(x.source), '', ' data-u="' + esc(x.lien) + '"') : '') + '</article>';
    const guideHtml = (g) => '<article><h4>' + esc(g.titre) + '</h4><p><small>' + [g.difficulte, g.temps].filter(Boolean).map(esc).join(' · ') + '</small></p>' + (g.outils.length ? '<p><small>il te faut</small> ' + g.outils.map(esc).join(', ') + '</p>' : '') + '<ol>' + g.etapes.map((e) => '<li>' + (e.image ? '<img src="' + esc(e.image) + '" alt="" referrerpolicy="no-referrer" loading="lazy">' : '') + (e.titre ? '<b>' + esc(e.titre) + '</b>' : '') + e.lignes.map((l) => '<p>' + esc(l) + '</p>').join('') + '</li>').join('') + '</ol>' + (g.lien ? b('lien', 'source : iFixit', '', ' data-u="' + esc(g.lien) + '"') : '') + '</article>';
    async function chercher(f, vide) { const pour = cru; feuille = '<p class="px-sous">je demande « ' + esc(cru.chose || cru.code || cru.chercher || cru.nom) + ' »…</p>'; peindre(); try { const r = await f(cru); if (cru !== pour || !vivant) return; feuille = r || '<p class="px-sous">' + vide + '</p>'; } catch (e) { if (cru !== pour || !vivant) return; feuille = '<p class="px-sous">⚠ ' + esc(String((e && e.message) || e)) + '</p>'; } peindre(); }
    const notice = () => b('lien', 'chercher la notice', 'p', ' data-u="' + esc(lienNotice(cru)) + '"');

    const agir = async (ev) => {
      const pa = ev.target.closest('[data-pa]'); if (pa) { vibrer('selection'); await papier.agir(pa.dataset.pa); return; }
      const x = ev.target.closest('[data-sc]'); if (!x) return; const a = x.dataset.sc; if (a !== 'oublier') dit = ''; vibrer('selection');
      if (a === 'allumer') allumer(); else if (a === 'arreter') { if (regards.length) trouver(video); else { eteindre(); vif.textContent = ''; peindre(); } }
      else if (a === 'plutot') { cru = { quoi: 'chose', nom: x.dataset.n, en: x.dataset.en, chercher: x.dataset.n, sur: 1, pourquoi: 'c\'est toi qui le dis', sinon: cru.sinon }; feuille = ''; peindre(); }
      else if (a === 'infos') chercher(async (c) => (await sources.infos(c)).map(carte).join(''), 'je n\'ai rien trouvé sur lui') ;
      else if (a === 'servir') { feuille = '<p class="px-sous">La notice s\'ouvre dans ton navigateur : ' + (cru.modele ? 'avec le modèle exact.' : 'si tu me montres son étiquette, je chercherai le modèle exact.') + '</p>' + notice(); peindre(); }
      // ⬡ (2.0.9) les guides d'iFixit sont CC BY-NC-SA : dans une app payante on ne les recopie pas, on y emmène (leur site, dans ton navigateur)
      else if (a === 'reparer' && !reparerIci) ouvrirLien('https://www.ifixit.com/Search?query=' + encodeURIComponent(cru.chercher || cru.nom));
      else if (a === 'reparer') chercher(async (c) => { const l = await sources.reparer(c); return l.map((g) => b('guide', esc(g.titre), 'px-sc-g', ' data-g="' + g.id + '"')).join(''); }, 'iFixit n\'a pas de guide pour lui');
      else if (a === 'guide') chercher(async () => { const g = await sources.guide(+x.dataset.g); return g ? guideHtml(g) : ''; }, 'ce guide ne s\'ouvre pas'); else if (a === 'lien') ouvrirLien(x.dataset.u);
      else if (a === 'papier') { eteindre(); try { await papier.prendre(); } catch (e) { dit = '⚠ ' + String((e && e.message) || e); peindre(); } }
      else if (a === 'traduire') { const pour = cru, L = plugion('langue', W), t = ecrit(); feuille = '<p class="px-sous">je traduis…</p>'; peindre(); try { const d = await L.detecter({ texte: t.join('. ') }), ici = String((W.navigator && W.navigator.language) || 'fr').split('-')[0]; if (d.langue === ici) feuille = '<p class="px-sous">c\'est déjà ta langue</p><p>' + t.map(esc).join('<br>') + '</p>'; else { const r = await L.traduire({ textes: t, ...(d.langue ? { de: d.langue } : {}), vers: ici }); feuille = '<h4>' + esc(d.langue || '?') + ' → ' + esc(ici) + '</h4>' + t.map((y, i) => '<p><small>' + esc(y) + '</small><br>' + esc((r.textes || [])[i] || '') + '</p>').join(''); } } catch (e) { feuille = '<p class="px-sous">⚠ ' + esc(String((e && e.message) || e)) + '</p>'; } if (cru === pour) peindre(); }
      else if (a === 'detourer') { const pour = cru; feuille = '<p class="px-sous">je cherche ses bords…</p>'; peindre(); try { const r = await plugion('papier', W).detourer({ image: image.toDataURL('image/jpeg', 0.9) }); decoupe = r.base64; feuille = '<img class="px-sc-dec" src="data:image/png;base64,' + decoupe + '" alt="' + esc(cru.nom) + ', détouré">' + b('decoupe', 'garder dans Photos', 'p'); } catch (e) { feuille = '<p class="px-sous">⚠ ' + esc(String((e && e.message) || e)) + '</p>'; } if (cru === pour) peindre(); }
      else if (a === 'decoupe') { try { await plugion('papier', W).garder({ image: decoupe }); dit = '✓ dans Photos'; } catch (e) { dit = '⚠ ' + String((e && e.message) || e); } peindre(); }
      else if (a === 'garder') { await tsoin({ texte: 'objet : ' + cru.nom, ploxion: 'scanner' }); dit = '⧗ gardé'; peindre(); }
      else if (a === 'oublier') { if (!x.dataset.sur) { x.dataset.sur = '1'; x.textContent = 'sûr ?'; return; } await boxion.del('objets', cru.id); objets = await mesObjets(); cru = null; regards = []; fige = false; image.hidden = true; dit = 'oublié'; peindre(); }
    };
    const envoyer = async (ev) => {
      ev.preventDefault(); const t = ev.target.querySelector('input').value.trim(); if (!t) return; try {
        if (ev.target.hasAttribute('data-sc-note')) { const o = await boxion.get('objets', cru.id); await boxion.put('objets', cru.id, { ...o, note: t }); dit = 'noté'; }
        else { const id = await apprendre(t, regards.map((r) => r.v), { ...(cru.en ? { en: cru.en } : {}), ...(cru.modele ? { modele: cru.modele, marque: cru.marque } : {}) }); cru = { ...cru, quoi: 'connu', id, nom: t, chose: cru.chose || (cru.quoi === 'chose' ? cru.nom : null), chercher: cru.chercher || t, sur: 1, pourquoi: 'tu viens de me l\'apprendre' }; dit = 'je le reconnaîtrai'; vibrer('succes'); } objets = await mesObjets(); } catch (e) { dit = '⚠ ' + String((e && e.message) || e); } peindre();
    };
    const photo = async (ev) => {
      if (!ev.target.matches('[data-sc-photo]') || !ev.target.files[0]) return; const u = W.URL.createObjectURL(ev.target.files[0]); try { vif.textContent = 'je regarde…'; const i = new W.Image(); i.src = u; await i.decode(); await oeil.ouvrir(); objets = await mesObjets(); regards = []; dernier = ''; fige = true; await voir(i); trouver(i); } catch (e) { dit = '⚠ ' + String((e && e.message) || e); fige = false; vif.textContent = ''; peindre(); } finally { W.URL.revokeObjectURL(u); }
    };
    const cache = () => { if (D.hidden && flux) { eteindre(); vif.textContent = ''; peindre(); } }; h.addEventListener('click', agir); h.addEventListener('submit', envoyer); h.addEventListener('change', photo); D.addEventListener('visibilitychange', cache);
    const pret = (async () => { C = await coeur(); objets = await mesObjets(); peindre(); })().catch((e) => { dit = '⚠ ' + String((e && e.message) || e); peindre(); });
    return { pret, etat: () => ({ allume: !!flux, cru, regards: regards.length, vu: regards.length ? { ...regards[regards.length - 1], v: '' } : null, oeil: oeil.sorte(), objets: objets.map((o) => o.nom) }), unmount() { vivant = false; eteindre(); oeil.fermer(); h.removeEventListener('click', agir); h.removeEventListener('submit', envoyer); h.removeEventListener('change', photo); D.removeEventListener('visibilitychange', cache); } };
  }
  const ploxion = { id: 'scanner', nom: 'Scanner', icone: '◎', interne: true, cat: 'maison', description: 'Pointe un objet : ce que c\'est, tout ce qu\'on en sait, comment s\'en servir, comment le réparer' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.scanner = { manifest: { id: 'scanner', name: 'Scanner', icon: '◎' }, mount: (h) => { const v = monter(h); W.jOSApps.scanner.vue = v; return v; } }; }
  return { monter, apprendre, mesObjets, ploxion };
}
