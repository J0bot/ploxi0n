// ⬡ (2.0.5) ton téléphone est un boxion (src/boxion-local/serveur.js) : le contrat, les clés, les codes, et tout ce qu'on doit lui refuser
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { webcrypto } from 'node:crypto';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { creerRedondance, adresseBoxion } from '../src/boxion-local/redondance.js';
import { creerServeur } from '../src/boxion-local/serveur.js';

const alea = (n) => webcrypto.getRandomValues(new Uint8Array(n)), pause = (ms = 20) => new Promise(r => setTimeout(r, ms));
function telephone({ boxions = () => [], pages = null } = {}) {
  const h = { t: Date.UTC(2026, 11, 22, 10) }, boxion = creerMemoire(), R = creerRedondance({ boxion, boxions, maintenant: () => h.t }), S = creerServeur({ boxion, donnees: R, pages, alea, maintenant: () => h.t, nom: () => 'mon téléphone' });
  const q = async (methode, chemin, { cle, corps, de = '10.0.0.2', entetes = {} } = {}) => { const r = await S.repondre({ methode, chemin, de, corps: corps === undefined ? '' : typeof corps === 'string' ? corps : JSON.stringify(corps), entetes: { host: '10.77.1.2:8730', ...(cle ? { authorization: 'Bearer ' + cle } : {}), ...entetes } }); let j = null; try { j = JSON.parse(r.corps); } catch (e) { /* */ } return { ...r, j }; };
  return { h, boxion, R, S, q };
}

test('sans clé : « ok » et qui je suis, rien de toi ; tout le reste demande la clé d\'un appareil', async () => {
  const { R, q, S } = telephone(); await R.enregistrer('notes', 'a', 'secret');
  assert.equal(JSON.parse((await q('GET', '/healthz')).corps).ok, true); assert.deepEqual((await q('GET', '/xion')).j, { nom: 'mon téléphone', sorte: 'telephone', boxion: 1, apparier: false });
  for (const [m, c] of [['GET', '/px/boxion/list'], ['GET', '/px/boxion/load?ns=notes&key=a'], ['POST', '/px/boxion/save'], ['POST', '/px/boxion/del']]) { const r = await q(m, c, { corps: { ns: 'notes', key: 'a' } }); assert.equal(r.statut, 401); assert.doesNotMatch(r.corps, /secret/); }
  const a = await S.ajouterAppareil('le PC'); assert.equal((await q('GET', '/px/boxion/load?ns=notes&key=a', { cle: a.cle })).j.data, 'secret'); assert.equal((await q('GET', '/', { cle: a.cle })).statut, 404, 'les pages : seulement si tu l\'as permis');
  await S.retirerAppareil(a.id); assert.equal((await q('GET', '/px/boxion/list', { cle: a.cle })).statut, 401, 'retiré : sa clé ne vaut plus rien');
});

test('le code : 6 chiffres, 2 minutes, un seul usage, 5 essais ; et une adresse qui devine attend', async () => {
  const { h, S, q } = telephone(); assert.equal((await q('POST', '/apparier', { corps: { code: '000000' } })).statut, 403);
  let c = S.nouveauCode(); assert.match(c.code, /^\d{6}$/); const r = await q('POST', '/apparier', { corps: { code: c.code, nom: 'le PC' } }); assert.equal(r.statut, 200); assert.equal((await q('GET', '/px/boxion/list', { cle: r.j.cle })).statut, 200);
  assert.equal((await q('POST', '/apparier', { corps: { code: c.code } })).statut, 403, 'un seul usage'); c = S.nouveauCode(); h.t += 121e3; assert.equal((await q('POST', '/apparier', { corps: { code: c.code } })).statut, 403, 'expiré');
  c = S.nouveauCode(); const faux = c.code === '111111' ? '222222' : '111111'; for (let i = 0; i < 5; i++) await q('POST', '/apparier', { corps: { code: faux }, de: '10.0.0.' + (50 + i) }); assert.equal((await q('POST', '/apparier', { corps: { code: c.code }, de: '10.0.0.99' })).statut, 403, 'cinq ratés, même d\'adresses différentes : le code meurt');
  for (let i = 0; i < 10; i++) await q('GET', '/px/boxion/list', { cle: 'devine-' + i, de: '10.9.9.9' }); assert.equal((await q('GET', '/px/boxion/list', { cle: r.j.cle, de: '10.9.9.9' })).statut, 429); assert.equal((await q('GET', '/px/boxion/list', { cle: r.j.cle })).statut, 200, 'les autres ne sont pas punis'); h.t += 301e3; assert.equal((await q('GET', '/px/boxion/list', { cle: r.j.cle, de: '10.9.9.9' })).statut, 200);
});

