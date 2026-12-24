// ⬡ (0.99.106) le build de l'App Store (src/app/magasin.js) : ce qui ne part pas, et seulement quand le build est « magasin »
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filtrerPack, nouveautesDuBuild, ANNEAUX, DANS_MAGASIN, HORS_CODE, duBuild, MAGASIN, CSP_MAGASIN, balisesMagasin, sujetsDuBuild, CONFIDENTIALITE } from '../src/app/magasin.js';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { creerDepot } from '../src/marketplace/depot.js';
import { creerCadresLabo } from '../src/natif/cadres-labo.js';
import { JSDOM } from 'jsdom';

const index = { v: 1, base: ['bother', 'xp', 'clickion', 'coord'], ploxions: [{ id: 'bother' }, { id: 'piano' }, { id: 'coord' }, 'xp'] };

test('les builds de tous les jours ne changent pas', () => {
  assert.equal(MAGASIN, false, 'sans [magasin], rien ne change');
  assert.deepEqual(filtrerPack(index), index);
  assert.deepEqual(nouveautesDuBuild([{ v: '0.99.105' }]), [{ v: '0.99.105' }]);
});

test('le build magasin : ni coord ni bother, une seule note', () => {
  const p = filtrerPack(index, true);
  assert.deepEqual(p.base, ['xp', 'clickion', 'piano'], 'tout le pack est posé d\'office : l\'accueil n\'est pas vide');
  assert.deepEqual(sujetsDuBuild([['build', 'a'], ['coord', 'b'], ['bother', 'c'], ['messages', 'd']], true), [['messages', 'd']]);
  assert.equal(sujetsDuBuild([['build', 'a']]).length, 1);
  assert.deepEqual(p.ploxions.map(x => typeof x === 'string' ? x : x.id), ['piano', 'xp']);
  // la liste blanche (2.0.9) : rien du labo, du PC, des machines de RS-7 ; et rien qui ferait changer l'âge ou les droits
  for (const id of ['coord', 'bother', 'marketplace', 'compte', 'rosa', 'xerxion-1', 'xerbots', 'xion', 'appareil-xb', 'navigateur', 'hors-ligne', 'terrax', 'map']) assert.ok(!DANS_MAGASIN.has(id), id);
  assert.deepEqual(duBuild([{ id: 'scanner' }, { id: 'rosa' }, 'piano', 'coord'], true), [{ id: 'scanner' }, 'piano']); assert.equal(duBuild([{ id: 'rosa' }]).length, 1);
  assert.deepEqual([...new Set(ANNEAUX.flatMap((a) => a[3]))].sort(), [...DANS_MAGASIN].sort(), 'chaque ploxion de la 1.0 est sur un anneau, une fois'); assert.equal(ANNEAUX.flatMap((a) => a[3]).length, DANS_MAGASIN.size); assert.equal(ANNEAUX[0][3][0], 'scanner');
  const nv = readFileSync(new URL('../src/app/nouveautes.js', import.meta.url), 'utf8'), vide = HORS_CODE['src/app/nouveautes.js'](nv); assert.match(vide, /export const NOUVEAUTES = \[\];/); assert.ok(vide.length < nv.length / 5 && /export function creerNouveautes/.test(vide), 'le journal de fabrication est vidé, le code reste');
  const n = nouveautesDuBuild([{ v: '0.99.105', points: ['TestFlight', 'Android'] }], true);
  assert.equal(n.length, 1);
  assert.ok(!JSON.stringify(n).match(/TestFlight|Android|Spotify|YouTube/), 'la note de la 1.0 ne parle ni de TestFlight, ni d\'Android');
});

