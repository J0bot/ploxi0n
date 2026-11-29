// ○ (0.99.82) le xer de xerion : un téléphone ordinaire, le xer de base (src/app/prefs.js XERION, src/app/routeur.js accueilXerion)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { PREFS_DEFAUT, XERION, effectifs, creerPrefs } from '../src/app/prefs.js';
import { MODES } from '../src/app/modes.js';
import { MODELES } from '../src/app/xers.js';
import { creerRouteur } from '../src/app/routeur.js';

const memoire = (v) => { const m = new Map(v ? [['reglages/app', v]] : []); return { m, get: async (s, k) => m.get(s + '/' + k), put: async (s, k, x) => { m.set(s + '/' + k, x); } }; };

test('○ xerion : la base des nouvelles installations, le premier des modes et des xers ; un réglage d\'avant sans mode garde chill-tekk', async () => {
  assert.equal(PREFS_DEFAUT.mode, 'xerion');
  assert.equal(MODES[0][0], 'xerion'); assert.equal(MODELES[0].id, 'xerion');
  const W = new JSDOM('<!doctype html><html><body></body></html>').window;
  const avant = creerPrefs({ W, boxion: memoire({ grain: true, organiqueVu: true, barreClavierVue: true }) }); await avant.pret;
  assert.equal(avant.lire().mode, 'chill-tekk', 'un réglage rangé sans mode : l\'ancienne base');
});

test('○ la couche xerion se pose à la lecture, jamais écrite : revenir à un autre xer rend tout', async () => {
  assert.equal(effectifs({ mode: 'xerion', koins: true, grain: true }).koins, false);
  assert.equal(effectifs({ mode: 'xeroction', koins: true }).koins, true);
  const W = new JSDOM('<!doctype html><html><body></body></html>').window, b = memoire({ mode: 'xeroction', koins: true, grain: true, styleIcones: 'kion', organiqueVu: true, barreClavierVue: true, iconesAppleVu: true, iconesKionVu: true, koinsPartoutVu: true });
  const pr = creerPrefs({ W, boxion: b }); await pr.pret;
  await pr.regler({ mode: 'xerion' });
  for (const [k, v] of Object.entries(XERION)) if (k !== 'glyphes' && k !== 'styleIcones') assert.deepEqual(pr.lire()[k], v, k);
  assert.equal(pr.lire().styleIcones, '3d', '(0.99.84) le xerion en 3D');
  assert.equal(b.m.get('reglages/app').koins, true, 'rien d\'écrit : tes koins restent rangés');
  assert.equal(W.document.documentElement.classList.contains('px-sans-grain'), true, '<html> suit le xer en vigueur');
  await pr.regler({ mode: 'xeroction' });
  assert.equal(pr.lire().koins, true); assert.equal(pr.lire().grain, true); assert.equal(pr.lire().styleIcones, 'kion');
});

test('○ l\'accueil du xerion : la date, la recherche, le quotidien devant, le reste replié ; chercher filtre la liste', async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="ploxi0n"></div></body></html>', { url: 'https://localhost/' });
  const W = dom.window;
  const catalogue = [{ id: 'proche', nom: 'Proche' }, { id: 'contacts', nom: 'Contacts' }, { id: 'synthe', nom: 'Synthé' }, { id: 'banc', nom: 'Banc iPhone' }, { id: 'reglages-app', nom: 'Réglages' }];
  const R = creerRouteur({ fenetre: W, racine: W.document.getElementById('ploxi0n'), catalogue, prefs: () => ({ mode: 'xerion' }) });
  await R.accueil(); await new Promise(r => setTimeout(r, 20));
  const D = W.document;
  assert.ok(D.querySelector('.px-xerion'), 'l\'accueil simple');
  assert.ok(!D.querySelector('.px-modes, .px-vues, .px-pages'), 'ni modes, ni vues, ni pages');
  assert.deepEqual([...D.querySelectorAll('[data-xr-devant] [data-id]')].map(b => b.getAttribute('data-id')), ['proche', 'contacts', 'reglages-app'], 'le quotidien devant, les bancs non');
  assert.equal(D.querySelectorAll('[data-xr-tout] .px-ligne').length, 5, 'tous les ploxions, repliés');
  const champ = D.querySelector('[data-xr-cherche]'); champ.value = 'banc'; champ.dispatchEvent(new W.Event('input'));
  assert.deepEqual([...D.querySelectorAll('[data-xr-tout] .px-ligne:not([hidden])')].map(b => b.getAttribute('data-id')), ['banc']);
  assert.equal(D.querySelector('[data-xr-tout]').open, true); assert.equal(D.querySelector('[data-xr-devant]').hidden, true);
  try { R.fermer(); } catch (e) { /* */ } W.close();
});

test('◆ (0.99.84 → 0.99.85) l\'icône en 3D : sans objet, le glyphe en relief sans tuile ; ni dégradé ni id (WebKit) ; l\'accueil sans le titre', async () => {
  const { svgXerkion, STYLES, teinte3D, couleurs3D } = await import('../src/app/xerkion-icone.js');
  assert.ok(STYLES.includes('3d'));
  assert.notEqual(teinte3D({ id: 'proche', cat: 'ploxi0n' }), teinte3D({ id: 'galerie', cat: 'ploxi0n' }), 'une teinte par ploxion, pas une par catégorie « ploxi0n »');
  assert.match(couleurs3D(200).face, /^hsl\(200,/);
  // (0.99.85, RS-7 : « pas de carré, juste l'app en 3d ») un ploxion sans objet 3D : le glyphe en relief seul, sans la tuile
  const s = svgXerkion({ id: 'xp', nom: 'Jeu', cat: 'jeux' }, { style: '3d' });
  assert.match(s, /data-style="3d"/);
  assert.equal((s.match(/<path d="M[\d.]+ [\d.]+C/g) || []).length, 0, 'plus de tuile');
  assert.ok((s.match(/<g( data-glyphe="1")? transform/g) || []).length === 3, 'le glyphe : deux couches de relief et sa face (0.99.86 : la face marquée data-glyphe)');
  assert.doesNotMatch(s, /Gradient|\sid="/, 'ni dégradé ni id');
  assert.match(svgXerkion({ id: 'galerie', nom: 'Galerie' }, { style: '3d', masque: false }), /data-style="apple"/, 'l\'écran d\'accueil d\'iOS (un carré plein) garde le dessin à l\'Apple');
  const dom = new JSDOM('<!doctype html><html><body><div id="ploxi0n"></div></body></html>', { url: 'https://localhost/' });
  const R = creerRouteur({ fenetre: dom.window, racine: dom.window.document.getElementById('ploxi0n'), catalogue: [{ id: 'proche', nom: 'Proche' }], prefs: () => ({ mode: 'xerion', styleIcones: '3d' }) });
  await R.accueil(); await new Promise(r => setTimeout(r, 20));
  assert.equal(dom.window.document.querySelector('.px-xerion h1'), null, 'RS-7 : « enlève le ploxi0n »');
  assert.match(dom.window.document.querySelector('[data-xr-devant] .px-ic').innerHTML, /data-3d="proche"/, '(0.99.85) l\'objet 3D de Proche');
  dom.window.close();
});
