// ▦ (0.99.74) le ploxion Galerie (src/lot/galerie.js) : filtrer, grouper, ce jour-là, la grille et la vue en grand avec un faux PloxiGalerie
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { ceJourLa, filtrer, grouper, creerGalerie, noterVu, aRegarder } from '../src/lot/galerie.js';

const MAINT = new Date(2026, 10, 27, 12).getTime();
const ITEMS = [
  { id: 'a', t: new Date(2026, 10, 27, 9).getTime(), type: 'photo', fav: true, lat: 46.5, lng: 6.6 },
  { id: 'b', t: new Date(2026, 9, 3).getTime(), type: 'video', duree: 12, fav: false },
  { id: 'c', t: new Date(2025, 10, 27, 18).getTime(), type: 'photo', fav: false },
  { id: 'd', t: new Date(2023, 10, 27, 8).getTime(), type: 'photo', fav: false },
];

test('▦ filtrer, ce jour-là, grouper par mois', () => {
  assert.equal(ceJourLa(ITEMS[2].t, MAINT), true); assert.equal(ceJourLa(ITEMS[0].t, MAINT), false, 'aujourd\'hui n\'est pas « ce jour-là »');
  assert.deepEqual(filtrer(ITEMS, 'videos').map(x => x.id), ['b']);
  assert.deepEqual(filtrer(ITEMS, 'favoris').map(x => x.id), ['a']);
  assert.deepEqual(filtrer(ITEMS, 'lieux').map(x => x.id), ['a']);
  assert.deepEqual(filtrer(ITEMS, 'cejour', MAINT).map(x => x.id), ['c', 'd']);
  const g = grouper(ITEMS, 'tout'); assert.deepEqual(g.map(x => x.debut), [0, 1, 2, 3]); assert.match(g[0].titre, /novembre 2026/);
});

test('▦ la galerie : la photothèque par pages, les vignettes à la demande, en grand', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>', { pretendToBeVisual: true }).window, appels = [];
  const plugin = {
    lister: async (o) => { appels.push(['lister', o.debut]); return { total: ITEMS.length, limite: false, items: ITEMS.slice(o.debut, o.debut + o.n) }; },
    vignettes: async (o) => { appels.push(['vignettes', o.ids.length]); return { vignettes: Object.fromEntries(o.ids.map(id => [id, 'AAAA'])) }; },
    original: async (o) => ({ chemin: '/tmp/galerie/' + o.id + '.jpg', type: 'photo' }),
  };
  const G = creerGalerie({ W, plugin, convertir: (c) => 'capacitor://localhost/_capacitor_file_' + c, maintenant: () => MAINT });
  const h = W.document.getElementById('h'); G.mount(h);
  await new Promise(r => setTimeout(r, 120));
  assert.equal(G.total(), 4); assert.equal(h.querySelectorAll('[data-g-i]').length, 4);
  assert.ok(appels.some(a => a[0] === 'vignettes'), 'sans IntersectionObserver : les vignettes sont demandées tout de suite');
  assert.match(h.querySelector('[data-g-id="a"] img').getAttribute('src'), /^data:image\/jpeg;base64,AAAA/);
  h.querySelector('[data-gl-puce="cejour"]').click();
  assert.equal(h.querySelectorAll('[data-g-i]').length, 2); assert.match(h.querySelector('.px-gl-m').textContent, /il y a 1 an/);
  h.querySelector('[data-g-i="0"]').click(); await new Promise(r => setTimeout(r, 20));
  const v = W.document.querySelector('.px-gl-grand'); assert.ok(v, 'la vue en grand');
  assert.equal(v.querySelector('[data-glg-media] img').getAttribute('src'), 'capacitor://localhost/_capacitor_file_/tmp/galerie/c.jpg');
  v.querySelector('[data-glg="fermer"]').click(); assert.equal(W.document.querySelector('.px-gl-grand'), null);
});

test('▦ hors de l\'iPhone : un message clair', () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>').window;
  const G = creerGalerie({ W }); const h = W.document.getElementById('h'); G.mount(h);
  assert.match(h.querySelector('[data-gl-info]').textContent, /dans l'app sur l'iPhone/);
});

test('◈ filtrer les glyphes, noter ce qui a été vu, ce qu\'il reste à regarder', () => {
  assert.deepEqual(filtrer(ITEMS, 'glyphes', MAINT, new Set(['b', 'c'])).map(x => x.id), ['c'], 'une vidéo n\'a pas de glyphe');
  assert.deepEqual(filtrer(ITEMS, 'glyphes', MAINT, null), []);
  const vus = noterVu({}, 'a', 0); noterVu(vus, 'c', 2);
  assert.deepEqual(aRegarder(ITEMS, vus, 5).map(x => x.id), ['d'], 'pas les vidéos, pas ce qui est déjà vu');
  const plein = {}; for (let i = 0; i < 5; i++) noterVu(plein, 'p' + i, 0, 3); assert.deepEqual(Object.keys(plein), ['p2', 'p3', 'p4'], 'les plus anciens oubliés');
});

test('◈ la puce glyphes : les photos regardées dans le téléphone, seules celles avec des glyphes, le ◭ 3d en grand', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>', { pretendToBeVisual: true, url: 'https://ploxi0n.test/' }).window, regardees = [];
  const plugin = {
    lister: async (o) => ({ total: ITEMS.length, limite: false, items: ITEMS.slice(o.debut, o.debut + o.n) }),
    vignettes: async (o) => ({ vignettes: Object.fromEntries(o.ids.map(id => [id, 'B64' + id])) }),
    original: async (o) => ({ chemin: '/tmp/galerie/' + o.id + '.jpg', type: 'photo' }),
  };
  const analyser = async (u) => { regardees.push(u); return u.endsWith('B64c') ? { dessin: true, zones: [{ x: 0, y: 0, w: 1, h: 1 }] } : { dessin: false, zones: [] }; };
  const G = creerGalerie({ W, plugin, maintenant: () => MAINT, analyser, glyphesBion: async () => ({}) });
  const h = W.document.getElementById('h'); G.mount(h);
  await new Promise(r => setTimeout(r, 80));
  h.querySelector('[data-gl-puce="glyphes"]').click();
  await new Promise(r => setTimeout(r, 200));
  assert.equal(regardees.length, 3, 'les trois photos, pas la vidéo');
  assert.deepEqual([...h.querySelectorAll('[data-g-i]')].map(c => c.getAttribute('data-g-id')), ['c'], 'seule la photo avec des glyphes');
  assert.match(h.querySelector('[data-gl-info]').textContent, /1 photo avec des glyphes · 3 \/ 3 regardées/);
  assert.equal(JSON.parse(W.localStorage.getItem('xb:galerie:glyphes')).c, 1, 'ce qui a été vu est noté');
  h.querySelector('[data-g-i="0"]').click(); await new Promise(r => setTimeout(r, 20));
  assert.ok(W.document.querySelector('.px-gl-grand [data-glg="g3d"]'), 'le ◭ 3d en grand');
});
