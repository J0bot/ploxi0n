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
// (28.11 soir, RS-7 « faut que quand ça met à jour l'app ça efface rien ») : avant d'ouvrir l'APK, ce qui attend part au boxion (avant), puis l'APK
test('Android : le bandeau garde tout (avant) puis ouvre l\'APK', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true }); const W = dom.window;
  W.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' };
  W.fetch = async () => ({ json: async () => ({ version: '0.99.78', url: 'https://labo.j0bot.ch/downloads/ploxi0n.apk' }) });
  const ordre = [];
  const r = brancherMajAndroid({ W, version: '0.99.77', avant: async () => { ordre.push('avant'); }, ouvrir: (u) => ordre.push('ouvrir ' + u) });
  assert.equal(r.android, true);
  const j = await r.verifier(true); assert.equal(j.version, '0.99.78');
  const b = W.document.querySelector('#px-maj-android [data-maj]'); assert.ok(b, 'le bouton mettre à jour');
  b.click(); await new Promise(res => setTimeout(res, 20));
  assert.deepEqual(ordre, ['avant', 'ouvrir https://labo.j0bot.ch/downloads/ploxi0n.apk']);
  W.close();
});
