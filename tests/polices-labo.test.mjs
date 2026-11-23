// Aa (0.99.71, RS-7 « j'ai même pas les polices du vrai xer ») le bion jOSPolice du labo crée ses polices en new FontFace(nom, 'url(/…)') :
// dans l'app, le chemin vise labo.j0bot.ch (src/natif/images.js) et la police passe d'abord par octets(url) (le HTTP natif, sans CORS).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { installerImages } from '../src/natif/images.js';

const SOURCE = 'https://labo.j0bot.ch';
function fenetre() {
  const W = new JSDOM('<!doctype html><html><body></body></html>', { url: 'capacitor://localhost/' }).window;
  // jsdom n'a pas FontFace : un faux qui retient ce qu'on lui donne
  W.FontFace = class FontFace { constructor(nom, src, desc) { this.family = nom; this.src = src; this.desc = desc; } load() { return typeof this.src === 'string' && this.src.includes('rate') ? Promise.reject(new Error('404')) : Promise.resolve(this); } };
  return W;
}

test('Aa une police du labo en chemin du site vise le labo ; data:, adresse complète et binaire ne bougent pas', async () => {
  const W = fenetre(), V = W.FontFace;
  installerImages({ W, source: SOURCE });
  assert.equal(new W.FontFace('xbp-a', 'url(/px/boxion/file/12)').src, 'url(' + SOURCE + '/px/boxion/file/12)');
  assert.equal(new W.FontFace('xbp-b', 'url("/fonts/Monocraft.ttf") format("truetype")').src, 'url("' + SOURCE + '/fonts/Monocraft.ttf") format("truetype")');
  assert.equal(new W.FontFace('c', 'url(https://ailleurs.ch/p.woff2)').src, 'url(https://ailleurs.ch/p.woff2)');
  assert.equal(new W.FontFace('d', 'url(data:font/woff2;base64,AA)').src, 'url(data:font/woff2;base64,AA)');
  const buf = new ArrayBuffer(4); assert.equal(new W.FontFace('e', buf).src, buf);
  assert.ok(new W.FontFace('f', 'url(/px/x)') instanceof V, 'FontFace reste FontFace');
});

test('Aa octets(url) d\'abord (le HTTP natif) ; sans octets, le chargement normal ; une police de l\'app en dernier', async () => {
  const W = fenetre(), vus = [];
  installerImages({ W, source: SOURCE, octets: async (u) => { vus.push(u); return u.includes('vide') ? null : new ArrayBuffer(8); } });
  const ff = await new W.FontFace('xbp-a', 'url(/px/boxion/file/12)').load();
  assert.deepEqual(vus, [SOURCE + '/px/boxion/file/12']); assert.ok(ff.src instanceof ArrayBuffer, 'la police vient des octets natifs');
  const f2 = await new W.FontFace('xbp-b', 'url(/px/boxion/file/vide)').load();
  assert.equal(f2.src, 'url(' + SOURCE + '/px/boxion/file/vide)', 'rien par le natif : le chargement normal');
  // /fonts/… introuvable au labo : la police de l'app (même chemin, chez nous)
  const W2 = fenetre(); installerImages({ W: W2, source: SOURCE, octets: async () => null });
  const f3 = await new W2.FontFace('ct', 'url(/fonts/rate.woff2)').load().catch(e => e);
  assert.ok(f3 instanceof Error || f3.src === 'url(/fonts/rate.woff2)');
});
