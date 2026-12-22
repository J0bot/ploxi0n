// ⬡ (2.0.3) les boxions de la personne (src/natif/mes-boxions.js) : ajouter, la clé qui ne va qu'à son boxion, retirer, le passage depuis l'app à un seul boxion
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { creerMesBoxions } from '../src/natif/mes-boxions.js';
import { creerFauxBoxion } from '../tools/boxion/faux-boxion.mjs';

const pause = (ms = 20) => new Promise(r => setTimeout(r, ms));
function appli({ boxion = creerMemoire(), labo = null, serveurs = {} } = {}) {
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' }), requetes = [];
  const requete = async ({ methode, url, headers, corps }) => {
    const u = new URL(url), s = serveurs[u.origin], jeton = (/^Bearer (.+)$/.exec(headers.Authorization || '') || [])[1]; requetes.push({ url, jeton });
    if (!s || s.panne === 'mort') throw new Error('refusé'); if (s.html) return { status: 200, texte: '<html>' };
    const r = s.repondre(methode, u.pathname + u.search, corps ? JSON.parse(corps) : {}, jeton); return { status: r.status, texte: JSON.stringify(r.data) };
  };
  const labo2 = labo && { actif: () => labo.la, connecte: () => labo.la, compte: () => 'Zoé 7', appel: async (m, c, x) => { labo.appels = (labo.appels || 0) + 1; if (labo.panne) throw new Error('mort'); return labo.faux.repondre(m, c, x || {}); } };
  return { W, boxion, requetes, mb: creerMesBoxions({ W, boxion, requete, labo: labo2, enLigne: () => true }) };
}

test('ajouter : là, éteint, clé refusée, pas un boxion ; et la clé ne se range pas avec la liste', async () => {
  const A = creerFauxBoxion({ id: 'A', cle: 'cle-de-A-123' }), B = creerFauxBoxion({ id: 'B', cle: 'cle-de-B-123' }); B.panne = 'mort';
  const { mb, boxion, requetes } = appli({ serveurs: { 'http://10.77.1.1:8756': A, 'http://10.77.1.2:8756': B, 'http://10.77.1.3': { html: true } } });
  await mb.redondance.enregistrer('notes', 'a', 'écrit avant tout boxion');
  assert.equal((await mb.ajouter('ploxi-boxion:http://10.77.1.1:8756#mauvaise-cle')).ok, false); assert.equal((await mb.ajouter('http://10.77.1.3#abcdefgh')).ok, false);
  assert.match((await mb.ajouter('http://boxion.exemple.org#abcdefgh')).message, /https/); assert.match((await mb.ajouter('bonjour')).message, /ploxi-boxion/); assert.equal(mb.liste().length, 0);
  assert.equal((await mb.ajouter('ploxi-boxion:http://10.77.1.1:8756#cle-de-A-123')).ok, true); assert.equal(mb.liste()[0].nom, 'A', 'il dit son nom'); const r = await mb.ajouter('ploxi-boxion:http://10.77.1.2:8756#cle-de-B-123'); assert.equal(r.ok, true); assert.match(r.message, /pas encore/);
  await pause(60); assert.equal(A.contenu('notes', 'a'), 'écrit avant tout boxion', 'il reçoit ce que le téléphone gardait déjà');
  assert.doesNotMatch(JSON.stringify(await boxion.get('redon', 'boxions')), /cle-de/, 'la liste est sans clé');
  for (const q of requetes.filter(q => q.jeton && q.jeton.startsWith('cle-de'))) assert.equal(q.jeton, q.url.startsWith('http://10.77.1.1') ? 'cle-de-A-123' : 'cle-de-B-123', 'chaque clé à son boxion');
  // relancée : les boxions sont encore là ; B revient, il a tout
  B.panne = null; const suite = appli({ boxion, serveurs: { 'http://10.77.1.1:8756': A, 'http://10.77.1.2:8756': B } }); await suite.mb.accorder({ fort: true }); assert.equal(B.contenu('notes', 'a'), 'écrit avant tout boxion');
  const id = suite.mb.liste()[0].id; await suite.mb.retirer(id); assert.equal(suite.mb.liste().length, 1); assert.equal(await boxion.get('redon-cles', id), null); assert.equal(A.contenu('notes', 'a'), 'écrit avant tout boxion', 'ce qu\'il garde reste chez lui');
});

