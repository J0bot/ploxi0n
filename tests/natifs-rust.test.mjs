// ⧉ (0.99.105) les ploxions natifs de xb labo, compilés en wasm, dans l'app ; ⧗ la machine à tsoins avec les tsoins du PC
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { adresseNatifs, ouvrirNatifs, ouRanger, chargerTsoins, attendreNatifs } from '../src/bions/natifs-rust.js';

test('le wasm des ploxions natifs est dans l\'app, et sa page expose deposer', () => {
  for (const f of ['index.html', 'ploxions_web.js', 'ploxions_web_bg.wasm']) assert.ok(existsSync(new URL('../public/natifs/' + f, import.meta.url)), f);
  assert.ok(statSync(new URL('../public/natifs/ploxions_web_bg.wasm', import.meta.url)).size > 500_000);
  const page = readFileSync(new URL('../public/natifs/index.html', import.meta.url), 'utf8');
  assert.match(page, /<canvas id="natifs">/);
  assert.match(page, /window\.natifs = \{ deposer, vider, a_envoyer, recevoir, a_garder \}/);
  assert.match(readFileSync(new URL('../public/natifs/ploxions_web.js', import.meta.url), 'utf8'), /export function deposer/);
});

test('la page s\'ouvre sur un ploxion précis et se ferme', () => {
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
  assert.equal(adresseNatifs('fractal-fractal'), 'natifs/index.html#fractal-fractal');
  const o = ouvrirNatifs({ W, id: 'pinout' });
  const f = W.document.querySelector('.px-natifs iframe');
  assert.ok(f && f.getAttribute('src').endsWith('#pinout'));
  assert.equal(W.document.querySelector('[data-tsoins]'), null, 'sans lien vers le PC, pas de bouton tsoins');
  o.fermer();
  assert.equal(W.document.querySelector('.px-natifs'), null);
});

test('les chemins du PC vont à leur place, jamais en dehors', () => {
  assert.equal(ouRanger('tsoins/mains-1.jsonl', 'SILENTBEAST'), 'chaoxion/xion/tsoins/SILENTBEAST/mains-1.jsonl');
  assert.equal(ouRanger('xion/RINCAX04/voix-2.jsonl', 'SILENTBEAST'), 'chaoxion/xion/tsoins/RINCAX04/voix-2.jsonl');
  assert.equal(ouRanger('etat/horloge-ordion.json', 'x'), 'etat/horloge-ordion.json');
  assert.equal(ouRanger('rosa/porter-etat.json', 'x'), 'rosa/porter-etat.json');
  for (const m of ['../x.jsonl', 'tsoins/../../x', 'xion/a b/x.jsonl', 'autre/x.jsonl', '', 'tsoins/a/b.jsonl']) assert.equal(ouRanger(m, 'pc'), null, m);
  assert.equal(ouRanger('tsoins/x.jsonl', 'DESKTOP 1'), 'chaoxion/xion/tsoins/DESKTOP_1/x.jsonl');
});

