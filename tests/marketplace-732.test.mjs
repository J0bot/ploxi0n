// 🩺 (2.3.2) L'AUDIT DES 732 PLOXIONS DU MARKETPLACE (RS-7 24.12 : « check tous les ploxi0n 1 à 1 du marketplace […] il y a plein de ploxi0n qui marchent pas »).
// Les causes communes, une par une : chaque test échouait avant.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { creerDepot, bionsTouches, bundleDeLaPage } from '../src/marketplace/depot.js';
import { creerRouteur } from '../src/app/routeur.js';
import { ploxionsDelegues } from '../src/shim/apps-a-la-demande.js';
import { installerShim } from '../src/shim/jos.js';
import { installerImages } from '../src/natif/images.js';
import { estDeLApp, estBinaire, EMBARQUES, blobEnB64, b64EnBlob } from '../src/natif/fichiers-app.js';
import { poserVeille } from '../src/natif/veille-natif.js';
import { poserIcone } from '../src/app/icone-commune.js';
import { calmerCoquille, INTERRUPTEURS } from '../src/natif/coquille-labo.js';
import { juger } from '../src/natif/mur-labo.js';
import { regleEcrasante, colonneCentree } from '../src/natif/grilles.js';
import { RACINE, attendre } from './aide.mjs';

const PUB = path.join(RACINE, 'public'), LABO = 'https://labo.j0bot.ch';
const PLOXION = (id, extra = '') => `window.jOSApps=window.jOSApps||{};${extra};window.jOSApps['${id}']={manifest:{id:'${id}'},mount(h){h.textContent='${id}';return{unmount(){}}}};`;
const fenetre = (url = 'http://localhost/') => new JSDOM('<!doctype html><html><head></head><body><div id="ploxi0n"></div></body></html>', { url, runScripts: 'outside-only', pretendToBeVisual: true }).window;
const labo = (bions, js = {}) => { const s = { appels: [], http: { async get(url) { const p = new URL(url).pathname; s.appels.push(p); let m = /^\/px\/bion-app\/(\w+)\.js$/.exec(p); const t = m ? bions[m[1]] : (m = /^\/px\/([\w-]+)\/app\.js$/.exec(p)) ? js[m[1]] : bions[p]; return t ? { status: 200, texte: t, entetes: {} } : { status: 404, texte: '<!doctype html>404', entetes: {} }; } } }; return s; };

test('▣ un fichier est « de l\'app » seulement s\'il y est : /data, un .wasm, une bibliothèque absente se demandent au labo ; la liste suit public/', () => {
  const vrais = []; for (const d of ['vendor', 'bions', 'fonts', 'icons']) (function lire(r) { for (const e of readdirSync(path.join(PUB, r), { withFileTypes: true })) { const p = r + '/' + e.name; if (e.isDirectory()) { if (!/three-addons$|icons\/3d$/.test(p)) lire(p); } else if (!/\.md$/.test(p)) vrais.push('/' + p); } })(d);
  assert.deepEqual([...EMBARQUES].sort(), vrais.sort(), 'src/natif/fichiers-app.js liste exactement les fichiers embarqués');
  for (const u of ['/vendor/three.min.js?v=2', '/bions/jOSStore.js', '/assets/index-x.js', '/vendor/three-addons/loaders/STLLoader.js', '/_capacitor_file_/var/x.jpg']) assert.equal(estDeLApp(u), true, u);
  for (const u of ['/data/recettes.json', '/bions/doom_core.wasm', '/vendor/mqtt.min.js', '/vendor/js/satellite.min.js', '/px/piano/app.js', '/icons/autre.svg']) assert.equal(estDeLApp(u), false, u);
  for (const u of ['/wasm/arbre.wasm', '/bion-hid/bion-hid.bin', '/objets/x.stl?v=1']) assert.equal(estBinaire(u), true, u);
  for (const u of ['/data/recettes.json', '/px/boxion/file/a.png', '/fs/read?path=a.mp3', '/js/x.js']) assert.equal(estBinaire(u), false, u);
  // la porte : ces fichiers sont les mêmes pour tout le monde, donc sans jeton, même labo coupé
  for (const u of ['/data/recettes.json', '/wasm/arbre.wasm', '/bions/doom_core.wasm']) assert.equal(juger({ url: LABO + u }, { ouvert: false }), 'nu', u);
  assert.equal(juger({ url: LABO + '/px/boxion/load?ns=notes' }, { ouvert: false }), 'non', 'tes données, jamais');
});

