// ⬡ (0.99.106) le build de l'App Store (src/app/magasin.js) : ce qui ne part pas, et seulement quand le build est « magasin »
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filtrerPack, nouveautesDuBuild, HORS_MAGASIN, MAGASIN } from '../src/app/magasin.js';

const index = { v: 1, base: ['bother', 'xp', 'clickion', 'coord'], ploxions: [{ id: 'bother' }, { id: 'piano' }, { id: 'coord' }, 'xp'] };

test('les builds de tous les jours ne changent pas', () => {
  assert.equal(MAGASIN, false, 'sans [magasin], rien ne change');
  assert.deepEqual(filtrerPack(index), index);
  assert.deepEqual(nouveautesDuBuild([{ v: '0.99.105' }]), [{ v: '0.99.105' }]);
});

test('le build magasin : ni coord ni bother, une seule note', () => {
  const p = filtrerPack(index, true);
  assert.deepEqual(p.base, ['xp', 'clickion']);
  assert.deepEqual(p.ploxions.map(x => typeof x === 'string' ? x : x.id), ['piano', 'xp']);
  assert.ok(HORS_MAGASIN.includes('coord') && HORS_MAGASIN.includes('bother'));
  const n = nouveautesDuBuild([{ v: '0.99.105', points: ['TestFlight', 'Android'] }], true);
  assert.equal(n.length, 1);
  assert.ok(!JSON.stringify(n).match(/TestFlight|Android|Spotify|YouTube/), 'la note de la 1.0 ne parle ni de TestFlight, ni d\'Android');
});
