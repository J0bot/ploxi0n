// boxion_local sur SQLite : iOS (brief : « impl ios → @capacitor-community/sqlite, chiffré, fichier dans le conteneur de l'app, non purgeable » ;
// le chiffrement est celui d'iOS, la Data Protection, depuis le 11.10).
// La logique SQL ne parle qu'à un EXÉCUTEUR { run(sql, params) → { lastId }, query(sql, params) → lignes } :
//   - executeurCapacitor()  la base chiffrée du plugin sur l'iPhone
//   - les tests passent le même code sur node:sqlite (tests/contrat-boxion.test.mjs)
// Même contrat que memoire.js et idb.js.
import { verifierNs, verifierCle, verifierLog, copie, abonnes } from './contrat.js';

export const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS kv (ns TEXT NOT NULL, key TEXT NOT NULL, valeur TEXT NOT NULL, maj INTEGER NOT NULL, PRIMARY KEY (ns, key))',
  'CREATE TABLE IF NOT EXISTS logs (seq INTEGER PRIMARY KEY AUTOINCREMENT, log TEXT NOT NULL, t INTEGER NOT NULL, kind TEXT, entry TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS logs_log_seq ON logs (log, seq)',
];

export async function creerSqlite(ex, { horloge = () => Date.now() } = {}) {
  for (const s of SCHEMA) await ex.run(s, []);
  const subs = abonnes();
  return {
    impl: 'sqlite',
    async get(ns, key) {
      verifierNs(ns); verifierCle(key);
      const r = await ex.query('SELECT valeur FROM kv WHERE ns = ? AND key = ?', [ns, key]);
      return r.length ? JSON.parse(r[0].valeur) : null;
    },
    async put(ns, key, valeur) {
      verifierNs(ns); verifierCle(key);
      if (valeur === null || valeur === undefined) return this.del(ns, key);
      await ex.run('INSERT INTO kv (ns, key, valeur, maj) VALUES (?, ?, ?, ?) ON CONFLICT(ns, key) DO UPDATE SET valeur = excluded.valeur, maj = excluded.maj',
        [ns, key, JSON.stringify(copie(valeur)), horloge()]);
      subs.emettre(ns, key, valeur);
    },
    async del(ns, key) {
      verifierNs(ns); verifierCle(key);
      const avant = await ex.query('SELECT 1 AS x FROM kv WHERE ns = ? AND key = ?', [ns, key]);
      if (!avant.length) return;
      await ex.run('DELETE FROM kv WHERE ns = ? AND key = ?', [ns, key]);
      subs.emettre(ns, key, null);
    },
    async list(ns, { prefix = '' } = {}) {
      verifierNs(ns);
      // pas de LIKE (les % et _ d'une clé seraient des jokers) : un intervalle de chaînes
      const r = await ex.query('SELECT key, maj FROM kv WHERE ns = ? AND key >= ? AND key < ? ORDER BY key', [ns, prefix, prefix + '￿']);
      return r.map(x => ({ key: x.key, maj: Number(x.maj) }));
    },
    watch(ns, fn) { return subs.on(ns, fn); },
    async append(log, entry) {
      verifierLog(log);
      const t = horloge(), e = copie(entry), kind = e && typeof e === 'object' && typeof e.kind === 'string' ? e.kind : null;
      const r = await ex.run('INSERT INTO logs (log, t, kind, entry) VALUES (?, ?, ?, ?)', [log, t, kind, JSON.stringify(e)]);
      return { seq: Number(r.lastId), t };   // l'id d'insertion (pas un MAX : deux append dans la même milliseconde)
    },
    async lire(log, { depuis = 0, limite = 1000, kind } = {}) {
      verifierLog(log);
      const r = kind
        ? await ex.query('SELECT seq, t, entry FROM logs WHERE log = ? AND seq > ? AND kind = ? ORDER BY seq LIMIT ?', [log, depuis, kind, limite])
        : await ex.query('SELECT seq, t, entry FROM logs WHERE log = ? AND seq > ? ORDER BY seq LIMIT ?', [log, depuis, limite]);
      return r.map(x => ({ seq: Number(x.seq), t: Number(x.t), entry: JSON.parse(x.entry) }));
    },
    async tout() {
      const k = await ex.query('SELECT ns, key, valeur, maj FROM kv ORDER BY ns, key', []), l = await ex.query('SELECT log, t, entry FROM logs ORDER BY seq', []);
      return { kv: k.map((x) => ({ ns: x.ns, key: x.key, valeur: JSON.parse(x.valeur), maj: Number(x.maj) })), logs: l.map((x) => ({ log: x.log, t: Number(x.t), entry: JSON.parse(x.entry) })) };
    },
    async remettre({ kv = [], logs = [] }) {
      for (const x of kv) { verifierNs(x.ns); verifierCle(x.key); } for (const x of logs) verifierLog(x.log);
      for (const x of kv) { await ex.run('INSERT INTO kv (ns, key, valeur, maj) VALUES (?, ?, ?, ?) ON CONFLICT(ns, key) DO UPDATE SET valeur = excluded.valeur, maj = excluded.maj', [x.ns, x.key, JSON.stringify(copie(x.valeur)), x.maj]); subs.emettre(x.ns, x.key, x.valeur); }
      for (const x of logs) { const e = copie(x.entry), kind = e && typeof e === 'object' && typeof e.kind === 'string' ? e.kind : null; await ex.run('INSERT INTO logs (log, t, kind, entry) VALUES (?, ?, ?, ?)', [x.log, x.t, kind, JSON.stringify(e)]); }
    },
    async fermer() { subs.vider(); if (ex.fermer) await ex.fermer(); },
  };
}

// l'exécuteur de l'iPhone : @capacitor-community/sqlite. La base n'est plus chiffrée par SQLCipher : c'est iOS qui la chiffre (Data
// Protection « Complete », entitlement com.apple.developer.default-data-protection) dès que l'iPhone est verrouillé. Nouvelle base
// « ploxi0n-local » : l'ancienne « ploxi0n-boxion » (chiffrée, builds 1 à 6, données de test) n'est plus ouverte.
export async function executeurCapacitor({ base = 'ploxi0n-local' } = {}) {
  const { CapacitorSQLite, SQLiteConnection } = await import('@capacitor-community/sqlite');
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  const coherent = (await sqlite.checkConnectionsConsistency()).result;
  const existe = (await sqlite.isConnection(base, false)).result;
  const db = coherent && existe ? await sqlite.retrieveConnection(base, false) : await sqlite.createConnection(base, false, 'no-encryption', 1, false);
  // déjà ouverte (une connexion retrouvée après un essai raté) : ne pas la rouvrir
  let ouverte = false; try { ouverte = !!(await db.isDBOpen()).result; } catch (e) { /* */ }
  if (!ouverte) await db.open();
  return {
    async run(sql, params) { const r = await db.run(sql, params, false); return { lastId: r && r.changes ? r.changes.lastId : undefined }; },
    async query(sql, params) { return (await db.query(sql, params)).values || []; },
    async fermer() { await sqlite.closeConnection(base, false); },
  };
}
