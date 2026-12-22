// ◇ (2.0.6) bion-1 en direct (src/natif/bion-direct.js), contre un vrai faux bion (HTTP et UDP) et le vrai cœur Rust (public/coeur/ploxi_coeur.wasm)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { chargerCoeur } from '../src/coeur/rust.js';
import { creerBionDirect, lireAdresse, facesDe, FACES, ECRANS } from '../src/natif/bion-direct.js';
import { creerFauxBion } from '../tools/bion/faux-bion.mjs';
const pause = (ms) => new Promise((r) => setTimeout(r, ms)), jusqua = async (f, ms = 3000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) return false; await pause(20); } return true; };
const wasm = chargerCoeur(readFileSync(new URL('../public/coeur/ploxi_coeur.wasm', import.meta.url)));

/** le plugin PloxiReseau comme le Swift et le Java : l'UDP pour de vrai, par paquets de 50 ms */
function faireMonde({ services = [], udp, boxion = creerMemoire(), natif = true }) {
  const { window: W } = new JSDOM('<!doctype html><body><div id="z"></div></body>', { url: 'https://localhost/', pretendToBeVisual: true }); W.Element.prototype.getClientRects = () => [1]; const P = { suivis: 0, laches: 0, ec: null, u: null };
  const plugin = { addListener: async (n, f) => { P.ec = f; return { remove() { P.ec = null; } }; }, chercher: async () => ({ services }), lacher: async () => { P.laches++; if (P.u) { clearInterval(P.b); P.u.close(); P.u = null; } },
    suivre: async (o) => { P.suivis++; P.port = o.port; const u = P.u = dgram.createSocket('udp4'); let l = []; u.on('message', (m) => l.push(String(m))); u.send(o.message, udp, o.hote); P.b = setInterval(() => { if (l.length && P.ec) P.ec({ paquets: l }); l = []; }, 50); } };
  const ouverts = [], entendus = [], requete = async ({ url }) => { const r = await fetch(url, { signal: AbortSignal.timeout(1500) }), texte = await r.text(); let json = null; try { json = JSON.parse(texte); } catch (e) { /* */ } return { status: r.status, texte, json }; };
  const X = creerBionDirect({ W, coeur: () => wasm, requete, plugin: natif ? plugin : null, boxion, ouvrirNatif: async (id) => { ouverts.push(id); const iframe = W.document.createElement('iframe'); W.document.body.appendChild(iframe); return { iframe, pont: Promise.resolve({ mesurer: (t) => entendus.push(t) }) }; } }), z = W.document.getElementById('z'), toucher = (s) => z.querySelector(s).click();
  return { W, P, X, z, boxion, ouverts, entendus, toucher, ecrire: async (f, v) => { const e = z.querySelector(f + ' input'); e.value = v; e.form.dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await pause(150); } };
}
test('une adresse : seulement chez toi', () => {
  assert.deepEqual(lireAdresse(' http://192.168.1.42/ '), { hote: '192.168.1.42', port: 80 }); assert.deepEqual(lireAdresse('bion-1.local:8080'), { hote: 'bion-1.local', port: 8080 }); assert.deepEqual(lireAdresse('10.77.0.9'), { hote: '10.77.0.9', port: 80 });
  for (const x of ['', 'exemple.ch', '8.8.8.8', '172.40.0.1', '192.168.1.42:99999', 'https://192.168.1.2', 'a b', '192.168.1.42@exemple.ch']) assert.equal(lireAdresse(x), null, x);
});
test('trouvé tout seul, en direct, ses gestes, ses écrans ; lâché quand l\'écran s\'en va', async () => {
  const b = await creerFauxBion({ udp: 18733 }), m = faireMonde({ udp: 18733, services: [{ nom: 'iPhone', hote: '127.0.0.1', port: 1 }, { nom: 'bion-1', hote: '127.0.0.1', port: b.port }] }), v = m.X.monter(m.z);
  try {
    await v.pret; assert.match(m.z.textContent, /bion-1/); assert.equal(m.P.port, 8733); assert.ok(await jusqua(() => /en direct/.test(m.z.textContent) && m.z.querySelector('[data-bd="zero"]')), m.z.textContent); assert.match(m.z.textContent, /π25/); assert.match(m.z.textContent, /dormi 1 Nouvel An /);
    b.poser([4, -3, 77]); await pause(120); m.toucher('[data-bd="zero"]'); await pause(400); const M = m.z.querySelector('[data-bd-cube]').style.transform.match(/-?[\d.]+(?=[,)])/g).map(Number); assert.ok(Math.abs(M[0] - 1) < 1e-3 && Math.abs(M[5] - 1) < 1e-3, 'droit après « il est droit » : ' + M);
    await b.toquer(); assert.ok(await jusqua(() => /un coup/.test(m.z.querySelector('.px-bd-j')?.textContent || '')), 'un coup'); await b.secouer(); assert.ok(await jusqua(() => /secoué/.test(m.z.querySelector('.px-bd-j').textContent)), 'secoué'); await pause(900);
    b.poser([184, -3, 77]); assert.ok(await jusqua(() => m.z.querySelector('[data-bd-cube]').dataset.haut === 'dessous'), 'retourné : le wormion au-dessus');
    await m.ecrire('[data-bd-cmd]', 'ping'); assert.ok(await jusqua(() => /pong/.test(m.z.textContent))); assert.deepEqual(b.dits, ['ping']); m.toucher('[data-bd="ecran"][data-id="cubion"]'); assert.deepEqual(m.ouverts, ['cubion']); assert.ok(await jusqua(() => m.entendus.length > 3), '« mon cubion » entend le bion'); assert.ok(JSON.parse(m.entendus[0]).q.length === 4); m.W.document.querySelector('iframe').remove(); await pause(120); const nb = m.entendus.length; await pause(150); assert.equal(m.entendus.length, nb, 'fermé : plus rien ne lui est envoyé'); assert.equal(m.P.laches, 0);
    m.toucher('[data-bd="regler"]'); const sel = m.z.querySelector('[data-bd-face="avant"]'); assert.equal(sel.value, 'trion'); sel.value = 'ploxion'; sel.dispatchEvent(new m.W.Event('change', { bubbles: true })); await pause(60); assert.equal(m.z.querySelector('[data-bd-face="droite"]').value, 'trion', 'échangées'); assert.equal((await m.boxion.get('reglages', 'bion-faces'))['bion-1'].avant, 'ploxion');
    const g = await m.boxion.get('reglages', 'bion-direct'); assert.equal(g.nom, 'bion-1'); assert.equal(g.zero.length, 4); v.unmount(); const n = m.P.suivis; await pause(80); assert.equal(m.P.suivis, n);
    // la fois d'après, sans Bonjour : l'adresse d'avant suffit, et le zéro est resté
    const m2 = faireMonde({ udp: 18733, boxion: m.boxion }), v2 = m2.X.monter(m2.z); await v2.pret; assert.match(m2.z.textContent, /127\.0\.0\.1/); v2.unmount(); m2.W.close();
  } finally { m.W.close(); if (m.P.u) { clearInterval(m.P.b); m.P.u.close(); } b.fermer(); }
});
test('personne : il le dit ; une adresse tapée le trouve ; un nom hostile reste du texte ; hors de l\'app, l\'état sans le direct', async () => {
  const b = await creerFauxBion({ nom: '<img src=x onerror=1>', udp: 18734 }), m = faireMonde({ udp: 18734, natif: false }), v = m.X.monter(m.z);
  try { await v.pret; assert.match(m.z.textContent, /pas trouvé/); await m.ecrire('[data-bd-adresse]', 'exemple.ch'); assert.match(m.z.textContent, /une adresse de chez toi/); await m.ecrire('[data-bd-adresse]', '127.0.0.1:' + b.port); assert.ok(await jusqua(() => /dans l'app/.test(m.z.textContent)), m.z.textContent); assert.equal(m.z.querySelector('img'), null); v.unmount(); } finally { m.W.close(); b.fermer(); }
});
test('ses faces : six glyphes, chacun une fois ; sinon celles de bion-1', () => { const b = facesDe(null); assert.deepEqual(b, { dessus: 'portion', dessous: 'wormion', avant: 'trion', arriere: 'ion', gauche: 'tsoin', droite: 'ploxion' }); assert.deepEqual(facesDe({ ...b, avant: 'ion' }), b); assert.equal(facesDe({ ...b, avant: 'ion', arriere: 'trion' }).avant, 'ion'); assert.deepEqual(facesDe({ ...b, avant: '<b>' }), b); });
test('les faces ont leur glyphe, et les écrans existent dans le wasm de l\'app', () => {
  const g = readFileSync(new URL('../src/app/glyphes.js', import.meta.url), 'utf8'), w = readFileSync(new URL('../public/natifs/ploxions_web_bg.wasm', import.meta.url)); assert.deepEqual(Object.values(FACES).map((x) => x[0]).sort(), ['ion', 'ploxion', 'portion', 'trion', 'tsoin', 'wormion']);
  for (const [n] of Object.values(FACES)) assert.match(g, new RegExp('^  ' + n + ':', 'm')); for (const [id] of ECRANS) assert.ok(w.includes(id), id);
});
