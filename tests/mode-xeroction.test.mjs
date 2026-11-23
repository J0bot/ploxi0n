// (0.99.69, RS-7 : « xerbot c'est xerbot, xeroction c'est un type de xer ») deux modes distincts : xerbot garde le monde physique (le contrôleur,
// la blouse, le Bluetooth, la maison, la lampe, le NFC, le Wi-Fi, le bus xerbot du labo) ; xeroction est un xer à part (le xer natif, les koins,
// le perso). Remplace la fusion de la 0.99.67 (coord #2221).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { MODES, creerModes, modeNormal } from '../src/app/modes.js';
import { MODELES, nettoyerPrefs } from '../src/app/xers.js';
import { XERS_WIDGET } from '../src/natif/widgets-ploxions.js';
import { GLYPHES } from '../src/app/glyphes.js';

const fenetre = () => new JSDOM('<!doctype html><html><body><div class="px-accueil"></div></body></html>', { url: 'https://localhost/' }).window;
const fauxPrefs = (mode) => { let p = { mode }; const ab = new Set(); return { lire: () => p, regler: async (x) => { p = { ...p, ...x }; for (const f of ab) f(p); }, surChangement: (f) => { ab.add(f); return () => ab.delete(f); } }; };

test('xerbot et xeroction : deux modes, chacun le sien ; plus de renommage', () => {
  assert.deepEqual(MODES.map(m => m[0]), ['organique', 'chill-tekk', 'xerboxion', 'xerbot', 'xeroction']);
  assert.ok(GLYPHES.xeroction && GLYPHES.xerbot);
  for (const m of ['xerbot', 'xeroction', 'organique']) assert.equal(modeNormal(m), m);
  assert.deepEqual(nettoyerPrefs({ mode: 'xerbot' }), { mode: 'xerbot' }); assert.deepEqual(nettoyerPrefs({ mode: 'xeroction' }), { mode: 'xeroction' });
  assert.ok(MODELES.some(x => x.id === 'xerbot' && x.prefs.mode === 'xerbot')); assert.ok(MODELES.some(x => x.id === 'xeroction' && x.prefs.mode === 'xeroction'));
  assert.ok(XERS_WIDGET.some(x => x[0] === 'xerbot')); assert.ok(XERS_WIDGET.some(x => x[0] === 'xeroction'));
});

test('xerbot garde le monde physique et le bus xerbot du labo', async () => {
  const W = fenetre(), emis = [];
  W.jOSPorts = { on() {}, emit: (...a) => emis.push(a) };
  const m = creerModes({ W, prefs: fauxPrefs('xerbot'), controleur: null });
  assert.equal(m.mode(), 'xerbot');
  const acc = W.document.querySelector('.px-accueil'); acc.innerHTML = m.panneau(); m.attacher(acc);
  const p = acc.querySelector('.px-mode-p.px-xerbot'); assert.ok(p, 'le panneau');
  assert.match(p.querySelector('.px-grave').textContent, /XERB0T · le monde physique$/);
  for (const k of ['cape', 'ble', 'maison', 'lampe', 'nfc', 'wifi', 'envoyer']) assert.ok(p.querySelector('[data-xb="' + k + '"]'), 'garde ' + k);
  p.querySelector('[data-xb-cmd]').value = 'avance 1'; p.querySelector('[data-xb="envoyer"]').click(); await new Promise(r => setTimeout(r, 10));
  assert.deepEqual([emis[0][0], emis[0][1], emis[0][2].cmd, emis[0][2].d], ['xerbot', 'command', 'avance', 1]);
});

test('xeroction : un type de xer (le xer natif quand il est là, pas le panneau xerbot) ; les koins ; le CSS des deux', () => {
  const W = fenetre(), x = { monter() {} };
  const m = creerModes({ W, prefs: fauxPrefs('xeroction'), controleur: null, xerboxion: x });
  assert.match(m.panneau(), /data-xbx-place/); assert.doesNotMatch(m.panneau(), /px-xerbot/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../src/app/app.css', import.meta.url), 'utf8');
  assert.match(main, /prefs\.lire\(\)\.mode === 'xeroction' \|\| !!prefs\.lire\(\)\.koins/);
  assert.match(css, /html\.px-m-xerbot \.px-accueil>\.px-vues/); assert.match(css, /html\.px-m-xeroction \.px-accueil:has\(\.px-xbx\)/);
});
