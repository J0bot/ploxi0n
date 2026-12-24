// ▣ (2.4.0) le puits : une page seule, sans réseau ; elle s'ouvre par-dessus l'app, et la quitter rend tout. Et la Cataploxion : ses sept écrans sont dans le wasm
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerPuits, ouvrirPuits, ADRESSE_PUITS } from '../src/lot/puits.js';
import { creerCataploxion, ECRANS_CATAPLOXION } from '../src/lot/cataploxion.js';
import { ECRANS_ROSA } from '../src/lot/rosa.js';
import { DANS_MAGASIN, duBuild, HORS_DOSSIER } from '../src/app/magasin.js';
const lire = (c) => readFileSync(new URL('../' + c, import.meta.url));
test('la page du puits tient seule : aucune requête, aucun téléchargement, et elle crédite Mysonied et Clyde Vanilla', () => {
  const t = lire('public/' + ADRESSE_PUITS).toString('utf8'); assert.match(t, /^<!DOCTYPE html>/); assert.ok(t.length < 4e6); assert.doesNotMatch(t, /<script[^>]+src=|<link|\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|127\.0\.0\.1|\.download\b/);
  for (const x of ['Mysonied', 'Clyde Vanilla', 'CC BY-SA', 'viewport-fit=cover']) assert.ok(t.includes(x), x); for (const x of [...t.matchAll(/https?:\/\/[^\s"'`<,)]+/g)]) assert.match(x[0], /^https:\/\/(github\.com\/Mysonied|clyde-vanilla\.fandom\.com)|w3\.org/);
});
test('il s\'ouvre, la flèche rend les contextes graphiques et ferme le ploxion une seule fois ; on le rouvre à neuf', async () => {
  const { window: W } = new JSDOM('<!doctype html><body><div id="h"></div></body>', { url: 'http://localhost/' }), h = W.document.getElementById('h'); let quittes = 0, rendus = 0; const P = creerPuits({ W, quitter: () => { quittes++; } });
  for (let tour = 1; tour <= 2; tour++) {
    const m = P.monter(h), f = W.document.querySelector('.px-puits iframe'); assert.ok(f.getAttribute('src').endsWith('puits/index.html')); const c = {}, w = { document: { querySelectorAll: () => [c] } }; Object.defineProperty(f, 'contentWindow', { value: w }); c.getContext = () => ({ getExtension: (n) => (n === 'WEBGL_lose_context' ? { loseContext: () => { rendus++; } } : null) });
    W.document.querySelector('[data-puits-fermer]').click(); assert.equal(w.FERME, true); assert.equal(rendus, tour); assert.equal(W.document.querySelector('.px-puits'), null); await new Promise((ok) => setTimeout(ok, 15)); assert.equal(quittes, tour); m.unmount(); await new Promise((ok) => setTimeout(ok, 15)); assert.equal(quittes, tour, 'fermé par le routeur : il ne quitte pas une deuxième fois');
  }
  const o = ouvrirPuits({ W }); W.dispatchEvent(new W.CustomEvent('ploxi0n:courant', { detail: 'le-puits' })); assert.equal(o.la, true); W.dispatchEvent(new W.CustomEvent('ploxi0n:courant', { detail: 'horloge' })); assert.equal(o.la, false); W.close();
});
test('la Cataploxion ouvre ses sept écrans ; ils sont dans le wasm, avec ceux de Rosa, et la page parle encore à bion-1', () => {
  const { window: W } = new JSDOM('<!doctype html><body><div id="h"></div></body>', { url: 'http://localhost/' }), h = W.document.getElementById('h'), vus = [], m = creerCataploxion({ W, ouvrirNatif: (o) => vus.push(o.id) }).monter(h); for (const b of h.querySelectorAll('[data-cata]')) b.click(); assert.deepEqual(vus, ECRANS_CATAPLOXION.map((e) => e.id)); assert.equal(vus.length, 7); m.unmount(); W.close();
  const w = lire('public/natifs/ploxions_web_bg.wasm'); for (const e of [...ECRANS_CATAPLOXION, ...ECRANS_ROSA]) assert.ok(w.includes(e.id), e.id); const js = lire('public/natifs/ploxions_web.js').toString('utf8'); for (const f of ['deposer', 'a_envoyer', 'recevoir', 'a_garder', 'mesurer', 'rosa', 'rosa_combien']) assert.match(js, new RegExp('export function ' + f + '\\('));
});
test('mode xeroction seulement : ni eux ni leurs dossiers ne partent dans la version App Store', () => {
  for (const id of ['le-puits', 'cataploxion']) assert.equal(DANS_MAGASIN.has(id), false, id); assert.deepEqual(duBuild([{ id: 'le-puits' }, { id: 'cataploxion' }, { id: 'horloge' }], true).map((p) => p.id), ['horloge']); for (const d of ['puits', 'natifs']) assert.ok(HORS_DOSSIER.includes(d), d);
});
