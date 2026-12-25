// @bion seption — le xer seption : tous les xers en un seul, une couche par xer sur chaque ploxion ; le wormion traverse les couches, le portion se déplace | api: creerSeption, peauxDe, SEPT
// ✺ (2.5.0, RS-7 22.12 : « on va mettre tous nos xer ensemble en un seul xer […] dès qu'on crée un nouveau xer, ça s'ajoute juste une couche en plus. On peut voir les couches grâce au wormion, mais
// sinon, notre xer, il reste le xer » ; 25.12, sur le puits à deux knobs : « make all of this to the seption. C'est exactement ça »).
//   le cubion    un ploxion par case ; il ne change jamais (docs/lore/2026-12-22-mega-xer.md : le robot du MIT qui enfile des peaux)
//   les couches  une par xer de l'app, puis le seption au cœur : tourner le wormion les ouvre une à une, celle où l'on est s'allume ; au bout, on entre dans le ploxion
//   le portion   glisser : se déplacer ; toucher : ouvrir. Les deux à la fois : le trion
//   le fond      les planches xer-1 à xer-40 de son Figma, jouées par le wormion comme les images d'un film
// Le cerveau est celui de l'écran couché (rust/ploxi-coeur/src/duo.rs) : le même élan, les mêmes butées, et bion-1 penché y marche déjà. Ici on dessine. Rien n'est envoyé nulle part.
import { glyphe, glyphePloxion } from '../app/glyphes.js';
import { familleDuMoment } from '../bions/epsylaeu-sources.js';
import { chargerTrikion, svgDe, tracer } from '../app/trikion.js';
import { FAMILLES } from './epsylaeu.js';
const LOIN = -1.35, ENTRER = 1.45, UNITE = 96;   // duo.rs
export const SEPT = 7;
/** la teinte et la forme de chaque peau ; la forme est une extrapolation (RS-7 n'a pas dit quel glyphe va à quel xer), la couleur vient de l'app */
const PEAUX = { xerion: ['#d9d4ea', 'carre'], organique: ['#6fd6a0', 'onde'], 'chill-tekk': ['#7fb4ea', 'octogone'], xerboxion: ['#b89ae0', 'hexagone'], xerbot: ['#f0a070', 'trion'], xeroction: ['#ff7aa8', 'papillon'], seption: ['#ffffff', 'heptagone'] };
/** les xers de l'app → les couches, de la plus grande à la plus petite ; le seption est toujours au cœur ; un xer de plus, une couche de plus */
export function peauxDe(xers) { const l = (xers || []).filter((x) => x && x.id && x.id !== 'seption').map((x) => ({ id: x.id, nom: x.nom || x.id, teinte: (PEAUX[x.id] || ['#c9b3ff'])[0], forme: (PEAUX[x.id] || [0, 'hexagone'])[1] })); return [...l, { id: 'seption', nom: 'seption', teinte: PEAUX.seption[0], forme: 'heptagone' }]; }
/** l'approche (ln du zoom) → combien de couches sont ouvertes, de 0 à n */
export const ouvertes = (z, n) => Math.max(0, Math.min(n, (z - LOIN - 0.18) / (ENTRER - LOIN - 0.36) * n));
const FORMES = {};
/** le contour d'une forme, en points sur un cercle de rayon 1 */
export function contour(forme) {
  if (FORMES[forme]) return FORMES[forme]; const p = [], poly = (n, a0) => { for (let i = 0; i < n; i++) p.push([Math.cos(a0 + i * 2 * Math.PI / n), Math.sin(a0 + i * 2 * Math.PI / n)]); };
  if (forme === 'carre') for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push([x * 0.8, y * 0.8]); else if (forme === 'octogone') poly(8, Math.PI / 8); else if (forme === 'heptagone') poly(7, -Math.PI / 2); else if (forme === 'trion') for (const a of [-112, -68, 8, 52, 128, 172]) p.push([Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]);
  else if (forme === 'onde') for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, r = 0.93 + 0.07 * Math.cos(a * 6); p.push([r * Math.cos(a), r * Math.sin(a)]); }
  else if (forme === 'papillon') { for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1; p.push([u * 0.86, -0.86 + 0.22 * (1 - u * u)]); } for (let i = 1; i <= 10; i++) { const u = i / 10 * 2 - 1; p.push([0.86, u * 0.86]); } for (let i = 1; i <= 10; i++) { const u = 1 - i / 10 * 2; p.push([u * 0.86, 0.86 - 0.22 * (1 - u * u)]); } } else poly(6, Math.PI / 6);
  return (FORMES[forme] = p);
}

