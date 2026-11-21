// ◆ (0.99.68) l'icône de l'app : le logo du xeroction en violet, par PloxiApple.icone / iconeActuelle
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerIconeApp, ICONES } from '../src/natif/icone-app.js';

test('◆ l\'icône de l\'app : changer, lire, refuser hors iPhone ou une icône inconnue', async () => {
  let nomPose = null;
  const plugin = { icone: async ({ nom }) => { nomPose = nom; return { nom }; }, iconeActuelle: async () => ({ nom: nomPose || '', possible: true }) };
  const I = creerIconeApp({ plugin, natif: () => true });
  assert.deepEqual(await I.actuelle(), { nom: '', possible: true });
  assert.equal(await I.changer('AppIcon-Xeroction'), 'AppIcon-Xeroction');
  assert.deepEqual(await I.actuelle(), { nom: 'AppIcon-Xeroction', possible: true });
  assert.equal(await I.changer(''), '', 'retour à l\'icône de base');
  await assert.rejects(I.changer('AppIcon-Inconnue'), /inconnue/);
  const H = creerIconeApp({ plugin, natif: () => false });
  assert.deepEqual(await H.actuelle(), { nom: '', possible: false });
  await assert.rejects(H.changer('AppIcon-Xeroction'), /iPhone/);
  assert.ok(ICONES.some(([k]) => k === 'AppIcon-Xeroction'));
});
