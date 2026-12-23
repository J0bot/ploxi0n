// ⬡ (2.0.9) la sauvegarde : tout sort en un fichier, sans une seule clé ; tout revient, sur les trois rangements, sans rien effacer ni noter deux fois
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import 'fake-indexeddb/auto';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { creerIdb } from '../src/boxion-local/idb.js';
import { creerSqlite } from '../src/boxion-local/sqlite.js';
import { garderBoxion } from '../src/boxion-local/garde.js';
import { exporter, lireSauvegarde, reprendre } from '../src/boxion-local/sauvegarde.js';
let n = 0;
const node = () => { const db = new DatabaseSync(':memory:'); return { async run(s, p) { const r = db.prepare(s).run(...p); return { lastId: Number(r.lastInsertRowid) }; }, async query(s, p) { return db.prepare(s).all(...p); }, async fermer() { db.close(); } }; };
const SORTES = { memoire: (o) => creerMemoire(o), idb: (o) => creerIdb({ nom: 'sauv-' + (++n), ...o }), sqlite: (o) => creerSqlite(node(), o) };
for (const [nom, creer] of Object.entries(SORTES)) test(nom + ' : aller, retour, deux fois', async () => {
  let t = 1000; const a = garderBoxion(await creer({ horloge: () => ++t }));
  await a.put('notes', 'une', { x: 'é ◇', l: [1, null] }); await a.put('reglages', 'app', { mode: 'xerion' }); await a.append('tsoins', { kind: 'note', k: 'bu un café' }); await a.append('tsoins', { kind: 'note', k: 'bu un café' }); await a.append('passe', { id: 'scanner', sec: 3 });
  await a.put('redon-cles', 'm1', 'CLE-SECRETE'); await a.put('compte', 'courant', { jeton: 'JETON' }); await a.put('home', 'jeton', 'HA-SECRET'); await a.put('reglages', 'cles-clavier', 1);
  const txt = JSON.stringify(await exporter(a, { version: '2.0.9' })); assert.ok(!/SECRET|JETON|CLE-/.test(txt), 'aucune clé dans le fichier');
  let u = 5000; const b = garderBoxion(await creer({ horloge: () => ++u })); await b.put('reglages', 'app', { mode: 'xeroction' }); await b.append('tsoins', { k: 'ici' });
  const r = await reprendre(b, lireSauvegarde(txt)); assert.deepEqual(r, { fiches: 1, moments: 3 });
  assert.deepEqual(await b.get('notes', 'une'), { x: 'é ◇', l: [1, null] }); assert.deepEqual(await b.get('reglages', 'app'), { mode: 'xeroction' }, 'le plus récent gagne'); assert.equal((await b.list('notes'))[0].maj, 1001, 'la date d\'origine');
  assert.deepEqual((await b.lire('tsoins', { kind: 'note' })).map((e) => e.entry.k), ['bu un café', 'bu un café'], 'deux moments pareils à deux heures restent deux');
  assert.deepEqual(await reprendre(b, lireSauvegarde(txt)), { fiches: 0, moments: 0 }, 'une deuxième fois : rien');
});
test('un autre fichier : dit, jamais deviné', () => { for (const x of ['', 'bonjour', '{}', '[]', '{"ploxi0n":"sauvegarde","v":1}']) assert.throws(() => lireSauvegarde(x), /pas une sauvegarde/); assert.throws(() => lireSauvegarde('{"ploxi0n":"sauvegarde","v":2,"kv":[],"logs":[]}'), /plus récente/); });