// ---- (2.0.1) LE CODE TÉLÉCHARGÉ : rien qui vient du réseau ne s'exécute dans le build de l'App Store ----
const CODE = (id, txt) => `window.jOSApps=window.jOSApps||{};window.jOSApps['${id}']={manifest:{id:'${id}'},mount(h){h.innerHTML='${txt}'}};`;
function appli({ magasin = true, boxion = creerMemoire(), pack = { piano: CODE('piano', 'pack v1') } } = {}) {
  const appels = [], maj = [];
  const http = { get: async (url) => { appels.push(url); const m = /\/px\/([a-z-]+)\/app\.js/.exec(url); return m ? { status: 200, texte: CODE(m[1], 'du labo'), entetes: {} } : /bion-app/.test(url) ? { status: 200, texte: 'window.jOSGlyphe={labo:1}', entetes: {} } : { status: 404, texte: '', entetes: {} }; } };
  const depot = creerDepot({ boxion, http, magasin, packLocal: Object.keys(pack).map(id => ({ id, nom: id, icone: '▣', labo: true, bions: ['jOSGlyphe'] })),
    lireLocal: async (id) => pack[id], lireBionLocal: async () => 'window.jOSGlyphe={pack:1}', surMisAJour: (id) => maj.push(id) });
  return { depot, appels, maj, boxion, pack };
}

test('magasin : le dépôt n\'installe que le pack, sans une seule requête', async () => {
  const { depot, appels } = appli();
  await depot.installer('piano', { nom: 'Piano' });
  assert.match(await depot.bundle('piano'), /pack v1/);
  await assert.rejects(depot.installer('spotify', { nom: 'Spotify' }), /pas dans cette version/);
  assert.equal(await depot.bundle('spotify'), null);
  const c = await depot.catalogue(); assert.deepEqual([c.items, c.horsLigne], [[], false]);
  assert.deepEqual((await depot.populaires()).ploxions, []);
  assert.equal(await depot.majBion('jOSGlyphe'), 'a-jour');
  assert.equal((await depot.completerBions()).reste, 0);
  await depot.aJour({ forcer: true }); await depot.dependances();
  assert.deepEqual(appels, [], 'aucune requête, pour aucune de ces actions');
});

test('magasin : ce qu\'un build TestFlight avait téléchargé reste rangé, mais ne se voit plus et ne se lance plus', async () => {
  const boxion = creerMemoire(), dev = appli({ magasin: false, boxion });
  await dev.depot.installer('spotify', { nom: 'Spotify' }); await dev.depot.installer('piano', { nom: 'Piano' });
  assert.match(await dev.depot.bundle('piano'), /du labo/);
  const st = appli({ boxion });
  assert.deepEqual((await st.depot.installes()).map(x => x.id), ['piano']);
  assert.equal(await st.depot.bundle('spotify'), null, 'le code téléchargé ne se lance pas');
  await st.depot.aJour();
  const b = await st.depot.bundle('piano');
  assert.match(b, /pack v1/, 'le ploxion du pack est reposé depuis l\'app'); assert.doesNotMatch(b, /du labo|labo:1/); assert.match(b, /pack:1/, 'et son bion aussi');
  assert.deepEqual(st.maj, ['piano']); assert.deepEqual(st.appels, []);
  await st.depot.retirer('piano'); await st.depot.installer('piano');
  const retour = appli({ magasin: false, boxion });
  assert.deepEqual((await retour.depot.installes()).map(x => x.id).sort(), ['piano', 'spotify'], 'de retour sur TestFlight, tout est là');
});

test('magasin : une nouvelle version de l\'app met ses ploxions à jour', async () => {
  const a = appli(); await a.depot.installer('piano');
  assert.deepEqual(await a.depot.aJour(), [{ id: 'piano', etat: 'a-jour', detail: 'pack' }]);
  a.pack.piano = CODE('piano', 'pack v2');
  assert.equal((await a.depot.aJour())[0].etat, 'mis-a-jour'); assert.match(await a.depot.bundle('piano'), /pack v2/);
});

