// ⬡ (2.2.1) plusieurs labos (src/natif/labos.js) : l'un tombe, l'autre sert ; les mêmes documents partout ; ton jeton ne va que chez un vrai labo
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { creerLabos, LABOS, rejouable } from '../src/natif/labos.js';
import { creerMur } from '../src/natif/mur-labo.js';
import { creerMesBoxions } from '../src/natif/mes-boxions.js';
import { creerCompte } from '../src/natif/compte.js';
import { creerConnexionLabo } from '../src/natif/connexion-labo.js';
import { installerImages } from '../src/natif/images.js';
import { cheminWiki } from '../src/app/wiki-natif.js';
import { creerFauxBoxion } from '../tools/boxion/faux-boxion.mjs';
const [A, B, C] = LABOS, JETON = 'jeton-du-compte';

/** des serveurs derrière le pont natif : { [origine]: { faux, panne: null|'mort'|503|'muet', nexus, route } } */
function monde(serveurs, { ouvert = true, stockage = {} } = {}) {
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'https://localhost/' }), partis = [], h = { t: Date.now() }; for (const k in stockage) W.localStorage.setItem(k, stockage[k]);
  W.Capacitor = { isNativePlatform: () => true, nativePromise: async (p, m, o) => {
    const u = new URL(o.url), s = serveurs[u.origin], methode = (o.method || (m === 'request' ? 'GET' : m)).toUpperCase(), jeton = (/^Bearer (.+)$/.exec((o.headers || {}).Authorization || '') || [])[1]; partis.push({ o: u.origin, methode, p: u.pathname + u.search, jeton, h: o.headers });
    if (!s || s.panne === 'mort') throw new Error('refusé'); if (s.panne === 'muet') return new Promise(() => {}); if (typeof s.panne === 'number') return { status: s.panne, data: '<html>', headers: {} };
    if (s.nexus) return { status: 404, data: '{"ok":false}', headers: {} };
    if (u.pathname === '/api/app/moi') return jeton === s.faux.cle ? { status: 200, data: JSON.stringify({ compte: { nom: 'Zoé' } }), headers: {} } : { status: 401, data: '{"message":"Unauthenticated."}', headers: {} };
    if (s.route && s.route[u.pathname]) return s.route[u.pathname](methode);
    if (!u.pathname.startsWith('/px/boxion/')) return { status: 200, data: 'chez ' + u.origin, headers: {} };
    const r = s.faux.repondre(methode, u.pathname + u.search, o.data || {}, jeton); return { status: r.status, data: JSON.stringify(r.data), headers: {} };
  } };
  const labos = creerLabos({ W, lent: 60, delai: 40, sursis: 20, patience: 200, maintenant: () => h.t }), mur = creerMur({ W, ouvert, labos });
  const lire = (chemin, methode = 'GET', o = {}) => W.Capacitor.nativePromise('CapacitorHttp', 'request', { url: A + chemin, method: methode, headers: { Authorization: 'Bearer ' + JETON }, ...o });
  return { W, partis, labos, mur, lire, serveurs, passer: (ms) => { h.t += ms; } };
}
const labo = (o = {}) => ({ faux: creerFauxBoxion({ id: o.id || 'L', cle: o.cle || JETON, style: 'php' }), panne: null, ...o });

