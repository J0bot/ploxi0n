// ⌨ (2.0.2) le clavier du téléphone, et lui seul (src/natif/clavier-natif.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { clavierDuTelephone, focusAuToucher, suivreClavier } from '../src/natif/clavier-natif.js';
const nouvelle = (corps = '') => new JSDOM('<!doctype html><body>' + corps + '</body>', { url: 'https://localhost/' }).window;
const pause = (ms = 15) => new Promise(r => setTimeout(r, ms));

test('aucun bion ne remplace le clavier : ni l\'API, ni inputmode="none", ni des touches dessinées', async () => {
  const W = nouvelle('<input id="a" inputmode="none"><div id="xkb">azerty</div>'), D = W.document;
  const { api, arreter } = clavierDuTelephone({ W });
  assert.equal(D.getElementById('a').getAttribute('inputmode'), null); assert.equal(D.getElementById('xkb'), null);
  W.jOSKeyboard = { maison: true }; assert.equal(W.jOSKeyboard, api, 'jOSKeyboard ne se réécrit pas');
  assert.throws(() => Object.defineProperty(W, 'jOSKeyboard', { value: 1 }));
  const h = D.createElement('div'); h.innerHTML = '<div id="xkb"><button>q</button></div><button id="xkb-native-toggle"></button><textarea inputmode="none"></textarea><input inputmode="numeric">'; D.body.appendChild(h);
  D.getElementById('a').setAttribute('inputmode', 'none'); await pause();
  assert.equal(D.querySelectorAll('#xkb,#xkb-native-toggle').length, 0); assert.equal(D.querySelectorAll('[inputmode="none"]').length, 0);
  assert.equal(h.querySelector('input').getAttribute('inputmode'), 'numeric', 'les bons claviers du téléphone (chiffres, e-mail) restent');
  assert.equal(W.localStorage.getItem('xkb-mode'), 'native');
  arreter(); W.close();
});

const toucher = (W, el) => { const e = new W.Event('touchend', { bubbles: true, cancelable: true }); el.dispatchEvent(e); return e; };
test('le toucher : l\'iPhone prend le focus pendant le geste ; Android seulement si un bion l\'a annulé', async () => {
  const I = nouvelle('<input>'), i = I.document.querySelector('input'); focusAuToucher({ W: I });
  toucher(I, i); assert.equal(I.document.activeElement, i, 'iPhone : tout de suite'); I.close();
  const A = nouvelle('<input id="libre"><div id="b"><input id="annule"></div>'), D = A.document; focusAuToucher({ W: A, android: true });
  toucher(A, D.getElementById('libre')); await pause(); assert.equal(D.activeElement, D.body, 'Android : le téléphone s\'en charge, on n\'y touche pas');
  D.getElementById('b').addEventListener('touchend', (e) => e.preventDefault());
  toucher(A, D.getElementById('annule')); await pause(); assert.equal(D.activeElement.id, 'annule', 'un bion a annulé le toucher : on donne le focus'); A.close();
});

test('dans l\'app, seul le plugin dit que le clavier est ouvert (la fenêtre rétrécit avec lui)', async () => {
  const W = nouvelle(), ec = {}, vv = new W.EventTarget(); vv.height = 500; Object.defineProperty(W, 'visualViewport', { value: vv }); W.innerHeight = 500;
  await suivreClavier({ W, natif: true, charger: async () => ({ Keyboard: { addListener: (n, f) => { ec[n] = f; } } }) });
  const ouvert = () => W.document.documentElement.classList.contains('px-clavier');
  ec.keyboardWillShow(); vv.dispatchEvent(new W.Event('resize')); assert.equal(ouvert(), true, 'la fenêtre a rétréci : toujours ouvert');
  ec.keyboardWillHide(); assert.equal(ouvert(), false);
  await suivreClavier({ W, natif: true, charger: async () => { throw new Error('absent'); } }); W.close();
  const N = nouvelle(), v2 = new N.EventTarget(); v2.height = 400; Object.defineProperty(N, 'visualViewport', { value: v2 }); N.innerHeight = 800;
  suivreClavier({ W: N }); v2.dispatchEvent(new N.Event('resize')); assert.equal(N.document.documentElement.classList.contains('px-clavier'), true, 'un navigateur : la hauteur visible'); N.close();
});

test('la règle : aucun clavier dessiné dans l\'app, et le clavier d\'Android sans détour', () => {
  const fichiers = (d) => readdirSync(new URL(d, import.meta.url), { recursive: true }).filter(f => /\.(js|css)$/.test(f)).map(f => new URL(d + f, import.meta.url));
  for (const f of [...fichiers('../src/'), ...fichiers('../public/bions/')].filter(f => !/clavier-natif\.js$/.test(f.pathname))) assert.doesNotMatch(readFileSync(f, 'utf8'), /inputmode=\\?["']none|setAttribute\('inputmode', 'none'\)|['">]azertyuiop|['">]qwertyuiop/i, String(f));
  const c = JSON.parse(readFileSync(new URL('../capacitor.config.json', import.meta.url), 'utf8')); assert.ok(!(c.android && c.android.captureInput), 'captureInput casse les claviers Android (pas de suggestions, pas d\'accents)');
  assert.match(readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8'), /windowSoftInputMode="adjustResize"/);
});
