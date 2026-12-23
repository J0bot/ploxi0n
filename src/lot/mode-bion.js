// @bion mode-bion — le téléphone couché devient un bion : le wormion à gauche (tourner : s'approcher), le portion à droite (glisser : se déplacer), les deux : le trion | api: creerModeBion
// (23.12) il s'appelle « Écran couché » : « mode bion » est maintenant le nom de la version App Store, et elle s'ouvre sur l'accueil normal (RS-7). L'id ne change pas.
// ◈ (2.0.9). RS-7, relayé par RS-B le 22.12 : « téléphone couché, le wormion à gauche, le portion à droite, collés ; quand le bion est branché, il apparaît au
// milieu, il s'ouvre un trou, et les deux faces s'adaptent autour. Toucher les deux en même temps, c'est le trion : on se déplace et on zoome à la fois. »
//   le monde   tes ploxions, un par hexagone, les familles côte à côte ; s'approcher jusqu'au bout de celui de devant, c'est y entrer
//   le cerveau en Rust (rust/ploxi-coeur/src/duo.rs) ; ici, on dessine : les deux faces sont des lignes, et le trou les écarte sans en couper une seule
//   le bion    trouvé sur ton réseau (bion-direct.js) : il se montre dans le trou ; le pencher fait glisser, un coup entre, deux coups reculent
// Le verrou de rotation d'iOS peut rester mis : debout, l'écran se dessine couché. Rien n'est envoyé nulle part.
import { glyphe, glyphePloxion } from '../app/glyphes.js';
import { FACES } from '../natif/bion-direct.js';
import { familleDuMoment } from '../bions/epsylaeu-sources.js';
import { FAMILLES } from './epsylaeu.js';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const UNITE = 96, COTE = 104;   // une case, l'arête du cube du bion