test('ce qu\'on peut refaire ailleurs : lire ; jamais un message envoyé, ni un document (il attend dans sa file)', () => {
  for (const [m, u] of [['GET', '/wiki'], ['HEAD', '/x'], ['POST', '/api/app/media']]) assert.equal(rejouable(m, A + u), true, u);
  for (const [m, u] of [['POST', '/coord'], ['POST', '/fs/write'], ['DELETE', '/x'], ['POST', '/api/app/jeton'], ['POST', '/api/app/bother/envoyer'], ['POST', '/px/boxion/save'], ['POST', '/px/boxion/del']]) assert.equal(rejouable(m, A + u), false, u);
});
test('le labo tombe : la lecture arrive quand même, d\'un autre ; il revient : il reprend ; et on s\'en souvient au prochain lancement', async () => {
  const m = monde({ [A]: labo(), [B]: labo() }); assert.equal((await m.lire('/wiki')).data, 'chez ' + A); assert.equal(m.partis.length, 1, 'tout va bien : rien de plus sur le réseau');
  for (const panne of ['mort', 503, 'muet']) { m.serveurs[A].panne = panne; m.passer(10e3); assert.equal((await m.lire('/wiki')).data, 'chez ' + B, String(panne)); assert.equal(m.labos.courant(), B); assert.equal(m.labos.vers(A + '/img/a.png'), B + '/img/a.png'); assert.equal(m.labos.vers(A + '.exemple.org/x'), A + '.exemple.org/x');
    const suite = monde(m.serveurs, { stockage: { 'ploxi0n.labos': m.W.localStorage.getItem('ploxi0n.labos') } }); assert.equal((await suite.lire('/x')).data, 'chez ' + B, 'relancée : tout de suite chez l\'autre');
    m.serveurs[A].panne = null; m.passer(10e3); await m.labos.revenir(); assert.equal(m.labos.courant(), A); }
});
test('une route en panne n\'est pas un labo en panne ; un envoi raté n\'est pas refait ailleurs', async () => {
  const m = monde({ [A]: labo({ route: { '/cassee': () => ({ status: 503, data: 'x', headers: {} }) } }), [B]: labo() }); assert.equal((await m.lire('/cassee')).status, 503); assert.equal(m.labos.courant(), A);
  m.serveurs[A].panne = 'mort'; m.passer(10e3); await assert.rejects(m.lire('/coord', 'POST'), /refusé/); assert.equal(m.partis.filter((x) => x.p === '/coord' && x.o === B).length, 0, 'pas en double'); assert.equal((await m.lire('/coord', 'POST')).data, 'chez ' + B, 'le suivant part au bon endroit');
});
test('personne ne répond, et un nom reste muet : on n\'attend qu\'une fois ; un muet ne retarde pas celui qui répond', async () => {
  const n = monde({ [A]: labo({ panne: 'mort' }), [B]: labo({ panne: 'mort' }), [C]: labo({ panne: 'muet' }) }); await assert.rejects(n.lire('/x'), /refusé/); assert.equal(n.labos.courant(), A); await new Promise((r) => setTimeout(r, 700)); n.passer(5e3); const k = n.partis.length, t = Date.now(); for (let i = 0; i < 5; i++) await assert.rejects(n.lire('/x'), /refusé/); assert.equal(n.partis.length - k, 5, 'aucune sonde de plus'); assert.ok(Date.now() - t < 40);
  const m = monde({ [A]: labo({ panne: 'mort' }), [B]: labo(), [C]: labo({ panne: 'muet' }) }), t1 = Date.now(); assert.equal((await m.lire('/x')).data, 'chez ' + B); assert.ok(Date.now() - t1 < 150, (Date.now() - t1) + ' ms');
});
test('ton jeton ne va jamais chez un Nexus ni une machine qui n\'est pas un labo ; la sonde ne dit rien de toi', async () => {
  const m = monde({ [A]: labo({ panne: 'mort' }), [B]: { nexus: true }, [C]: labo() }); assert.equal((await m.lire('/wiki')).data, 'chez ' + C); const s = m.partis.filter((x) => x.p === '/api/app/moi'); assert.ok(s.length >= 2); assert.ok(s.every((x) => !x.jeton)); assert.equal(m.partis.filter((x) => x.o === B && x.jeton).length, 0);
  assert.ok(m.partis.every((x) => !JSON.stringify(x.h || {}).includes('X-Px-Labo'))); assert.ok(LABOS.every((x) => /^https:\/\/([a-z]+\.)?(j0bot\.ch|xerboxion\.org)$/.test(x)));
  // C servait, il devient un Nexus ; et l'app relancée sur un remplaçant dont on se souvient, devenu un Nexus lui aussi
  m.serveurs[C] = { nexus: true }; m.passer(601e3); const k = m.partis.length; await assert.rejects(m.lire('/wiki')); assert.equal(m.partis.slice(k).filter((x) => x.jeton && x.o !== A).length, 0);
  const r = monde({ [A]: labo(), [C]: { nexus: true } }, { stockage: { 'ploxi0n.labos': JSON.stringify({ courant: C }) } }); assert.equal((await r.lire('/wiki')).data, 'chez ' + A); assert.equal(r.partis.filter((x) => x.o === C && x.jeton).length, 0);
});
test('le mur d\'abord : fermé, rien de toi ne part ; un boxion à toi sous le nom du labo garde sa clé ; sans labos (App Store), la porte est celle d\'avant', async () => {
  const m = monde({ [A]: labo({ panne: 'mort' }), [B]: labo() }, { ouvert: false }); await assert.rejects(m.lire('/px/boxion/save', 'POST'), /retenu/); assert.equal(m.partis.length, 0); assert.equal((await m.lire('/px/registry.json')).data, 'chez ' + B); assert.ok(m.partis.every((x) => !x.jeton));
  m.mur.exempter(() => [A + '/mon-boxion']); const k = m.partis.length; await assert.rejects(m.lire('/mon-boxion/px/boxion/load?ns=n&key=a'), /refusé/); assert.deepEqual(m.partis.slice(k).map((x) => x.o), [A]);
  const v = creerLabos({ W: m.W, liste: [] }); assert.equal(v.vers(A + '/x'), A + '/x'); assert.deepEqual(v.etat(), []); assert.equal(await v.porter(A + '/x', 'GET', async (u) => u), A + '/x'); v.demarrer();
});

