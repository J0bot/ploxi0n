// ◌ (2.0.11) un inconnu : les refus en français, le guide qui montre un ploxion, les liens de la version App Store, son numéro, ses widgets
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { estRefus, direRefus } from '../src/app/refus.js';
import { VERS_MAGASIN, DANS_MAGASIN, versionDite } from '../src/app/magasin.js';
import { creerGuide } from '../src/app/guide.js';
import { creerMemoire } from '../src/boxion-local/memoire.js';
const lire = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('un refus d\'iOS se dit en français, une vraie panne reste ce qu\'elle est', () => {
  for (const m of ['User denied access', 'The user has denied permission', 'not authorized', 'Permission denied']) assert.ok(estRefus(new Error(m)), m); assert.ok(estRefus({ name: 'NotAllowedError', message: '' })); assert.ok(!estRefus(new Error('délai dépassé'))); assert.ok(!estRefus(null));
  assert.equal(direRefus(new Error('User denied access'), 'tes photos', 'Photos'), 'tu as dit non pour tes photos : Réglages › ploxi0n › Photos, si tu changes d\'avis'); assert.equal(direRefus(new Error('délai dépassé'), 'ta position', 'Position', 'pas de position'), 'pas de position : délai dépassé');
});
test('les liens de la version App Store mènent à un ploxion qui y est ; elle se dit comme sur la fiche', () => {
  for (const [de, vers] of Object.entries(VERS_MAGASIN)) { assert.ok(DANS_MAGASIN.has(vers), vers); assert.ok(!DANS_MAGASIN.has(de), de); }
  const dit = versionDite('2.0.11', true); assert.equal(versionDite('2.0.11', false), '2.0.11'); assert.match(lire('fastlane/Fastfile'), new RegExp('VERSION_MAGASIN = "' + dit.replace('.', '\\.') + '"'));
});
test('ses widgets : ni agenda, ni mappion, ni balade, ni veille ; fastlane pose la condition', () => {
  const w = lire('ios/App/PloxionWidgets/PloxionWidgets.swift'), hors = [...w.matchAll(/#if !PLOXI0N_MAGASIN\n([\s\S]*?)#endif/g)].map((m) => m[1]).join(' '); for (const x of ['WidgetAgenda()', 'WidgetMappion()', 'ControleBalade()', 'ControleVeille()']) assert.ok(hors.includes(x), x); assert.ok(!hors.includes('WidgetMeteo()')); assert.match(lire('fastlane/Fastfile'), /"\$\(inherited\) PLOXI0N_MAGASIN" if HORS_1_0/);
});
test('le guide montre le ploxion de devant, pas l\'engrenage ; une étape sans rien à montrer est sautée', async () => {
  const { window: W } = new JSDOM('<!doctype html><body><div class="px-accueil"><button class="px-xr-reglages" data-id="reglages-app" id="roue"></button><div class="px-xr-portion"><button class="b3__c" id="cote"></button><button class="b3__c on" id="devant"></button></div></div></body>', { url: 'https://localhost/' }), D = W.document; W.innerHeight = 800;
  const cases = { roue: [330, 80, 44, 44], cote: [20, 300, 90, 90], devant: [150, 300, 100, 120] }; for (const [id, [left, top, width, height]] of Object.entries(cases)) D.getElementById(id).getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height });
  let courant = null; const G = creerGuide({ W, boxion: creerMemoire(), routeur: () => ({ courant: () => courant }) }); await G.pret; G.montrer(); const trou = () => D.querySelector('.px-guide-trou'); assert.equal(trou().style.left, '142px', 'le scanner'); assert.match(D.querySelector('.px-guide-bulle').textContent, /Touche un ploxion/);
  courant = 'scanner'; await new Promise((f) => setTimeout(f, 320)); assert.ok(!/ramène à l'accueil/.test(D.querySelector('.px-guide-bulle').textContent), 'pas de bouton retour ici : sautée'); assert.match(D.querySelector('.px-guide-bulle').textContent, /C'est tout/); G.fermer(); W.close();
});