test('la mise à jour depuis l\'app à un seul boxion, le labo mort : la file reste, et un boxion à soi reçoit tout', async () => {
  const boxion = creerMemoire(), labo = { la: true, panne: true, faux: creerFauxBoxion({ id: 'labo' }) }, A = creerFauxBoxion({ id: 'A', cle: 'cle-de-A-123' });
  for (const [k, v] of [['vu', 1], ['attend', 2]]) await boxion.put('box:notes', k, { ns: 'notes', key: k, name: k, data: v, savedAt: '2026-12-01T00:00:00Z' }); await boxion.put('box-index', 'notes', 1);
  await boxion.put('boxion-a-pousser', 'notes/attend', { ns: 'notes', key: 'attend', le: 1 });
  const { mb } = appli({ boxion, labo, serveurs: { 'https://b.exemple.org': A } }); await mb.accorder();
  assert.equal((await boxion.list('boxion-a-pousser')).length, 0); assert.equal((await mb.redondance.etat())[0].enAttente, 1);
  await mb.ajouter('https://b.exemple.org#cle-de-A-123'); await pause(60); assert.equal(A.contenu('notes', 'vu'), 1); assert.equal(A.contenu('notes', 'attend'), 2);
  labo.panne = false; await mb.accorder({ fort: true }); assert.equal(labo.faux.contenu('notes', 'attend'), 2, 'et si le labo revient, il a ce qui l\'attendait'); assert.equal(labo.faux.contenu('notes', 'vu'), 1, 'même s\'il revient vide');
});

test('les routes d\'avant (les tsoins qui remontent) passent par tous les boxions', async () => {
  const A = creerFauxBoxion({ id: 'A', cle: 'cle-de-A-123' }), { mb } = appli({ serveurs: { 'http://10.77.1.1:8756': A } }), D = mb.distant; assert.equal(D.actif(), false);
  await mb.ajouter('http://10.77.1.1:8756#cle-de-A-123'); assert.equal(D.actif(), true);
  assert.equal((await D.appel('POST', '/px/boxion/save', { ns: 'tsoins', key: 'j', data: [1] })).data.ok, true); assert.deepEqual(A.contenu('tsoins', 'j'), [1]);
  assert.deepEqual((await D.appel('GET', '/px/boxion/load?ns=tsoins&key=j')).data.data, [1]); assert.deepEqual((await D.appel('GET', '/px/boxion/load?ns=tsoins&key=rien')).data, { item: null });
  assert.deepEqual((await D.appel('GET', '/px/boxion/list?ns=tsoins')).data.items.map(x => x.key), ['j']); assert.equal((await D.appel('GET', '/fs/list')).status, 503);
});

test('⚙ › Boxions : dit où vivent les données, ajoute par le lien, demande « sûr ? » avant de retirer, et ne montre jamais une clé', async () => {
  const A = creerFauxBoxion({ id: 'A', cle: 'cle-de-A-123' }), { W, mb } = appli({ serveurs: { 'http://10.77.1.1:8756': A } }), z = W.document.createElement('div'); W.document.body.appendChild(z); z.innerHTML = mb.html(); mb.brancher(z); await pause();
  assert.match(z.textContent, /seulement là/); z.querySelector('[data-mb-lien]').value = 'ploxi-boxion:http://10.77.1.1:8756#cle-de-A-123'; z.querySelector('[data-mb-a="ajouter"]').click(); await pause(80);
  assert.match(z.textContent, /✓ ajouté/); assert.match(z.textContent, /● A.*10\.77\.1\.1:8756/); assert.match(z.textContent, /2 endroits/); assert.doesNotMatch(z.innerHTML, /cle-de-A/);
  const b = z.querySelector('[data-mb-a="retirer"]'); b.click(); await pause(); assert.equal(b.textContent, 'sûr ?'); assert.equal(mb.liste().length, 1); b.click(); await pause(40); assert.equal(mb.liste().length, 0); W.close();
});

test('câblé : le jeton du labo ne part qu\'au labo ; Android accepte http chez toi, jamais pour les serveurs connus', () => {
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), x = readFileSync(new URL('../android/app/src/main/res/xml/network_security_config.xml', import.meta.url), 'utf8');
  assert.match(m, /const httpNu = creerHttp\(window, async \(\) => \(\{\}\)\);\n {2}const mesBoxions = creerMesBoxions\(\{ W: window, boxion, requete: \(q\) => httpNu\.requete/); assert.match(m, /redondance: mesBoxions\.redondance/); assert.match(m, /mesBoxions\.demarrer\(\)/);
  assert.match(x, /cleartextTrafficPermitted="false">\s*<domain includeSubdomains="true">j0bot\.ch/); assert.match(readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8'), /networkSecurityConfig="@xml\/network_security_config"/);
});