/** l'app : les documents du compte, branchés comme dans main.js */
function appli(serveurs, { boxion = creerMemoire(), stockage = {}, etat = { ouvert: true, compte: 'Zoé', depuis: 0 } } = {}) {
  const m = monde(serveurs, { stockage }), appelA = async (o, methode, chemin, corps) => { const r = await m.W.Capacitor.nativePromise('CapacitorHttp', 'request', { url: o + chemin, method: methode, headers: { Authorization: 'Bearer ' + JETON, ...(o !== A ? { 'X-Px-Labo': 'direct' } : {}) }, data: corps }); let data = null; try { data = JSON.parse(r.data); } catch (e) { /* */ } return { status: r.status, data }; };
  const L = { labos: m.labos, actif: () => etat.ouvert, connecte: () => etat.ouvert, coupe: () => !etat.ouvert, compte: () => etat.compte, depuis: async () => etat.depuis, appelA, appel: (...a) => appelA(A, ...a) };
  const mb = creerMesBoxions({ W: m.W, boxion, requete: async () => { throw new Error('non'); }, labo: L, enLigne: () => true }); return { ...m, boxion, etat, mb, R: mb.redondance, fort: async (n = 1) => { for (let i = 0; i < n; i++) await mb.accorder({ fort: true }); } };
}
const cles = (f) => [...f.docs.keys()].filter((k) => !/temoin/.test(k)).sort(), dodo = (ms) => new Promise((r) => setTimeout(r, ms));
/** le labo x tombe, l'app s'en aperçoit */
const tombe = async (a, x) => { x.panne = 'mort'; a.passer(10e3); await a.lire('/wiki').catch(() => {}); }, revient = async (a, x) => { x.panne = null; a.passer(10e3); await a.labos.revenir(); };

