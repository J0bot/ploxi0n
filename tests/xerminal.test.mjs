// △ (0.99.103) le xerminal, le départ de ploxi0n (src/app/xerminal.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { repondreXb, creerXerminal, LISTE_XB, trionSvg } from '../src/app/xerminal.js';

const PX = [{ id: 'mappion', nom: 'Mappion' }, { id: 'musique', nom: 'Musique' }, { id: 'compte', nom: 'Compte' }];
const ctx = (extra = {}) => ({ ploxions: () => PX, modes: () => ['xerion', 'chill-tekk', 'xerboxion', 'xeroction'], commandes: { executer: async (t) => 'fait ' + t }, ...extra });

test('xb : la liste, xb xer ferme et rend l\'accueil, xb labo ouvre le labo', async () => {
  const l = await repondreXb('xb', ctx()); assert.ok(Array.isArray(l.liste)); assert.ok(l.texte.includes('xb xer')); assert.equal(LISTE_XB.length >= 5, true);
  assert.deepEqual(await repondreXb('xb xer', ctx()), { texte: '→ ton xer', fermer: true, action: { quoi: 'accueil' } });
  const lb = await repondreXb('xb labo', ctx()); assert.equal(lb.action.quoi, 'lien'); assert.match(lb.action.url, /^https:\/\/labo\.j0bot\.ch\//);
});

test('xb devenir, xb mode, xb <ploxion>, les commandes / et l\'inconnu', async () => {
  const d = await repondreXb('xb devenir xeroction', ctx()); assert.deepEqual(d.action, { quoi: 'ouvrir', id: 'compte' }); assert.ok(d.fermer);
  const d2 = await repondreXb('xb devenir xeroction', ctx({ ploxions: () => [] })); assert.equal(d2.action.quoi, 'lien');
  assert.match((await repondreXb('xb mode', ctx())).texte, /xerboxion/);
  assert.deepEqual((await repondreXb('xb mode xerb', ctx())).action, { quoi: 'mode', id: 'xerboxion' });
  assert.deepEqual((await repondreXb('xb mapp', ctx())).action, { quoi: 'ouvrir', id: 'mappion' });
  assert.equal((await repondreXb('/aide', ctx())).texte, 'fait /aide');
  assert.match((await repondreXb('ls', ctx())).texte, /tape xb/);
  assert.match((await repondreXb('xb zzz', ctx())).texte, /inconnu/);
  assert.match(trionSvg(), /<svg/);
});

test('l\'écran : le trion, xb tapé au départ, xb xer le ferme et appelle l\'accueil', async () => {
  const dom = new JSDOM('<!doctype html><body></body>'); const W = dom.window; const fait = [];
  const x = creerXerminal({ W, ctx: ctx({ accueil: async () => fait.push('accueil'), ouvrir: async (id) => fait.push(id), ouvrirLien: async (u) => fait.push(u), mode: async () => {} }) });
  x.ouvrir(); assert.ok(x.ouvert()); assert.ok(W.document.querySelector('.px-xt-trion svg'));
  await new Promise(r => setTimeout(r, 10)); const tx = W.document.querySelector('.px-xt-out').textContent; assert.match(tx, /xb xer/); assert.ok(!/départ du xerboxion|ton xer :/.test(tx), 'aucune phrase au départ');
  W.document.querySelector('[data-xt="xb xer"]').click();
  await new Promise(r => setTimeout(r, 300)); assert.equal(x.ouvert(), false); assert.deepEqual(fait, ['accueil']);
});

test('les deux préréglages de build : posés une fois, xerion (xb au départ) et xeroction (son xer, les glyphes, l\'accueil)', async () => {
  const { poserPreset, PRESETS } = await import('../src/app/prefs.js');
  const a = poserPreset({ mode: 'chill-tekk', depart: 'xb' }, 'xeroction');
  assert.equal(a.change, true); assert.equal(a.p.mode, 'xeroction'); assert.equal(a.p.depart, 'accueil'); assert.equal(a.p.glyphes, true); assert.equal(a.p.presetVu, 'xeroction');
  assert.equal(poserPreset(a.p, 'xeroction').change, false, 'une seule fois');
  const b = poserPreset({ mode: 'xeroction' }, 'xerion'); assert.equal(b.p.mode, 'xerion'); assert.equal(b.p.depart, 'xb');
  assert.equal(poserPreset({ mode: 'x' }, '').change, false); assert.ok(PRESETS.xerion && PRESETS.xeroction);
});

test('la liste du départ : une grille (jamais des colonnes à espaces fixes)', async () => {
  const dom = new JSDOM('<!doctype html><body></body>'); const W = dom.window;
  creerXerminal({ W, ctx: ctx({ accueil: async () => {}, ouvrir: async () => {}, ouvrirLien: async () => {}, mode: async () => {} }) }).ouvrir();
  await new Promise(r => setTimeout(r, 10));
  const g = W.document.querySelector('.px-xt-liste'); assert.ok(g); assert.equal(g.querySelectorAll('b').length, LISTE_XB.length);
  assert.ok(!/ {4,}/.test(g.textContent)); assert.equal(g.querySelectorAll('span').length, 0, 'rien que les commandes');
});
