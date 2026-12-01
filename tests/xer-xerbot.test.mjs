// ◈ (0.99.98) le xer de xerbot (src/lot/xer-xerbot.js) : les xerbots du labo (les appareils xb), les appareils du contrôleur, les cubions ; l'onglet Xerbots du xeroction
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerXerXerbot, estXerbot, melange, listeCmds, lignesCapteurs } from '../src/lot/xer-xerbot.js';
import { creerXerXerboxion, ONGLETS } from '../src/app/xer-xerboxion.js';

const attendre = (ms = 20) => new Promise(r => setTimeout(r, ms));
const APPS = [{ id: 'a1', nom: 'xerbot-1', alias: 'xerbot-1', os: 'linux', version: '0.9', vivant: true, cmds: ['base-pilote', 'base-test', 'scanner', 'i2c-lire'], infos: { carte: 'Pi Zero 2 W' } },
  { id: 'a2', nom: 'pc-labo', os: 'linux', vivant: false, cmds: ['scanner'] }];
function fauxLabo() {
  const appels = [];
  const requete = async (methode, chemin, corps) => {
    appels.push([methode, chemin, corps]);
    if (chemin === '/mes-appareils') return { status: 200, data: { appareils: APPS } };
    if (/\/capteurs$/.test(chemin)) return { status: 200, data: { capteurs: { gy521: { ax: 0.0123, temp: 24.531 }, tof: 120 }, age: 300 } };
    if (/\/lancer$/.test(chemin)) return { status: 200, data: { uid: 'u' + appels.length } };
    if (/^\/mes-appareils\/sortie\//.test(chemin)) return { status: 200, data: { texte: 'i2c 0x68 : GY-521\n', taille: 18, etat: { etat: 'ok' } } };
    if (/\/pilote$/.test(chemin)) return { status: 200, data: { ok: true } };
    return { status: 404, data: null };
  };
  return { appels, requete };
}
function page() {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>', { pretendToBeVisual: true }).window;
  W.HTMLElement.prototype.getClientRects = function () { return [1]; };   // « à l'écran »
  return W;
}

test('◈ les règles : un xerbot (Arduino, ou un nom en xerbot / base / mkr), le pavé vers les deux moteurs (la règle du labo), les commandes, les capteurs', () => {
  assert.ok(estXerbot({ nom: 'xerbot-1' })); assert.ok(estXerbot({ alias: 'la base' })); assert.ok(estXerbot({ os: 'arduino', nom: 'carte' })); assert.ok(!estXerbot({ nom: 'pc-labo' }));
  assert.deepEqual(melange(1, 0, 0.6), [0.6, 0.6], 'tout droit'); assert.deepEqual(melange(0, 1, 0.6), [0.6, -0.6], 'sur place, à droite');
  assert.deepEqual(melange(1, 1, 1), [1, 0], 'normalisé : jamais au-delà de 1'); assert.deepEqual(melange(0, 0), [0, 0]);
  assert.deepEqual(listeCmds({ cmds: ['scanner', 'base-test', 'mauvais nom!'] }), ['scanner', 'base-test']); assert.deepEqual(listeCmds({ cmds: { sante: {}, infos: {} } }), ['sante', 'infos']);
  assert.deepEqual(lignesCapteurs({ gy521: { ax: 0.0123, temp: 24.531 }, tof: 120, liste: [1, 2] }), [['gy521.ax', '0.01'], ['gy521.temp', '24.53'], ['tof', '120']]);
});

test('◎ les xerbots du labo : la liste, les capteurs en direct, une commande et sa sortie, la ligne de commande avec ses arguments', async () => {
  const W = page(), L = fauxLabo();
  const X = creerXerXerbot({ W, requete: L.requete, cubions: async () => [] });
  const inst = X.monter(W.document.getElementById('h')); await attendre(30);
  const $ = (s) => W.document.querySelector(s);
  assert.match($('[data-xxb-resume]').textContent, /1 xerbot \(1 en ligne\)/);
  assert.ok($('[data-bot="a1"].on'), 'xerbot-1, en ligne'); assert.ok($('[data-bot="a2"].px-xxb-pi'), 'un autre Pi, après les xerbots');
  await attendre(1600); assert.match($('[data-bot="a1"] .px-xxb-caps').textContent, /gy521\.temp\s*24\.53/, 'ses capteurs, en direct');
  $('[data-xxb-ouvrir="a1"]').click();
  assert.ok($('[data-xxb="prendre"]'), 'il a une base : piloter'); assert.equal($('[data-xxb-cmd="base-pilote"]'), null);
  $('[data-xxb-cmd="scanner"]').click(); await attendre(30);
  assert.deepEqual(L.appels.find(a => /\/lancer$/.test(a[1])), ['POST', '/mes-appareils/a1/lancer', { cmd: 'scanner', args: [] }]);
  assert.match($('[data-xxb-sortie]').textContent, /i2c 0x68 : GY-521/); assert.ok($('[data-xxb-sortie]').classList.contains('px-xxb-ok'));
  const f = $('[data-xxb-ligne="a1"]'); f.querySelector('[data-xxb-sel]').value = 'i2c-lire'; f.querySelector('[data-xxb-args]').value = '0x68  1 ';
  f.dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await attendre(30);
  assert.deepEqual(L.appels.filter(a => /\/lancer$/.test(a[1])).pop()[2], { cmd: 'i2c-lire', args: ['0x68', '1'] });
  inst.unmount(); W.close();
});

test('◎ piloter la base : « base-pilote 120 », un ordre { g, d } toutes les 150 ms, le pavé, et la main rendue (■, ou l\'app qui passe derrière)', async () => {
  const W = page(), L = fauxLabo();
  W.HTMLElement.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200 }; };
  const X = creerXerXerbot({ W, requete: L.requete, cubions: async () => [] });
  const inst = X.monter(W.document.getElementById('h')); await attendre(30);
  const $ = (s) => W.document.querySelector(s);
  $('[data-xxb-ouvrir="a1"]').click(); $('[data-xxb="prendre"]').click(); await attendre(60);
  assert.deepEqual(L.appels.find(a => /\/lancer$/.test(a[1]))[2], { cmd: 'base-pilote', args: ['120'] });
  await attendre(400);
  const ordres = L.appels.filter(a => /\/pilote$/.test(a[1])); assert.ok(ordres.length >= 2, 'des ordres, régulièrement'); assert.deepEqual(ordres[0][2], { g: 0, d: 0 });
  const pad = $('[data-xxb-pad]'); pad.dispatchEvent(new W.MouseEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 20 }));
  assert.deepEqual(inst.etat().pilote.ordre, [0.48, 0.48], 'le doigt en haut : en avant, les deux roues');
  pad.dispatchEvent(new W.MouseEvent('pointerup', { bubbles: true })); assert.deepEqual(inst.etat().pilote.ordre, [0, 0], 'lâché : on s\'arrête');
  $('[data-xxb="rendre"]').click();
  assert.deepEqual(L.appels.filter(a => /\/pilote$/.test(a[1])).pop()[2], { g: 0, d: 0, fin: true }); assert.equal(inst.etat().pilote, null);
  // reprendre, puis l'app passe derrière : la main est rendue d'elle-même
  $('[data-xxb="prendre"]').click(); await attendre(60); assert.ok(inst.etat().pilote);
  Object.defineProperty(W.document, 'hidden', { configurable: true, get: () => true }); W.document.dispatchEvent(new W.Event('visibilitychange'));
  assert.equal(inst.etat().pilote, null); assert.deepEqual(L.appels.filter(a => /\/pilote$/.test(a[1])).pop()[2], { g: 0, d: 0, fin: true });
  inst.unmount(); W.close();
});

