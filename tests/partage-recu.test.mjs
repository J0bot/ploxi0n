// ⇪ (0.99.83) « partager avec ploxi0n » : la boîte de réception de l'extension de partage (src/natif/partage-recu.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { resume, aEffacer, creerPartageRecu } from '../src/natif/partage-recu.js';

const memoire = () => { const m = new Map(), journal = []; return { m, journal, get: async (s, k) => m.get(s + '/' + k), put: async (s, k, v) => { m.set(s + '/' + k, v); }, append: async (s, e) => { journal.push([s, e]); } }; };
const recu = { id: '1795-abc', le: 1, texte: 'regarde ça', liens: ['https://example.org/a'], fichiers: [{ nom: 'IMG_1.jpg', type: 'public.jpeg', taille: 2400000, chemin: '/groupe/Partage/1795-abc/IMG_1.jpg' }, { nom: 'plan.pdf', type: 'com.adobe.pdf', taille: 51200, chemin: '/groupe/Partage/1795-abc/plan.pdf' }] };

test('⇪ le résumé d\'un envoi, et les envois à effacer le lendemain', () => {
  assert.equal(resume(recu), 'une photo, un fichier, un lien');
  assert.equal(resume({ texte: 'salut' }), 'un texte');
  assert.equal(resume({ fichiers: [{ nom: 'a.mov' }, { nom: 'b.MP4' }] }), '2 vidéos');
  assert.deepEqual(aEffacer({ a: 0, b: 1e12 }, 1e12 + 1000), ['a']);
});

test('⇪ relever : la feuille montre l\'envoi ; ✎ un tsoin le note dans le journal et l\'efface de l\'App Group', async () => {
  const W = new JSDOM('<!doctype html><html><body></body></html>').window, boxion = memoire(), efface = [];
  const plugin = { recus: async () => ({ recus: [recu] }), effacer: async ({ id }) => { efface.push(id); } };
  const P = creerPartageRecu({ W, plugin, boxion, convertir: (c) => 'capacitor://localhost/_capacitor_file_' + c });
  assert.equal(await P.relever(), 1);
  const f = W.document.querySelector('.px-recu');
  assert.ok(f, 'la feuille'); assert.match(f.textContent, /une photo, un fichier, un lien/);
  assert.equal(f.querySelector('.px-recu-im img').getAttribute('src'), 'capacitor://localhost/_capacitor_file_/groupe/Partage/1795-abc/IMG_1.jpg');
  assert.match(f.querySelector('.px-recu-f').textContent, /plan\.pdf/);
  f.querySelector('[data-recu="tsoin"]').click(); await new Promise(r => setTimeout(r, 20));
  assert.equal(boxion.journal.length, 1); assert.equal(boxion.journal[0][1].k, 'partage'); assert.match(boxion.journal[0][1].d, /regarde ça.*example\.org.*IMG_1\.jpg/);
  assert.deepEqual(efface, ['1795-abc']); assert.equal(W.document.querySelector('.px-recu'), null, 'la feuille se ferme');
});

test('⇪ à un ploxion : il s\'ouvre avec le partage, l\'envoi reste un jour ; plus tard : pas remontré avant le prochain retour', async () => {
  const W = new JSDOM('<!doctype html><html><body></body></html>').window, boxion = memoire(), efface = [], ouverts = [];
  const plugin = { recus: async () => ({ recus: [recu] }), effacer: async ({ id }) => { efface.push(id); } };
  const P = creerPartageRecu({ W, plugin, boxion, ploxions: () => [{ id: 'proche', nom: 'Proche' }], ouvrirPloxion: async (id, p) => { ouverts.push([id, p]); } });
  await P.relever();
  W.document.querySelector('[data-recu="plus-tard"]').click(); await new Promise(r => setTimeout(r, 450));
  assert.equal(W.document.querySelector('.px-recu'), null, 'plus tard : pas remontré pendant la session');
  await P.relever({ nouveau: true });
  W.document.querySelector('[data-recu="ploxion"]').click();
  W.document.querySelector('[data-recu-px="proche"]').click(); await new Promise(r => setTimeout(r, 20));
  assert.equal(ouverts[0][0], 'proche'); assert.equal(ouverts[0][1].fichiers.length, 2); assert.equal(ouverts[0][1].liens[0], 'https://example.org/a');
  assert.deepEqual(efface, [], 'pas effacé tout de suite');
  assert.ok(boxion.m.get('reglages/partage-envoyes')['1795-abc'], 'noté pour être effacé demain');
});

test('⇪ l\'extension iOS : la cible fastlane (option [partage]), l\'Info.plist d\'une extension de partage, le même groupe d\'apps, le plugin de l\'app', () => {
  const lire = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  for (const f of ['ios/App/PloxionPartage/PartageViewController.swift', 'ios/App/PloxionPartage/Info.plist', 'ios/App/PloxionPartage/PloxionPartage.entitlements']) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
  assert.match(lire('ios/App/PloxionPartage/Info.plist'), /com\.apple\.share-services/);
  assert.match(lire('ios/App/PloxionPartage/Info.plist'), /\$\(PRODUCT_MODULE_NAME\)\.PartageViewController/);
  assert.match(lire('ios/App/PloxionPartage/PloxionPartage.entitlements'), /group\.ch\.j0bot\.ploxi0n/);
  assert.match(lire('ios/App/PloxionPartage/PartageViewController.swift'), /class PartageViewController: UIViewController/);
  const fast = lire('fastlane/Fastfile');
  assert.match(fast, /def ajouter_partage/); assert.match(fast, /PARTAGE = ENV\["PLOXI0N_PARTAGE"\] == "1"/);
  assert.match(lire('.github/workflows/ios.yml'), /PLOXI0N_PARTAGE:/);
  const app = lire('ios/App/App/AppDelegate.swift');
  assert.match(app, /@objc\(PloxiPartage\)\npublic class PloxiPartage: CAPPlugin, CAPBridgedPlugin/);
  assert.match(app, /registerPluginInstance\(PloxiPartage\(\)\)/);
});
