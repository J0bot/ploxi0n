// ▭ (0.99.80) les zones sûres sur Android : les variables de Capacitor (SystemBars), env() en repli (src/natif/zones-sures.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { reecrire, installerZonesSures } from '../src/natif/zones-sures.js';

test('▭ réécrire : la variable de Capacitor d\'abord, env() en repli ; idempotent', () => {
  assert.equal(reecrire('padding-top:env(safe-area-inset-top)'), 'padding-top:var(--safe-area-inset-top, env(safe-area-inset-top))');
  assert.equal(reecrire('bottom:calc(env(safe-area-inset-bottom, 0px) + 12px)'), 'bottom:calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + 12px)');
  const une = reecrire('x:env(safe-area-inset-left,0px)'); assert.equal(reecrire(une), une, 'deux fois = une fois');
  assert.equal(reecrire('color:red'), 'color:red');
});

test('▭ le CSS de l\'app n\'utilise plus env() seul (Android : SystemBars met env() à zéro)', () => {
  for (const f of ['src/app/app.css', 'index.html', 'src/shim/jos.js', 'src/marketplace/marketplace.js']) {
    const s = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    const seuls = (s.match(/env\(\s*safe-area-inset-[a-z]+/g) || []).length, avecVar = (s.match(/var\(--safe-area-inset-[a-z]+,\s*env\(safe-area-inset-/g) || []).length;
    assert.equal(seuls, avecVar, f + ' : chaque env(safe-area-inset) doit être le repli d\'un var(--safe-area-inset)');
  }
});

test('▭ sur Android : un <style> d\'un ploxion du labo et un style en ligne réécrits à la volée ; rien sur iOS', async () => {
  const W = new JSDOM('<!doctype html><html><head></head><body><div id="a" style="padding-top:env(safe-area-inset-top)"></div></body></html>').window;
  installerZonesSures({ W, android: true });
  assert.match(W.document.getElementById('a').getAttribute('style'), /var\(--safe-area-inset-top/);
  const st = W.document.createElement('style'); st.textContent = '.tx-bas{padding-bottom:env(safe-area-inset-bottom, 8px)}'; W.document.head.appendChild(st);
  const d = W.document.createElement('div'); d.setAttribute('style', 'margin-top:env(safe-area-inset-top)'); W.document.body.appendChild(d);
  await new Promise(r => setTimeout(r, 80));
  assert.match(st.sheet.cssRules[0].cssText, /var\(--safe-area-inset-bottom/);
  assert.match(d.getAttribute('style'), /var\(--safe-area-inset-top/);
  const W2 = new JSDOM('<!doctype html><html><body><div id="a" style="padding-top:env(safe-area-inset-top)"></div></body></html>').window;
  installerZonesSures({ W: W2, android: false }); assert.equal(W2.document.getElementById('a').getAttribute('style'), 'padding-top:env(safe-area-inset-top)');
});
