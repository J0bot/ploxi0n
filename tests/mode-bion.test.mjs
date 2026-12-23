// ◈ (2.0.9) le mode bion : deux moitiés, deux pouces, le bion au milieu ; le vrai cerveau Rust (WASM), l'écran en JSDOM
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { chargerCoeur } from '../src/coeur/rust.js';
import { creerModeBion } from '../src/lot/mode-bion.js';
const wasm = await chargerCoeur(readFileSync(new URL('../public/coeur/ploxi_coeur.wasm', import.meta.url)));
const LISTE = ['synthe', 'horloge', 'clickion', 'autour', 'scanner', 'proche', 'couleurs', 'mode-bion'].map((id) => ({ id, nom: id }));
async function scene({ large = [844, 390] } = {}) {
  const { window: W } = new JSDOM('<!doctype html><body><div id="z"></div></body>', { url: 'https://localhost/', pretendToBeVisual: true }), dits = []; let B = null, fini = 0; W.HTMLCanvasElement.prototype.getContext = () => null; W.innerWidth = large[0]; W.innerHeight = large[1];
  const M = creerModeBion({ W, coeur: async () => wasm, ploxions: () => LISTE, ouvrir: (id) => dits.push('ouvrir ' + id), quitter: () => dits.push('quitter'), vibrer: () => {}, bion: { ecouter: (o) => { B = o; return () => { fini++; }; } } }), z = W.document.getElementById('z'), v = M.monter(z), c = () => W.document.querySelector('.px-mb'); await v.pret;
  const attendre = (ms) => new Promise((f) => setTimeout(f, ms)), jusqua = async (f) => { for (let i = 0; i < 150; i++) { if (f()) return true; await attendre(20); } return false; };
  const doigt = (type, id, x, y, t = 0) => { const e = new W.Event(type, { bubbles: true, cancelable: true }); Object.assign(e, { pointerId: id, clientX: x, clientY: y }); Object.defineProperty(e, 'timeStamp', { value: t }); c().dispatchEvent(e); };
  return { W, v, c, dits, attendre, jusqua, doigt, bion: () => B, fini: () => fini, fin: () => { v.unmount(); W.close(); } };
}
test('couché : à droite on glisse, à gauche on tourne, les deux ensemble : le trion', async () => {
  const s = await scene(); try {
    assert.ok(await s.jusqua(() => s.v.etat().devant)); const z0 = s.v.etat().z; s.doigt('pointerdown', 1, 640, 200); for (let i = 1; i <= 6; i++) { s.doigt('pointermove', 1, 640 - i * 14, 200); await s.attendre(20); } assert.ok(s.v.etat().x > 0.5, JSON.stringify(s.v.etat())); assert.ok(Math.abs(s.v.etat().z - z0) < 1e-9, 'le portion ne zoome pas'); assert.equal(s.v.etat().trion, false);
    s.doigt('pointerdown', 2, 211, 110); for (let i = 1; i <= 8; i++) { s.doigt('pointermove', 2, 211 + i * 9, 110 + i * 2); s.doigt('pointermove', 1, 560 + i * 4, 200); await s.attendre(20); } assert.ok(s.v.etat().trion); assert.ok(s.v.etat().z > z0 + 0.15); assert.match(s.c().textContent, /le trion/); assert.ok(s.c().classList.contains('trion'));
    s.doigt('pointerup', 1, 590, 200, 5000); s.doigt('pointerup', 2, 280, 126, 5000); assert.ok(await s.jusqua(() => !s.v.etat().trion)); assert.deepEqual(s.dits, []);
  } finally { s.fin(); }
});
test('debout, la rotation verrouillée : l\'écran se dessine couché, les doigts aussi', async () => {
  const s = await scene({ large: [390, 844] }); try { const e = s.v.etat(); assert.deepEqual([e.debout, e.L, e.H], [true, 844, 390]); await s.jusqua(() => s.v.etat().devant); s.doigt('pointerdown', 1, 190, 640); for (let i = 1; i <= 6; i++) { s.doigt('pointermove', 1, 190, 640 - i * 14); await s.attendre(20); } assert.ok(s.v.etat().x > 0.5, 'vers le haut de l\'écran = vers la gauche, couché'); } finally { s.fin(); }
});
test('le bion arrive, penche, tape ; il s\'en va', async () => {
  const s = await scene(), vue = (x, z) => ({ matrice: [1, 0, 0, 0, -x, 1, -z, 0, 0, 0, 1, 0, 0, 0, 0, 1], haut: 'dessus' }); try {
    await s.jusqua(() => s.v.etat().devant); s.bion().faces({ dessus: 'portion', dessous: 'wormion', avant: 'trion', arriere: 'ion', gauche: 'tsoin', droite: 'ploxion' }); const t = setInterval(() => s.bion().vue(vue(0.6, 0), 'bion-1'), 20); assert.ok(await s.jusqua(() => s.v.etat().x > 0.8), 'il penche : on glisse'); assert.ok(await s.jusqua(() => s.v.etat().t > 0.99), 'le trou est ouvert'); assert.equal(s.c().querySelector('.px-mb-bion').hidden, true, 'sans toile, rien n\'est dessiné'); assert.match(s.c().textContent, /bion-1 : penche-le/);
    clearInterval(t); s.bion().perdu(); assert.ok(await s.jusqua(() => s.v.etat().t < 0.01), 'le trou se referme'); s.bion().geste('coup'); s.bion().geste('deux-coups'); await s.attendre(600); assert.deepEqual(s.dits, [], 'deux coups : on recule, on n\'entre pas');
    const qui = s.v.etat().devant; s.bion().geste('coup'); assert.ok(await s.jusqua(() => s.dits.length)); assert.deepEqual(s.dits, ['ouvrir ' + qui]); assert.equal(s.c(), null); assert.equal(s.fini(), 1, 'le bion est lâché');
  } finally { s.fin(); }
});
test('entrer, sortir : le bouton, Échap ; lui-même n\'est pas dans son monde', async () => {
  const s = await scene(); try { await s.jusqua(() => s.v.etat().devant); assert.notEqual(s.v.etat().devant, 'mode-bion'); s.c().dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); assert.deepEqual(s.dits, ['quitter']); assert.equal(s.c(), null); } finally { s.fin(); }
  const u = await scene(); try { await u.jusqua(() => u.v.etat().devant); const q = u.v.etat().devant; u.c().querySelector('.px-mb-o').click(); assert.deepEqual(u.dits, ['ouvrir ' + q]); } finally { u.fin(); }
});
