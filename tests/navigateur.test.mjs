// ◎ (0.99.93) le navigateur intégré : src/lot/navigateur.js, PloxiNavigateur (Swift) et les boucliers de Brave iOS (public/navigateur)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { versAdresse, siteDe, noterVisite, creerNavigateur, RECHERCHE } from '../src/lot/navigateur.js';

const memoire = () => { const m = new Map(); return { m, get: async (s, k) => m.get(s + '/' + k), put: async (s, k, v) => { m.set(s + '/' + k, v); } }; };
const fauxPlugin = () => { const appels = [], ecoutes = {}; return { appels, ecoutes, emettre: (ev, d) => (ecoutes[ev] || []).forEach(f => f(d)),
  addListener: (ev, f) => { (ecoutes[ev] = ecoutes[ev] || []).push(f); return Promise.resolve({ remove() {} }); },
  ...Object.fromEntries(['ouvrir', 'poser', 'aller', 'geste', 'boucliers', 'fermer'].map(k => [k, (o) => { appels.push([k, o]); return Promise.resolve({}); }])) }; };

test('◎ ce qu\'on tape : une URL telle quelle, un domaine en https, sinon Brave Search', () => {
  assert.equal(versAdresse('https://exemple.ch/a?b'), 'https://exemple.ch/a?b');
  assert.equal(versAdresse('brave.com'), 'https://brave.com');
  assert.equal(versAdresse('labo.j0bot.ch/px/musique'), 'https://labo.j0bot.ch/px/musique');
  assert.equal(versAdresse('le xerboxion'), RECHERCHE + 'le%20xerboxion');
  assert.equal(versAdresse('café'), RECHERCHE + 'caf%C3%A9', 'un mot seul : une recherche');
  assert.equal(versAdresse('  '), '');
  assert.equal(siteDe('https://www.brave.com/x'), 'brave.com');
  const h = noterVisite(noterVisite([], { url: 'https://a.ch' }), { url: 'https://b.ch' });
  assert.deepEqual(noterVisite(h, { url: 'https://a.ch' }).map(x => x.url), ['https://a.ch', 'https://b.ch'], 'sans doublon, la dernière en tête');
  assert.equal(noterVisite([], { url: 'about:blank' }).length, 0);
  assert.equal(noterVisite(Array.from({ length: 5 }, (_, i) => ({ url: 'https://' + i + '.ch' })), { url: 'https://n.ch' }, 3).length, 3);
});

test('◎ la vue native : posée sur la place de la page, boucliers par site, cachée quand le ploxion part ; l\'historique ne garde jamais un onglet privé', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>', { pretendToBeVisual: true }).window;
  W.HTMLElement.prototype.getBoundingClientRect = function () { return { left: 0, top: 100, width: 390, height: 600, right: 390, bottom: 700 }; };
  W.HTMLElement.prototype.getClientRects = function () { return [1]; };
  const P = fauxPlugin(), b = memoire();
  const nv = creerNavigateur({ W, plugin: P, boxion: b });
  const inst = nv.mount(W.document.getElementById('h')); await nv.charge;
  await nv.aller('brave.com');
  const o = P.appels.find(a => a[0] === 'ouvrir')[1];
  assert.equal(o.url, 'https://brave.com'); assert.equal(o.boucliers, true); assert.deepEqual([o.x, o.y, o.l, o.h], [0, 100, 390, 600], 'la place de la page, en points');
  P.emettre('etat', { id: o.id, url: 'https://brave.com/', titre: 'Brave', charge: false, retour: true });
  assert.equal((await b.get('navigateur', 'historique'))[0].url, 'https://brave.com/');
  assert.equal(W.document.querySelector('[data-nv-adresse]').value, 'brave.com', 'le site seul dans la barre');
  // les boucliers éteints pour ce site : retenu, et la vue rechargée sans eux
  W.document.querySelector('[data-nv="bouclier"]').click(); await new Promise(r => setTimeout(r, 10));
  assert.deepEqual(P.appels.filter(a => a[0] === 'boucliers').pop()[1], { id: o.id, on: false, recharger: true });
  assert.deepEqual(await b.get('navigateur', 'sans-boucliers'), ['brave.com']);
  // un deuxième lieu dans le même onglet : aller (pas une deuxième vue)
  await nv.aller('exemple.ch'); assert.equal(P.appels.filter(a => a[0] === 'ouvrir').length, 1); assert.equal(P.appels.filter(a => a[0] === 'aller').pop()[1].url, 'https://exemple.ch');
  // un onglet privé : jamais dans l'historique, jamais gardé
  nv.nouvelOnglet(true); await nv.aller('secret.ch');
  const op = P.appels.filter(a => a[0] === 'ouvrir').pop()[1]; assert.equal(op.prive, true);
  P.emettre('etat', { id: op.id, url: 'https://secret.ch/', titre: 'S', charge: false });
  assert.ok(!(await b.get('navigateur', 'historique')).some(h => /secret/.test(h.url)));
  assert.ok(!(await b.get('navigateur', 'onglets')).some(x => x.id === op.id));
  // quitter le ploxion : les vues se cachent, sans se fermer (les onglets restent)
  inst.unmount();
  assert.ok(P.appels.filter(a => a[0] === 'poser').slice(-2).every(a => a[1].visible === false));
  assert.equal(P.appels.filter(a => a[0] === 'fermer').length, 0);
  W.close();
});

