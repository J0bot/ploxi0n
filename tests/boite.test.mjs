// ⬡ (2.0.9) un boxion acheté se relie tout seul : la carte, l'attente, les deux preuves ; un faux boxion, quelqu'un au milieu, une carte qui a déjà servi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { webcrypto } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { creerBoite, motDeBoite, ecrireMot } from '../src/natif/boite.js';
import { creerMesBoxions } from '../src/natif/mes-boxions.js';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { exporter } from '../src/boxion-local/sauvegarde.js';
import { servirNeuf } from '../tools/boxion/neuf.mjs';

const http = async ({ methode, url, corps, headers = {} }) => { const r = await fetch(url, { method: methode, headers: { ...headers, ...(corps ? { 'Content-Type': 'application/json' } : {}) }, body: corps ? (typeof corps === 'string' ? corps : JSON.stringify(corps)) : undefined }), texte = await r.text(); let json = null; try { json = JSON.parse(texte); } catch (e) { /* */ } return { status: r.status, texte, json }; };
function telephone(services) {
  const { window: W } = new JSDOM('<!doctype html><body><div id="z"></div></body>', { url: 'https://localhost/' }), boxion = creerMemoire(), dits = []; let cherche = 0, B = null;
  const M = creerMesBoxions({ W, boxion, requete: http, boite: () => B, savoir: () => dits.push('savoir') });
  B = creerBoite({ W, boxion, crypto: webcrypto, requete: http, chercher: async () => { cherche++; return services(); }, ajouter: (l, n) => M.ajouter(l, n), surRelie: (x) => dits.push(x.nom), nomIci: () => 'essai', periode: 1e6, reprise: 10 });
  return { W, boxion, M, B, dits, cherche: () => cherche, fin: () => { B.arreter(); M.arreter(); W.close(); } };
}
test('la carte : QR, tapée, avec les lettres qu\'on confond ; rien d\'autre', () => {
  const m = '0123456789ABCDEFGHJKMNPQRS'; assert.equal(motDeBoite('ploxi-boite:' + ecrireMot(m)), m); assert.equal(motDeBoite(ecrireMot(m).toLowerCase()), m); assert.equal(motDeBoite(m.replace('0', 'o').replace('1', 'l')), m);
  for (const x of ['', 'bonjour', 'ploxi-boxion:http://10.0.0.1#cle12345', m + 'A', 'https://exemple.ch/' + m, null]) assert.equal(motDeBoite(x), null, String(x));
});
test('acheté, scanné, allumé : relié tout seul ; tes données y vont ; la carte ne vaut plus rien', async () => {
  const b = await servirNeuf({ nom: 'le boxion du salon' }); let la = false; const T = telephone(() => (la ? [{ nom: 'un téléphone', hote: '127.0.0.1', port: 9 }, { nom: 'x', hote: '127.0.0.1', port: b.port }] : []));
  try {
    await T.B.pret; await T.B.ronde(); assert.equal(T.cherche(), 0, 'rien d\'attendu : rien n\'est cherché, iOS ne demande rien');
    await T.boxion.put('box:notes', 'une', { v: 1, ns: 'notes', key: 'une', name: 'une', data: 'mon texte', saved_at: new Date().toISOString() });
    assert.ok((await T.B.attendre(b.carte)).ok); await T.B.ronde(); assert.equal(T.M.adresses().length, 0); assert.equal(T.B.attentes().length, 1, 'il attend');
    assert.ok(!JSON.stringify(await exporter(T.boxion)).includes(b.mot), 'le mot n\'est jamais dans une sauvegarde');
    la = true; assert.deepEqual(await T.B.ronde(), ['le boxion du salon']); assert.deepEqual(T.M.adresses(), ['http://127.0.0.1:' + b.port]); assert.deepEqual(T.dits, ['le boxion du salon']); assert.equal(T.B.attentes().length, 0);
    assert.equal((await http({ methode: 'GET', url: 'http://127.0.0.1:' + b.port + '/healthz' })).json.boite, undefined, 'il ne s\'annonce plus neuf'); assert.equal(await T.boxion.get('redon-cles', 'boite:x'), null);
    const U = telephone(() => [{ hote: '127.0.0.1', port: b.port }]); await U.B.attendre(b.carte); assert.deepEqual(await U.B.ronde(), [], 'la même carte, ailleurs : rien'); assert.equal(U.M.adresses().length, 0); U.fin();
  } finally { T.fin(); await b.fermer(); }
});
test('un faux boxion qui connaît le numéro de la boîte, pas le mot : il n\'a rien', async () => {
  const b = await servirNeuf(), id = (await http({ methode: 'GET', url: 'http://127.0.0.1:' + b.port + '/healthz' })).json.boite, recu = [];
  const s = createServer((q, r) => { let c = ''; q.on('data', (d) => { c += d; }); q.on('end', () => { recu.push(c); r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(q.url === '/healthz' ? { ok: true, boite: id } : { b: 'x'.repeat(24), preuve: 'y'.repeat(43), cle: 'une-cle-a-lui' })); }); }); await new Promise((f) => s.listen(0, '127.0.0.1', f));
  const T = telephone(() => [{ hote: '127.0.0.1', port: s.address().port }]);
  try { await T.B.attendre(b.carte); assert.deepEqual(await T.B.ronde(), []); assert.equal(T.M.adresses().length, 0); assert.match(T.B.attentes()[0].dit, /pas ton boxion/); assert.ok(!recu.join('').includes(b.mot) && !recu.join('').includes('preuve'), 'ni le mot, ni la preuve du téléphone'); } finally { T.fin(); s.closeAllConnections(); s.close(); await b.fermer(); }
});
test('quelqu\'un au milieu répète les messages : le vrai boxion refuse, l\'adresse n\'est pas la sienne', async () => {
  const b = await servirNeuf(), s = createServer((q, r) => { let c = ''; q.on('data', (d) => { c += d; }); q.on('end', async () => { const x = await http({ methode: q.method, url: 'http://127.0.0.1:' + b.port + q.url, corps: c || undefined }); r.writeHead(x.status, { 'Content-Type': 'application/json' }); r.end(x.texte); }); }); await new Promise((f) => s.listen(0, '127.0.0.1', f));
  const T = telephone(() => [{ hote: '127.0.0.1', port: s.address().port }]);
  try { await T.B.attendre(b.carte); assert.deepEqual(await T.B.ronde(), []); assert.equal(T.M.adresses().length, 0); assert.ok((await http({ methode: 'GET', url: 'http://127.0.0.1:' + b.port + '/healthz' })).json.boite, 'le vrai attend toujours'); } finally { T.fin(); s.closeAllConnections(); s.close(); await b.fermer(); }
});
test('cinq mauvaises preuves : il se tait une minute', async () => {
  const b = await servirNeuf(), url = 'http://127.0.0.1:' + b.port, id = (await http({ methode: 'GET', url: url + '/healthz' })).json.boite, c = { id, a: 'a'.repeat(24), hote: '127.0.0.1:' + b.port }, s = [];
  try { for (let i = 0; i < 6; i++) { const d = await http({ methode: 'POST', url: url + '/boite', corps: c }); s.push(d.status); if (d.status === 200) s.push((await http({ methode: 'POST', url: url + '/boite', corps: { ...c, b: d.json.b, preuve: 'non' } })).status); } assert.deepEqual(s, [200, 403, 200, 403, 200, 403, 200, 403, 200, 403, 429]); } finally { await b.fermer(); }
});
test('l\'écran : la carte tapée attend, « chercher » relie ; un achat dans l\'app fait naître un mot', async () => {
  const b = await servirNeuf({ nom: 'celui de la boîte' }); let la = false; const T = telephone(() => (la ? [{ hote: '127.0.0.1', port: b.port }] : [])), z = T.W.document.getElementById('z'), jusqua = async (f) => { for (let i = 0; i < 80; i++) { if (f()) return true; await new Promise((x) => setTimeout(x, 25)); } return false; };
  try {
    z.innerHTML = T.M.html(); T.M.brancher(z); assert.ok(await jusqua(() => z.querySelector('[data-mb-lien]'))); z.querySelector('[data-mb-lien]').value = b.carte.slice(12); z.querySelector('[data-mb-a="ajouter"]').click(); assert.ok(await jusqua(() => /Un boxion à toi/.test(z.textContent)), z.textContent); assert.match(z.textContent, /il se reliera tout seul/);
    z.querySelector('[data-mb-a="voir-boite"]').click(); assert.ok(await jusqua(() => /pas encore là/.test(z.textContent)), z.textContent); la = true; z.querySelector('[data-mb-a="voir-boite"]').click(); assert.ok(await jusqua(() => /celui de la boîte/.test(z.textContent) && !/Un boxion à toi/.test(z.textContent)), z.textContent);
    z.querySelector('[data-mb-a="savoir"]').click(); assert.ok(T.dits.includes('savoir')); la = false; const m = await T.B.naitre(); assert.match(m, /^[0-9A-HJKMNP-TV-Z]{26}$/); assert.equal(T.B.attentes().length, 1);
  } finally { T.fin(); await b.fermer(); }
});

test('le Wi-Fi coupe juste après la bonne preuve : la carte n\'est pas morte, la même preuve reçoit la même clé', async () => {
  const b = await servirNeuf({ nom: 'sous l\'orage', coupe: 2 }), T = telephone(() => [{ hote: '127.0.0.1', port: b.port }]); try { await T.B.attendre(b.carte); await T.B.ronde(); assert.deepEqual(T.dits, ['sous l\'orage']); assert.equal(T.M.adresses().length, 1); assert.equal((await T.M.liste()[0].appel('GET', '/px/boxion/list')).status, 200, 'et la clé ouvre'); } finally { T.fin(); await b.fermer(); }
});
