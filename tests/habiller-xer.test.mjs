// ◆ (méga tsoin, marches 2 et 4) le xerion habille les ploxions : src/app/habiller-xer.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { ongletsDe, poseRoue, creerHabillageXer } from '../src/app/habiller-xer.js';

const fen = (html) => { const W = new JSDOM('<!doctype html><body><div id="ploxi0n">' + html + '</div></body>', { runScripts: 'outside-only', pretendToBeVisual: true }).window; W.matchMedia = () => ({ matches: true }); return W; };
const attendre = (W) => new Promise(r => W.requestAnimationFrame(() => setTimeout(r, 0)));

test('◆ les onglets d\'une barre : un par bouton, son glyphe d\'après le symbole (sinon un des siens, fixe), l\'actif', () => {
  const W = fen('<nav id="n"><button data-gl-puce="tout" class="on">▦ tout</button><button data-gl-puce="videos">▷ vidéos</button><button data-nt-sujet="build">build</button></nav>');
  const o = ongletsDe(W.document.getElementById('n'));
  assert.deepEqual(o.map(x => [x.id, x.n, x.g, x.on]), [['data-gl-puce=tout', 'tout', 'portion', true], ['data-gl-puce=videos', 'vidéos', 'wormion', false], ['data-nt-sujet=build', 'build', o[2].g, false]]);
  assert.equal(ongletsDe(W.document.getElementById('n'))[2].g, o[2].g, 'le même glyphe à chaque fois');
  assert.ok(['wormion', 'portion', 'koins', 'ion', 'sablier', 'trion', 'losange', 'x', 'page'].includes(o[2].g), 'un de SES glyphes');
  W.close();
});

test('◆ la roue : la carte de devant au centre, les voisines penchées et plus pâles, au-delà invisibles ; tout boucle (après la dernière, la première)', () => {
  const d = poseRoue(3, 3, 10); assert.equal(d.e, 0); assert.equal(d.devant, true); assert.equal(d.opacity, 1);
  assert.ok(poseRoue(4, 3, 10).opacity < 1); assert.equal(poseRoue(8, 3, 10).opacity, 0);
  assert.equal(poseRoue(0, 9, 10).e, 1, 'la première vient après la dernière');
  assert.match(poseRoue(4, 3, 10).transform, /rotateX\(-24deg\)/);
});

test('◆ le cylindre : la barre d\'origine cachée, le bion monté à côté ; une case clique le vrai bouton ; hors du xerion, rien', async () => {
  const W = fen('<div class="px-page"><nav data-gl-puces><button data-gl-puce="tout" class="on">▦ tout</button><button data-gl-puce="videos">▷ vidéos</button></nav></div>');
  W.eval(readFileSync(new URL('../src/app/bande3d/jOSBande3D.js', import.meta.url), 'utf8'));
  const choisis = []; W.document.querySelector('[data-gl-puces]').addEventListener('click', (e) => { const b = e.target.closest('[data-gl-puce]'); if (b) choisis.push(b.getAttribute('data-gl-puce')); });
  let xerion = false;
  const H = creerHabillageXer({ W, racine: W.document.getElementById('ploxi0n'), actif: () => xerion });
  await attendre(W); assert.equal(W.document.querySelector('.px-cyl'), null, 'pas dans un autre xer');
  xerion = true; H.scan(); await attendre(W); await attendre(W);
  assert.ok(W.document.querySelector('[data-gl-puces]').classList.contains('px-cyl-cache'));
  const cases = [...W.document.querySelectorAll('.px-cyl .b3__c')];
  assert.equal(cases.length, 3, 'deux puces et le « + »');
  cases.find(c => /vid/i.test(c.textContent)).click();
  assert.deepEqual(choisis, ['videos'], 'la vraie puce cliquée');
  H.fin(); assert.equal(W.document.querySelector('.px-cyl'), null); assert.equal(W.document.querySelector('.px-cyl-cache'), null);
  W.close();
});

test('◆ la roue : vide, la liste reste à plat ; avec des cartes, la roue et son « + » ; un toucher sur une autre carte la fait venir, pas d\'ouverture', async () => {
  const W = fen('<div class="px-page"><input data-nt-in="voir"><div data-nt-liste><p>aucune notification</p></div></div>');
  const ouverts = []; W.document.querySelector('.px-page').addEventListener('click', (e) => { const b = e.target.closest('[data-nt-id]'); if (b) ouverts.push(b.getAttribute('data-nt-id')); });
  const H = creerHabillageXer({ W, racine: W.document.getElementById('ploxi0n') });
  await attendre(W);
  const l = W.document.querySelector('[data-nt-liste]');
  assert.equal(l.classList.contains('px-roue'), false, 'pas de roue autour d\'une phrase');
  l.innerHTML = '<h3>aujourd\'hui</h3><button data-nt-id="a">a</button><button data-nt-id="b">b</button><button data-nt-id="c">c</button>';
  await attendre(W); await attendre(W);
  assert.equal(l.classList.contains('px-roue'), true);
  assert.ok(l.lastElementChild.classList.contains('px-roue-plus'), 'le « + » en fait partie, à la fin');
  assert.equal(l.querySelector('.px-roue-devant').getAttribute('data-nt-id'), 'a', 'devant : la première carte, pas le titre du jour');
  l.querySelector('[data-nt-id="b"]').click();
  assert.deepEqual(ouverts, [], 'une autre carte : la roue va vers elle');
  assert.equal(l.querySelector('.px-roue-devant').getAttribute('data-nt-id'), 'b');
  l.querySelector('[data-nt-id="b"]').click();
  assert.deepEqual(ouverts, ['b'], 'la carte de devant : le clic du ploxion');
  H.fin(); assert.equal(l.classList.contains('px-roue'), false); assert.equal(l.querySelector('.px-roue-plus'), null);
  W.close();
});
