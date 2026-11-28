// ▦ (0.99.78) l'agenda pour le widget calendrier (src/natif/agenda.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extraireEvenements, prochains, creerAgenda } from '../src/natif/agenda.js';

const T = new Date(2026, 10, 28, 12).getTime();

test('▦ le lecteur tolérant : à la racine, dans les groupes, les noms anglais', () => {
  const j = { groupes: [{ id: 1, couleur: '#ff00aa', evenements: [{ id: 7, titre: 'train → Zurich', debut: '2026-11-28 14:05', fin: '2026-11-28 15:02', lieu: 'gare de Lausanne' }] }],
    events: [{ uid: 'x', title: 'atelier', start: T + 864e5, end: T + 864e5 + 7200e3, color: '#00e5ff' }, { title: 'sans date' }] };
  const l = extraireEvenements(j);
  assert.equal(l.length, 2);
  const tr = l.find(e => e.titre === 'train → Zurich'); assert.equal(tr.couleur, '#ff00aa', 'la couleur du groupe'); assert.equal(tr.lieu, 'gare de Lausanne');
  assert.equal(new Date(tr.debut).getHours(), 14);
  assert.equal(l.find(e => e.titre === 'atelier').couleur, '#00e5ff');
});

test('▦ les prochains : en cours compris, les passés partis, triés, 8 au plus', () => {
  const l = [{ id: 'a', debut: T - 7200e3, fin: T - 3600e3 }, { id: 'b', debut: T - 600e3, fin: T + 600e3 }, { id: 'c', debut: T + 3600e3 }, ...Array.from({ length: 10 }, (_, i) => ({ id: 'z' + i, debut: T + (i + 2) * 3600e3 }))];
  const p = prochains(l, T); assert.equal(p.length, 8); assert.deepEqual(p.slice(0, 2).map(e => e.id), ['b', 'c']);
});

test('▦ l\'agenda branché écrit la clé seulement quand ça change, et rien hors connexion', async () => {
  const ecrits = []; let on = true;
  const fetch = async (u) => ({ ok: true, json: async () => ({ evenements: [{ id: 1, titre: 'x', debut: T + 3600e3 }] }) });
  const A = creerAgenda({ fetch, ecrire: (t) => ecrits.push(JSON.parse(t)), maintenant: () => T, connecte: () => on });
  await A.maj(); await A.maj();
  assert.equal(ecrits.length, 1); assert.equal(ecrits[0].evenements[0].titre, 'x');
  on = false; assert.equal(await A.maj(), null);
});
