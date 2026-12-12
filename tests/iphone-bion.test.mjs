// ◈ (0.99.105) l'iPhone devient un bion : le lien du QR, le paquet (le format du firmware des bions), l'envoi vers l'ordion du PC
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { lireLien, paquetNatif, paquetWeb, creerBion } from '../src/bions/iphone-bion.js';

test('le lien du QR (xb ordion iphone)', () => {
  assert.deepEqual(lireLien('ploxi-bion:http://192.168.1.20:8755#abc123'), { url: 'http://192.168.1.20:8755', cle: 'abc123' });
  assert.equal(lireLien('https://exemple.ch'), null);
  assert.equal(lireLien(''), null);
});

test('le paquet : le format du firmware (imu en degrés, gyro en degrés par seconde)', () => {
  const p = paquetNatif({ roll: Math.PI / 2, pitch: -Math.PI / 4, yaw: Math.PI, rx: 0.1, ry: 0, rz: -0.1 });
  assert.equal(p.nom, 'xion-1');
  assert.deepEqual(p.imu, [90, -45, 180]);
  assert.deepEqual(p.gyro, [5.7, 0, -5.7]);
  const w = paquetWeb({ alpha: 10.04, beta: -20, gamma: 30.06 }, { alpha: 1, beta: 2, gamma: 3 });
  assert.deepEqual(w.imu, [30.1, -20, 10]);
  assert.deepEqual(w.gyro, [2, 3, 1]);
});

test('relié, il envoie son orientation vers POST /bion avec la clé du xion', async () => {
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
  const envois = [];
  W.fetch = async (url, o) => { envois.push({ url, cle: o.headers['X-Xion-Cle'], corps: JSON.parse(o.body) }); return { status: 204, ok: true }; };
  let ecouteur = null;
  const plugin = { addListener: async (n, f) => { ecouteur = f; return { remove: async () => { ecouteur = null; } }; }, mouvementDebut: async () => {} };
  const b = creerBion({ W, plugin });
  assert.equal(await b.demarrer(), false, 'pas encore relié');
  assert.ok(b.relier('ploxi-bion:http://10.0.0.5:8755#cle-du-xion'));
  assert.equal(await b.demarrer(), true);
  ecouteur({ roll: 0, pitch: 0, yaw: Math.PI / 2, rx: 0, ry: 0, rz: 0 });
  await new Promise(r => setTimeout(r, 160));
  await b.arreter();
  assert.ok(envois.length >= 1, 'au moins un envoi');
  assert.equal(envois[0].url, 'http://10.0.0.5:8755/bion');
  assert.equal(envois[0].cle, 'cle-du-xion');
  assert.deepEqual(envois[0].corps.imu, [0, 0, 90]);
  assert.equal(ecouteur, null, 'son écoute est retirée à l\'arrêt');
});

test('Xerbot a l\'onglet ◈ cet iPhone, et le bion passe par la requête native', async () => {
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
  const appels = [];
  const requete = async (o) => { appels.push(o); return { status: 204 }; };
  let f = null;
  const plugin = { addListener: async (n, cb) => { f = cb; return { remove: async () => {} }; }, mouvementDebut: async () => {} };
  const b = creerBion({ W, plugin, requete });
  b.relier('ploxi-bion:http://10.0.0.9:8755#k');
  await b.demarrer(); f({ roll: 0, pitch: 0, yaw: 0, rx: 0, ry: 0, rz: 0 });
  await new Promise(r => setTimeout(r, 120)); await b.arreter();
  assert.ok(appels.length >= 1);
  assert.equal(appels[0].methode, 'POST'); assert.equal(appels[0].url, 'http://10.0.0.9:8755/bion'); assert.equal(appels[0].entetes['X-Xion-Cle'], 'k');
  const src = (await import('node:fs')).readFileSync(new URL('../src/xerbot/controleur.js', import.meta.url), 'utf8');
  assert.match(src, /\['bion', '◈ cet iPhone'\]/);
});