test('magasin : la page refuse tout script d\'ailleurs, et seulement dans ce build', () => {
  const regle = (n) => CSP_MAGASIN.split('; ').find(r => r.startsWith(n + ' '));
  assert.doesNotMatch(regle('script-src'), /https?:|\*|data:|blob:/, 'aucune adresse distante n\'est une source de script');
  assert.doesNotMatch(regle('frame-src'), /\*|j0bot\.ch(?!\/app\/yt\/)|xerboxion/, 'du labo, seulement le lecteur YouTube');
  const [balise] = balisesMagasin(true);
  assert.equal(balise.attrs.content, CSP_MAGASIN); assert.equal(balise.injectTo, 'head-prepend', 'avant le premier script');
  assert.deepEqual(balisesMagasin(false), [], 'TestFlight : aucune politique');
  assert.match(readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8'), /transformIndexHtml: \(\) => balisesMagasin\(magasin\)/);
});

test('magasin : une page du labo s\'ouvre dans le navigateur d\'iOS, jamais dans un cadre', async () => {
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' }); const D = W.document, ouverts = [], passes = [];
  creerCadresLabo({ W, interdit: true, navigateur: (u) => ouverts.push(u), connecter: async (c) => { passes.push(c); return 'https://labo.j0bot.ch' + c; } });
  const h = D.createElement('div'); h.className = 'px-hote'; h.innerHTML = '<iframe src="/notes"></iframe>'; D.body.appendChild(h);
  await new Promise(r => setTimeout(r, 20));
  assert.equal(h.querySelector('iframe').getAttribute('src'), 'about:blank');
  h.querySelector('.px-cadre-labo button').click();
  assert.deepEqual(ouverts, ['https://labo.j0bot.ch/notes']); assert.deepEqual(passes, [], 'aucun passe de connexion demandé pour rien');
  W.close();
});

test('magasin : les scripts du labo chargés par l\'app ont tous leur garde, et le clavier n\'a plus sa méthode privée', () => {
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const l of m.split('\n').filter(x => /\.src = (SOURCE|'https:)/.test(x))) assert.match(l, /MAGASIN/, l.slice(0, 120)); assert.match(m, /const sansLabo = MAGASIN \|\| /, 'l\'App Store est sans labo, toujours');
  assert.match(m, /creerDepot\(\{ magasin: MAGASIN,/); assert.match(m, /charger: !MAGASIN/); assert.match(m, /if \(!MAGASIN\) \{ maj\.demarrer\(\); majDirecte\.demarrer\(\); \}/);
  assert.doesNotMatch(readFileSync(new URL('../ios/App/App/AppDelegate.swift', import.meta.url), 'utf8'), /_elementDidFocus|WKContentView|method_setImplementation/);
});

test('la confidentialité : la même adresse dans l\'app et sur la fiche de l\'App Store', () => {
  assert.equal(CONFIDENTIALITE, readFileSync(new URL('../fastlane/metadata/fr-FR/privacy_url.txt', import.meta.url), 'utf8').trim());
});

test('magasin : la CI passe l\'option à fastlane, qui retire le Bluetooth d\'arrière-plan sans code', () => {
  const y = readFileSync(new URL('../.github/workflows/ios.yml', import.meta.url), 'utf8'), f = readFileSync(new URL('../fastlane/Fastfile', import.meta.url), 'utf8');
  assert.equal(y.match(/PLOXI0N_MAGASIN: \$\{\{ contains\(github\.event\.head_commit\.message, '\[magasin\]'\)/g).length, 2, 'au build web et à fastlane');
  assert.match(f, /modes_magasin if MAGASIN && !BLE\n {4}autorisations_magasin if MAGASIN\n {4}ajouter_ble if BLE/); for (const k of ['NOTIFS', 'COFFRE', 'TUNNEL']) assert.match(f, new RegExp('^' + k + ' = .*&& !HORS_1_0', 'm')); for (const k of ['applesignin', 'associated-domains', 'aps-environment']) assert.match(f, new RegExp('HORS_MAGASIN = .*' + k)); assert.match(f, /- \["bluetooth-central", "bluetooth-peripheral"\]/);
});
