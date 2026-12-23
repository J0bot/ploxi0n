// ⚑ (2.0.9) Proche : les insultes voilées, un message signalé disparaît (règle 1.2 de l'App Store) ; rien ne part du téléphone
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { voiler, creerGarde } from '../src/lot/proche-garde.js';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { juger } from '../src/natif/mur-labo.js';

test('voiler : l\'insulte, pas les mots qui la contiennent', () => {
  assert.equal(voiler('sale pute, va te pendre'), 'sale ••••, ••••••'); assert.equal(voiler('Pédés'), '•••••');
  for (const t of ['une dispute', 'la réputation', 'il pédale', 'députés', 'retardé', 'Montenegro', 'on se voit à 8 h ?', 'ordinateur']) assert.equal(voiler(t), t, t);
  assert.equal(voiler(null), '');
});
test('la garde : coupée de base, gardée sur le téléphone', async () => {
  const boxion = creerMemoire(), g = creerGarde({ boxion }); await g.pret; assert.equal(g.texte('pute'), 'pute'); g.regler(true); assert.equal(g.texte('pute'), '••••'); g.signaler('m1'); assert.ok(g.cache('m1') && !g.cache('m2'));
  await new Promise((f) => setTimeout(f, 10)); const h = creerGarde({ boxion }); await h.pret; assert.ok(h.filtre() && h.cache('m1'));
  assert.equal(creerGarde({ defaut: true }).filtre(), true, 'allumée de base dans la version App Store');
});
test('le mur, fermé pour de bon : pas de labo du tout, tes boxions oui', () => {
  const o = { ferme: true, ouvert: true, miens: ['https://moi.j0bot.ch/'] };
  for (const url of ['https://labo.j0bot.ch/px/registry.json', 'https://labo.j0bot.ch/api/app/bother', 'https://xerboxion.org/']) assert.equal(juger({ url }, o), 'non', url);
  assert.equal(juger({ url: 'https://moi.j0bot.ch/healthz' }, o), 'passe'); assert.equal(juger({ url: 'https://world.openfoodfacts.org/x' }, o), 'passe');
});
