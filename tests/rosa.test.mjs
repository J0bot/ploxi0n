// ◈ (2.0.6) le système Rosa (src/lot/rosa.js) : son état vient du PC seulement, ses écrans existent dans le wasm de l'app, rien ne la fait bouger d'ici
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerRosa, ouEnEst, ECRANS_ROSA } from '../src/lot/rosa.js';
test('où elle en est : au travail, au repos, jamais rien porté', () => {
  assert.deepEqual(ouEnEst([{ chemin: 'rosa/porter-direct.json', age_s: 3 }, { chemin: 'rosa/porter-etat.json', age_s: 900 }]), { on: true, dit: 'elle travaille, en ce moment' });
  assert.equal(ouEnEst([{ chemin: 'rosa/porter-direct.json', age_s: 7300 }, { chemin: 'rosa/porter-etat.json', age_s: 7200 }]).dit, 'au repos depuis 2 h'); assert.equal(ouEnEst([{ chemin: 'tsoins/x.jsonl', age_s: 1 }, null]).on, false); assert.match(ouEnEst(null).dit, /rien porté/); assert.match(ouEnEst([{ chemin: 'rosa/porter-etat.json', age_s: 3 }]).dit, /au repos/);
});
test('sans PC : elle propose de le relier ; avec : la clé dans l\'en-tête, jamais dans l\'adresse ; chaque écran s\'ouvre', async () => {
  const { window: W } = new JSDOM('<!doctype html><body><div id="z"></div></body>', { url: 'https://localhost/', pretendToBeVisual: true }), z = W.document.getElementById('z'), vus = [], ouverts = []; W.Element.prototype.getClientRects = () => [1]; let rep = { status: 200, json: { tsoins: [{ chemin: 'rosa/porter-direct.json', age_s: 1 }] } }, relies = 0;
  const R = creerRosa({ W, requete: async (q) => { vus.push(q); if (rep instanceof Error) throw rep; return rep; }, ouvrirNatif: (o) => ouverts.push(o.id + (o.tsoins ? '+tsoins' : '')), relier: () => relies++, ouvrir: (id) => ouverts.push('ploxion:' + id) });
  let v = R.monter(z);
  try {
  await v.pret; assert.equal(vus.length, 0); z.querySelector('[data-ro="relier"]').click(); assert.equal(relies, 1); v.unmount();
  W.localStorage.setItem('ploxi.bion.lien', 'ploxi-bion:http://192.168.1.20:8755#k-123456789'); v = R.monter(z); await v.pret; assert.match(z.textContent, /elle travaille/); assert.equal(z.querySelector('[data-ro="relier"]'), null); assert.equal(vus[0].entetes['X-Xion-Cle'], 'k-123456789'); assert.ok(!vus[0].url.includes('k-123')); assert.equal(vus[0].methode, 'GET');
  for (const b of z.querySelectorAll('[data-ro]')) b.click(); assert.deepEqual(ouverts, ['xer-rosa', 'tsoins-rosa', 'rosa-os', 'robots', 'tsoin-engine+tsoins', 'rs-b', 'rosa-sim', 'mains', 'atelier-3d', 'ploxion:bion-1']);
  rep = { status: 403 }; assert.match((await R.lire()).dit, /rescanne/); rep = new Error('réseau'); assert.match((await R.lire()).dit, /ne répond pas/); assert.ok(vus.every((q) => q.methode === 'GET')); 
  } finally { v.unmount(); W.close(); }
});
test('ses écrans sont dans le wasm de l\'app', () => { const w = readFileSync(new URL('../public/natifs/ploxions_web_bg.wasm', import.meta.url)); for (const e of ECRANS_ROSA) assert.ok(w.includes(e.id), e.id); });