test('⌂ les appareils du contrôleur : basculer, la luminosité, tout éteindre (sûr ?), jamais une serrure ; ⬡ les cubions : un membre, toute la console', async () => {
  const W = page(), L = fauxLabo(), agis = [], ouverts = [], consoles = [];
  const entites = [{ id: 'wled', nom: 'ruban', actions: ['basculer', 'luminosite'], on: true, bri: 50 }, { id: 'lock.porte', nom: 'porte', sensible: true, actions: ['basculer'], on: true }, { id: 's:soir', nom: 'le soir', actions: ['lancer'] }];
  const controleur = { liste: async () => [{ id: 'w1', type: 'wled', nom: 'WLED de l\'établi' }], toutLire: async () => {}, etat: (id) => (id === 'w1' ? { en_ligne: true, resume: '60 LED', entites } : null),
    agir: async (...a) => { agis.push(a); }, journal: () => [{ le: 0, topic: 'xerbot.wled-w1.state', p: { on: true } }], surChangement: () => () => {} };
  const cubs = [{ id: 'cubion-son', name: 'CUBION SON', members: ['mixer', 'spotify'], description: 'l\'arbre à son' }, { id: 'cubion-son', name: 'doublon', members: [] }];
  W.confirm = () => true;
  const X = creerXerXerbot({ W, requete: L.requete, controleur, cubions: async () => cubs, ouvrir: (id) => ouverts.push(id), ouvrirCubion: (c) => consoles.push(c.id) });
  const inst = X.monter(W.document.getElementById('h')); await attendre(40);
  const $ = (s) => W.document.querySelector(s);
  assert.equal($('[data-xxb-agir][data-ent="lock.porte"]'), null, 'une serrure reste au contrôleur (« sûr ? »)');
  $('[data-xxb-agir="basculer"][data-ent="wled"]').click(); await attendre(10); assert.deepEqual(agis[0], ['w1', 'wled', 'basculer']);
  $('[data-xxb-agir="lancer"]').click(); await attendre(10); assert.deepEqual(agis[1], ['w1', 's:soir', 'lancer'], 'une scène');
  const r = $('[data-xxb-bri]'); r.value = '80'; r.dispatchEvent(new W.Event('input', { bubbles: true })); await attendre(300); assert.deepEqual(agis[2], ['w1', 'wled', 'luminosite', 80]);
  $('[data-xxb="eteindre"]').click(); await attendre(20); assert.deepEqual(agis.slice(3), [['w1', 'wled', 'basculer']], 'tout éteindre : les lumières allumées, pas la porte');
  assert.match($('[data-xxb-resume]').textContent, /1 cubions/, 'chaque cubion une fois');
  $('[data-xxb-cub="cubion-son"]').click(); $('[data-xxb-va="spotify"]').click(); assert.deepEqual(ouverts, ['spotify']);
  $('[data-xxb-console="cubion-son"]').click(); assert.deepEqual(consoles, ['cubion-son']);
  $('[data-xxb-f="bus"]').click(); assert.match($('[data-xxb-bus]').textContent, /xerbot\.wled-w1\.state/); assert.equal($('[data-xxb-bots]'), null, 'le filtre : le bus seul');
  inst.unmount(); W.close();
});

