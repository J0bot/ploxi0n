// ⇄ (2.4.1) le puits branché au téléphone : les portes, les tsoins, bion-1 en main ; la page de RS-B n'est jamais modifiée
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPontPuits, porteDe, ECRANS_PUITS } from '../src/lot/puits-pont.js';
import { chargerCoeur } from '../src/coeur/rust.js';
const lire = (c) => readFileSync(new URL('../' + c, import.meta.url)), dors = (n) => new Promise((ok) => setTimeout(ok, n));
import { faux, doigt } from './outils-puits.mjs';
test('une chose du puits qui existe dans l\'app a une porte ; les autres non', () => {
  const c = [{ id: 'terrax' }, { id: 'bion-1' }, { id: 'horloge' }]; assert.deepEqual(porteDe('terrax', c), { quoi: 'app', id: 'terrax' }); assert.deepEqual(porteDe('px-mains', c), { quoi: 'rust', id: 'mains' }); assert.deepEqual(porteDe('px-horloge', c), { quoi: 'app', id: 'horloge' });
  for (const x of ['le-puits', 'sept', 'px-inconnu', '', null, undefined]) assert.equal(porteDe(x, c), null, String(x));
  assert.deepEqual(porteDe('px-serpent', c), { quoi: 'rust', id: 'snake' }); for (const x of ['px-repoverse', 'px-cle', 'px-ordion', 'px-voix', 'px-tsoins']) assert.equal(porteDe(x, c), null, x + ' : seulement sur l\'ordinateur'); assert.deepEqual(porteDe('px-tsoins', [{ id: 'journal-tsoins' }]), { quoi: 'app', id: 'journal-tsoins' });
  const w = lire('public/natifs/ploxions_web_bg.wasm'), t = lire('public/puits/index.html').toString('utf8'); assert.equal(ECRANS_PUITS.size, 35); for (const [la, ici] of ECRANS_PUITS) assert.ok(w.includes(ici) && t.includes('`px-' + la + '`'), la + ' → ' + ici);
});
test('toucher une chose montre sa porte ; un écran Rust s\'ouvre par-dessus, le puits dort, puis se réveille au même endroit', async () => {
  const f = faux(), ouverts = [], etats = []; f.w.document.addEventListener('visibilitychange', () => etats.push(f.w.document.hidden)); let rust = null; const avant = f.w.document.hidden; Object.defineProperty(f.W.document, 'hidden', { configurable: true, value: false });
  const o = creerPontPuits({ ...f, periode: 5, catalogue: () => [{ id: 'terrax' }], ouvrir: (id) => ouverts.push(id), ouvrirRust: async (id) => { ouverts.push('rust:' + id); rust = f.W.document.createElement('iframe'); f.W.document.body.append(rust); return { iframe: rust }; } }), b = f.boite.querySelector('.px-puits-porte'), verre = f.boite.querySelector('.px-puits-verre'), portion = f.boite.querySelector('[data-pk="portion"]');
  await dors(25); assert.equal(b.hidden, true); const toucher = (el, objet) => { f.sous(objet); doigt(f.W, el, 'pointerdown', 5, 5); doigt(f.W, el, 'pointerup', 5, 5); };
  toucher(verre, { id: 'sept', nom: 'le sept' }); assert.equal(b.hidden, true, 'elle n\'existe que là-bas'); toucher(verre, { id: 'ram:1', concept: 'px-mains', nom: 'les mains' }); assert.equal(b.hidden, false); assert.equal(b.textContent, 'ouvrir les mains');
  doigt(f.W, portion, 'pointerdown', 5, 5); doigt(f.W, portion, 'pointerup', 5, 5); await dors(20); assert.deepEqual(ouverts, ['rust:mains'], 'le portion y entre'); assert.equal(o.dort, true); assert.equal(etats.at(-1), true); rust.remove(); await dors(20); assert.equal(o.dort, false); assert.equal(f.w.document.hidden, avant); assert.equal(etats.length, 2);
  toucher(verre, { id: 'terrax', nom: 'terrax' }); b.click(); assert.deepEqual(ouverts, ['rust:mains', 'terrax']); toucher(verre, null); assert.equal(b.hidden, true); o.fin(); assert.equal(f.boite.querySelector('.px-puits-porte,.px-puits-bas,.px-puits-verre'), null); f.W.close();
});
test('un instant gardé dans le puits devient un tsoin ; fermé, plus rien n\'écoute', async () => {
  const f = faux(), l = []; Object.defineProperty(f.W.document, 'hidden', { configurable: true, value: false }); const o = creerPontPuits({ ...f, periode: 5, tsoin: async (x) => { l.push(x); } }); await dors(20); f.w.PUITS.dire('tsoin-garde', { n: 1 }); assert.deepEqual(l, [{ texte: 'Dans le puits : le logo', ploxion: 'le-puits' }]); o.fin(); f.w.PUITS.dire('tsoin-garde', { n: 2 }); assert.equal(l.length, 1); f.W.close();
});
test('bion-1 en main : sa pose arrive comme le puits la lit ; une page qui ne l\'écoute pas encore, et le pont le lâche', async () => {
  const C = await chargerCoeur(lire('public/coeur/ploxi_coeur.wasm')), b = { ...C.appel('bion.enMain', { texte: JSON.stringify({ nom: 'bion-1', imu: [0, 0, 0], gyro: [0, 0, 5], q: [1, 0, 0, 0], tape: [3, 3, 1] }), reglage: { quart: 1 } }), nom: 'bion-1' }; assert.deepEqual([b.cap, b.tape], [90, [3, 0]]); assert.deepEqual(b.faces, ['dessus', 'dessous', 'droite', 'gauche', 'avant', 'arriere']);
  for (const sait of [true, false]) {
    const f = faux(sait); let main = null, laches = 0; Object.defineProperty(f.W.document, 'hidden', { configurable: true, value: false }); const o = creerPontPuits({ ...f, periode: 5, bion: { ecouter: (x) => { main = x.main; return () => { laches++; }; } } }); await dors(20);
    for (let i = 0; i < 30; i++) main(b); const r = f.recus[0]; assert.deepEqual([r.la, r.n, r.nom, r.cap, r.tape], [true, 1, 'bion-1', 90, [3, 0]]); assert.ok(Math.abs(r.t - Date.now()) < 5000); assert.equal(laches, sait ? 0 : 1); o.fin(); assert.equal(laches, 1); f.W.close();
  }
});