/** bion = creerBionDirect (ecouter) ; coeur() → { appel } ; ploxions() → le catalogue ; ouvrir(id) ; quitter() */
export function creerModeBion({ W = globalThis.window, coeur, ploxions = () => [], bion = null, ouvrir = () => {}, quitter = () => {}, vibrer = () => {} }) {
  const D = W && W.document;
  function monter(h) {
    let vivant = true, C = null, raf = 0, dernier = 0, e = {}, devant = -1, L = 0, H = 0, debout = false, vue = null, finBion = null, nomBion = '', trion = false, sorti = false;
    const g = { wormion: null, portion: null }, images = new Map(); let touche = null;
    h.innerHTML = '<div class="px-page"><p class="px-sous">l\'écran couché est ouvert</p></div>';
    const c = D.createElement('div'); c.className = 'px-mb'; c.tabIndex = 0; c.setAttribute('role', 'application'); c.setAttribute('aria-label', 'écran couché : à gauche, tourne pour t\'approcher ; à droite, glisse pour te déplacer');
    c.innerHTML = '<div class="px-mb-c"><canvas></canvas><div class="px-mb-bion" hidden><div class="px-bd-vue"><div class="px-bd-cube">' + Object.entries(FACES).map(([f, [gl, t]]) => '<i data-face="' + f + '" style="transform:' + t + ' translateZ(' + COTE / 2 + 'px)">' + glyphe(gl) + '</i>').join('') + '</div></div></div><p class="px-mb-n" aria-live="polite"><b></b><small></small></p><button type="button" class="px-mb-x" aria-label="sortir de l\'écran couché">' + glyphe('fermer') + '</button><button type="button" class="px-mb-o">ouvrir</button></div>';
    const boite = c.firstElementChild, toile = c.querySelector('canvas'), x2 = toile.getContext ? toile.getContext('2d') : null, nom = c.querySelector('.px-mb-n b'), sous = c.querySelector('.px-mb-n small'), cube = c.querySelector('.px-bd-cube'), scene = c.querySelector('.px-mb-bion');
    const l = ploxions().filter((p) => p && p.id && p.id !== 'mode-bion').map((p) => ({ id: p.id, nom: p.nom || p.id, f: familleDuMoment({ id: p.id, n: (p.nom || '') + ' : ' + (p.description || '') }), g: glyphePloxion(p) }));
    const ordre = ['temps', 'savoir', 'son', 'lieux', 'parler', 'jeu', 'faire', 'systeme', 'autre']; l.sort((a, b) => ordre.indexOf(a.f) - ordre.indexOf(b.f) || String(a.nom).localeCompare(String(b.nom), 'fr')); let places = [];
    const teinte = (f) => (FAMILLES[f] || FAMILLES.autre)[1];
    const image = (p) => { let i = images.get(p.id); if (!i) { i = new W.Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(p.g.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" color="#f1edfb"').replace(/ class="[^"]*"/, ' fill="none" stroke="#f1edfb" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"')); images.set(p.id, i); } return i.complete && i.naturalWidth ? i : null; };

    function mesurer() {
      const w = W.innerWidth || 844, y = W.innerHeight || 390; debout = y > w; c.classList.toggle('debout', debout); L = debout ? y : w; H = debout ? w : y; const k = Math.min(3, W.devicePixelRatio || 1);
      boite.style.cssText = 'width:' + L + 'px;height:' + H + 'px;' + (debout ? 'left:' + w + 'px;transform:rotate(90deg)' : 'left:0'); toile.width = L * k; toile.height = H * k; if (x2) x2.setTransform(k, 0, 0, k, 0, 0); reveiller();
    }
    /** un doigt sur l'écran → au même endroit, l'écran couché */
    const ici = (ev) => (debout ? [ev.clientY, W.innerWidth - ev.clientX] : [ev.clientX, ev.clientY]);

    // ---- dessiner ----
    const R = () => e.t * COTE * 1.02 || 0;
    const ecarter = (x, y, r) => { if (!r) return [x, y]; const d = Math.hypot(x, y); if (d < 1e-6) return [0, -r]; const k = Math.sqrt(d * d + r * r) / d; return [x * k, y * k]; };   // duo.rs, « trou »
    function ligne(pts, r, ferme) { x2.beginPath(); pts.forEach((p, i) => { const q = ecarter(p[0], p[1], r); if (i) x2.lineTo(L / 2 + q[0], H / 2 + q[1]); else x2.moveTo(L / 2 + q[0], H / 2 + q[1]); }); if (ferme) x2.closePath(); x2.stroke(); }
    function faces(r) {
      const z = e.z || 0, q = L / 4, cote = (g0) => (trion ? 'rgba(121,217,162,' : g0 ? 'rgba(182,156,255,' : 'rgba(150,140,185,');
      // ○ le wormion : une spirale qui s'enroule quand on s'approche ; elle s'arrête au milieu, là où l'autre commence
      x2.lineWidth = g.wormion ? 1.6 : 1; x2.strokeStyle = cote(g.wormion) + (g.wormion ? 0.8 : 0.42) + ')';
      for (let b = 0; b < 3; b++) { let pts = []; const jeter = () => { if (pts.length > 1) ligne(pts, r); pts = []; }; for (let a = 0, d = 7; a < 6.2 * Math.PI; a += Math.min(0.12, 7 / d)) { d = 7 * Math.exp(0.172 * a); const t = a + b * 2 * Math.PI / 3 + z * 2.6, x = -q + d * Math.cos(t), y = d * Math.sin(t); if (x > -1 || Math.abs(y) > H * 0.62 || x < -L / 2 - 20) jeter(); else pts.push([x, y]); } jeter(); }
      // ▣ le portion : des carrés emboîtés qui penchent du côté où l'on va
      x2.lineWidth = g.portion ? 1.6 : 1; x2.strokeStyle = cote(g.portion) + (g.portion ? 0.8 : 0.42) + ')'; const vx = Math.max(-1, Math.min(1, (e.vx || 0) * 60)), vy = Math.max(-1, Math.min(1, (e.vy || 0) * 60));
      for (let k = 0; k < 6; k++) { const s = 15 * Math.pow(1.62, k), ox = q + vx * s * 0.22, oy = vy * s * 0.22; let pts = []; const jeter = () => { if (pts.length > 1) ligne(pts, r); pts = []; }, pas = Math.max(12, Math.min(90, Math.round(s / 5))); for (let j = 0; j <= pas * 4; j++) { const m = Math.floor(j / pas) % 4, u = (j % pas) / pas * 2 - 1, p = [[u, -1], [1, u], [-u, 1], [-1, -u]][m], x = ox + p[0] * s, y = oy + p[1] * s; if (x < 1 || Math.abs(y) > H * 0.62 || x > L / 2 + 20) jeter(); else pts.push([x, y]); } jeter(); }
      x2.strokeStyle = cote(trion) + (trion ? 0.6 : 0.16) + ')'; x2.lineWidth = 1; ligne(Array.from({ length: 121 }, (_, i) => [-0.01, -H / 2 + i * H / 120]), r); if (r) ligne(Array.from({ length: 121 }, (_, i) => [0.01, -H / 2 + i * H / 120]), r);   // la couture : elle s'ouvre avec le trou
    }
    function monde(r) {
      const ech = UNITE * Math.exp(e.z || 0), pts = l.map((p, i) => ({ p, i, x: (places[i][0] - e.x) * ech, y: (places[i][1] - e.y) * ech })).filter((o) => Math.abs(o.x) < L * 0.6 + ech && Math.abs(o.y) < H * 0.6 + ech).sort((a, b) => (a.i === devant) - (b.i === devant));
      for (const o of pts) {
        const [x, y] = ecarter(o.x, o.y, r), d = Math.hypot(o.x, o.y), k = r ? Math.min(1, 0.35 + d / (r * 1.6)) : 1, s = ech * 0.46 * k, X = L / 2 + x, Y = H / 2 + y, la = o.i === devant, t = teinte(o.p.f); if (la && r > COTE * 0.6 && d < ech * 0.4) continue;   // dans le trou, c'est le bion qui est là
        x2.beginPath(); for (let j = 0; j < 6; j++) { const a = Math.PI / 6 + j * Math.PI / 3; x2[j ? 'lineTo' : 'moveTo'](X + s * Math.cos(a), Y + s * Math.sin(a)); } x2.closePath(); x2.globalAlpha = 1; x2.fillStyle = '#0d0a16'; x2.fill(); x2.globalAlpha = la ? 1 : 0.62; x2.strokeStyle = t; x2.lineWidth = la ? 2.4 : 1.2; x2.stroke();
        if (s > 13) { const i = image(o.p), q = s * 1.05; if (i) x2.drawImage(i, X - q / 2, Y - q / 2, q, q); else reveiller(); } else { x2.fillStyle = t; x2.fill(); } x2.globalAlpha = 1;
      }
    }
    function dessiner() { if (!x2) return; x2.fillStyle = '#07050c'; x2.fillRect(0, 0, L, H); const r = R(); monde(r); faces(r); scene.hidden = !(e.t > 0.35); if (!scene.hidden) scene.style.opacity = Math.min(1, (e.t - 0.35) * 2); }
    function dire() { const p = l[devant]; c.classList.toggle('trion', trion); if (p) { nom.textContent = p.nom; sous.textContent = trion ? 'le trion : tu te déplaces et tu t\'approches' : nomBion ? nomBion + ' : penche-le, un coup pour entrer' : (FAMILLES[p.f] || FAMILLES.autre)[0]; } }

    // ---- le temps ----
    function image1(t) {
      raf = 0; if (!vivant || !C) return; const dt = dernier ? Math.min(64, t - dernier) : 16; dernier = t; const pris = (k) => { const x = g[k]; if (!x) return null; const d = x.d; x.d = [0, 0]; return k === 'portion' ? d : { r: x.r, d }; };
      const penche = vue ? [-vue.matrice[4], -vue.matrice[6]] : null, r = C.appel('duo.pas', { e, dt, places, wormion: pris('wormion'), portion: pris('portion'), la: !!vue, bion: penche }); e = r.e;
      if (r.devant !== devant || r.trion !== trion) { if (r.devant !== devant && devant >= 0) vibrer('fx-cran'); if (r.trion && !trion) vibrer('fx-pose'); devant = r.devant == null ? -1 : r.devant; trion = r.trion; dire(); } if (r.butee) vibrer('fx-butee');
      dessiner(); if (r.entre && !sorti) return entrer(); if (r.bouge || vue) reveiller(); else dernier = 0;
    }
    function reveiller() { if (!raf && vivant) raf = W.requestAnimationFrame(image1); }
    function entrer() { const p = l[devant]; if (!p || sorti) return; sorti = true; vibrer('fx-arrivee'); fermer(); ouvrir(p.id); }
    function reculer() { e = { ...e, vz: -0.0042 }; reveiller(); }

    // ---- les doigts : chaque moitié a le sien ----
    const surBouton = (ev) => ev.target.closest && ev.target.closest('button');
    const poser = (ev) => { if (surBouton(ev)) return; ev.preventDefault(); const [x, y] = ici(ev), k = x < L / 2 ? 'wormion' : 'portion'; if (g[k]) return; g[k] = { id: ev.pointerId, x, y, x0: x, y0: y, t: ev.timeStamp, r: [x - L / 4, y - H / 2], d: [0, 0], bouge: 0 }; try { c.setPointerCapture(ev.pointerId); } catch (er) { /* */ } vibrer('leger'); reveiller(); };
    const bouger = (ev) => { const k = g.wormion && g.wormion.id === ev.pointerId ? 'wormion' : g.portion && g.portion.id === ev.pointerId ? 'portion' : null; if (!k) return; const [x, y] = ici(ev), o = g[k]; o.d[0] += x - o.x; o.d[1] += y - o.y; o.bouge += Math.hypot(x - o.x, y - o.y); o.x = x; o.y = y; o.r = [x - L / 4, y - H / 2]; reveiller(); };
    const lever = (ev) => { for (const k of ['wormion', 'portion']) { const o = g[k]; if (!o || o.id !== ev.pointerId) continue; g[k] = null; const court = ev.type === 'pointerup' && o.bouge < 8 && ev.timeStamp - o.t < 260; if (court) { if (touche && touche.k === k && ev.timeStamp - touche.t < 320) { touche = null; if (k === 'portion') entrer(); else reculer(); } else touche = { k, t: ev.timeStamp }; } reveiller(); } };
    const clavier = (ev) => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (m) { e = { ...e, vx: m[0] * 0.0046, vy: m[1] * 0.0042 }; } else if (ev.key === '+' || ev.key === '=') e = { ...e, vz: 0.0016 }; else if (ev.key === '-') e = { ...e, vz: -0.0016 }; else if (ev.key === 'Enter' && ev.target === c) return entrer(); else if (ev.key === 'Escape') return sortir(); else return; ev.preventDefault(); reveiller(); };
    function sortir() { if (sorti) return; sorti = true; fermer(); quitter(); }
    c.addEventListener('pointerdown', poser); c.addEventListener('pointermove', bouger); c.addEventListener('pointerup', lever); c.addEventListener('pointercancel', lever); c.addEventListener('keydown', clavier);
    c.querySelector('.px-mb-x').onclick = sortir; c.querySelector('.px-mb-o').onclick = entrer; W.addEventListener('resize', mesurer);
    function fermer() { if (!vivant) return; vivant = false; W.cancelAnimationFrame(raf); W.removeEventListener('resize', mesurer); if (finBion) finBion(); c.remove(); }

    D.body.appendChild(c); mesurer(); try { c.focus({ preventScroll: true }); } catch (er) { /* */ }
    const pret = (async () => {
      C = await coeur(); if (!vivant) return; places = C.appel('duo.poser', { n: Math.max(1, l.length) }); e = { x: 0, y: 0, z: -0.25, t: 0 }; reveiller();
      if (bion && bion.ecouter) finBion = bion.ecouter({ faces: (f) => { for (const i of cube.children) i.innerHTML = glyphe(f[i.dataset.face]); },
        vue: (v, n) => { const neuf = !vue; vue = v; nomBion = n; cube.style.transform = 'matrix3d(' + v.matrice.map((x) => +x.toFixed(5)).join(',') + ')'; cube.dataset.haut = v.haut; if (neuf) { vibrer('fx-arrivee'); dire(); } reveiller(); },
        geste: (x) => { if (x === 'coup') W.setTimeout(() => { if (!doubles) entrer(); doubles = 0; }, 420); else if (x === 'deux-coups') { doubles = 1; reculer(); } }, perdu: () => { vue = null; nomBion = ''; dire(); reveiller(); } });
    })().catch((er) => { nom.textContent = 'l\'écran couché ne s\'ouvre pas'; sous.textContent = esc(String((er && er.message) || er)); });
    let doubles = 0;
    return { pret, etat: () => ({ ...e, devant: l[devant] && l[devant].id, trion, bion: nomBion, debout, L, H }), unmount: fermer };
  }
  const ploxion = { id: 'mode-bion', nom: 'Écran couché', icone: '◈', interne: true, cat: 'outils', description: 'Couche ton téléphone : le wormion à gauche, le portion à droite, tes ploxions autour ; ton bion au milieu s\'il est là' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps[ploxion.id] = { manifest: { id: ploxion.id, name: ploxion.nom, icon: '◈' }, mount(h) { const v = monter(h); this.vue = v; return v; } }; }
  return { monter, ploxion };
}
