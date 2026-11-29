// ◆ (0.99.85) les icônes 3D des ploxions : chill-tekk, sans tuile, qu'on tourne au doigt (src/app/icones-3d/, tools/icones-3d/rendre.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { MODELES, POSE } from '../src/app/icones-3d/modeles.js';
import { ICONES_3D, VERSION_3D } from '../src/app/icones-3d/liste.js';
import { physique, creerIcones3D } from '../src/app/icones-3d/vivantes.js';
import { svgXerkion, id3D } from '../src/app/xerkion-icone.js';

test('◆ chaque objet a son image de repli et sa place dans la liste (tools/icones-3d/rendre.mjs), le tsoin compris', () => {
  const ids = Object.keys(MODELES);
  assert.ok(ids.length >= 16); assert.ok(ids.includes('journal-tsoins'), 'RS-7 : « le tsoin en 3d aussi »');
  for (const id of ids) { assert.ok(existsSync(new URL('../public/icons/3d/' + id + '.webp', import.meta.url)), id + '.webp'); assert.ok(ICONES_3D.has(id), id + ' dans liste.js'); }
  assert.match(VERSION_3D, /^[0-9a-f]{8}$/); assert.equal(POSE.length, 3);
});

test('◆ l\'icône : l\'objet seul (pas de tuile), reconnu aussi par le nom d\'un ploxion du labo ; sans objet, le glyphe en relief sans carré', () => {
  assert.equal(id3D({ id: 'notifs' }), 'notifs');
  assert.equal(id3D({ id: 'trip-report-7', nom: 'Trip report' }), 'trip');
  assert.equal(id3D({ id: 'xp', nom: 'Jeu' }), null);
  const s = svgXerkion({ id: 'galerie', nom: 'Galerie' }, { style: '3d' });
  assert.match(s, /data-3d="galerie"/); assert.match(s, /<image href="\/icons\/3d\/galerie\.webp\?v=[0-9a-f]{8}"/);
  const sans = svgXerkion({ id: 'xp', nom: 'Jeu', cat: 'jeux' }, { style: '3d' });
  assert.doesNotMatch(sans, /data-3d=/); assert.equal((sans.match(/<path d="M[\d.]+ [\d.]+C/g) || []).length, 0, 'pas de super-ellipse : pas de carré');
});

test('◆ la physique : l\'élan se perd, puis l\'icône revient à sa pose et s\'arrête (rien ne tourne en boucle)', () => {
  let e = { rx: 0.4, ry: 2.5, vx: 0, vy: 8 };
  let n = 0; while (!e.fini && n < 2000) { e = physique(e, 1 / 60); n++; }
  assert.ok(e.fini, 'au repos'); assert.equal(e.ry, 0); assert.equal(e.rx, 0);
  assert.ok(n < 600, 'en moins de 10 s (' + n + ' pas)');
});

test('◆ vivantes : l\'image devient un canvas ; glisser tourne l\'icône et n\'ouvre pas le ploxion ; un toucher passe', async () => {
  const W = new JSDOM('<!doctype html><html><body><div id="e"><button class="px-tuile" data-id="notifs"><span class="px-ic"><svg data-3d="notifs"></svg></span></button></div></body></html>', { pretendToBeVisual: true }).window;
  W.WebGLRenderingContext = function () {};
  W.HTMLCanvasElement.prototype.getContext = function () { return { canvas: this, clearRect() {}, drawImage() {} }; };
  W.HTMLCanvasElement.prototype.setPointerCapture = function () {};
  const dessins = [];
  const I = creerIcones3D({ W, densite: () => 2, charger: async () => ({ creerRendu: () => ({ dessiner: (id, ctx, r) => { dessins.push([id, r ? r.ry : 0]); return true; }, fin() {} }) }) });
  assert.equal(await I.hydrater(W.document.getElementById('e')), 1);
  const cv = W.document.querySelector('canvas[data-3d-vivant="notifs"]'); assert.ok(cv, 'le canvas vivant');
  const ouverts = []; W.document.getElementById('e').addEventListener('click', () => ouverts.push(1));
  let horloge = 1000;
  const ev = (t, x, y) => { const e = new W.Event(t, { bubbles: true, cancelable: true }); horloge += 16; for (const [k, v] of Object.entries({ clientX: x, clientY: y, pointerId: 1, timeStamp: horloge })) Object.defineProperty(e, k, { value: v }); cv.dispatchEvent(e); };
  ev('pointerdown', 10, 10); for (let i = 1; i <= 6; i++) ev('pointermove', 10 + i * 8, 10); ev('pointerup', 58, 10);
  assert.ok(dessins.some(([, ry]) => Math.abs(ry) > 0.5), 'tournée');
  cv.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.equal(ouverts.length, 0, 'le clic après un glissé est arrêté');
  await new Promise(r => setTimeout(r, 450));
  ev('pointerdown', 20, 20); ev('pointerup', 20, 20); cv.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.equal(ouverts.length, 1, 'un toucher ouvre');
  W.close();
});

test('◆ three.js n\'entre que par l\'accueil du xerion (un import à la demande), jamais dans le démarrage', () => {
  const v = readFileSync(new URL('../src/app/icones-3d/vivantes.js', import.meta.url), 'utf8'), main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(v, /import\('\.\/scene\.js'\)/); assert.doesNotMatch(v, /^import .* from 'three'/m);
  assert.doesNotMatch(main, /from 'three'|icones-3d\/scene/);
});

test('◆ (0.99.86) les formes du xerboxion en cage : la règle du labo (Octaèdre, Cube, Tesseract, Simplexe…), une forme inconnue = l\'Octaèdre', async () => {
  const { cageDe } = await import('../src/app/icones-3d/scene.js');
  const n = (f) => { const c = cageDe(f); return [c.v.length, c.a.length]; };
  assert.deepEqual(n('Octaèdre'), [6, 12]); assert.deepEqual(n('Cube'), [8, 12]); assert.deepEqual(n('Tétraèdre'), [4, 6]);
  assert.deepEqual(n('Tesseract'), [16, 32]); assert.deepEqual(n('Simplexe 4D'), [5, 10]); assert.deepEqual(n('Prisme hexagonal'), [12, 18]);
  assert.deepEqual(n('Icosaèdre'), [12, 30]); assert.deepEqual(n('Bipyramide hexagonale'), [8, 18]); assert.deepEqual(n('Prisme à 11 côtés'), [22, 33]);
  assert.ok(cageDe('Hypersphère 4D').o.length >= 3, 'des anneaux'); assert.deepEqual(n('Une forme qui n\'existe pas'), [6, 12]);
});

test('◆ (0.99.87, RS-7 : « pas des glyphes dans des glyphes ») chaque forme est un solide avec une face avant (vers la caméra) où poser le glyphe', async () => {
  const { solideDe, faceAvant } = await import('../src/app/icones-3d/scene.js');
  const formes = ['Octaèdre', 'Cube', 'Tesseract', 'Penteract', 'Hypersphère 4D', 'Simplexe 4D', 'Tétraèdre', 'Icosaèdre', 'Cylindre', 'Pyramide carrée', 'Prisme hexagonal', 'Bipyramide hexagonale', 'Prisme à 11 côtés', 'Une forme qui n\'existe pas'];
  for (const f of formes) {
    const s = solideDe(f), g = s.corps || s.verre; assert.ok(g, f + ' : un corps');
    const face = faceAvant(g); assert.ok(face, f + ' : une face avant');
    assert.ok(face.r > 0.25, f + ' : la face tient un glyphe (r = ' + face.r.toFixed(2) + ')');
    assert.ok(face.z > 0.2, f + ' : la face est devant le centre');
    assert.ok(Math.hypot(face.c.x, face.c.y) < 0.6, f + ' : la face est au milieu de l\'icône');
  }
  assert.ok(solideDe('Tesseract').verre && solideDe('Tesseract').interieur.length === 1, 'le tesseract : le verre et le cube dedans');
  assert.equal(solideDe('Penteract').interieur.length, 2);
});

test('◆ (0.99.86) un ploxion ou un cubion sans objet porte sa forme et son glyphe ; la couche vivante les prend aussi', async () => {
  const p = svgXerkion({ id: 'xp', nom: 'Jeu', cat: 'jeux' }, { style: '3d' }), c = svgXerkion({ id: 'cubion-x', nom: 'un cubion' }, { style: '3d' });
  assert.match(p, /data-3d-forme="Octaèdre"/); assert.match(c, /data-3d-forme="Cube"/); assert.match(p, /data-glyphe="1"/);
  const W = new JSDOM('<!doctype html><html><body><div id="e"><span class="px-ic">' + c + '</span></div></body></html>', { pretendToBeVisual: true }).window;
  W.WebGLRenderingContext = function () {}; W.HTMLCanvasElement.prototype.getContext = function () { return { canvas: this, clearRect() {}, drawImage() {} }; };
  const formes = [];
  const I = creerIcones3D({ W, densite: () => 2, charger: async () => ({ creerRendu: () => ({ ajouterForme: (cle, f, g) => { formes.push([f, g.length > 10]); return cle; }, dessiner: () => true, fin() {} }) }) });
  assert.equal(await I.hydrater(W.document.getElementById('e')), 1);
  assert.deepEqual(formes, [['Cube', true]], 'la forme du cubion et son glyphe');
  assert.match(W.document.querySelector('canvas').getAttribute('data-3d-vivant'), /^f\|Cube\|/);
  W.close();
});

test('◆ (0.99.86) le partage pour le labo : partage/jOSIcones3D (le bion autonome, son module, ses images, la démo, le mode d\'emploi)', () => {
  const ici = (f) => new URL('../partage/jOSIcones3D/' + f, import.meta.url);
  for (const f of ['jOSIcones3D.js', 'module.js', 'demo.html', 'README.md']) assert.ok(existsSync(ici(f)), f);
  for (const id of ICONES_3D) assert.ok(existsSync(ici('icons/' + id + '.webp')), 'icons/' + id + '.webp (relancer tools/icones-3d/bion.mjs)');
  assert.match(readFileSync(ici('jOSIcones3D.js'), 'utf8'), /jOSIcones3D/);
  const lisez = readFileSync(ici('README.md'), 'utf8'); for (const m of ['monter', 'hydrater', 'Octaèdre', 'Cube', 'Tesseract']) assert.ok(lisez.includes(m), m);
});