test('une page web d\'ailleurs ne parle pas à ton téléphone, même avec un nom de domaine qui change d\'adresse', async () => {
  const { S, q } = telephone(), a = await S.ajouterAppareil('x'); assert.equal((await q('GET', '/xion', { entetes: { origin: 'https://mechant.example' } })).statut, 403); assert.equal((await q('GET', '/px/boxion/list', { cle: a.cle, entetes: { host: 'mechant.example:8730' } })).statut, 421);
  for (const host of ['192.168.1.4:8730', 'mon-iphone.local:8730', '[fd77:10:77::1]:8730', 'moi.xion', 'localhost:8730']) assert.equal((await q('GET', '/xion', { entetes: { host, origin: 'http://' + host } })).statut, 200, host);
  assert.equal((await q('GET', '/xion', { entetes: { host: 'moi.exemple.ch:8730' } })).statut, 421); S.nommer(['moi.exemple.ch']); assert.equal((await q('GET', '/xion', { entetes: { host: 'moi.exemple.ch:8730' } })).statut, 200, 'ton DNS, si tu le dis');
});

test('le contrat : nommer comme tout boxion, retrouver « a b » par « a_b », refuser le reste ; le témoin d\'un autre reste à part', async () => {
  const { R, S, q, boxion } = telephone(), { cle } = await S.ajouterAppareil('x'); await R.enregistrer('mes notes', 'a b', { é: 1 }, 'joli nom');
  const l = await q('GET', '/px/boxion/load?ns=mes_notes&key=a_b', { cle }); assert.deepEqual([l.j.ns, l.j.key, l.j.name, l.j.data], ['mes_notes', 'a_b', 'joli nom', { é: 1 }]);
  await q('POST', '/px/boxion/save', { cle, corps: { ns: 'mes_notes', key: 'a_b', data: 2 } }); assert.equal((await R.charger('mes notes', 'a b')).data, 2, 'le même document, pas un deuxième'); assert.equal((await q('GET', '/px/boxion/list?ns=mes_notes', { cle })).j.items.length, 1);
  assert.deepEqual((await q('GET', '/px/boxion/load?ns=x&key=y', { cle })).j, { item: null }); for (const corps of ['{', '[]', { ns: 'a' }, { ns: 'n'.repeat(41), key: 'k' }]) assert.equal((await q('POST', '/px/boxion/save', { cle, corps })).statut, 422);
  assert.equal((await q('POST', '/px/boxion/save', { cle, corps: 'x'.repeat(8.3e6) })).statut, 413); assert.equal((await q('GET', '/px/boxion/files', { cle })).statut, 404); assert.equal((await q('GET', '/etc/passwd', { cle })).statut, 404);
  await q('POST', '/px/boxion/save', { cle, corps: { ns: 'ploxi0n', key: 'temoin', data: { id: 'z', n: 3 } } }); assert.equal((await q('GET', '/px/boxion/load?ns=ploxi0n&key=temoin', { cle })).j.data.id, 'z'); assert.equal(await boxion.get('box:ploxi0n', 'temoin'), null);
});

test('les pages : l\'app, si tu l\'as permis, et rien d\'autre', async () => {
  const vu = []; const { S, q } = telephone({ pages: async (p) => { vu.push(p); return p === '/index.html' ? { type: 'text/html', corps: '<b>ploxi0n</b>' } : null; } });
  assert.equal((await q('GET', '/')).statut, 404); assert.deepEqual(vu, []); await S.permettrePages(true); const r = await q('GET', '/'); assert.equal(r.corps, '<b>ploxi0n</b>'); assert.equal(r.entetes['X-Content-Type-Options'], 'nosniff'); assert.equal((await q('POST', '/')).statut, 404);
});

