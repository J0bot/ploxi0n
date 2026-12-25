// ☼ (2.4.3) la balade : elle s'ouvre, se ferme pour de bon, ne parle à personne, et ne porte aucun lieu
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { creerBalade, ouvrirBalade, ADRESSE_BALADE } from '../src/lot/balade.js';
import { DANS_MAGASIN, HORS_DOSSIER, duBuild } from '../src/app/magasin.js';
const page = readFileSync(new URL('../public/balade/index.html', import.meta.url), 'utf8'), code = /<script>([\s\S]*)<\/script>/.exec(page)[1];

test('elle s’ouvre dans son cadre, et la croix la quitte une seule fois', async () => {
  const { window: W } = new JSDOM('<!doctype html><body><div id="h"></div></body>', { url: 'http://localhost/' }), h = W.document.getElementById('h'); let quittes = 0;
  const B = creerBalade({ W, quitter: () => { quittes++; } }), m = B.monter(h), f = W.document.querySelector('.px-puits iframe'); assert.ok(f.getAttribute('src').endsWith(ADRESSE_BALADE)); assert.match(f.allow || f.getAttribute('allow') || String(f.allow), /geolocation/);
  W.document.querySelector('[data-balade-fermer]').click(); await new Promise((r) => setTimeout(r, 10)); assert.equal(quittes, 1); assert.equal(W.document.querySelector('.px-puits'), null); m.unmount(); await new Promise((r) => setTimeout(r, 10)); assert.equal(quittes, 1);
  const o = ouvrirBalade({ W }); W.dispatchEvent(new W.CustomEvent('ploxi0n:courant', { detail: 'la-balade' })); assert.equal(o.la, true); W.dispatchEvent(new W.CustomEvent('ploxi0n:courant', { detail: 'horloge' })); assert.equal(o.la, false); W.close();
});
test('la page se lit, ne parle à aucun réseau, et ne porte aucun lieu', () => {
  new vm.Script(code); for (const r of [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /https?:\/\//, /terrion|champittet|yverdon|lausanne/i, /\bmion\b/i]) assert.equal(r.test(page), false, String(r)); assert.ok(!/—/.test(page));
});
test('le soleil est à sa place : Greenwich, l’équinoxe et le solstice', () => {
  const f = /const soleil = t => (\{[\s\S]*?\}) }\n/.exec(code) || /const soleil = t => (\{.*\})\n/.exec(code); assert.ok(f, 'le calcul du soleil est là');
  const c = vm.createContext({ Math }); vm.runInContext('const { sin, cos, tan, asin, atan2, PI } = Math, RAD = PI / 180, M = { o: [51.4779, 0] }; ' + /const soleil = t => .*\n/.exec(code)[0] + 'globalThis.soleil = soleil;', c);
  const midi = c.soleil(Date.UTC(2026, 5, 21, 12, 2)), hiver = c.soleil(Date.UTC(2026, 11, 21, 11, 58)), deg = (x) => x * 180 / Math.PI; assert.ok(Math.abs(deg(midi.h) - 61.96) < .3, deg(midi.h) + ''); assert.ok(Math.abs(deg(hiver.h) - 15.08) < .3, deg(hiver.h) + ''); assert.ok(Math.abs(Math.abs(deg(midi.a)) - 180) < 1.5, deg(midi.a) + '');
});
test('mode xeroction seulement : ni elle ni son dossier dans la version App Store', () => { assert.equal(DANS_MAGASIN.has('la-balade'), false); assert.deepEqual(duBuild([{ id: 'la-balade' }, { id: 'horloge' }], true).map((p) => p.id), ['horloge']); assert.ok(HORS_DOSSIER.includes('balade')); });
