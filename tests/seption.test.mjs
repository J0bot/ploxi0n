// ✺ (2.5.0) le xer seption : une couche par xer, menée par le wormion et le portion ; et les planches du trikion
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerSeption, peauxDe, ouvertes, contour, SEPT } from '../src/lot/seption.js';
import { lirePlanches, svgDe, tracer, chargerTrikion } from '../src/app/trikion.js';
import { MODES } from '../src/app/modes.js';
import { DANS_MAGASIN, duBuild } from '../src/app/magasin.js';
import { chargerCoeur } from '../src/coeur/rust.js';
import { doigt } from './outils-puits.mjs';
const dors = (n) => new Promise((ok) => setTimeout(ok, n)), C = await chargerCoeur(readFileSync(new URL('../public/coeur/ploxi_coeur.wasm', import.meta.url)));
test('les planches : lues avec indulgence, la profondeur d\'un trait vient de sa taille ; les soixante-cinq du Figma sont là', async () => {
  const m = lirePlanches('# un mot\n@a 2\nF 0,0 100,0 100,100 0,100\nL 40,40 60,60\nT lire 0,0 10,10\n@<x> 1\nF 0,0 1,1\n@b\nF 1,x 2,2\nF 5,5 9,9'); assert.deepEqual([...m.keys()], ['a', 'b']); assert.deepEqual(m.get('a').traits.map((t) => [t.ferme, t.p]), [[true, 0], [false, 1]]); assert.equal(m.get('a').ratio, 2); assert.equal(m.get('b').traits.length, 1); assert.equal(lirePlanches(null).size, 0);
  const t = await chargerTrikion(); assert.ok(t.size >= 65); for (const n of ['wormion-carre', 'portion', 'papillon', 'lecteur', ...Array.from({ length: 40 }, (_, i) => 'xer-' + (i + 1))]) { assert.ok(t.has(n), n); for (const q of t.get(n).traits) for (const p of q.pts) assert.ok(p.every((v) => v > -25 && v < 125), n); }
  const s = svgDe(t.get('portion')); assert.match(s, /^<svg class="px-g px-tk" viewBox="0 0 [\d.]+ [\d.]+"/); assert.equal((s.match(/<path /g) || []).length, 7); assert.equal(svgDe(null), ''); const l = []; tracer({ beginPath() {}, moveTo: (...a) => l.push(a), lineTo: (...a) => l.push(a), closePath() {}, stroke: () => l.push('fin') }, t.get('petite-portion'), 50, 50, 100); assert.equal(l.at(-1), 'fin'); assert.ok(l.slice(0, -1).flat().every(Number.isFinite));
});
test('une couche par xer, le seption au cœur : aujourd\'hui sept ; un xer de plus, une couche de plus', () => {
  const x = MODES.map(([id, , nom]) => ({ id, nom })), p = peauxDe(x); assert.equal(p.length, SEPT); assert.equal(p.at(-1).id, 'seption'); assert.equal(new Set(p.map((q) => q.teinte)).size, SEPT); assert.equal(peauxDe([...x, { id: 'neuf', nom: 'neuf' }]).length, SEPT + 1); assert.equal(peauxDe(null).length, 1);
  for (const q of p) { const c = contour(q.forme); assert.ok(c.length >= 4 && c.every(([a, b]) => Math.hypot(a, b) <= 1.25 && Number.isFinite(a + b)), q.id); } assert.equal(ouvertes(-1.35, 7), 0); assert.equal(ouvertes(1.45, 7), 7); let a = -1; for (let z = -1.35; z <= 1.45; z += 0.05) { const o = ouvertes(z, 7); assert.ok(o >= a); a = o; }
});
/** le seption monté, sa toile en 390 × 480, ses cases en 160 × 160 */
async function monter(plus = {}) {
  const { window: W } = new JSDOM('<!doctype html><body><div id="h"></div></body>', { url: 'http://localhost/', pretendToBeVisual: true }), fait = []; const S = creerSeption({ W, coeur: async () => C, ploxions: () => [{ id: 'agenda', nom: 'Agenda' }, { id: 'proche', nom: 'Proche' }, { id: 'musique', nom: 'Musique' }, { id: 'seption', nom: 'Seption' }], xers: () => MODES.map(([id, , nom]) => ({ id, nom })), ouvrir: (id) => fait.push('ouvrir:' + id), quitter: () => fait.push('quitter'), ...plus });
  const v = S.monter(W.document.getElementById('h')), q = (s) => W.document.querySelector(s), O = q('[data-pk="wormion"]'), P = q('[data-pk="portion"]'), T = q('.px-sept canvas'); for (const el of [O, P]) el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 160, height: 160 }); T.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390, height: 480 }); await v.pret; await dors(60); return { W, S, v, q, O, P, T, fait };
}
const tourner = async (f, deg) => { const R = 50, p = (a) => [80 + R * Math.cos(a), 80 + R * Math.sin(a)], n = Math.ceil(Math.abs(deg) / 10); doigt(f.W, f.O, 'pointerdown', ...p(0)); for (let i = 1; i <= n; i++) { doigt(f.W, f.O, 'pointermove', ...p(deg * i / n * Math.PI / 180)); if (i % 4 === 0) await dors(18); } await dors(20); doigt(f.W, f.O, 'pointerup', ...p(deg * Math.PI / 180)); await dors(30); };
test('le wormion traverse les couches, dans les deux sens ; le portion se déplace ; toucher le portion ouvre, et le seption se met en pause', async () => {
  const f = await monter(); assert.equal(f.v.etat().peaux.length, SEPT); assert.equal(f.v.etat().devant, 'agenda'); const a = f.v.etat().couche; await tourner(f, 110); const b = f.v.etat().couche; assert.ok(b > a, a + ' → ' + b); assert.match(f.q('[data-pk-ou] small').textContent, /^couche \d sur 7 · /); await tourner(f, -200); assert.ok(f.v.etat().couche < b);
  const x = f.v.etat().x; doigt(f.W, f.P, 'pointerdown', 80, 80); doigt(f.W, f.P, 'pointermove', 40, 80); await dors(40); assert.ok(f.v.etat().x > x); doigt(f.W, f.P, 'pointercancel', 40, 80); await dors(700); const devant = f.v.etat().devant; doigt(f.W, f.P, 'pointerdown', 80, 80); doigt(f.W, f.P, 'pointerup', 80, 80); assert.deepEqual(f.fait, ['ouvrir:' + devant]); assert.equal(f.v.etat().pause, true); assert.equal(f.q('.px-sept').hidden, true);
  f.W.dispatchEvent(new f.W.CustomEvent('ploxi0n:courant', { detail: 'seption' })); assert.equal(f.v.etat().pause, false); assert.equal(f.v.etat().devant, devant, 'au même endroit'); f.W.dispatchEvent(new f.W.CustomEvent('ploxi0n:courant', { detail: null })); assert.equal(f.v.etat().pause, true, 'l\'accueil revient : il s\'efface'); f.v.unmount(); assert.equal(f.q('.px-sept'), null); f.W.close();
});
test('toucher le wormion recule, puis quitte ; toucher un ploxion y va, le toucher encore l\'ouvre', async () => {
  const f = await monter(), t = (el, x, y) => { doigt(f.W, el, 'pointerdown', x, y); doigt(f.W, el, 'pointerup', x, y); }; await tourner(f, 120); t(f.O, 60, 60); await dors(700); assert.ok(f.v.etat().z < -0.8); assert.deepEqual(f.fait, []); { const u = 96 * Math.exp(f.v.etat().z); t(f.T, 195 - u / 2, 240 - u * 0.866); } await dors(900); const d = f.v.etat().devant; assert.notEqual(d, 'agenda'); t(f.T, 195, 240); assert.deepEqual(f.fait, ['ouvrir:' + d]); f.v.unmount(); f.W.close();
  const g = await monter(); doigt(g.W, g.O, 'pointerdown', 60, 60); doigt(g.W, g.O, 'pointerup', 60, 60); assert.deepEqual(g.fait, ['quitter']); g.v.unmount(); g.W.close();
});
test('la liste : les sept couches, enfiler celle où l\'on est (jamais celle qu\'on porte), ailleurs, et ouvrir l\'app ici', async () => {
  const m = []; let dep = false; const f = await monter({ xer: () => 'xerion', enfiler: (id) => m.push(id), depart: { est: () => dep, mettre: (o) => { dep = o; } }, ailleurs: [{ id: 'le-puits', nom: 'le puits' }] }), ou = f.q('[data-pk-ou]'), l = () => [...f.W.document.querySelectorAll('.px-puits-ou button')]; ou.click(); assert.equal(l().filter((b) => b.dataset.couche).length, SEPT); f.q('[data-couche="4"]').click(); await dors(700); assert.equal(f.v.etat().couche, 4); assert.equal(f.v.etat().menu, false);
  ou.click(); f.q('[data-enfiler]').click(); assert.deepEqual(m, ['xerboxion']); ou.click(); f.q('[data-couche="1"]').click(); await dors(700); ou.click(); assert.equal(f.q('[data-enfiler]'), null); f.q('[data-depart]').click(); assert.equal(dep, true); ou.click(); assert.match(f.q('[data-depart]').textContent, /ne plus/); f.q('[data-ailleurs]').click(); assert.deepEqual(f.fait, ['ouvrir:le-puits']); f.v.unmount(); f.W.close();
});
test('au bout du wormion, le cœur : le cube d\'un ploxion qui en a un ; le portion ouvre le ploxion lui-même', async () => {
  const f = await monter({ ploxions: () => [{ id: 'musique', nom: 'Musique' }], coeurs: { musique: { id: 'le-cube', nom: 'le cube musique' } } }); f.q('[data-pk-ou]').click(); f.q('[data-couche="7"]').click(); await dors(900); assert.match(f.q('[data-pk-ou] small').textContent, /^au cœur : le cube musique/); await tourner(f, 200); await dors(100); assert.deepEqual(f.fait, ['ouvrir:le-cube']); f.v.unmount(); f.W.close();
  const g = await monter({ ploxions: () => [{ id: 'musique', nom: 'Musique' }], coeurs: { musique: { id: 'le-cube', nom: 'le cube musique' } } }); doigt(g.W, g.P, 'pointerdown', 80, 80); doigt(g.W, g.P, 'pointerup', 80, 80); assert.deepEqual(g.fait, ['ouvrir:musique']); g.v.unmount(); g.W.close();
});
test('mode xeroction seulement', () => { assert.equal(DANS_MAGASIN.has('seption'), false); assert.deepEqual(duBuild([{ id: 'seption' }, { id: 'horloge' }], true).map((p) => p.id), ['horloge']); });