test('deux noms, la même machine : le nom qui tombe ne coupe rien, ne renvoie rien, et ⚙ le dit', async () => {
  const un = labo(), a = appli({ [A]: un, [B]: { ...un } }); for (let i = 0; i < 6; i++) await a.R.enregistrer('notes', 'x' + i, i); await a.fort(2); await a.mb.comparerLabos(); assert.equal(a.labos.sorte(B), 'meme'); assert.equal(a.mb.liste().length, 1);
  a.serveurs[A] = { ...un, panne: 'mort' }; a.passer(10e3); await a.lire('/wiki'); const k = a.partis.length; await a.fort(); assert.ok(a.partis.slice(k).filter((x) => /save/.test(x.p)).length <= 1, 'seulement la marque'); await a.R.enregistrer('notes', 'y', 2); assert.equal(un.faux.contenu('notes', 'y'), 2); assert.match(a.mb.liste()[0].nom, /www\.xerboxion\.org/);
  un.faux.repondre('POST', '/px/boxion/del', { ns: 'notes', key: 'x1' }, JETON); await a.fort(2); assert.equal(await a.R.charger('notes', 'x1'), null, 'effacé d\'un autre appareil : suivi, pas recréé'); assert.equal(un.faux.contenu('notes', 'x1'), undefined);
});
test('un vrai deuxième labo : le premier meurt, l\'autre reçoit tout ce que garde ce téléphone ; le premier revient, il rattrape ; les deux ont la même chose', async () => {
  const x = labo({ id: 'X' }), y = labo({ id: 'Y' }), a = appli({ [A]: x, [B]: y }); for (const k of ['a', 'b', 'café.v1']) await a.R.enregistrer('notes', k, 'v1'); await a.fort(2); await a.mb.comparerLabos(); assert.equal(a.labos.sorte(B), 'autre'); assert.equal(y.faux.docs.size, 0, 'tant que le premier sert, rien ne part ailleurs');
  await tombe(a, x); await a.fort(2); assert.equal(y.faux.contenu('notes', 'café.v1'), 'v1'); await dodo(1100); await a.R.enregistrer('notes', 'pendant', 'la panne'); await a.R.enregistrer('notes', 'café.v1', 'v2'); await a.R.effacer('notes', 'b'); await a.fort(); assert.equal(y.faux.contenu('notes', 'pendant'), 'la panne'); assert.equal(y.faux.contenu('notes', 'café.v1'), 'v2');
  const n = appli({ [A]: x, [B]: y }); await n.lire('/wiki'); assert.equal((await n.R.charger('notes', 'pendant')).data, 'la panne', 'un téléphone neuf le retrouve');
  await revient(a, x); assert.equal(a.labos.courant(), A); await a.fort(2); assert.equal(x.faux.contenu('notes', 'pendant'), 'la panne'); assert.equal(x.faux.contenu('notes', 'café.v1'), 'v2'); assert.equal(x.faux.contenu('notes', 'b'), undefined, 'effacé pendant la panne'); assert.deepEqual(cles(x.faux), cles(y.faux)); assert.equal((await a.R.charger('notes', 'pendant')).data, 'la panne');
});
test('une copie d\'hier prend le relais sous le même nom, puis l\'original revient, encore plus avancé : aucune note neuve n\'est crue effacée', async () => {
  const x = labo({ id: 'X' }), y = labo({ id: 'Y' }), a = appli({ [A]: x }); await a.R.enregistrer('notes', 'n', 'hier'); await a.fort(2); y.faux.restaurer(x.faux.sauvegarde()); await dodo(1100); await a.R.enregistrer('notes', 'n', 'aujourd\'hui'); await a.fort(6);
  a.serveurs[B] = y; await tombe(a, x); await a.fort(); assert.equal(y.faux.contenu('notes', 'n'), 'aujourd\'hui'); await a.R.enregistrer('notes', 'neuve', 'pendant'); await a.fort(9); await revient(a, x); await a.fort(2);
  assert.equal((await a.R.charger('notes', 'neuve')).data, 'pendant'); assert.equal(x.faux.contenu('notes', 'neuve'), 'pendant'); assert.equal(x.faux.contenu('notes', 'n'), 'aujourd\'hui'); await tombe(a, x); await a.fort(); assert.equal((await a.R.charger('notes', 'neuve')).data, 'pendant'); assert.equal(y.faux.contenu('notes', 'neuve'), 'pendant');
});
test('un labo qui ne connaît pas ton compte : il ne reçoit rien, ne cache rien, ne te déconnecte pas, et passe en dernier', async () => {
  const x = labo(), y = labo({ cle: 'un-autre-compte' }), z = labo({ panne: 'mort' }), a = appli({ [A]: x, [B]: y, [C]: z }), boxion = a.boxion; await a.R.enregistrer('notes', 'x', 1); await a.fort(); await tombe(a, x); assert.equal(a.labos.courant(), B); await a.fort();
  assert.equal(a.labos.sorte(B), 'refus'); assert.equal(y.faux.docs.size, 0); assert.equal((await a.R.charger('notes', 'x')).data, 1); z.panne = null; await revient(a, x); await tombe(a, x); assert.equal(a.labos.courant(), C, 'celui qui te connaît d\'abord'); a.labos.compteChange(); assert.equal(a.labos.sorte(B), '');
  // le compte se vérifie, se donne et se rend chez un seul et même labo
  const vus = [], W2 = { fetch: async (u, o) => { vus.push([o.method || 'GET', u, (o.headers || {})['X-Px-Labo']]); if (/\/jeton$/.test(u)) { faux.sert = A; return { status: 200, json: async () => ({ jeton: 'j2', compte: { nom: 'Zoé' } }) }; } throw new Error('mort'); }, open() {}, crypto: globalThis.crypto }, faux = { sert: B, courant: () => faux.sert, compteChange() {} };
  await boxion.put('compte', 'courant', { jeton: JETON, compte: { nom: 'Zoé' } }); const c = creerCompte({ W: W2, boxion, http: null, labos: faux }); await c.pret; await c.rafraichir(); assert.equal(c.etat().connecte, true); assert.deepEqual(vus.pop(), ['GET', A + '/api/app/moi', 'direct']);
  await c.connecter(); await c.recevoirCode('code'); assert.deepEqual(vus.pop(), ['POST', B + '/api/app/jeton', 'direct']); assert.equal((await boxion.get('compte', 'courant')).chez, B, 'même si le premier est revenu entre-temps'); await c.rafraichir(); assert.equal(vus.pop()[1], B + '/api/app/moi'); await c.deconnecter(); assert.equal(vus.pop()[1], B + '/api/app/deconnexion');
});
test('rallumé après une coupure : ce qui a été écrit entre-temps reste visible, et le labo le reçoit ; les notes d\'un autre compte, non', async () => {
  const x = labo(), etat = { ouvert: true, compte: 'Zoé', depuis: 0 }, a = appli({ [A]: x }, { etat }); await a.R.enregistrer('notes', 'avant', 1); await a.fort(); const v221 = async (k, d, le) => { await a.boxion.put('box:notes', k, { ns: 'notes', key: k, name: k, data: d, savedAt: new Date(le).toISOString() }); };
  // écrit par une version d'avant, le labo coupé : rien n'a été mis de côté
  await v221('coupure', 'sans labo', Date.now()); assert.equal(await a.R.charger('notes', 'coupure'), null, 'le défaut d\'avant : caché, parce que le labo ne le connaît pas'); await a.mb.rejoindre(); assert.equal((await a.R.charger('notes', 'coupure')).data, 'sans labo'); assert.equal(x.faux.contenu('notes', 'coupure'), 'sans labo');
  // Max se connecte sur le même téléphone, où Zoé a écrit une note hors du labo
  const T = Date.now(); await v221('a-zoe', 'secret', T - 60e3); await v221('a-max', 'à lui', T + 1); etat.compte = 'Max'; etat.depuis = T; const max = labo(); a.serveurs[A] = max; await a.fort(); await a.mb.rejoindre(); assert.equal(max.faux.contenu('notes', 'a-zoe'), undefined); assert.equal(max.faux.contenu('notes', 'a-max'), 'à lui');
});
test('les liens, le wiki, les adresses signées', async () => {
  const L = { courant: () => B, vers: (u) => (u.startsWith(A) ? B + u.slice(A.length) : u), canonique: (u) => (u.startsWith(B) ? A + u.slice(B.length) : u.startsWith(C + '/') ? A + u.slice(C.length) : u) }, demandes = [];
  const x = creerConnexionLabo({ requete: async (q) => { demandes.push(q.url); return { status: 200, texte: '{"passe":"abcdefghijklmnopqrst"}' }; }, connecte: () => true, labos: L });
  assert.equal(await x.emballer(C + '/boxion'), C + '/boxion', 'une page publique garde son adresse'); assert.match(await x.emballer(A + '/home'), /^https:\/\/www\.xerboxion\.org\/app\/entrer\?passe=/); assert.match(await x.emballer(B + '/home'), /^https:\/\/www\.xerboxion\.org\/app\/entrer/);
  assert.equal(cheminWiki(B + '/wiki/tsoin', A, L.canonique), '/wiki/tsoin'); assert.equal(cheminWiki('/wiki/tsoin', A, L.canonique), '/wiki/tsoin'); assert.equal(cheminWiki('https://exemple.org/wiki/x', A, L.canonique), null);
  const { window: W } = new JSDOM('<!doctype html><body></body>', { url: 'https://localhost/' }); installerImages({ W, labos: L }); W.document.body.innerHTML = '<img id="a" src="' + A + '/img/x.png"><img id="b" src="' + A + '/fs/read?path=x&signature=abc"><img id="c" src="/img/y.png">'; await dodo(20);
  assert.deepEqual(['a', 'b', 'c'].map((i) => W.document.getElementById(i).getAttribute('src')), [B + '/img/x.png', A + '/fs/read?path=x&signature=abc', B + '/img/y.png']); W.close();
});
test('câblé : la porte connaît les labos, la version App Store n\'en a aucun, et rallumer rejoint', () => {
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); assert.match(m, /const labos = MAGASIN \? null : creerLabos\(\{ W: window, liste: accesConnu\(window\) \? LABOS : PUBLICS \}\);[^\n]*\nconst mur = creerMur\(\{ W: window, ferme: MAGASIN, labos, sansLabo: /); assert.match(m, /if \(!avant && modeConnecte && compte\.etat\(\)\.connecte\) mesBoxions\.rejoindre\(\)/); assert.match(m, /creerCompte\(\{ boxion, http: creerHttp\(window\), labos, portier: acces \}\)/); assert.doesNotMatch(m, /SOURCE \+ '\/healthz'/); assert.match(m, /coupe: \(\) => !modeConnecte && !!\(compteRef/);
});