test('▣ le moteur d\'un ploxion (.wasm) arrive en octets ; /data/… passe par le relais', async () => {
  const w = fenetre(), b = creerMemoire(), octets = [0, 97, 115, 109, 255, 254, 128, 1], demandes = [];
  w.Response = Response; w.fetch = async (u) => new Response('fichier de l\'app ' + u, { status: 404 });
  await installerShim({ boxion: b, fenetre: w, octets: async (c) => { demandes.push(c); return { status: 200, type: 'application/wasm', corps: new Blob([new Uint8Array(octets)]) }; },
    relais: { vers: LABO, general: () => true, http: { async envoyer(u) { return { status: 200, texte: '{"ici":"' + new URL(u.url || u).pathname + '"}', entetes: { 'content-type': 'application/json' } }; } } } });
  const r = await w.fetch('/wasm/arbre.wasm'); assert.equal(r.status, 200); assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], octets, 'pas un octet changé'); assert.deepEqual(demandes, ['/wasm/arbre.wasm']);
  assert.deepEqual([...new Uint8Array(await b64EnBlob(await blobEnB64(new Blob([new Uint8Array(octets)]))).arrayBuffer())], octets, 'gardé puis relu : le même moteur');
});

test('✦ la 3D : le plan des modules de la page mène à des fichiers de l\'app, et chacun trouve les siens', () => {
  const m = /<script type="importmap">([\s\S]*?)<\/script>/.exec(readFileSync(path.join(RACINE, 'index.html'), 'utf8')); assert.ok(m, 'le plan est dans la page');
  assert.ok(readFileSync(path.join(RACINE, 'index.html'), 'utf8').indexOf('importmap') < readFileSync(path.join(RACINE, 'index.html'), 'utf8').indexOf('type="module"'), 'avant le premier module');
  const plan = JSON.parse(m[1]).imports; assert.ok(existsSync(PUB + plan.three)); assert.equal(plan['three/addons/'], '/vendor/three-addons/');
  for (const f of ['controls/OrbitControls.js', 'loaders/STLLoader.js', 'loaders/GLTFLoader.js', 'loaders/OBJLoader.js', 'loaders/PLYLoader.js', 'loaders/VRMLLoader.js', 'environments/RoomEnvironment.js', 'lines/LineSegments2.js', 'postprocessing/EffectComposer.js', 'postprocessing/UnrealBloomPass.js', 'postprocessing/OutputPass.js', 'postprocessing/RenderPass.js']) {
    const file = [f], vus = new Set(); while (file.length) { const x = path.posix.normalize(file.pop()); if (vus.has(x)) continue; vus.add(x); const p = path.join(PUB, 'vendor/three-addons', x); assert.ok(existsSync(p), x + ' manque (demandé par ' + f + ')');
      for (const [, dep] of readFileSync(p, 'utf8').matchAll(/^(?:import|\}|export)[^;\n]*\bfrom\s+'([^']+)'/gm)) { if (dep.startsWith('.')) file.push(path.posix.join(path.posix.dirname(x), dep)); else assert.equal(dep, 'three'); } } }
});

test('⬡ les bions qu\'un ploxion appelle lui-même arrivent tous, même quand les autres se citent sans fin ; le moteur de scène 3D aussi', async () => {
  const bions = {}; for (let i = 0; i < 200; i++) bions['jOSF' + i] = `window.jOSF${i}={};window.jOSF${(i + 1) % 200}&&0;`;
  bions.jOSDernier = 'window.jOSDernier={};'; bions.jOS3D = 'window.jOS3D={world(){}};'; bions['/js/jos3d-scene.js'] = 'window.jOS3D.scene=function(){};';
  const s = labo(bions, { gros: PLOXION('gros', 'window.jOSF0;window.jOSDernier;window.jOS3D&&jOS3D.scene') }), b = creerMemoire(), d = creerDepot({ boxion: b, http: s.http });
  await d.installer('gros'); const p = await b.get('ploxions', 'gros');
  for (const n of ['jOSF0', 'jOSDernier', 'jOS3D', 'jOS3DScene']) assert.ok(p.bions.includes(n), n + ' est là'); assert.ok(p.bions.length <= 143, 'et la chaîne sans fin est coupée');
  assert.ok(p.bions.indexOf('jOS3D') < p.bions.indexOf('jOS3DScene'), 'la scène après le monde'); assert.ok(!bionsTouches('window.jOS3D.world()').includes('jOS3DScene')); assert.ok(bionsTouches('jOS3D.show(el, scad)').includes('jOS3DVue')); assert.ok(!bionsTouches('jOS3D.world()').includes('jOS3DVue'));
});

test('⬡ un ploxion installé avant se répare en s\'ouvrant, une seule fois ; hors ligne il s\'ouvre avec ce qu\'il a', async () => {
  const js = PLOXION('vieux', 'window.jOSUn;window.jOSDeux;window.jOSJamais'), s = labo({ jOSUn: 'window.jOSUn=1;', jOSDeux: 'window.jOSDeux=2;' }), b = creerMemoire(), d = creerDepot({ boxion: b, http: s.http });
  await b.put('bions', 'jOSUn', { js: 'window.jOSUn=1;', hash: 'x' }); await b.put('ploxions', 'vieux', { id: 'vieux', nom: 'vieux', js, hash: 'h', bions: ['jOSUn'] });
  assert.match(await d.bundle('vieux'), /jOSDeux=2/); assert.deepEqual((await b.get('ploxions', 'vieux')).bions.sort(), ['jOSDeux', 'jOSUn']);
  const n = s.appels.length; await d.bundle('vieux'); assert.equal(s.appels.length, n, 'le deuxième coup ne demande plus rien');
  const c = creerMemoire(), h = creerDepot({ boxion: c, http: { get: async () => { throw new Error('hors ligne'); } } }); await c.put('bions', 'jOSUn', { js: 'window.jOSUn=1;', hash: 'x' }); await c.put('ploxions', 'vieux', { id: 'vieux', js, bions: ['jOSUn'] });
  assert.match(await h.bundle('vieux'), /jOSUn=1/);
});

test('▢ la coquille du labo ne vient plus par ricochet, même pour un ploxion installé avant ; celui qui l\'appelle lui-même l\'a', async () => {
  const bions = { jOSStoreX: 'window.jOSStoreX={};window.jOSCarteShell&&0;window.jOSCompagnon&&0;', jOSCarteShell: 'window.jOSCarteShell={};', jOSCompagnon: 'window.jOSCompagnon={};' };
  const s = labo(bions, { notes: PLOXION('notes', 'window.jOSStoreX'), theme: PLOXION('theme', 'window.jOSStoreX;window.jOSCompagnon') }), b = creerMemoire(), d = creerDepot({ boxion: b, http: s.http });
  await d.installer('notes'); await d.installer('theme'); assert.deepEqual((await b.get('ploxions', 'notes')).bions, ['jOSStoreX']); assert.deepEqual((await b.get('ploxions', 'theme')).bions.sort(), ['jOSCompagnon', 'jOSStoreX']); assert.ok(!s.appels.some((p) => /CarteShell/.test(p)), 'même pas téléchargée');
  await b.put('bions', 'jOSCarteShell', { js: bions.jOSCarteShell, hash: 'x' }); const p = await b.get('ploxions', 'notes'); await b.put('ploxions', 'notes', { ...p, bions: ['jOSCarteShell', 'jOSStoreX'] }); assert.doesNotMatch(await d.bundle('notes'), /window\.jOSCarteShell=\{\}/);
});

test('◷ la veille du labo (jOSVeille) se charge, et garde les gestes du téléphone ; l\'app parle à jOSVeilleNatif', () => {
  const W = {}, natif = { demarrer: () => 'natif', etat: () => 1 }; poserVeille(W, natif);
  assert.equal(W.jOSVeille, undefined, 'la place est libre : le bion du labo ne se croit pas déjà chargé'); assert.equal(W.jOSVeilleNatif, natif);
  W.jOSVeille = { panel: () => 'labo', etat: () => 'labo' }; assert.equal(W.jOSVeille.panel(), 'labo'); assert.equal(W.jOSVeille.demarrer(), 'natif', 'mappion démarre le GPS du téléphone'); assert.equal(W.jOSVeille.etat(), 'labo', 'rien du labo n\'est remplacé');
  assert.equal(poserVeille({}, null), null);
});

test('⧉ un ploxion qui en monte un autre l\'attend (chill → rs), et s\'ouvre quand même sans réseau', async () => {
  const w = fenetre(), js = { chill: "window.jOSApps=window.jOSApps||{};window.jOSApps.chill={manifest:{id:'chill'},mount(c){return window.jOSApps.rs.mount(c)}};" }, demandes = [];
  const R = creerRouteur({ fenetre: w, racine: w.document.getElementById('ploxi0n'), catalogue: [{ id: 'chill', nom: 'chill' }], bundleLocal: async (id) => js[id] || null, chercherCompose: async (id) => { demandes.push(id); js[id] = PLOXION(id); return true; } });
  const a = await R.charger('chill'); assert.deepEqual(demandes, ['rs']); assert.ok(w.jOSApps.rs); const h = w.document.createElement('div'); a.mount(h); assert.equal(h.textContent, 'rs');
  const v = fenetre(), S = creerRouteur({ fenetre: v, racine: v.document.getElementById('ploxi0n'), catalogue: [], bundleLocal: async (id) => (id === 'chill' ? js.chill : null), chercherCompose: async () => false }); assert.ok(await S.charger('chill')); w.close(); v.close();
});

test('⧉ <script src="/px/films/app.js"> posé par un ploxion passe par l\'app (avec ses bions) ; refusé, il part au labo comme avant', async () => {
  const W = fenetre('capacitor://localhost/'), vus = []; installerImages({ W, source: LABO, appDe: async (id) => { vus.push(id); return id === 'films'; } });
  const s = W.document.createElement('script'), fini = new Promise((ok) => { s.onload = () => ok('chargé'); }); s.src = '/px/films/app.js'; assert.equal(await fini, 'chargé'); assert.equal(s.getAttribute('src'), null, 'rien demandé au labo');
  const t = W.document.createElement('script'); t.src = '/px/autre/app.js'; await attendre(5); assert.equal(t.getAttribute('src'), LABO + '/px/autre/app.js'); assert.deepEqual(vus, ['films', 'autre']);
  const u = W.document.createElement('script'); u.src = '/js/musique.js'; assert.equal(u.getAttribute('src'), LABO + '/js/musique.js');
});

test('◇ jOSIcone.px : l\'icône d\'un ploxion pour les ploxions du labo, avec les retouches du labo', () => {
  const W = fenetre(), I = poserIcone(W, { ploxion: (id) => (id === 'piano' ? { id, nom: 'Piano' } : null), icones: { tout: () => ({ tous: {}, mien: {}, glyphes: [], avis: {} }), recharger: async () => false } });
  assert.equal(W.jOSIcone, I); assert.match(I.px('piano', { size: 26 }), /^<svg width="26" height="26" /); assert.match(I.px('inconnu'), /^<svg /); assert.notEqual(I.px('piano'), I.px('inconnu')); assert.ok(Object.keys(I.GLYPHES).length > 50); assert.ok(I.spec({ id: 'piano' }));
  assert.equal(poserIcone(W), I, 'une seule fois'); assert.match(W.jOSGlyphIcon('piano'), /width="24"/); assert.match(W.jOSGlyphIcon.dataUri('piano'), /^data:image\/svg/);
});

test('▢ la coquille mobile du labo ne se pose pas par-dessus l\'app', () => {
  const W = fenetre(); W.localStorage.setItem('xb:carte-shell', 'on'); calmerCoquille(W); calmerCoquille(W);
  for (const k of INTERRUPTEURS) assert.equal(W.localStorage.getItem(k), 'off', k); assert.equal(W.document.querySelectorAll('style[data-px-coquille]').length, 1);
  const c = W.document.createElement('div'); c.id = 'cshell'; W.document.body.append(c); assert.equal(W.getComputedStyle(c).display, 'none');
});

test('▤ une grille qui défile n\'écrase plus ses rangées ; une grille avec ses propres rangées, une grille fixe ou en colonnes ne bouge pas', async () => {
  const oui = { display: 'grid', overflowY: 'auto' }; assert.equal(regleEcrasante(oui), true);
  assert.equal(colonneCentree({ display: 'flex', flexDirection: 'column', justifyContent: 'center' }), true); assert.equal(colonneCentree({ display: 'flex', flexDirection: 'row', justifyContent: 'center' }), false);
  for (const non of [{ ...oui, gridTemplateRows: 'auto 1fr' }, { ...oui, gridAutoRows: '80px' }, { ...oui, gridTemplateAreas: '"a b"' }, { ...oui, gridAutoFlow: 'column' }, { ...oui, overflowY: 'hidden' }, { ...oui, display: 'flex' }, null]) assert.equal(regleEcrasante(non), false, JSON.stringify(non));
});

test('◧ un ploxion servi dans sa page garde son style, même rangé plus haut ou dans la feuille commune du site', () => {
  const page = (styles, id, code) => `<html><head>${styles}</head><body><script>var x=1;</script><script>window.jOSApps=window.jOSApps||{};window.jOSApps['${id}']={mount(c){${code}}};</script><div id="pxhost"></div>`;
  const cv = "c.innerHTML='<div class=\"cv\"><b class=\"cv__hd\"></b><i class=\"cv__btn\"></i><u class=\"cv__bd\"></u></div>'";
  const site = '<style>:root{--a:1}.nav__x{color:red}.cv{padding:12px}/* .cv__faux{} */.cv__btn,.bouton{border:0;animation:cvb 1s}@media (max-width:600px){.nav{x:y}.cv__hd{gap:4px}}.cvt{no:1}@keyframes cvb{0%{opacity:0}to{opacity:1}}</style>';
  const js = bundleDeLaPage(page(site + site, 'stock', cv), 'stock'), css = JSON.parse(/s\.textContent=("(?:[^"\\]|\\.)*")/.exec(js)[1]);
  assert.match(css, /\.cv\{padding:12px\}/); assert.match(css, /\.cv__btn,\.bouton\{/); assert.match(css, /@media \(max-width:600px\)\{\.cv__hd\{gap:4px\}\}/); assert.match(css, /@keyframes cvb\{0%\{opacity:0\}to\{opacity:1\}\}/);
  for (const non of ['nav', 'cvt', ':root', 'faux']) assert.ok(!css.includes(non), 'pas ' + non); assert.equal(css.split('.cv{').length, 2, 'une fois, même écrit deux fois');
  const colle = bundleDeLaPage('<style>.cv{a:b}</style>' + '<style>.cv{c:d}.cv__hd{e:f}</style><script>window.jOSApps.civ={mount(c){' + cv + '}};</script><div id="pxhost"></div>', 'civ'); assert.ok(!colle.includes('a:b'), 'le style collé au code reste le seul');
});

test('⬡ un bion qui casse n\'emporte pas les autres ; un bion dont un ploxion a pris le nom se charge quand même', async () => {
  const w = new JSDOM('<!doctype html><div id="ploxi0n"></div>', { url: 'http://localhost/', runScripts: 'dangerously', virtualConsole: new VirtualConsole() }).window;
  const s = labo({ jOSCasse: 'window.jOSCasse=1;throw new Error("cassé");', jOSBon: 'window.jOSBon=2;', jOSCine: 'if(!window.jOSCine)window.jOSCine={catalog(){return 7}};' }, { stremio: PLOXION('stremio', 'if(!window.jOSCine)window.jOSCine = {journal(){return 1}}'), films: PLOXION('films', 'window.jOSCasse;window.jOSBon;var C=window.jOSCine') });
  const b = creerMemoire(), d = creerDepot({ boxion: b, http: s.http }), deja = new Set(); for (const id of ['stremio', 'films']) await d.installer(id);
  await b.put('ploxions', 'stremio', { ...(await b.get('ploxions', 'stremio')), bions: [] });
  const R = creerRouteur({ fenetre: w, racine: w.document.getElementById('ploxi0n'), catalogue: [], bundleLocal: (id) => d.bundle(id, { deja, present: (n) => w[n] != null }) });
  await R.charger('stremio'); assert.equal(w.jOSCine.catalog, undefined); await R.charger('films'); assert.equal(w.jOSBon, 2, 'celui d\'après le cassé'); assert.ok(w.jOSApps.films);
  assert.equal(w.jOSCine.catalog(), 7, 'le vrai bion'); assert.equal(w.jOSCine.journal(), 1, 'et ce que le ploxion y avait mis'); w.close();
});

test('▢ la feuille de l\'app ne pose aucun nom de classe tout nu : un ploxion du labo a le droit d\'appeler « tx » le texte d\'une ligne', () => {
  const css = readFileSync(path.join(RACINE, 'src/app/app.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), nus = new Set();
  for (const m of css.matchAll(/([^{}]+)\{/g)) for (const s of m[1].split(',')) { const k = /^\s*\.([a-zA-Z][\w-]*)/.exec(s); if (k && !k[1].includes('-')) nus.add(k[1]); }
  assert.deepEqual([...nus].filter((x) => !['jkn', 'xki', 'rg'].includes(x)), [], 'un préfixe (px-, tx-, xb-, ci-) devant chaque nom');
});

test('⧉ un passe-plat dit quel ploxion il monte, de toutes les façons vues au labo', () => {
  assert.deepEqual(ploxionsDelegues("var A = function () { return window.jOSApps.lsdion; }; window.jOSApps['machine-a-souvenirs'] = { mount: function (h, c) { return A().mount(h, c); } };", 'machine-a-souvenirs'), ['lsdion']);
  assert.deepEqual(ploxionsDelegues("var m = app('dl'); if (m) return m.mount(c, x);", 'download'), ['dl']); assert.deepEqual(ploxionsDelegues('window.jOSApps.rs.mount(c)', 'chill'), ['rs']);
});

test('⟷ un toucher court au bord de l\'écran va au bouton du ploxion ; un glissé reste un geste, un long appui aussi', async () => {
  const w = fenetre(), R = creerRouteur({ fenetre: w, racine: w.document.getElementById('ploxi0n'), catalogue: [{ id: 'x', nom: 'x' }], bundleLocal: async () => "window.jOSApps=window.jOSApps||{};window.jOSApps.x={manifest:{id:'x'},mount(h){h.innerHTML='<button>portail</button>';h.firstChild.onclick=()=>{window.touches=(window.touches||0)+1};return{unmount(){}}}};" });
  await R.ouvrir('x'); const bt = w.document.querySelector('.px-hote button'), b = w.document.querySelector('.px-bord-g'); assert.ok(bt && b); w.document.elementFromPoint = () => (b.style.pointerEvents === 'none' ? bt : b);
  const doigt = (type, x, y, t) => { const e = new w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }); Object.defineProperty(e, 'pointerId', { value: 1 }); Object.defineProperty(e, 'timeStamp', { value: t }); b.dispatchEvent(e); };
  doigt('pointerdown', 6, 300, 1000); doigt('pointerup', 7, 301, 1090); assert.equal(w.touches, 1, 'le portail'); assert.equal(b.style.pointerEvents, '', 'le bord est revenu');
  doigt('pointerdown', 6, 300, 2000); doigt('pointermove', 40, 300, 2060); doigt('pointerup', 40, 300, 2090); assert.equal(w.touches, 1, 'un glissé, même petit, ne touche rien');
  doigt('pointerdown', 6, 300, 3000); doigt('pointerup', 6, 300, 3600); assert.equal(w.touches, 1, 'un appui long non plus'); w.close();
});

test('⇤ un champ qui prend le focus ne laisse pas la page décalée ; un vrai tableau large garde sa place', async () => {
  const w = fenetre(), R = creerRouteur({ fenetre: w, racine: w.document.getElementById('ploxi0n'), catalogue: [{ id: 'x', nom: 'x' }], bundleLocal: async () => "window.jOSApps=window.jOSApps||{};window.jOSApps.x={manifest:{id:'x'},mount(h){h.innerHTML='<input>';return{unmount(){}}}};" });
  await R.ouvrir('x'); const h = w.document.querySelector('.px-hote'), champ = h.querySelector('input'); let large = 353; Object.defineProperty(h, 'scrollWidth', { get: () => large }); Object.defineProperty(h, 'clientWidth', { get: () => 339 });
  h.scrollLeft = 14; champ.dispatchEvent(new w.FocusEvent('focusin', { bubbles: true })); await attendre(40); assert.equal(h.scrollLeft, 0);
  large = 900; h.scrollLeft = 120; champ.dispatchEvent(new w.FocusEvent('focusin', { bubbles: true })); await attendre(40); assert.equal(h.scrollLeft, 120); w.close();
});
