// ⇄ (2.4.1) le puits branché au téléphone : les portes, les tsoins, bion-1 en main ; la page de RS-B n'est jamais modifiée
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerPontPuits, porteDe, ECRANS_PUITS } from '../src/lot/puits-pont.js';
import { chargerCoeur } from '../src/coeur/rust.js';
const lire = (c) => readFileSync(new URL('../' + c, import.meta.url)), dors = (n) => new Promise((ok) => setTimeout(ok, n));
/** le puits, comme sa page : le bus, les lunettes, le corps qui n'écoute bion-1 que si `sait` */
function faux(sait = true) {
  const { window: W } = new JSDOM('<!doctype html><body><div id="p"><iframe></iframe></div></body>', { url: 'http://localhost/' }), boite = W.document.getElementById('p'), cadre = boite.firstChild, w = cadre.contentWindow, oreilles = {}, recus = []; let cible = null, bion = null;
  w.CONCEPTS = [{ id: 'mains', nom: 'mes mains' }, { id: 'px-mains', nom: 'mes mains' }, { id: 'terrax', nom: 'terrax' }, { id: 'sept', nom: 'le sept' }]; w.HUD = { etat: () => ({ cible }) };
  w.PUITS = { pret: true, ecouter: (e, f) => { (oreilles[e] ||= []).push(f); return () => { oreilles[e] = oreilles[e].filter((x) => x !== f); }; }, dire: (e, x) => { if (e === 'bion') { recus.push(x); if (sait) bion = x.la === false ? null : x; } for (const f of oreilles[e] || []) f(x, { loin: false }); }, modes: { etat: () => ({ actif: null }) }, niveaux: { etat: () => ({ nom: 'machine' }) }, corps: { get bion() { return { la: !!bion }; } } };
  return { W, w, boite, cadre, recus, oreilles, regarder: (x) => { cible = x; } };
}
test('une chose du puits qui existe dans l\'app a une porte ; les autres non', () => {
  const c = [{ id: 'terrax' }, { id: 'bion-1' }, { id: 'horloge' }]; assert.deepEqual(porteDe('terrax', c), { quoi: 'app', id: 'terrax' }); assert.deepEqual(porteDe('px-mains', c), { quoi: 'rust', id: 'mains' }); assert.deepEqual(porteDe('px-horloge', c), { quoi: 'app', id: 'horloge' });
  for (const x of ['le-puits', 'sept', 'px-inconnu', '', null, undefined]) assert.equal(porteDe(x, c), null, String(x));
  assert.deepEqual(porteDe('px-serpent', c), { quoi: 'rust', id: 'snake' }); for (const x of ['px-repoverse', 'px-cle', 'px-ordion', 'px-voix', 'px-tsoins']) assert.equal(porteDe(x, c), null, x + ' : seulement sur l\'ordinateur'); assert.deepEqual(porteDe('px-tsoins', [{ id: 'journal-tsoins' }]), { quoi: 'app', id: 'journal-tsoins' });
  const w = lire('public/natifs/ploxions_web_bg.wasm'), t = lire('public/puits/index.html').toString('utf8'); assert.equal(ECRANS_PUITS.size, 35); for (const [la, ici] of ECRANS_PUITS) assert.ok(w.includes(ici) && t.includes('`px-' + la + '`'), la + ' → ' + ici);
});
test('regarder une chose montre sa porte ; un écran Rust s\'ouvre par-dessus, le puits dort, puis se réveille au même endroit', async () => {
  const f = faux(), ouverts = [], etats = []; f.w.document.addEventListener('visibilitychange', () => etats.push(f.w.document.hidden)); let rust = null; const avant = f.w.document.hidden;
  const o = creerPontPuits({ ...f, periode: 5, reste: 30, choisie: 90, catalogue: () => [{ id: 'terrax' }], ouvrir: (id) => ouverts.push(id), ouvrirRust: async (id) => { ouverts.push('rust:' + id); rust = f.W.document.createElement('iframe'); f.W.document.body.append(rust); return { iframe: rust }; } }), b = f.boite.querySelector('.px-puits-porte');
  Object.defineProperty(f.W.document, 'hidden', { configurable: true, value: false }); await dors(25); assert.equal(b.hidden, true); f.regarder('le sept'); await dors(20); assert.equal(b.hidden, true); f.regarder('mes mains'); await dors(20); assert.equal(b.hidden, false); assert.equal(b.textContent, 'ouvrir mes mains');
  b.click(); await dors(20); assert.deepEqual(ouverts, ['rust:mains']); assert.equal(o.dort, true); assert.equal(etats.at(-1), true); rust.remove(); await dors(20); assert.equal(o.dort, false); assert.equal(f.w.document.hidden, avant); assert.equal(etats.length, 2);
  f.regarder('terrax'); await dors(20); b.click(); assert.deepEqual(ouverts, ['rust:mains', 'terrax']);
  f.regarder(null); await dors(8); assert.equal(b.hidden, false, 'elle tient un peu'); await dors(60); assert.equal(b.hidden, true); f.w.PUITS.dire('aller', { id: 'px-mains' }); f.regarder('terrax'); await dors(30); assert.equal(o.porte.id, 'mains', 'prise dans le carnet : elle tient'); await dors(110); assert.equal(o.porte.id, 'terrax'); o.fin(); assert.equal(f.boite.querySelector('.px-puits-porte'), null); f.W.close();
});
test('un instant gardé dans le puits devient un tsoin ; fermé, plus rien n\'écoute', async () => {
  const f = faux(), l = []; Object.defineProperty(f.W.document, 'hidden', { configurable: true, value: false }); const o = creerPontPuits({ ...f, periode: 5, tsoin: async (x) => { l.push(x); } }); await dors(20); f.w.PUITS.dire('tsoin-garde', { n: 1 }); assert.deepEqual(l, [{ texte: 'Dans le puits : machine', ploxion: 'le-puits' }]); o.fin(); f.w.PUITS.dire('tsoin-garde', { n: 2 }); assert.equal(l.length, 1); f.W.close();
});
test('bion-1 en main : sa pose arrive comme le puits la lit ; une page qui ne l\'écoute pas encore, et le pont le lâche', async () => {
  const C = await chargerCoeur(lire('public/coeur/ploxi_coeur.wasm')), b = { ...C.appel('bion.enMain', { texte: JSON.stringify({ nom: 'bion-1', imu: [0, 0, 0], gyro: [0, 0, 5], q: [1, 0, 0, 0], tape: [3, 3, 1] }), reglage: { quart: 1 } }), nom: 'bion-1' }; assert.deepEqual([b.cap, b.tape], [90, [3, 0]]); assert.deepEqual(b.faces, ['dessus', 'dessous', 'droite', 'gauche', 'avant', 'arriere']);
  for (const sait of [true, false]) {
    const f = faux(sait); let main = null, laches = 0; Object.defineProperty(f.W.document, 'hidden', { configurable: true, value: false }); const o = creerPontPuits({ ...f, periode: 5, bion: { ecouter: (x) => { main = x.main; return () => { laches++; }; } } }); await dors(20);
    for (let i = 0; i < 30; i++) main(b); const r = f.recus[0]; assert.deepEqual([r.la, r.n, r.nom, r.cap, r.tape], [true, 1, 'bion-1', 90, [3, 0]]); assert.ok(Math.abs(r.t - Date.now()) < 5000); assert.equal(laches, sait ? 0 : 1); o.fin(); assert.equal(laches, 1); f.W.close();
  }
});