test('◈ l\'onglet Xerbots de l\'accueil du xeroction : seulement si l\'app le monte, monté une fois, démonté quand on change d\'onglet', async () => {
  assert.ok(ONGLETS.some(o => o[0] === 'xerbots'));
  const W = page(), D = W.document;
  let montes = 0, demontes = 0;
  const sans = creerXerXerboxion({ W, installes: () => [] }); const p0 = D.createElement('div'); D.body.appendChild(p0); sans.monter(p0);
  assert.equal(p0.querySelector('[data-xbx-onglet="xerbots"]'), null);
  const x = creerXerXerboxion({ W, installes: () => [], xerbots: (el) => { montes++; el.innerHTML = '<p data-faux-xxb>xer de xerbot</p>'; return { unmount() { demontes++; } }; } });
  const p = D.createElement('div'); D.body.appendChild(p); x.monter(p);
  p.querySelector('[data-xbx-onglet="xerbots"]').click(); assert.ok(p.querySelector('[data-faux-xxb]')); x.peindre(); x.peindre();
  assert.equal(montes, 1, 'l\'accueil se redessine : le xer reste monté');
  p.querySelector('[data-xbx-onglet="bureau"]').click(); assert.equal(demontes, 1, 'un autre onglet : démonté (le pilotage s\'arrête)');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /xerbots: \(el\) => xerXerbot\.monter\(el, \{ compact: true \}\)/); assert.match(main, /window\.jOSCubion = \{ id: c\.id/);
  W.close();
});
