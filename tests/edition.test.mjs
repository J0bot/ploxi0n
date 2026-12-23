// ⬡ (2.0.10) quelle version est là, et rien n'est perdu : ce qu'elle dit, quand, une seule fois ; le numéro du build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { creerEdition, quoiDire } from '../src/app/edition.js';
import { creerDepot } from '../src/marketplace/depot.js';
const N = { caches: 0, ploxions: 26, tsoins: 40, version: '2.0.10' };
test('quoi dire', () => {
  assert.equal(quoiDire({ ...N, magasin: true }), null, 'un téléphone neuf : rien'); assert.match(quoiDire({ ...N, magasin: true, caches: 18 }).texte, /18 autres sont toujours dans ce téléphone, cachés : ils reviennent.*40 tsoins et 26 ploxions\. Rien n'a été effacé/); assert.match(quoiDire({ ...N, magasin: true, caches: 1 }).texte, /Un autre est toujours/);
  assert.equal(quoiDire({ ...N, magasin: true, caches: 18, avant: { magasin: true } }), null, 'déjà dit'); assert.match(quoiDire({ ...N, magasin: false, avant: { magasin: true } }).titre, /complète/); assert.equal(quoiDire({ ...N, magasin: false }), null);
  assert.match(quoiDire({ ...N, magasin: false, compte: true, labo: false }).titre, /Le labo ne répond pas/); assert.equal(quoiDire({ ...N, magasin: false, compte: true, labo: false, avant: { labo: '2.0.10' } }), null); assert.equal(quoiDire({ ...N, magasin: false, compte: false, labo: false }), null, 'sans compte, le labo ne regarde personne');
  assert.ok(!/TestFlight/.test(JSON.stringify(quoiDire({ ...N, magasin: true, caches: 3 }))));
});
test('à l\'écran : après les nouveautés, une fois, et tout sauvegarder', async () => {
  const { window: W } = new JSDOM('<!doctype html><body><div id="ploxi0n"><div class="px-voile" id="nv"></div></div></body>', { url: 'https://localhost/' }), boxion = creerMemoire(), D = W.document, jusqua = async (f) => { for (let i = 0; i < 100; i++) { if (f()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; }; let sauves = 0;
  const faire = (magasin, plus = {}) => creerEdition({ W, boxion, magasin, version: '2.0.10', attente: 5, compter: async () => ({ caches: magasin ? 18 : 0, ploxions: 26, tsoins: 40 }), sauver: async () => { sauves++; return '12 fiches'; }, ...plus });
  try {
    const p = faire(true).auDemarrage(); await new Promise((r) => setTimeout(r, 40)); assert.equal(D.querySelector('.px-edition'), null, 'jamais par-dessus les nouveautés'); D.getElementById('nv').remove(); await p; assert.match(D.querySelector('.px-edition').textContent, /La version App Store/); D.querySelector('[data-ed="sauver"]').click(); assert.ok(await jusqua(() => /✓ 12 fiches/.test(D.querySelector('.px-edition').textContent))); assert.equal(sauves, 1); D.querySelector('[data-ed="ok"]').click(); assert.equal(D.querySelector('.px-edition'), null);
    assert.equal(await faire(true).auDemarrage(), null, 'une fois'); let sondes = 0; const f = await faire(false, { compte: () => true, labo: async () => { sondes++; return false; } }).auDemarrage(); assert.match(f.textContent, /Tes ploxions sont revenus/); f.remove(); assert.equal(sondes, 1); assert.equal(await faire(false, { compte: () => true, labo: async () => { sondes++; return false; } }).auDemarrage(), null); assert.equal(sondes, 1, 'le labo n\'est pas sondé à chaque lancement');
  } finally { W.close(); }
});
test('le dépôt App Store compte ce qu\'il cache, et n\'en perd aucun', async () => {
  const boxion = creerMemoire(), js = (id) => `window.jOSApps=window.jOSApps||{};window.jOSApps['${id}']={manifest:{id:'${id}'},mount(h){}};`; for (const id of ['spotify', 'trip', 'piano']) await boxion.put('ploxions', id, { id, nom: id, js: js(id), bions: [] }); await boxion.put('marketplace', 'installes', ['spotify', 'trip', 'piano']);
  const o = { boxion, http: { get: async () => ({ status: 503, texte: '', entetes: {} }) }, packLocal: [{ id: 'piano', nom: 'Piano' }], lireLocal: async (id) => js(id) }, M = creerDepot({ ...o, magasin: true }); assert.equal(await M.caches(), 2); await M.aJour(); assert.deepEqual((await M.installes()).map((x) => x.id), ['piano']);
  const C = creerDepot(o); assert.equal(await C.caches(), 0); assert.deepEqual((await C.installes()).map((x) => x.id).sort(), ['piano', 'spotify', 'trip']); assert.match(await C.bundle('spotify'), /spotify/);
});
test('le numéro dit laquelle : 1.0 l\'App Store, celui de package.json la complète ; avant les extensions', () => {
  const f = readFileSync(new URL('../fastlane/Fastfile', import.meta.url), 'utf8'); assert.match(f, /VERSION_MAGASIN = "1\.0"/); assert.match(f, /increment_build_number\([^\n]+\n {4}version_du_build\n/); assert.ok(f.indexOf('    version_du_build\n    begin') < f.indexOf('    ajouter_widgets\n      identifiant_widgets'.trimStart()) || f.indexOf('version_du_build\n    begin') < f.lastIndexOf('ajouter_widgets')); assert.match(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version, /^2\.\d+\.\d+$/);
});
