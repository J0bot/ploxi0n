// ⟳ (0.99.83) les ploxions à jour tout de suite : la première fois les versions sont notées ; une version qui change → relue (forcée, seulement
// celle-là) puis l'ouvert rafraîchi ; une erreur de relecture → retentée la fois suivante ; hors ligne → rien.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerMajDirecte } from '../src/marketplace/maj-directe.js';

function decor(versions) {
  const store = {}, appels = [], rafr = [];
  const W = { navigator: { onLine: true }, document: { hidden: false, addEventListener() {} }, setTimeout() {}, setInterval() {}, clearInterval() {} };
  const boxion = { get: async (ns, k) => store[ns + '/' + k] || null, put: async (ns, k, v) => { store[ns + '/' + k] = v; } };
  const http = { get: async (u) => ({ status: 200, texte: JSON.stringify({ ploxions: versions.v }) }) };
  const depot = { liste: async () => ['musique', 'endroits', 'photo'], aJour: async ({ ids, forcer }) => { appels.push({ ids, forcer }); return ids.map(id => ({ id, etat: versions.ko && versions.ko.includes(id) ? 'erreur' : 'mis-a-jour' })); } };
  const routeur = { ouverts: () => ['endroits'], rafraichir: (id) => { rafr.push(id); return 'recharge'; } };
  const m = creerMajDirecte({ W, depot, boxion, http, source: 'https://labo', routeur: () => routeur });
  return { m, store, appels, rafr, versions };
}

test('la première fois : noter, ne rien relire', async () => {
  const d = decor({ v: { musique: 'a', endroits: 'b', photo: 'c' } });
  assert.deepEqual(await d.m.verifier(), []);
  assert.equal(d.appels.length, 0);
  assert.deepEqual(d.store['marketplace/versions-labo'], { musique: 'a', endroits: 'b', photo: 'c' });
});

test('une version change : relue seule, forcée, et rafraîchie', async () => {
  const d = decor({ v: { musique: 'a', endroits: 'b', photo: 'c' } });
  await d.m.verifier();
  d.versions.v = { musique: 'a', endroits: 'b2', photo: 'c' };
  assert.deepEqual(await d.m.verifier(), ['endroits']);
  assert.deepEqual(d.appels, [{ ids: ['endroits'], forcer: true }]);
  assert.deepEqual(d.rafr, ['endroits']);
  assert.equal(d.store['marketplace/versions-labo'].endroits, 'b2');
});

test('une relecture ratée : retentée la fois suivante', async () => {
  const d = decor({ v: { musique: 'a', endroits: 'b', photo: 'c' } });
  await d.m.verifier();
  d.versions.v = { musique: 'a2', endroits: 'b', photo: 'c' }; d.versions.ko = ['musique'];
  assert.deepEqual(await d.m.verifier(), []);
  assert.equal(d.store['marketplace/versions-labo'].musique, 'a');   // pas notée : retentée
  d.versions.ko = [];
  assert.deepEqual(await d.m.verifier(), ['musique']);
});
