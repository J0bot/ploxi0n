// ⬆ la mise à jour de l'app sur Android (28.11) : la comparaison des versions, et rien hors Android
import test from 'node:test';
import assert from 'node:assert/strict';
import { plusRecente, brancherMajAndroid } from '../src/app/maj-android.js';
test('plusRecente compare les versions', () => {
  assert.equal(plusRecente('0.99.78', '0.99.77'), true);
  assert.equal(plusRecente('0.99.77', '0.99.77'), false);
  assert.equal(plusRecente('0.99.9', '0.99.10'), false);
  assert.equal(plusRecente('1.0.0', '0.99.99'), true);
  assert.equal(plusRecente('', '0.99.77'), false);
});
test('hors Android : rien', async () => {
  const r = brancherMajAndroid({ W: { Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' } }, version: '0.99.77' });
  assert.equal(r.android, false); assert.equal(await r.verifier(true), null);
});
