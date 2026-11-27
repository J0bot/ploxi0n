// ◌ ✦ (0.99.73) le xer qui suit ton corps, et le thème vivant (src/app/septax-corps.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { ajustements, varsTheme, creerCorps, creerThemeVivant } from '../src/app/septax-corps.js';

test('◌ le corps : route, marche, nuit immobile', () => {
  assert.deepEqual(ajustements({ activite: 'voiture', heure: 14 }), ['px-corps-route']);
  assert.deepEqual(ajustements({ activite: 'pied', heure: 23 }), ['px-corps-marche'], 'marcher la nuit : marcher d\'abord');
  assert.deepEqual(ajustements({ activite: 'immobile', heure: 23 }), ['px-corps-nuit']);
  assert.deepEqual(ajustements({ activite: null, heure: 3 }), ['px-corps-nuit']);
  assert.deepEqual(ajustements({ activite: 'immobile', heure: 15 }), []);
});

test('◌ le corps branché : seulement si tu l\'as allumé', () => {
  const W = new JSDOM('<!doctype html><html><body></body></html>').window; let on = false;
  const C = creerCorps({ W, etat: () => ({ activite: 'voiture' }), actif: () => on });
  assert.equal(W.document.documentElement.classList.contains('px-corps-route'), false);
  on = true; C.appliquer(); assert.equal(W.document.documentElement.classList.contains('px-corps-route'), true);
  on = false; C.appliquer(); assert.equal(W.document.documentElement.classList.contains('px-corps-route'), false); C.arreter();
});

test('✦ le thème vivant : des #rrggbb seulement, local + labo + widgets', async () => {
  assert.deepEqual(varsTheme({ acc: '#00E5FF', fond: 'red;}body{x', texte: '#ffffff' }), { '--acc': '#00e5ff', '--texte': '#ffffff' });
  const W = new JSDOM('<!doctype html><html><body></body></html>').window, store = new Map(), publie = [], labo = new Map();
  const boxion = { get: async (c, k) => store.get(c + '/' + k) ?? null, put: async (c, k, v) => { store.set(c + '/' + k, v); } };
  const jb = { load: async (c, k) => ({ data: labo.get(c + '/' + k) ?? null }), save: async (c, k, v) => { labo.set(c + '/' + k, v); } };
  labo.set('ui/theme', { acc: '#ff00aa' });
  const T = creerThemeVivant({ W, boxion, distant: () => jb, publier: (j) => publie.push(JSON.parse(j)) });
  await T.relire();
  assert.equal(W.document.documentElement.style.getPropertyValue('--acc'), '#ff00aa', 'le thème du labo habille l\'app');
  assert.equal(publie.at(-1)['--acc'], '#ff00aa', 'et les widgets');
  await T.regler({ acc: '#00e5ff' }); assert.deepEqual(labo.get('ui/theme'), { acc: '#00e5ff' }, 'réglé ici : le labo suit');
  await assert.rejects(() => T.regler({ fond: 'url(x)' }));
  await T.effacer(); assert.equal(W.document.documentElement.style.getPropertyValue('--acc'), '');
});

test('◌ (0.99.75) l\'état intérieur : agité, calme, rien ; le xer se calme quand le cœur s\'emballe sans bouger', async () => {
  const { etatInterieur } = await import('../src/natif/sante.js');
  assert.equal(etatInterieur({ fc: 98, fcRepos: 60, activite: 'immobile' }), 'agite');
  assert.equal(etatInterieur({ fc: 98, fcRepos: 60, activite: 'course' }), null, 'courir n\'est pas être agité');
  assert.equal(etatInterieur({ vfc: 30, vfcMoy: 50 }), 'agite'); assert.equal(etatInterieur({ vfc: 62, vfcMoy: 50 }), 'calme'); assert.equal(etatInterieur({}), null);
  assert.deepEqual(ajustements({ activite: 'immobile', heure: 15, interieur: 'agite' }), ['px-corps-agite']);
  assert.deepEqual(ajustements({ activite: 'voiture', heure: 15, interieur: 'agite' }), ['px-corps-route'], 'en route : la route d\'abord');
});
