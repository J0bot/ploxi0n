// ⚿ (02.12) le coffre vers le remplissage automatique d'iOS : seul un blob chiffré bien formé part vers l'App Group
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blobCoffre, creerCoffre, ajoutsCoffre } from '../src/natif/coffre.js';

const bon = { v: 1, kdf: 'pbkdf2', it: 600000, salt: 'AAAAAAAAAAAAAAAAAAAAAA==', iv: 'AAAAAAAAAAAAAAAA', ct: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' };

test('⚿ un blob chiffré bien formé passe, réduit à sa forme connue', () => {
  assert.deepEqual(blobCoffre({ ...bon, autre: 'x' }), bon);
});
test('⚿ rien d\'autre ne passe : un objet en clair, un mauvais format, trop peu d\'itérations', () => {
  assert.equal(blobCoffre({ entries: [{ data: { password: 'x' } }] }), null);
  assert.equal(blobCoffre({ ...bon, kdf: 'aucun' }), null);
  assert.equal(blobCoffre({ ...bon, it: 1000 }), null);
  assert.equal(blobCoffre({ ...bon, iv: 'pas du base64 !' }), null);
  assert.equal(blobCoffre(null), null);
});
test('⚿ partager écrit le blob et l\'heure ; oublier l\'efface', async () => {
  const ecrit = [];
  const c = creerCoffre({ ecrire: async (k, v) => ecrit.push([k, v]), maintenant: () => 42 });
  assert.equal(await c.partager({ entries: [] }), false);
  assert.equal(await c.partager(bon), true);
  assert.deepEqual(ecrit, [['ploxi0n.coffre', JSON.stringify({ blob: bon, le: 42 })]]);
  await c.oublier();
  assert.deepEqual(ecrit[1], ['ploxi0n.coffre', '']);
});
test('◈ les passkeys créées par l\'extension : seulement des ajouts bien formés reviennent au coffre', async () => {
  const bon = JSON.stringify({ sel: 'AAAA', items: [{ id: 'pk-abc_D-1', iv: 'AAAAAAAAAAAAAAAA', ct: 'AAAAAAAAAAAAAAAAAAAAAAAA', autre: 'x' }, { id: '../x', iv: 'A', ct: 'A' }] });
  assert.deepEqual(ajoutsCoffre(bon), { sel: 'AAAA', items: [{ id: 'pk-abc_D-1', iv: 'AAAAAAAAAAAAAAAA', ct: 'AAAAAAAAAAAAAAAAAAAAAAAA' }] });
  assert.equal(ajoutsCoffre(''), null);
  assert.equal(ajoutsCoffre('{"items":[]}'), null);
  assert.equal(ajoutsCoffre('pas du json'), null);
  const c = creerCoffre({ lire: async (k) => (k === 'ploxi0n.coffre.ajouts' ? bon : null) });
  assert.equal((await c.ajouts()).items.length, 1);
});