test('◎ sans vue native (le web, Android) : la page part dans le navigateur du système ; les onglets reviennent du boxion', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>').window;
  const ext = [], b = memoire(); await b.put('navigateur', 'onglets', [{ id: 'o7', url: 'https://a.ch', titre: 'A' }]);
  const nv = creerNavigateur({ W, plugin: null, externe: (u) => ext.push(u), boxion: b });
  nv.mount(W.document.getElementById('h')); await nv.charge;
  assert.equal(nv.courant(), 'o7'); assert.equal(nv.onglets().length, 1);
  await nv.aller('xerboxion.org', { nouveau: true });
  assert.deepEqual(ext, ['https://xerboxion.org']);
  assert.equal(nv.onglets()[0].id, 'o8', 'un nouvel identifiant après ceux d\'avant');
  W.close();
});

test('◎ les boucliers de Brave iOS dans le bundle (MPL-2.0, tels quels) et le Swift qui les charge déclare ce que la page appelle', () => {
  const ici = (f) => new URL('../' + f, import.meta.url);
  for (const f of ['block-ads.json', 'mixed-content-upgrade.json', 'gpc.js', 'BRAVE-NOTICE.txt']) assert.ok(existsSync(ici('public/navigateur/' + f)), f);
  const regles = JSON.parse(readFileSync(ici('public/navigateur/block-ads.json'), 'utf8'));
  assert.ok(regles.length > 1000 && regles.every(r => r.trigger && r.action), 'une liste WKContentRuleList');
  assert.match(readFileSync(ici('public/navigateur/gpc.js'), 'utf8'), /Mozilla Public[\s\S]*globalPrivacyControl[\s\S]*\$<is_enabled>/);
  const swift = readFileSync(ici('ios/App/App/AppDelegate.swift'), 'utf8');
  const bloc = swift.slice(swift.indexOf('@objc(PloxiNavigateur)'), swift.indexOf('class PloxionVC'));
  for (const m of ['ouvrir', 'poser', 'aller', 'geste', 'boucliers', 'fermer']) assert.match(bloc, new RegExp('CAPPluginMethod\\(name: "' + m + '"[\\s\\S]*@objc func ' + m + '\\('), m);
  assert.match(bloc, /inDirectory: "public\/navigateur"/); assert.match(bloc, /"block-ads"/); assert.match(bloc, /"mixed-content-upgrade"/);
  assert.match(swift, /registerPluginInstance\(PloxiNavigateur\(\)\)/);
  assert.match(readFileSync(ici('src/natif/plugins-app.js'), 'utf8'), /registerPlugin\('PloxiNavigateur'\)/);
});
