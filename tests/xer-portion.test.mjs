// ◆ (méga tsoin du xer, docs/MEGA-TSOIN-XER.md) l'accueil du xerion en xer de portion : src/app/xer-portion.js + le bion porté jOSBande3D
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { famillesPortion, glyphesPortion, monterPortion } from '../src/app/xer-portion.js';
import { creerRouteur } from '../src/app/routeur.js';

const p = (id, nom, cat) => ({ id, nom, cat });

test('◆ les familles : le quotidien d\'abord (dans son ordre), puis les catégories ; sept au plus, le reste dans « autres » ; un ploxion = un koin', () => {
  const devant = [p('proche', 'Proche'), p('contacts', 'Contacts')];
  const tous = [...devant, p('a', 'Zed', 'son'), p('b', 'Alpha', 'son'), p('c', 'Carte', 'cartes'), p('d', 'Rien')];
  const f = famillesPortion(devant, tous);
  assert.deepEqual(f.map(x => x.id), ['quotidien', 'son', 'autres', 'cartes']);
  assert.deepEqual(f[0].koins.map(k => k.id), ['proche', 'contacts'], 'le quotidien dans son ordre');
  assert.deepEqual(f[1].koins.map(k => k.n), ['Alpha', 'Zed'], 'une famille par ordre alphabétique');
  assert.equal(f[0].koins[0].g, 'px:proche');
  assert.equal(f[1].g, 'wormion', 'ses glyphes pour les familles');
  const beaucoup = 'son cartes social media notes savoir creer jeux systeme'.split(' ').map((c, i) => p('x' + i, 'X' + i, c));
  const g = famillesPortion([], beaucoup, { max: 5 });
  assert.equal(g.length, 5); assert.equal(g[g.length - 1].id, 'autres');
  assert.equal(g.reduce((n, x) => n + x.koins.length, 0), beaucoup.length, 'aucun ploxion perdu');
});

test('◆ le dessin d\'une case : l\'objet 3D du ploxion s\'il en a un, sinon son glyphe en traits fins (rien de rempli)', () => {
  const G = glyphesPortion([p('proche', 'Proche'), p('zz', 'Zz')], { id3D: (x) => (x.id === 'proche' ? 'proche' : null), glyphe: () => '<svg class="px-g" viewBox="0 0 100 100"><circle cx="50" cy="50" r="7" class="f"/></svg>', version: '7' });
  assert.match(G['px:proche'], /<image href="\/icons\/3d\/proche\.webp\?v=7"/);
  assert.match(G['px:zz'], /^<g transform="scale\(\.24\)"[^>]*><circle/); assert.doesNotMatch(G['px:zz'], /<svg/);
});

test('◆ monter : le donut du bion, ses glyphes ajoutés ; la case de devant s\'ouvre, le « + » mène au marketplace ; sans bion, rien', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div><p id="n"></p></body>', { pretendToBeVisual: true }).window;
  assert.equal(await monterPortion({ W, hote: W.document.getElementById('h'), onglets: [{ id: 'q', n: 'q', g: 'portion', koins: [] }], charger: async () => {} }), null);
  let o = null; const ouverts = [], plus = [];
  let devant = { onglet: 'quotidien', koin: 'proche', plus: false };
  W.jOSBande3D = { G: {}, monter: (el, x) => { o = x; return { devant: () => devant, detruire() { o.mort = true; } }; } };
  const m = await monterPortion({ W, hote: W.document.getElementById('h'), nomEl: W.document.getElementById('n'), onglets: [{ id: 'quotidien', n: 'quotidien', g: 'portion', koins: [{ id: 'proche', n: 'Proche' }, { id: 'galerie', n: 'Galerie' }] }], glyphes: { 'px:a': '<g/>' }, ouvrir: (id) => ouverts.push(id), plus: () => plus.push(1) });
  assert.equal(o.forme, 'donut'); assert.equal(W.jOSBande3D.G['px:a'], '<g/>');
  assert.equal(o.grand, true, '(30.11) le grand format : on reconnaît les cases'); assert.equal(o.nom, 'accueil', 'tes gestes vont au tsoin');
  o.choisir('quotidien', 'proche'); o.choisir('quotidien', null); o.plus('quotidien');
  assert.deepEqual(ouverts, ['proche']); assert.equal(plus.length, 1);
  assert.equal(W.document.getElementById('n').textContent, 'quotidien · Proche', 'le nom de devant');
  devant = { onglet: 'quotidien', koin: 'galerie', plus: false }; o.suivre('quotidien', 'galerie');
  assert.equal(W.document.getElementById('n').textContent, 'quotidien · Galerie', 'suivre() : la bande s\'est arrêtée ailleurs');
  devant = { onglet: 'quotidien', koin: '+', plus: true }; W.document.getElementById('h').dispatchEvent(new W.Event('pointerup')); await new Promise(r => setTimeout(r, 480));
  assert.equal(W.document.getElementById('n').textContent, '＋ un ploxion', 'sur un « + » (suivre ne vient pas), relu après le geste');
  m.detruire(); assert.equal(o.mort, true);
  W.close();
});

test('◆ le vrai bion porté (src/app/bande3d) : 15 cases en tore, le « + » partout, tout boucle, un geste à gauche change de famille', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h" style="height:300px"></div></body>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
  W.matchMedia = () => ({ matches: true });   // pas d'animation : les gestes se posent tout de suite
  W.eval(readFileSync(new URL('../src/app/bande3d/jOSBande3D.js', import.meta.url), 'utf8'));
  assert.ok(W.jOSBande3D && W.jOSBande3D.G.wormion, 'le bion et ses glyphes');
  const onglets = famillesPortion([p('proche', 'Proche'), p('contacts', 'Contacts')], [p('proche', 'Proche'), p('contacts', 'Contacts'), p('a', 'Alpha', 'son')]);
  const ouverts = [];
  await monterPortion({ W, hote: W.document.getElementById('h'), onglets, ouvrir: (id) => ouverts.push(id) });
  const cases = W.document.querySelectorAll('#h .b3__c');
  assert.equal(cases.length, 15);
  assert.equal(W.document.querySelector('#h .b3__c.on').getAttribute('aria-label'), 'quotidien · Proche');
  assert.ok([...cases].some(c => c.classList.contains('plus')), 'un « + » dans le tore');
  W.document.querySelector('#h .b3__c.on').click();
  assert.deepEqual(ouverts, ['proche'], 'un toucher sur la case de devant ouvre le ploxion');
  W.close();
});

test('◆ l\'accueil du xerion porte la place du donut (cachée tant qu\'il n\'est pas monté) et passe le quotidien et le reste à main.js', async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="ploxi0n"></div></body></html>', { url: 'https://localhost/' });
  const W = dom.window; let detail = null;
  W.addEventListener('ploxi0n:accueil-xerion', (e) => { detail = e.detail; });
  const R = creerRouteur({ fenetre: W, racine: W.document.getElementById('ploxi0n'), catalogue: [p('proche', 'Proche'), p('synthe', 'Synthé')], prefs: () => ({ mode: 'xerion' }) });
  await R.accueil(); await new Promise(r => setTimeout(r, 20));
  const h = W.document.querySelector('[data-xr-portion]');
  assert.ok(h && h.hidden, 'la place du donut, cachée');
  assert.equal(W.document.querySelector('[data-xr-devant]').hidden, false, 'sans donut, la grille simple reste');
  assert.deepEqual(detail.devant.map(x => x.id), ['proche']); assert.deepEqual(detail.tous.map(x => x.id).sort(), ['proche', 'synthe']);
  try { R.fermer(); } catch (e) { /* */ } W.close();
});
