// 🔔 (23.12) la notification d'appel d'Android arrive par un lien : il doit atteindre la sonnette (avant, il finissait en page vide) ; et la clé du boxion n'est donnée au natif que pour une adresse sûre
import test from 'node:test';
import assert from 'node:assert/strict';
import { lienRecu } from '../src/app/liens-publics.js';
import { creerMesBoxions } from '../src/natif/mes-boxions.js';
test('ploxi0n://px/appel?sonne=…&repondu=1 est reconnu, avec ses paramètres', () => { const r = lienRecu('ploxi0n://px/appel?sonne=abc-123&repondu=1'); assert.equal(r.id, 'appel'); assert.deepEqual(Object.fromEntries(new URLSearchParams(r.lien)), { sonne: 'abc-123', repondu: '1' }); });
test('lien() : https d\'abord, puis le VPN, puis la maison, et en http seulement un boxion qui prouve qui il est', async () => {
  const mk = async (b) => { const docs = { 'redon/boxions': [{ id: 'm1', nom: 'b', ...b }], 'redon-cles/m1': 'la-cle' }; const M = creerMesBoxions({ W: { navigator: { onLine: true } }, boxion: { get: async (n, k) => docs[n + '/' + k] || null, put: async () => {}, list: async () => [], del: async () => {} }, requete: async () => ({ status: 0 }) }); return M.lien(); };
  const maison = 'http://192.168.1.20:8730', vpn = 'http://10.77.0.9:8730', net = 'https://moi.exemple.ch';
  assert.equal((await mk({ url: maison, autres: [vpn, net], prouve: true })).url, net); assert.equal((await mk({ url: maison, autres: [vpn], prouve: true })).url, vpn); assert.equal((await mk({ url: maison, prouve: true })).url, maison); assert.equal(await mk({ url: maison }), null, 'il ne sait pas prouver : pas de clé en clair'); assert.equal((await mk({ url: net })).cle, 'la-cle');
});
