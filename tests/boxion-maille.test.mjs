// ⬡ (0.99.75) le boxion sans serveur, première marche (src/bions/boxion-maille.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decouper, recolleur, fusionnerParId, COLLECTIONS } from '../src/bions/boxion-maille.js';

test('⬡ découper, recoller dans le désordre, avec des doublons', () => {
  const obj = { col: 'tsoins', entrees: Array.from({ length: 300 }, (_, i) => ({ id: 't' + i, d: 'un tsoin assez long pour remplir '.repeat(3) + i })) };
  const d = decouper(obj, 1000, 'x1'); assert.ok(d.n > 5);
  const R = recolleur(); let fini = null;
  const ordre = d.parts.map((p, i) => i).reverse(); ordre.splice(2, 0, ordre[0]);   // à l'envers, un morceau reçu deux fois
  for (const i of ordre) { const r = R.ajouter({ id: 'x1', i, n: d.n, part: d.parts[i] }); if (r) fini = r; }
  assert.deepEqual(fini, obj); assert.equal(R.enCours(), 0);
  assert.equal(R.ajouter({ id: 'y', i: 5, n: 2, part: 'x' }), null, 'un morceau incohérent est ignoré');
});

test('⬡ les morceaux incomplets expirent', () => {
  let t = 0; const R = recolleur({ maintenant: () => t, duree: 1000 });
  R.ajouter({ id: 'a', i: 0, n: 2, part: '{"x":' }); assert.equal(R.enCours(), 1);
  t = 2000; R.ajouter({ id: 'b', i: 0, n: 2, part: '[' }); assert.equal(R.enCours(), 1, 'a a expiré');
});

test('⬡ fusionner par id : la locale fait foi, les nouvelles arrivent', () => {
  const r = fusionnerParId([{ id: 'a', d: 'ici' }], [{ id: 'a', d: 'là-bas' }, { id: 'b', d: 'neuf' }]);
  assert.deepEqual(r.liste.map(x => x.d), ['ici', 'neuf']); assert.deepEqual(r.nouvelles.map(x => x.id), ['b']);
  assert.ok(!('contacts' in COLLECTIONS) && !('septax' in COLLECTIONS), 'jamais les contacts des autres, jamais le septax');
});
