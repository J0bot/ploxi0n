// ○▣ (2.4.2, RS-7 : « on devrait pouvoir juste utiliser le portion et le wormion ») le puits à deux mains
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerKnobsPuits, pousse, CRAN, nomDuLieu, FINESSE } from '../src/lot/puits-knobs.js';
import { faux, doigt, STATIONS } from './outils-puits.mjs';
const dors = (n) => new Promise((ok) => setTimeout(ok, n));
/** les knobs branchés, chaque case posée en 100 × 100 */
function monter(plus = {}) { const f = faux(), K = creerKnobsPuits({ ...f, ...plus }), q = (s) => f.boite.querySelector(s), O = q('[data-pk="wormion"]'), C = q('[data-pk="portion"]'); for (const el of [O, C]) el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }); K.brancher(f.w, f.P); return { ...f, K, q, O, C, nom: () => q('[data-pk-ou] b').textContent }; }
/** tourner autour du centre, en degrés (horaire : positif) */
const tourner = (f, deg) => { const R = 40, p = (a) => [50 + R * Math.cos(a), 50 + R * Math.sin(a)], n = Math.ceil(Math.abs(deg) / 10); doigt(f.W, f.O, 'pointerdown', ...p(0)); for (let i = 1; i <= n; i++) doigt(f.W, f.O, 'pointermove', ...p(deg * i / n * Math.PI / 180)); doigt(f.W, f.O, 'pointerup', ...p(deg * Math.PI / 180)); };
test('la page se tait : ses lunettes fermées, son habillage éteint, sa finesse bornée', () => {
  const f = monter(); assert.ok(f.fait.includes('lunettes:false')); assert.equal(f.toile.style.display, 'none'); assert.equal(f.P.modules[0].eteint, true); assert.match(f.w.document.head.innerHTML, /#doigt/); f.W.devicePixelRatio = 3; assert.ok(f.w.devicePixelRatio <= FINESSE); assert.equal(f.nom(), 'le logo'); f.K.fin(); assert.equal(f.q('.px-puits-bas'), null); f.W.close();
});
test('le wormion : un sixième de tour, un monde ; comme une montre on s\'approche, à l\'envers on s\'éloigne, et ça boucle', () => {
  const f = monter(); f.aller(4); tourner(f, 65); assert.equal(f.fait.at(-1), 'aller:3'); assert.equal(f.nom(), 'le cubion'); tourner(f, -185); assert.equal(f.fait.at(-1), 'aller:6', 'il repart de là où il va'); assert.equal(f.nom(), 'l\'atelier'); assert.ok(CRAN > 1 && CRAN < 1.1); f.K.fin(); f.W.close();
  const g = monter(); tourner(g, 65); assert.equal(g.fait.at(-1), 'aller:11', 'sous le logo, l\'epsylaeu'); const n = g.fait.length; tourner(g, 40); assert.equal(g.fait.length, n, 'pas un cran entier : rien'); g.K.fin(); g.W.close();
});
test('toucher le wormion revient : de la chose choisie, du mode, de la marche, puis à la machine', () => {
  const f = monter(), toucher = () => { doigt(f.W, f.O, 'pointerdown', 60, 60); doigt(f.W, f.O, 'pointerup', 60, 60); }; toucher(); assert.equal(f.fait.at(-1), 'aller:4'); f.P.modes.ouvrir('seption'); toucher(); assert.equal(f.fait.at(-1), 'ferme'); f.P.camera.pilote = 'bouger'; toucher(); assert.equal(f.fait.at(-1), 'bord'); f.P.dedans = 'ram:1'; toucher(); assert.equal(f.fait.at(-1), 'sortir'); f.K.fin(); f.W.close();
});
test('le portion : rien au milieu, tout au bord ; en marchant il pousse la manette, autour d\'un monde il tourne ; lâché, tout s\'arrête', async () => {
  assert.deepEqual(pousse(3, 3), [0, 0]); assert.deepEqual(pousse(0, -200).map((x) => +x.toFixed(3)), [0, -1]); const p = pousse(30, 0)[0]; assert.ok(p > 0.3 && p < 0.6);
  const f = monter(); f.P.camera.pilote = null; doigt(f.W, f.C, 'pointerdown', 50, 50); doigt(f.W, f.C, 'pointermove', 50, -30); await dors(60); assert.deepEqual(f.K.etat().axes.map(Math.round), [0, -1, 0, 0]); assert.equal(f.w.navigator.getGamepads()[0].axes[1], -1); doigt(f.W, f.C, 'pointerup', 50, -30); assert.deepEqual(f.K.etat().axes, [0, 0, 0, 0]);
  f.P.camera.pilote = 'niveaux'; doigt(f.W, f.C, 'pointerdown', 50, 50); doigt(f.W, f.C, 'pointermove', 130, 50); await dors(60); assert.ok(f.P.bouge.tourne > 0.8 && Math.abs(f.P.bouge.penche) < 0.01); doigt(f.W, f.C, 'pointercancel', 130, 50); const n = f.fait.length; await dors(40); assert.equal(f.fait.length, n); f.K.fin(); f.W.close();
});
test('toucher le monde choisit la chose sous le doigt, ou la plus proche ; glisser dessus fait comme le portion', async () => {
  const vus = [], f = monter({ choisi: (o) => vus.push(o && o.nom) }), v = f.q('.px-puits-verre'); f.cadre.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 400 }); const la = { id: 'a', nom: 'la chose', centre: [0, 0, 0] }, taper = (x, y) => { doigt(f.W, v, 'pointerdown', x, y); doigt(f.W, v, 'pointerup', x, y); };
  f.sous({ id: 'sol', nom: 'le bord', visable: false }); f.P.objets = () => [{ id: 'etage:1', nature: 'etage', nom: 'étage 1', centre: [0, 0, 0] }, la]; f.P.projeter = () => ({ devant: true, x: 120, y: 100 }); taper(100, 100); assert.equal(f.nom(), 'la chose'); taper(10, 300); assert.deepEqual(vus, ['la chose', null]); f.sous({ id: 'a/couche:2', nom: 'étage 2' }); taper(50, 50); assert.equal(f.nom(), 'la chose', 'une couche : le cube entier'); f.sous(null); taper(100, 100); doigt(f.W, f.C, 'pointerdown', 50, 50); doigt(f.W, f.C, 'pointerup', 50, 50); assert.ok(f.fait.includes('entrer:a'));
  f.P.camera.pilote = null; doigt(f.W, v, 'pointerdown', 100, 100); doigt(f.W, v, 'pointermove', 100, 10); await dors(50); assert.ok(f.K.etat().axes[1] < -0.9); doigt(f.W, v, 'pointerup', 100, 10); f.K.fin(); f.W.close();
});
test('où aller : les douze mondes et les modes, chacun avec son nom ; un mode s\'ouvre, un monde en sort', () => {
  const f = monter(), ou = f.q('[data-pk-ou]'); ou.click(); const l = [...f.boite.querySelectorAll('[data-ou]')]; assert.equal(l.length, STATIONS.length + 2); for (const b of l) assert.ok(b.textContent && b.textContent === nomDuLieu(b.dataset.ou) && b.textContent !== b.dataset.ou, b.dataset.ou); l.at(-2).click(); assert.equal(f.fait.at(-1), 'mode:seption'); assert.equal(f.q('.px-puits-ou'), null); assert.equal(f.nom(), 'le seption');
  ou.click(); f.q('[data-ou="terre"]').click(); assert.deepEqual(f.fait.slice(-2), ['ferme', 'aller:8']); f.K.fin(); f.W.close();
});