/** coeur() → { appel } (duo.rs) ; ploxions() → le catalogue ; xers() → [{ id, nom }] ; xer() → celui de l'app ; enfiler(id) ; depart : { est(), mettre(oui) }, ouvrir l'app ici ; coeurs : { ploxion: { id, nom } }, le cube qu'il a au cœur ; ailleurs : [{ id, nom }] à ouvrir depuis la liste ; bion : bion-direct */
export function creerSeption({ W = globalThis.window, coeur, ploxions = () => [], xers = () => [], xer = () => '', enfiler = null, depart = null, coeurs = {}, ailleurs = [], bion = null, ouvrir = () => {}, quitter = () => {}, vibrer = () => {}, calme = () => false }) {
  const D = W && W.document;
  function monter(h) {
    let vivant = true, C = null, raf = 0, dernier = 0, e = { x: 0, y: 0, z: -0.75, t: 0 }, devant = -1, L = 0, H = 0, trion = false, sorti = false, planches = new Map(), but = null, menu = null, touche = false, vue = null, finBion = null, nomBion = '', couche = -1; const g = { wormion: null, portion: null }, images = new Map();
    h.innerHTML = '<div class="px-page"></div>'; const c = D.createElement('div'); c.className = 'px-puits px-puits-knobs px-sept'; c.setAttribute('role', 'application'); c.setAttribute('aria-label', 'le xer seption : à gauche, tourne pour traverser les couches ; à droite, glisse pour te déplacer');
    const case_ = (n, dit) => '<div class="px-koin-pad px-koin-pad-' + n + '" data-pk="' + n + '" data-dir="" role="slider" tabindex="0" aria-label="' + dit + '"><span class="px-pad-g">' + glyphe(n) + '</span>' + (n === 'wormion' ? '<i data-pk-cran></i>' : '') + '<i data-pad-onde></i></div>';
    c.innerHTML = '<canvas></canvas><button type="button" data-sept-fermer aria-label="quitter le seption"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20 6L10 16L20 26"/></svg></button><div class="px-puits-bas"><button type="button" data-pk-ou aria-haspopup="menu"><b></b><small></small></button>' + case_('wormion', 'le wormion : tourne pour traverser les couches, touche pour reculer') + case_('portion', 'le portion : glisse pour te déplacer, touche pour ouvrir') + '</div>';
    D.body.appendChild(c); const toile = c.firstChild, x2 = toile.getContext ? toile.getContext('2d') : null, ou = c.querySelector('[data-pk-ou]'), nom = ou.firstChild, sous = ou.lastChild, elW = c.querySelector('[data-pk="wormion"]'), elP = c.querySelector('[data-pk="portion"]');
    const peaux = peauxDe(xers()), n = peaux.length, ordre = ['temps', 'savoir', 'son', 'lieux', 'parler', 'jeu', 'faire', 'systeme', 'autre'];
    const l = ploxions().filter((p) => p && p.id && p.id !== 'seption').map((p) => ({ id: p.id, nom: p.nom || p.id, f: familleDuMoment({ id: p.id, n: (p.nom || '') + ' : ' + (p.description || '') }), g: glyphePloxion(p) })).sort((a, b) => ordre.indexOf(a.f) - ordre.indexOf(b.f) || String(a.nom).localeCompare(String(b.nom), 'fr')); let places = [];
    const image = (p) => { let i = images.get(p.id); if (!i) { i = new W.Image(); i.onload = () => reveiller(); i.src = 'data:image/svg+xml,' + encodeURIComponent(p.g.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" color="#f1edfb"').replace(/ class="[^"]*"/, ' fill="none" stroke="#f1edfb" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"')); images.set(p.id, i); } return i.complete && i.naturalWidth ? i : null; };
    function mesurer() { if (sorti) return; const r = toile.getBoundingClientRect(), k = Math.min(2, W.devicePixelRatio || 1); L = r.width || 390; H = r.height || 480; toile.width = Math.round(L * k); toile.height = Math.round(H * k); if (x2) x2.setTransform(toile.width / L, 0, 0, toile.height / H, 0, 0); reveiller(); }

    // ---- dessiner ----
    const couches = () => ouvertes(e.z || 0, n);
    function anneau(X, Y, r, forme) { const p = contour(forme); x2.beginPath(); for (let i = 0; i < p.length; i++) x2[i ? 'lineTo' : 'moveTo'](X + p[i][0] * r, Y + p[i][1] * r); x2.closePath(); }
    function dessiner() {
      if (!x2) return; const o = couches(), ici = Math.max(0, Math.min(n - 1, Math.ceil(o) - 1)), peau = peaux[ici]; x2.globalAlpha = 1; x2.fillStyle = '#07050c'; x2.fillRect(0, 0, L, H); x2.lineJoin = 'round';
      const fond = planches.get('xer-' + (1 + Math.round(o / n * 39))); if (fond) { x2.strokeStyle = peau.teinte; x2.globalAlpha = 0.2; x2.lineWidth = 1; tracer(x2, fond, L / 2, H / 2, Math.max(L, H) * 1.02, { glisse: [Math.max(-60, Math.min(60, -(e.vx || 0) * 9e3)), Math.max(-60, Math.min(60, -(e.vy || 0) * 9e3))] }); }
      const ech = UNITE * Math.exp(e.z || 0), R = ech * 0.47, vus = l.map((p, i) => ({ p, i, x: L / 2 + (places[i][0] - e.x) * ech, y: H / 2 + (places[i][1] - e.y) * ech })).filter((q) => q.x > -R && q.x < L + R && q.y > -R && q.y < H + R).sort((a, b) => (a.i === devant) - (b.i === devant));
      for (const q of vus) {
        const la = q.i === devant, pas = 0.085, t = (FAMILLES[q.p.f] || FAMILLES.autre)[1]; anneau(q.x, q.y, R, 'hexagone'); x2.globalAlpha = 1; x2.fillStyle = la ? '#120d1e' : '#0c0915'; x2.fill(); x2.strokeStyle = t; x2.globalAlpha = la ? 1 : 0.55; x2.lineWidth = la ? 2 : 1; x2.stroke();
        for (let i = 0; i < n && R > 20; i++) { const a = Math.max(0, Math.min(1, o - i)); if (!a) break; const vif = i === ici, r = R * (1 - pas * (i + 1)) * (0.94 + 0.06 * a); anneau(q.x, q.y, r, vif ? peaux[i].forme : 'hexagone'); x2.strokeStyle = peaux[i].teinte; x2.globalAlpha = a * (vif ? 1 : 0.42) * (la ? 1 : 0.7); x2.lineWidth = vif ? (la ? 2.4 : 1.6) : 1; x2.stroke(); }
        const i = R > 11 ? image(q.p) : null, s = R * (1.16 - 0.085 * o); x2.globalAlpha = la ? 1 : 0.72; if (i) x2.drawImage(i, q.x - s / 2, q.y - s / 2, s, s); else { x2.fillStyle = t; anneau(q.x, q.y, R * 0.4, 'hexagone'); x2.fill(); }
        if (R > 46 && !la) { x2.globalAlpha = 0.8; x2.fillStyle = '#d9d4ea'; x2.font = '12px system-ui'; x2.textAlign = 'center'; x2.fillText(q.p.nom, q.x, q.y + R * 0.8, R * 1.5); }
      } x2.globalAlpha = 1;
    }
    function dire() {
      const p = l[devant], o = couches(), k = Math.max(0, Math.min(n - 1, Math.ceil(o) - 1)); if (!p) return; nom.textContent = p.nom; const t = !touche ? 'tourne le wormion · glisse le portion' : trion ? 'le trion : tu te déplaces et tu traverses' : o < 0.05 ? 'toutes les couches fermées' : k === n - 1 && coeurs[p.id] ? 'au cœur : ' + coeurs[p.id].nom + ' · tourne encore' : 'couche ' + (k + 1) + ' sur ' + n + ' · ' + peaux[k].nom;
      if (sous.textContent !== t) sous.textContent = t; sous.style.color = touche && o >= 0.05 ? peaux[k].teinte : ''; elW.style.setProperty('--px-tk', peaux[k].teinte);
    }
    const onde = (el) => { const o = el.querySelector('[data-pad-onde]'); o.classList.remove('px-onde'); void o.offsetWidth; o.classList.add('px-onde'); };

    // ---- une image ----
    function image1(t) {
      raf = 0; if (!vivant || !C) return; const dt = dernier ? Math.min(64, t - dernier) : 16; dernier = t; const pris = (k) => { const x = g[k]; if (!x || (k === 'wormion' && x.bouge < 8)) return null; const d = x.d; x.d = [0, 0]; return k === 'portion' ? d : { r: x.r, d }; };
      if (but) { const k = 1 - Math.exp(-dt / 110); if (but.z != null) { e.z += (but.z - e.z) * k; e.vz = 0; } if (but.p) { e.x += (but.p[0] - e.x) * k; e.y += (but.p[1] - e.y) * k; e.vx = e.vy = 0; } if ((but.z == null || Math.abs(but.z - e.z) < 0.01) && (!but.p || Math.hypot(but.p[0] - e.x, but.p[1] - e.y) < 0.01)) but = null; }
      const r = C.appel('duo.pas', { e, dt, places, wormion: pris('wormion'), portion: pris('portion'), la: false, bion: vue ? [-vue.matrice[4], -vue.matrice[6]] : null }); e = r.e; trion = r.trion; if (r.devant !== devant) { if (devant >= 0) vibrer('fx-cran'); devant = r.devant == null ? -1 : r.devant; } if (r.butee) vibrer('fx-butee');
      const k = Math.ceil(couches()); if (k !== couche) { if (couche >= 0) { vibrer('fx-pose'); onde(elW); } couche = k; } dire(); dessiner(); if (r.entre && !sorti) return entrer(true); if (r.bouge || but || vue || g.wormion || g.portion) reveiller(); else dernier = 0;
    }
    function reveiller() { if (!raf && vivant && !sorti) raf = W.requestAnimationFrame(image1); }
    /** au bout du wormion, c'est le cœur : le cube de ce ploxion s'il en a un ; le portion ouvre le ploxion lui-même */
    function entrer(parLeFond = false) { const p = l[devant]; if (!p || sorti) return; vibrer('fx-arrivee'); pause(); ouvrir(parLeFond && coeurs[p.id] ? coeurs[p.id].id : p.id); }
    function sortir() { if (sorti) return; pause(); quitter(); }
    /** il s'efface sans se défaire (l'app garde ses ploxions vivants) : plus une image, sa toile rendue ; au retour, on est où l'on était */
    function pause() { if (sorti) return; sorti = true; W.cancelAnimationFrame(raf); raf = 0; fermerMenu(); g.wormion = g.portion = but = null; if (finBion) finBion(); finBion = null; vue = null; c.hidden = true; toile.width = toile.height = 1; if ((e.z || 0) > 0.9) e = { ...e, z: 0.9, vz: 0 }; }
    function reprendre() { if (!sorti || !vivant) return; sorti = false; c.hidden = false; dernier = 0; mesurer(); ecouterBion(); }
    function ecouterBion() { if (bion && bion.ecouter && !finBion) finBion = bion.ecouter({ vue: (v, q) => { vue = v; nomBion = q; reveiller(); }, geste: (x) => { if (x === 'coup') entrer(); else if (x === 'deux-coups') { but = { z: -0.95 }; reveiller(); } }, perdu: () => { vue = null; nomBion = ''; } }); }

    // ---- les doigts ----
    const poser = (el, k) => (ev) => { if (g[k]) return; ev.preventDefault(); fermerMenu(); but = null; const r = el.getBoundingClientRect(); g[k] = { id: ev.pointerId, el, x: ev.clientX, y: ev.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: [ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2], d: [0, 0], x0: ev.clientX, y0: ev.clientY, bouge: 0, rot: 0, monde: el === toile }; try { el.setPointerCapture(ev.pointerId); } catch (er) { /* */ } (k === 'wormion' ? elW : elP).classList.add('px-pad-actif'); };
    const bouger = (ev) => { for (const k of ['wormion', 'portion']) { const o = g[k]; if (!o || o.id !== ev.pointerId) continue; const x = ev.clientX, y = ev.clientY; o.d[0] += x - o.x; o.d[1] += y - o.y; o.x = x; o.y = y; o.bouge = Math.max(o.bouge, Math.hypot(x - o.x0, y - o.y0)); if (o.bouge >= 8) touche = true; if (k === 'wormion') { const a0 = Math.atan2(o.r[1], o.r[0]); o.r = [x - o.cx, y - o.cy]; let da = Math.atan2(o.r[1], o.r[0]) - a0; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; o.rot += da; elW.style.setProperty('--rot', Math.round(o.rot * 180 / Math.PI) + 'deg'); } else { const b = (v) => Math.round(Math.max(-48, Math.min(48, v))) + 'px'; elP.setAttribute('data-dir', 'va'); elP.style.setProperty('--dx', b(x - o.x0)); elP.style.setProperty('--dy', b(y - o.y0)); } reveiller(); } };
    const lever = (ev) => { for (const k of ['wormion', 'portion']) { const o = g[k]; if (!o || o.id !== ev.pointerId) continue; g[k] = null; elW.classList.toggle('px-pad-actif', !!g.wormion); if (k === 'portion') { elP.classList.remove('px-pad-actif'); elP.setAttribute('data-dir', ''); for (const v of ['--dx', '--dy']) elP.style.removeProperty(v); } else elW.style.removeProperty('--rot'); if (ev.type === 'pointerup' && o.bouge < 8) { touche = true; if (o.monde) toucher(ev); else if (k === 'portion') { onde(elP); entrer(); } else { vibrer('selection'); if ((e.z || 0) > -0.7) but = { z: -0.95 }; else sortir(); } } reveiller(); } };
    /** toucher un ploxion y va ; toucher celui de devant l'ouvre */
    function toucher(ev) { const r = toile.getBoundingClientRect(), ech = UNITE * Math.exp(e.z || 0), x = (ev.clientX - r.left - L / 2) / ech + e.x, y = (ev.clientY - r.top - H / 2) / ech + e.y; let m = -1, dm = 0.6; places.forEach((p, i) => { if (i >= l.length) return; const d = Math.hypot(p[0] - x, p[1] - y); if (d < dm) { dm = d; m = i; } }); if (m < 0) return; if (m === devant && Math.hypot(places[m][0] - e.x, places[m][1] - e.y) < 0.1) return entrer(); vibrer('selection'); but = { p: places[m], z: Math.max(e.z || 0, -0.35) }; }
    for (const [el, k] of [[elW, 'wormion'], [elP, 'portion'], [toile, 'portion']]) { el.addEventListener('pointerdown', poser(el, k)); el.addEventListener('pointermove', bouger); el.addEventListener('pointerup', lever); el.addEventListener('pointercancel', lever); }
    c.addEventListener('keydown', (ev) => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (m) { touche = true; e = { ...e, vx: m[0] * 0.0046, vy: m[1] * 0.0042 }; } else if (ev.key === '+' || ev.key === '=') { touche = true; allerA(Math.min(n, Math.floor(couches() + 1.01))); } else if (ev.key === '-') { touche = true; allerA(Math.max(0, Math.ceil(couches() - 1.01))); } else if (ev.key === 'Enter' && ev.target === elP) return entrer(); else if (ev.key === 'Escape') return menu ? fermerMenu() : sortir(); else return; ev.preventDefault(); reveiller(); });
    c.querySelector('[data-sept-fermer]').onclick = () => { vibrer('selection'); sortir(); };

    // ---- la liste derrière le nom : les couches, une peau à enfiler, et ailleurs ----
    const allerA = (k) => { but = { z: LOIN + 0.18 + Math.max(0.02, k) / n * (ENTRER - LOIN - 0.36) - 0.02 }; };
    function fermerMenu() { if (menu) { menu.remove(); menu = null; } }
    ou.addEventListener('click', () => {
      if (menu) return fermerMenu(); menu = D.createElement('div'); menu.className = 'px-puits-ou'; menu.setAttribute('role', 'menu'); const k = Math.max(0, Math.min(n - 1, Math.ceil(couches()) - 1)), b = (a, v, t, s = '') => '<button type="button" role="menuitem" data-' + a + '="' + v + '"' + s + '>' + t + '</button>';
      menu.innerHTML = peaux.map((p, i) => b('couche', i + 1, '<i style="background:' + p.teinte + '"></i>' + p.nom, i === k ? ' aria-current="true"' : '')).join('') + (enfiler && peaux[k].id !== 'seption' && peaux[k].id !== xer() ? b('enfiler', peaux[k].id, 'enfiler ' + peaux[k].nom) : '') + ailleurs.map((a) => b('ailleurs', a.id, a.nom)).join('') + (depart ? b('depart', depart.est() ? '' : '1', depart.est() ? 'ne plus ouvrir l\'app ici' : 'ouvrir l\'app ici') : '');
      menu.addEventListener('click', (ev) => { const q = ev.target.closest('button'); if (!q) return; vibrer('selection'); touche = true; if (q.dataset.couche) { allerA(+q.dataset.couche); reveiller(); } else if (q.dataset.enfiler) enfiler(q.dataset.enfiler); else if (q.dataset.depart != null) depart.mettre(!!q.dataset.depart); else { pause(); ouvrir(q.dataset.ailleurs); return; } fermerMenu(); }); c.append(menu);
    });
    W.addEventListener('resize', mesurer); let devantLui = false; const surCourant = (ev) => { const id = ev && ev.detail; if (id === 'seption') { devantLui = true; reprendre(); } else if (id || devantLui) pause(); }; W.addEventListener('ploxi0n:courant', surCourant);
    function fermer() { if (!vivant) return; vivant = false; W.cancelAnimationFrame(raf); W.removeEventListener('resize', mesurer); W.removeEventListener('ploxi0n:courant', surCourant); if (finBion) finBion(); c.remove(); }

    mesurer(); nom.textContent = 'le seption'; sous.textContent = 'il s\'ouvre…';
    const pret = (async () => {
      C = await coeur(); if (!vivant) return; places = C.appel('duo.poser', { n: Math.max(1, l.length) }); reveiller();
      chargerTrikion().then((m) => { if (!vivant || !m.size) return; planches = m; for (const [el, nom_] of [[elW, 'wormion-carre'], [elP, 'portion']]) if (m.has(nom_)) el.querySelector('.px-pad-g').innerHTML = svgDe(m.get(nom_)); reveiller(); });
      if (!sorti) ecouterBion();
    })().catch((er) => { nom.textContent = 'le seption ne s\'ouvre pas'; sous.textContent = String((er && er.message) || er); });
    return { pret, etat: () => ({ ...e, devant: l[devant] && l[devant].id, couche: Math.ceil(couches()), peaux: peaux.map((p) => p.id), trion, bion: nomBion, planches: planches.size, menu: !!menu, pause: sorti }), unmount: fermer };
  }
  const ploxion = { id: 'seption', nom: 'Seption', icone: '✺', interne: true, cat: 'outils', description: 'Tous les xers en un seul, une couche par xer : le wormion les traverse, le portion se déplace, et au bout tu entres dans le ploxion' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.seption = { manifest: { id: 'seption', name: 'Seption', icon: '✺' }, mount(h) { const v = monter(h); this.vue = v; return v; } }; }
  return { monter, ploxion };
}
