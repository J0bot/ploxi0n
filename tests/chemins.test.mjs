// ⬡ (2.0.9) un boxion à plusieurs adresses : la maison, le VPN, un nom public ; il prouve que c'est lui avant de recevoir la clé ; un Nexus ne reçoit rien
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { creerMesBoxions } from '../src/natif/mes-boxions.js';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { creerServeur } from '../src/boxion-local/serveur.js';
import { bienIci, hoteNet, nettoyerAdresses, sorteDe, quiDe, preuveDe } from '../src/natif/chemins.js';
import { creerFauxBoxion } from '../tools/boxion/faux-boxion.mjs';
import { juger } from '../src/natif/mur-labo.js';

const MAISON = 'http://192.168.1.20:8730', VPN = 'http://10.77.0.9:8730', DEHORS = 'https://moi.exemple.ch', CLE = 'cle-tres-longue-1234567890';
function monde() {
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'https://localhost/' }), boxion = creerMemoire(), reseau = {}, vus = [];
  const requete = async ({ methode, url, corps, headers = {} }) => { const u = new URL(url), s = reseau[u.origin]; vus.push([u.origin, u.pathname, headers.Authorization || '', corps || '']); if (!s) throw new Error('personne'); if (s.sante && u.pathname === '/healthz') return { status: 200, texte: JSON.stringify(await s.sante(u.searchParams, u.host)) }; const x = s.repondre(methode, u.pathname + u.search, corps ? JSON.parse(corps) : null, (headers.Authorization || '').replace('Bearer ', '')); return { status: x.status, texte: JSON.stringify(x.data) }; };
  const M = creerMesBoxions({ W, boxion, requete }), jusqua = async (f) => { for (let i = 0; i < 100; i++) { if (f()) return true; await new Promise((x) => setTimeout(x, 10)); } return false; };
  return { W, boxion, reseau, vus, M, jusqua, fin: () => { M.arreter(); W.close(); } };
}
test('les adresses : http chez toi seulement, six au plus ; en mots', () => {
  assert.deepEqual(nettoyerAdresses([MAISON, VPN, DEHORS, 'http://exemple.ch', 'javascript:alert(1)', 'http://127.0.0.1:1', DEHORS, 3, 'https://a.ch#x'], MAISON), [VPN, DEHORS]); assert.equal(nettoyerAdresses(Array.from({ length: 30 }, (_, i) => 'https://a' + i + '.ch')).length, 6);
  assert.deepEqual([MAISON, VPN, 'http://nas.xion', DEHORS, 'x'].map(sorteDe), ['à la maison', 'par le VPN', 'par le VPN', 'par internet', '']);
});
test('tu sors de chez toi : le même boxion, par le VPN ou son nom public ; tu rentres, ça revient', async () => {
  const m = monde(), b = creerFauxBoxion({ id: 'b', nom: 'le mien', cle: CLE, adresses: [MAISON, VPN, DEHORS] });
  try {
    m.reseau[MAISON] = m.reseau[VPN] = m.reseau[DEHORS] = b; assert.ok((await m.M.ajouter('ploxi-boxion:' + MAISON + '#' + CLE)).ok); assert.ok(await m.jusqua(() => m.M.adresses().length === 3), 'il a dit ses adresses');
    delete m.reseau[MAISON]; delete m.reseau[VPN]; const l = m.M.liste()[0]; assert.equal((await l.appel('GET', '/px/boxion/list')).status, 200); assert.ok(m.vus.at(-1)[0] === DEHORS);
    const g = await m.boxion.get('redon', 'boxions'); assert.equal(g[0].bonne, DEHORS); assert.ok(!JSON.stringify(g).includes(CLE), 'la clé n\'est pas avec les adresses');
    delete m.reseau[DEHORS]; m.reseau[MAISON] = b; assert.equal((await l.appel('GET', '/px/boxion/list')).status, 200); await m.jusqua(() => 0 || true); assert.equal((await m.boxion.get('redon', 'boxions'))[0].bonne, undefined, 'revenu à la maison');
    delete m.reseau[MAISON]; await assert.rejects(l.appel('GET', '/px/boxion/list')); } finally { m.fin(); }
});
test('dans une autre maison, la même adresse est à quelqu\'un d\'autre : ta clé n\'y va pas', async () => {
  const m = monde(), b = creerFauxBoxion({ id: 'b', cle: CLE, adresses: [MAISON, VPN] }), autre = creerFauxBoxion({ id: 'x', cle: 'autre', adresses: [] }); let t = Date.now();
  const M = creerMesBoxions({ W: m.W, boxion: creerMemoire(), maintenant: () => t, requete: async (q) => { const u = new URL(q.url), s = m.reseau[u.origin]; m.vus.push([u.origin, u.pathname, (q.headers || {}).Authorization || '']); if (!s) throw new Error('personne'); if (u.pathname === '/healthz') return { status: 200, texte: JSON.stringify(await s.sante(u.searchParams, u.host)) }; const x = s.repondre(q.methode, u.pathname + u.search, null, (q.headers.Authorization || '').replace('Bearer ', '')); return { status: x.status, texte: JSON.stringify(x.data) }; } });
  try {
    m.reseau[MAISON] = b; await M.ajouter('ploxi-boxion:' + MAISON + '#' + CLE); await m.jusqua(() => M.adresses().length === 2); await new Promise((f) => setTimeout(f, 60)); m.reseau[MAISON] = autre; m.reseau[VPN] = b; t += 120e3; m.vus.length = 0;
    assert.equal((await M.liste()[0].appel('GET', '/px/boxion/list')).status, 200); assert.ok(!m.vus.some((v) => v[0] === MAISON && v[2]), 'aucune clé vers l\'inconnu : ' + JSON.stringify(m.vus)); assert.ok(m.vus.some((v) => v[0] === VPN && v[2])); } finally { M.arreter(); m.fin(); }
});
test('un boxion d\'avant, sans preuve ni adresses : comme avant', async () => {
  const m = monde(), b = creerFauxBoxion({ id: 'v', cle: CLE }); delete b.sante; try { m.reseau[MAISON] = b; assert.ok((await m.M.ajouter('ploxi-boxion:' + MAISON + '#' + CLE)).ok); await new Promise((f) => setTimeout(f, 80)); assert.deepEqual(m.M.adresses(), [MAISON]); assert.equal((await m.M.liste()[0].appel('GET', '/px/boxion/list')).status, 200); } finally { m.fin(); }
});
test('un Nexus (xerboxion.org) : il partage, il ne garde rien ; ni ta clé, ni une donnée n\'y va', async () => {
  const m = monde(), n = creerFauxBoxion({ id: 'n', nom: 'le Nexus', nexus: true, adresses: [] });
  try {
    m.reseau['https://xerboxion.org'] = n; await m.boxion.put('box:notes', 'une', { ns: 'notes', key: 'une', data: 'secret' });
    for (const x of ['xerboxion.org', 'https://xerboxion.org/', 'ploxi-boxion:https://xerboxion.org#' + CLE]) { const r = await m.M.ajouter(x); assert.equal(r.ok, false); assert.match(r.message, /le Nexus est un boxion Nexus : il partage, il ne garde rien/); }
    assert.equal(m.M.adresses().length, 0); assert.ok(m.vus.every((v) => v[1] === '/healthz' && !v[2] && !v[3])); assert.match((await m.M.ajouter('exemple.org')).message, /ne répond pas/);
    assert.equal(juger({ url: 'https://xerboxion.org/healthz' }, { ferme: true }), 'nu'); assert.equal(juger({ url: 'https://xerboxion.org/healthz?x=1' }, { ferme: true }), 'non'); assert.equal(juger({ url: 'https://xerboxion.org/healthz', methode: 'POST' }, { ferme: true }), 'non');
  } finally { m.fin(); }
});
test('le téléphone, servi : il dit ses adresses à qui a sa clé, et prouve seulement à une adresse à lui', async () => {
  const S = creerServeur({ boxion: creerMemoire(), donnees: {}, adresses: () => [MAISON, VPN] }), a = await S.ajouterAppareil('pc'), d = 'ab'.repeat(16), qui = await quiDe(a.cle), lire = async (chemin, host, cle, ici = '192.168.1.20:8730') => JSON.parse((await S.repondre({ methode: 'GET', chemin, ici, entetes: { host, ...(cle ? { authorization: 'Bearer ' + cle } : {}) } })).corps);
  assert.deepEqual((await lire('/px/boxion/adresses', '192.168.1.20:8730', a.cle)).adresses, [MAISON, VPN]); assert.equal((await lire('/px/boxion/adresses', '192.168.1.20:8730', 'non')).ok, false);
  assert.equal((await lire('/healthz?qui=' + qui + '&defi=' + d, '192.168.1.20:8730')).preuve, await preuveDe(a.cle, d, '192.168.1.20:8730')); assert.equal((await lire('/healthz?qui=' + qui + '&defi=' + d, '192.168.1.66:8730')).preuve, undefined, 'quelqu\'un au milieu'); assert.equal((await lire('/healthz?qui=' + 'f'.repeat(12) + '&defi=' + d, '192.168.1.20:8730')).preuve, undefined);
});