/** un faux PC : xb ordion lien (GET /tsoins?tout=1, GET /tsoins/<chemin>?max=) */
function fauxPC({ cle = 'k-123456789', fichiers }) {
  const vus = [];
  const requete = async ({ url, entetes }) => {
    vus.push(url);
    if (entetes['X-Xion-Cle'] !== cle) return { status: 403, texte: 'la cle du xion', json: null };
    const u = new URL(url);
    if (u.pathname === '/tsoins' && u.search === '?tout=1') return { status: 200, texte: '', json: { machine: 'SILENTBEAST', tsoins: fichiers.map(([chemin, texte, age_s]) => ({ chemin, taille: texte.length, age_s })) } };
    const c = decodeURIComponent(u.pathname.replace(/^\/tsoins\//, ''));
    const f = fichiers.find((x) => x[0] === c);
    return f ? { status: 200, texte: f[1], json: null } : { status: 404, texte: '', json: null };
  };
  return { requete, vus };
}

test('chargerTsoins : l\'état d\'abord, puis les plus récents, dans le budget', async () => {
  const pc = fauxPC({ fichiers: [['tsoins/ordion-a.jsonl', 'x'.repeat(500), 900], ['tsoins/mains-b.jsonl', 'y'.repeat(300), 10], ['xion/RINCAX04/voix-c.jsonl', 'z'.repeat(200), 50], ['etat/horloge-ordion.json', '{}', 5000]] });
  const depots = [];
  const r = await chargerTsoins({ requete: pc.requete, lien: { url: 'http://192.168.1.20:8755', cle: 'k-123456789' }, deposer: (c, t) => { depots.push([c, t.length]); return true; }, budget: 600 });
  assert.deepEqual(depots.map((d) => d[0]), ['etat/horloge-ordion.json', 'chaoxion/xion/tsoins/SILENTBEAST/mains-b.jsonl', 'chaoxion/xion/tsoins/RINCAX04/voix-c.jsonl']);
  assert.equal(r.machine, 'SILENTBEAST');
  assert.equal(r.fichiers, 3);
  assert.equal(r.laisses, 1, 'le plus ancien, au-delà du budget, reste sur le PC');
  assert.ok(pc.vus.some((u) => u.includes('?max=')));
});

test('chargerTsoins : une clé refusée le dit', async () => {
  const pc = fauxPC({ fichiers: [] });
  await assert.rejects(chargerTsoins({ requete: pc.requete, lien: { url: 'http://pc:8755', cle: 'mauvaise' }, deposer: () => true }), /clé du xion est refusée/);
  await assert.rejects(chargerTsoins({ requete: pc.requete, lien: null, deposer: () => true }), /QR du PC/);
});

test('la machine à tsoins s\'ouvre et tire les tsoins du PC dans le wasm', async () => {
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
  W.localStorage.setItem('ploxi.bion.lien', 'ploxi-bion:http://192.168.1.20:8755#k-123456789');
  const pc = fauxPC({ fichiers: [['tsoins/voix-1797000000.jsonl', '{"t":1000,"texte":"bonjour"}\n', 3]] });
  const o = ouvrirNatifs({ W, id: 'machine-a-tsoins', tsoins: true, requete: pc.requete });
  assert.ok(W.document.querySelector('[data-tsoins]'), 'avec un lien : le bouton ⧗ tsoins du PC');
  const recus = [];
  o.iframe.contentWindow.natifs = { deposer: (c, t) => { recus.push(c); return true; }, vider() {} };
  const r = await o.pret;
  assert.equal(r.fichiers, 1);
  assert.deepEqual(recus, ['chaoxion/xion/tsoins/SILENTBEAST/voix-1797000000.jsonl']);
  assert.match(W.document.querySelector('[data-etat]').textContent, /1 fichiers de SILENTBEAST/);
  o.fermer();
});

test('attendreNatifs abandonne si le wasm ne vient pas', async () => {
  const { window: W } = new JSDOM('<!doctype html><body><iframe></iframe></body>', { url: 'http://localhost/' });
  await assert.rejects(attendreNatifs(W.document.querySelector('iframe'), { W, delai: 150 }), /wasm ne s'est pas chargé/);
});

test('le pont porte les demandes du wasm au PC et rend les réponses', async () => {
  const { porterDemande, pomper } = await import('../src/bions/natifs-rust.js');
  const vus = [];
  const requete = async (o) => {
    vus.push(o);
    if (o.entetes['X-Xion-Cle'] !== 'k-123456789') return { status: 403, texte: '' };
    if (o.url.endsWith('/qwen') && o.methode === 'GET') return { status: 200, texte: 'pret' };
    if (o.url.endsWith('/qwen') && o.methode === 'POST') return { status: 200, texte: '{"choices":[{"message":{"content":"bonjour"}}]}' };
    return { status: 404, texte: '' };
  };
  const lien = { url: 'http://192.168.1.20:8755', cle: 'k-123456789' };
  assert.deepEqual(await porterDemande({ quoi: 'qwen?' }, { requete, lien }), { ok: true, texte: 'pret' });
  const q = await porterDemande({ quoi: 'qwen', corps: '{"messages":[]}' }, { requete, lien });
  assert.equal(q.ok, true);
  assert.equal(vus[1].entetes['Content-Type'], 'application/json', 'sans Content-Type, CapacitorHttp n\'écrit pas le corps');
  assert.equal(vus[1].corps, '{"messages":[]}');
  assert.match((await porterDemande({ quoi: 'qwen' }, { requete, lien: { ...lien, cle: 'non' } })).texte, /clé du xion/);
  assert.match((await porterDemande({ quoi: 'qwen' }, { requete, lien: null })).texte, /QR du PC/);
  assert.equal((await porterDemande({ quoi: 'rm -rf' }, { requete, lien })).ok, false);
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
  const boite = [{ id: 7, quoi: 'qwen?', corps: '' }], recus = [];
  const natifs = { a_envoyer: () => JSON.stringify(boite.splice(0)), recevoir: (id, ok, texte) => recus.push([id, ok, texte]) };
  const arreter = pomper({ W, natifs, requete, lien: () => lien, periode: 20 });
  await new Promise((ok) => setTimeout(ok, 120));
  arreter();
  assert.deepEqual(recus, [[7, true, 'pret']]);
});

test('ce que les ploxions gardent va dans le boxion de l\'appareil, et revient à l\'ouverture', async () => {
  const { restaurer, garder, NS_NATIFS } = await import('../src/bions/natifs-rust.js');
  const { creerMemoire } = await import('../src/boxion-local/memoire.js');
  const boxion = creerMemoire();
  const sortants = [{ chemin: 'sante/profil.json', contenu: '{"allergies":"latex"}' }, { chemin: '../evasion.json', contenu: 'x' }];
  const n1 = await garder({ boxion, natifs: { a_garder: () => JSON.stringify(sortants.splice(0)) } });
  assert.equal(n1, 1, 'le chemin qui sort du dossier est refusé');
  assert.equal(await boxion.get(NS_NATIFS, 'sante/profil.json'), '{"allergies":"latex"}');
  const deposes = [];
  assert.equal(await restaurer({ boxion, natifs: { deposer: (c, t) => { deposes.push([c, t]); return true; } } }), 1);
  assert.deepEqual(deposes, [['sante/profil.json', '{"allergies":"latex"}']]);
  await garder({ boxion, natifs: { a_garder: () => JSON.stringify([{ chemin: 'sante/profil.json', contenu: null }]) } });
  assert.equal(await boxion.get(NS_NATIFS, 'sante/profil.json'), null, '✕ effacer de cet appareil : effacé du boxion aussi');
});