/** le téléphone derrière un vrai HTTP, comme le natif : il ne fait que porter les octets */
function porter(S) { const s = createServer((q, r) => { const m = []; q.on('data', d => m.push(d)); q.on('end', async () => { const x = await S.repondre({ methode: q.method, chemin: q.url, entetes: q.headers, corps: Buffer.concat(m).toString('utf8'), de: q.socket.remoteAddress }); r.writeHead(x.statut, x.entetes); r.end(x.corps64 != null ? Buffer.from(x.corps64, 'base64') : x.corps); }); }); return new Promise(ok => s.listen(0, '127.0.0.1', () => ok({ url: 'http://127.0.0.1:' + s.address().port, fermer: () => { s.closeAllConnections(); s.close(); } }))); }

test('l\'outil des vrais boxions passe contre deux téléphones', async () => {
  const A = telephone(), B = telephone(); A.S.repondre({ methode: 'GET', chemin: '/healthz' }); const a = await porter(A.S), b = await porter(B.S), ka = (await A.S.ajouterAppareil('outil')).cle, kb = (await B.S.ajouterAppareil('outil')).cle;
  const r = await new Promise(ok => execFile(process.execPath, [fileURLToPath(new URL('../tools/boxion/essai-redondance.mjs', import.meta.url)), 'ploxi-boxion:' + a.url + '#' + ka, 'ploxi-boxion:' + b.url + '#' + kb], { timeout: 30e3 }, (e, sortie) => ok({ e, sortie }))); a.fermer(); b.fermer(); assert.ok(!r.e, r.sortie); assert.match(r.sortie, / 0 ratés/);
});

test('deux téléphones, chacun le boxion de l\'autre : ce qu\'on écrit d\'un côté arrive de l\'autre, sans tourner en rond', async () => {
  const lien = { A: null, B: null }, appel = (x) => async (m, chemin, corps) => { const r = await fetch(lien[x].url + chemin, { method: m, headers: { Authorization: 'Bearer ' + lien[x].cle }, body: corps ? JSON.stringify(corps) : undefined }); lien[x].n++; return { status: r.status, data: await r.json() }; };
  const vers = (x) => () => (lien[x] ? [{ id: x, nom: x, tout: true, pret: () => true, appel: appel(x) }] : []), A = telephone({ boxions: vers('B') }), B = telephone({ boxions: vers('A') }), pa = await porter(A.S), pb = await porter(B.S);
  lien.A = { url: pa.url, cle: (await A.S.ajouterAppareil('B')).cle, n: 0 }; lien.B = { url: pb.url, cle: (await B.S.ajouterAppareil('A')).cle, n: 0 };
  await A.R.enregistrer('n', 'a', 'de A'); await pause(80); assert.equal((await B.boxion.get('box:n', 'a')).data, 'de A'); await B.R.enregistrer('n', 'a', 'de B'); await pause(80); assert.equal((await A.boxion.get('box:n', 'a')).data, 'de B');
  await A.R.reconcilierTout(); await B.R.reconcilierTout(); await pause(80); const n = lien.A.n + lien.B.n; await pause(150); assert.equal(lien.A.n + lien.B.n, n, 'plus une requête : ils sont d\'accord'); await A.R.effacer('n', 'a'); await pause(80); assert.equal(await B.boxion.get('box:n', 'a'), null); pa.fermer(); pb.fermer();
});

test('le lien accepte l\'IPv6 de chez toi et les noms du xion, jamais http vers une adresse publique', () => {
  for (const x of ['http://[fd77:10:77::1]:8730', 'http://[fe80::1]:8730', 'http://moi.xion:8730']) assert.ok(adresseBoxion(x + '#abcdefgh'), x); for (const x of ['http://[2001:db8::1]:8730', 'http://fd77.exemple.org', 'http://moi.xion.exemple.org']) assert.equal(adresseBoxion(x + '#abcdefgh'), null, x);
});