test('le trou vu par RS-B : une fausse machine à la même adresse, ailleurs, qui répète les messages par le VPN', async () => {
  const S = creerServeur({ boxion: creerMemoire(), donnees: {}, adresses: () => [MAISON, VPN] }), a = await S.ajouterAppareil('pc'), d = 'cd'.repeat(16), chemin = '/healthz?qui=' + await quiDe(a.cle) + '&defi=' + d, preuve = async (host, ici) => JSON.parse((await S.repondre({ methode: 'GET', chemin, ici, entetes: { host } })).corps).preuve;
  assert.equal(await preuve('192.168.1.20:8730', '10.77.0.9:8730'), undefined, 'arrivé par le VPN, « 192.168.1.20 » n\'est pas moi ici'); assert.ok(await preuve('10.77.0.9:8730', '10.77.0.9:8730')); assert.equal(await preuve('192.168.1.20:8730', ''), undefined, 'sans savoir où : rien'); assert.equal(await preuve('nas.xion', '10.77.0.9:80'), undefined, 'un nom ne se prouve pas en http');
  assert.deepEqual(['[::ffff:192.168.1.20]:8730', '192.168.1.20:8730', '[FD77::9%en0]:80', '[fd77::9]', '10.0.0.1'].map(hoteNet), ['192.168.1.20:8730', '192.168.1.20:8730', 'fd77:0:0:0:0:0:0:9:80', 'fd77:0:0:0:0:0:0:9:80', '10.0.0.1:80']); assert.ok(bienIci('[fd77::9]:8730', '[fd77:0:0:0:0:0:0:9]:8730'), 'Java écrit la forme longue (RS-B)'); assert.ok(bienIci('[2001:DB8::00a:0:1]:80', '[2001:db8:0:0:0:a:0:1]:80')); assert.ok(!bienIci('[fd77::9]:8730', '[fd77::8]:8730') && !bienIci('[fd77::9::1]:80', '[fd77::9]:80') && !bienIci('[::1:2:3:4:5:6:7:8]:80', '[1:2:3:4:5:6:7:8]:80')); assert.ok(bienIci('192.168.1.20', '::ffff:192.168.1.20')); assert.ok(!bienIci('', '')); assert.ok(!bienIci('192.168.1.20:81', '192.168.1.20:80'));
});
test('la preuve se fait avec l\'empreinte : un boxion ne garde pas la clé en clair', async () => {
  const { createHash } = await import('node:crypto'), h = (t) => createHash('sha256').update(t).digest('hex'), E = h(CLE); assert.equal(await quiDe(CLE), h('ploxi-qui|' + E).slice(0, 12)); assert.equal(await preuveDe(CLE, 'ab', '1.2.3.4:80'), h(h('ploxi-chemin|' + E + '|ab|1.2.3.4:80')));
});
