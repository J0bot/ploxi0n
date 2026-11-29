// ✺ (0.99.81) la fractale du trippion à la mesure du téléphone : le gel d'Android (src/natif/fractale-douce.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tailleDouce, adoucir, installerFractaleDouce } from '../src/natif/fractale-douce.js';

test('✺ la taille : un téléphone rapide garde 240, un lent descend, jamais sous 120, multiple de 8', () => {
  assert.equal(tailleDouce(0.3, 48), 240, 'rapide : 0,3 ms pour 48 px');
  const lent = tailleDouce(8, 48); assert.ok(lent < 240 && lent >= 120, String(lent)); assert.equal(lent % 8, 0);
  assert.equal(tailleDouce(100, 48), 120, 'très lent : le plancher');
  assert.equal(tailleDouce(0.3, 48, { max: 320 }), 320);
  assert.equal(tailleDouce(NaN, 48), 240);
});

test('✺ monter enveloppé : la taille mesurée passée au bion, une taille donnée respectée, idempotent', () => {
  const appels = [];
  let horloge = 0;
  const F = { monter: (h, o) => { appels.push(o); return { ok: true }; }, vue: (v, T) => ({ T }), rendre: () => { horloge += 10; return {}; } };   // 10 ms pour 48 px : lent
  adoucir(F, { maintenant: () => horloge });
  adoucir(F, { maintenant: () => horloge });
  const hote = { clientWidth: 360 };
  assert.deepEqual(F.monter(hote, { trip: () => ({ t0: Date.now() - 5000 }) }), { ok: true });
  assert.ok(appels[0].taille >= 120 && appels[0].taille < 240, 'lent : plus petit que 240 (' + appels[0].taille + ')');
  F.monter(hote, { taille: 200, trip: () => ({ t0: 1 }) }); assert.equal(appels[1].taille, 200);
  F.monter(hote, { trip: () => null }); assert.equal(appels[2].taille, undefined, 'pas de voyage : le bion décide');
});

test('✺ le bion qui se pose sur window après le démarrage est enveloppé', () => {
  const W = {};
  installerFractaleDouce({ W });
  W.jOSFractale = { monter: () => 1, vue: () => ({}), rendre: () => ({}) };
  assert.equal(W.jOSFractale.__doux, true);
  assert.equal(!W.jOSFractale ? 'vide' : 'là', 'là');
});
