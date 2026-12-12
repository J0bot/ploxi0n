// ⧉ (0.99.105) les ploxions natifs de xb labo, compilés en wasm, dans l'app
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { adresseNatifs, ouvrirNatifs } from '../src/bions/natifs-rust.js';

test('le wasm des ploxions natifs est dans l\'app', () => {
  for (const f of ['index.html', 'ploxions_web.js', 'ploxions_web_bg.wasm']) assert.ok(existsSync(new URL('../public/natifs/' + f, import.meta.url)), f);
  assert.ok(statSync(new URL('../public/natifs/ploxions_web_bg.wasm', import.meta.url)).size > 500_000);
  assert.match(readFileSync(new URL('../public/natifs/index.html', import.meta.url), 'utf8'), /<canvas id="natifs">/);
});

test('la page s\'ouvre sur un ploxion précis et se ferme', () => {
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
  assert.equal(adresseNatifs('fractal-fractal'), 'natifs/index.html#fractal-fractal');
  const o = ouvrirNatifs({ W, id: 'pinout' });
  const f = W.document.querySelector('.px-natifs iframe');
  assert.ok(f && f.getAttribute('src').endsWith('#pinout'));
  o.fermer();
  assert.equal(W.document.querySelector('.px-natifs'), null);
});
