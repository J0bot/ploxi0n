// ◈ (2.4.4) le cube musique : il s'ouvre sur l'album du lien, se ferme pour de bon, et ne parle qu'à Apple et à Bandcamp
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { creerCubeMusique, ouvrirCubeMusique, adresseCube, ADRESSE_CUBE } from '../src/lot/cube-musique.js';
import { lienRecu } from '../src/app/liens-publics.js';
import { DANS_MAGASIN, HORS_DOSSIER, duBuild } from '../src/app/magasin.js';
const page = readFileSync(new URL('../public/cube/index.html', import.meta.url), 'utf8'), dors = (ms) => new Promise((r) => setTimeout(r, ms));

test('le lien ouvre l’album, et rien d’autre ne passe dans l’adresse', () => {
  const r = lienRecu('ploxi0n://px/le-cube?album=travelers'); assert.equal(r.id, 'le-cube'); assert.equal(adresseCube(r.lien), ADRESSE_CUBE + '?album=travelers');
  for (const x of ['', '?', undefined, null, '?album=', '?album=../x', '?album=a%22b', '?autre=1', '?album=' + 'a'.repeat(41)]) assert.equal(adresseCube(x), ADRESSE_CUBE, String(x));
});
test('il s’ouvre dans son cadre, rend sa carte graphique, et la croix le quitte une seule fois', async () => {
  const { window: W } = new JSDOM('<!doctype html><body><div id="h"></div></body>', { url: 'http://localhost/' }), h = W.document.getElementById('h'); let quittes = 0, rendus = 0;
  const m = creerCubeMusique({ W, quitter: () => { quittes++; } }).monter(h, { params: { lien: '?album=travelers' } }), f = W.document.querySelector('.px-puits iframe'); assert.ok(f.getAttribute('src').endsWith('cube/index.html?album=travelers'));
  const c = { getContext: () => ({ getExtension: () => ({ loseContext: () => { rendus++; } }) }) }; Object.defineProperty(f, 'contentWindow', { value: { document: { querySelectorAll: () => [c] } } });
  W.document.querySelector('[data-cube-fermer]').click(); await dors(10); assert.equal(quittes, 1); assert.equal(rendus, 1); assert.equal(c.width, 1); assert.equal(W.document.querySelector('.px-puits'), null); m.unmount(); await dors(10); assert.equal(quittes, 1);
  const o = ouvrirCubeMusique({ W }); W.dispatchEvent(new W.CustomEvent('ploxi0n:courant', { detail: 'le-cube' })); assert.equal(o.la, true); W.dispatchEvent(new W.CustomEvent('ploxi0n:courant', { detail: 'horloge' })); assert.equal(o.la, false); W.close();
});
test('la page se lit, ne parle qu’à Apple et à Bandcamp, ne porte ni musique ni lieu', () => {
  assert.ok(page.length < 60000, page.length + ''); for (const s of page.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(s[1]);
  for (const u of page.matchAll(/https?:\/\/[^\s"'`<,)$]+/g)) assert.match(u[0], /^https:\/\/(audio-ssl\.itunes\.apple\.com|music\.apple\.com|bandcamp\.com|travelerssoundtrack\.bandcamp\.com)\//); for (const r of [/XMLHttpRequest|WebSocket|sendBeacon/, /data:audio/, /terrion|champittet/i, /\bmion\b/i]) assert.equal(r.test(page), false, String(r));
});
test('l’album a ses vingt-deux morceaux, et vingt et un extraits', () => { const A = JSON.parse(/window\.ALBUMS=(\{[\s\S]*?\})<\/script>/.exec(page)[1].replace(/\\u003c/g, '<')).travelers; assert.equal(A.morceaux.length, 22); assert.equal(A.morceaux.filter((q) => /^https:\/\/audio-ssl/.test(q[3])).length, 21); for (const q of A.morceaux) assert.ok(q[0] && q[1] > 0 && Number.isInteger(q[2])); });
test('mode xeroction seulement : ni lui ni son dossier dans la version App Store', () => { assert.equal(DANS_MAGASIN.has('le-cube'), false); assert.deepEqual(duBuild([{ id: 'le-cube' }, { id: 'horloge' }], true).map((p) => p.id), ['horloge']); assert.ok(HORS_DOSSIER.includes('cube')); assert.ok(existsSync(new URL('../public/cube/index.html', import.meta.url))); });
