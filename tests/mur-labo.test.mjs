// ⬡ (2.0.4) le mur du labo (src/natif/mur-labo.js) : fermé, rien de personnel ne part, d'où que vienne la requête
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { juger, creerMur } from '../src/natif/mur-labo.js';
const L = 'https://labo.j0bot.ch', j = (url, methode = 'GET', o = {}) => juger({ url, methode }, o);

test('fermé : ni écriture, ni donnée à toi, ni adresse qui parle de toi', () => {
  for (const [u, m] of [[L + '/px/boxion/save', 'POST'], [L + '/px/boxion/load?ns=notes&key=a'], [L + '/px/boxion/list'], [L + '/px/boxion/file/3'], [L + '/fs/write', 'POST'], [L + '/fs/read?path=/moi.jpg'], [L + '/coord', 'POST'], [L + '/chat', 'POST'],
    [L + '/px/tuile/15/17000/11500.png'], [L + '/mes-appareils'], [L + '/px/miroir/enroler', 'POST'], [L + '/api/app/push', 'POST'], [L + '/api/app/moi'], [L + '/api/app/media', 'POST'], [L + '/nexus/push', 'POST'], [L + '/calendar/events.json?from=1'],
    [L + '/px/notes?q=mon+secret'], [L + '/px/registry.json?moi=1'], [L + '/recherche?q=x'], ['https://xerboxion.org/px/boxion/save', 'POST'], ['https://xion.j0bot.ch/store/moi', 'PUT'], ['https://api.j0bot.ch/api/v1/messages', 'POST'], [L + '/px/registry.json', 'POST'], [L + '/px/x/app.js', 'DELETE'], ['wss://labo.j0bot.ch/ws', 'POST']]) assert.equal(j(u, m), 'non', (m || 'GET') + ' ' + u);
});
test('fermé : le code et le catalogue passent, sans jeton ; le reste du monde ne nous regarde pas', () => {
  for (const u of ['/px/registry.json', '/px/versions.json?ids=a,b', '/px/changelog.json', '/px/piano/app.js?maj=x1', '/px/piano/app.css', '/px/wiki', '/px/bion-app/jOSGlyphe.js', '/fonts/monocraft.ttf', '/js/musique.js', '/img/a/b.png', '/px/doomion/doom_core.wasm', '/favicon.ico', '/cubions.json']) assert.equal(j(L + u), 'nu', u);
  for (const u of ['https://example.org/x?q=1', 'http://192.168.1.5/json', 'http://10.77.1.2:8756/px/boxion/save', 'capacitor://localhost/x', '/px/boxion/save', 'https://j0bot.ch.example.org/x', 'data:text/plain,x']) assert.equal(j(u, 'POST'), 'passe', u);
});
test('les gestes à toi, tes boxions, et le mur ouvert', () => {
  assert.equal(j(L + '/api/app/bother', 'POST'), 'passe'); assert.equal(j(L + '/api/app/deconnexion', 'POST'), 'passe'); assert.equal(j('https://api.j0bot.ch/api/v1/auth/login', 'POST'), 'passe');
  assert.equal(j('https://api.j0bot.ch/api/v1/messages', 'POST', { social: true }), 'passe');
  const miens = ['https://boxion.j0bot.ch/b']; assert.equal(j('https://boxion.j0bot.ch/b/px/boxion/save', 'POST', { miens }), 'passe'); assert.equal(j('https://boxion.j0bot.ch/bidon', 'POST', { miens }), 'non'); assert.equal(j('https://boxion.j0bot.ch/bb/x', 'POST', { miens }), 'non');
  assert.equal(j(L + '/px/boxion/save', 'POST', { ouvert: true }), 'passe');
});

function fenetre() {
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'https://localhost/' }), partis = [];
  W.fetch = async (u, o) => { partis.push(['fetch', String(u.url || u), o]); return { ok: true }; };
  W.navigator.sendBeacon = (u) => { partis.push(['beacon', u]); return true; }; W.WebSocket = class { constructor(u) { partis.push(['ws', u]); } };
  W.Capacitor = { nativePromise: async (p, m, o) => { partis.push([p + '.' + m, o && o.url, o]); return { status: 200 }; } };
  return { W, partis };
}
test('posé : le pont natif, fetch, XHR, sendBeacon, WebSocket ; aucun jeton sur ce qui passe ; ce qui est retenu se compte', async () => {
  const { W, partis } = fenetre(), mur = creerMur({ W }), secret = { Authorization: 'Bearer secret', 'X-Ploxi0n': '1', Accept: 'a' };
  await assert.rejects(W.Capacitor.nativePromise('CapacitorHttp', 'post', { url: L + '/px/boxion/save', headers: secret, data: { data: 'à moi' } }), /retenu ici/);
  await assert.rejects(W.Capacitor.nativePromise('CapacitorHttp', 'request', { url: L + '/mes-appareils', method: 'GET' }), /retenu/); await assert.rejects(W.fetch(L + '/chat', { method: 'POST', body: 'à moi' }), /retenu/);
  assert.throws(() => { const x = new W.XMLHttpRequest(); x.open('POST', L + '/fs/write'); }, /retenu/); assert.equal(W.navigator.sendBeacon(L + '/x', 'à moi'), false); assert.throws(() => new W.WebSocket('wss://labo.j0bot.ch/ws'), /retenu/);
  assert.deepEqual(partis, []); assert.equal(mur.retenus(), 6); assert.equal(mur.journal()[5].quoi, 'labo.j0bot.ch/px/boxion/save'); assert.doesNotMatch(JSON.stringify(mur.journal()), /à moi|secret/);
  await W.Capacitor.nativePromise('CapacitorHttp', 'get', { url: L + '/px/registry.json', headers: secret }); await W.fetch(L + '/px/piano/app.js', { headers: secret });
  assert.deepEqual(partis.map(p => p[2].headers), [{ Accept: 'a' }, { Accept: 'a' }]); assert.equal(partis[1][2].credentials, 'omit');
  await W.Capacitor.nativePromise('Haptics', 'impact', {}); await W.fetch('http://10.77.1.2:8756/px/boxion/save', { method: 'POST' }); assert.equal(partis.length, 4, 'le reste passe tel quel');
  assert.equal(mur.permet(L + '/px/tuile/1/2/3.png'), false); assert.equal(mur.permet(L + '/img/a.png'), true);
  mur.regler(true); await W.Capacitor.nativePromise('CapacitorHttp', 'post', { url: L + '/px/boxion/save', headers: secret }); assert.equal(partis[4][2].headers.Authorization, 'Bearer secret', 'ouvert : comme avant'); W.close();
});

test('câblé : le mur est posé avant tout, fermé de base, aussi pour les installations d\'avant', () => {
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const pose = m.indexOf('const mur = creerMur('); assert.ok(pose > 0 && pose < m.indexOf('window.fetch.bind(window)') && pose < m.indexOf('async function demarrer'), 'avant le démarrage et avant toute copie de fetch');
  assert.match(m, /'labo-coupe-v1'/); assert.match(m, /let modeConnecte = \(await boxion\.get\('reglages', 'mode-connecte'\)\) === true && !sansLabo;/);
});
