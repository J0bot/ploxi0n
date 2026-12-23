// ◈ ⟳ (2.1.0) les plugions du téléphone : le même appel partout, une phrase claire quand ça n'existe pas ; et la partie web prise chez ton boxion
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash, webcrypto } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { PLUGIONS_NATIFS, brancherPlugionsNatifs, choses } from '../src/natif/plugions-natifs.js';
import { creerMaj, lireVersion, plusRecente, preuveMaj, NATIF } from '../src/natif/maj.js';
import { creerPlugionsPage } from '../src/lot/plugions-page.js';
import { sha256 } from '../src/boxion-local/sha256.js';
import { decrire } from '../tools/boxion/version-web.mjs';
import { ICONES } from '../src/natif/icone-app.js';

const swift = readFileSync(new URL('../ios/App/App/Plugions.swift', import.meta.url), 'utf8'), app = readFileSync(new URL('../ios/App/App/AppDelegate.swift', import.meta.url), 'utf8'), J = '../android/app/src/main/java/ch/j0bot/ploxi0n/';
const java = (n) => readFileSync(new URL(J + n + '.java', import.meta.url), 'utf8'), geste = (s) => new Set([...s.matchAll(/@PluginMethod\s+(?:@SuppressWarnings\([^)]*\)\s+)?public void (\w+)/g)].map((m) => m[1]));
const gestesSwift = (n, s = swift) => { const i = s.indexOf('@objc(' + n + ')'); return i < 0 ? null : s.slice(i, i + 1500); };

test('chaque geste annoncé existe vraiment : dans le Swift, dans le Java', () => {
  for (const d of PLUGIONS_NATIFS) for (const m of d.gestes) {
    const seul = Object.entries(d.seulement || {}).find(([, l]) => l.includes(m));
    if (d.ou.includes('ios') && (!seul || seul[0] === 'ios')) { const l = /pluginMethods: \[CAPPluginMethod\] = methodes\(([^)]*)\)/.exec(gestesSwift(d.plugin))[1]; assert.ok(l.includes('"' + m + '"'), d.plugin + '.' + m + ' (déclaré)'); assert.match(swift.slice(swift.indexOf('@objc(' + d.plugin + ')')), new RegExp('@objc func ' + m + '\\(')); }
    if (d.ou.includes('android') && (!seul || seul[0] === 'android')) assert.ok(geste(java(d.plugin)).has(m), d.plugin + '.java : ' + m);
  }
  const main = java('MainActivity'); for (const d of PLUGIONS_NATIFS) { if (d.ou.includes('ios')) assert.ok(swift.includes(d.plugin + '()'), d.plugin + ' enregistré (iPhone)'); if (d.ou.includes('android')) assert.ok(main.includes(d.plugin + '.class'), d.plugin + ' enregistré (Android)'); }
});
test('Android parle comme l\'iPhone : les plugions qu\'il avait déjà ont les mêmes gestes', () => {
  const de = { PloxiContacts: 'PloxiContacts', PloxiGalerie: 'PloxiGalerie', PloxiVocal: 'PloxiVocal', PloxiOndes: 'PloxiOndes', PloxiReveil: 'PloxiReveil', PloxiPartage: 'PloxiPartage', PloxiOeil: 'PloxiOeil', PloxiVeille: 'PloxiVeille', PloxiLecteur: 'PloxiLecteur', PloxiApple: 'PloxiAppareil' };
  for (const [n, f] of Object.entries(de)) { const i = app.indexOf('@objc(' + n + ')'), noms = [...app.slice(i, app.indexOf(']\n', i)).matchAll(/CAPPluginMethod\(name: "(\w+)"/g)].map((m) => m[1]); assert.ok(noms.length, n); const g = geste(java(f)); for (const m of noms) assert.ok(g.has(m), n + '.' + m + ' manque dans ' + f + '.java'); assert.ok(java(f).includes('@CapacitorPlugin(name = "' + n + '"') && java('MainActivity').includes(f + '.class')); }
  assert.ok(java('PloxiAppareil').includes(ICONES[1][0]), 'l\'icône du xeroction');
});
test('jOSNatif : le même appel partout, une phrase quand ça n\'est pas là, jamais « not implemented »', async () => {
  const vus = [], faux = (n) => new Proxy({}, { get: (_, m) => (m === 'addListener' ? (ev, f) => { f({ quoi: 'x' }); return Promise.resolve({ remove: () => vus.push('fin ' + ev) }); } : (o) => { vus.push([n, m, o]); return Promise.resolve({ ok: 1 }); }) });
  const monde = (p, la = () => true) => { const W = { jOSNatif: { capacites: () => ['vibrer'], ecran: undefined } }; delete W.jOSNatif.ecran; brancherPlugionsNatifs({ W, charger: faux, ici: la, ou: () => p }); return W.jOSNatif; };
  const i = monde('ios'), a = monde('android'), w = monde('web', () => false), v = monde('ios', () => false);
  assert.deepEqual(await i.agenda.evenements({ debut: 1 }), { ok: 1 }); assert.deepEqual(vus[0], ['PloxiAgenda', 'evenements', { debut: 1 }]); assert.ok(i.peut('dessin') && !a.peut('dessin') && !w.peut('agenda') && i.peut('vibrer')); assert.ok(i.capacites().includes('papier'));
  await assert.rejects(a.sons.debut(), /Oreille : pas sur Android/); await a.sons.dicter({}); await assert.rejects(i.cable.appareils(), /Câble : pas sur l'iPhone/); await assert.rejects(i.ecran.infrarouge(), /pas sur l'iPhone/); await a.ecran.infrarouge({ hz: 1 }); await assert.rejects(w.agenda.evenements(), /dans l'app/); await assert.rejects(v.midi.appareils(), /plus récente/);
  let n = 0; const stop = i.capteurs.sur('mesure', () => n++); stop(); await null; await null; await null; assert.equal(n, 1); assert.ok(vus.includes('fin mesure')); assert.equal(typeof a.sons.sur('son', () => {}), 'function');
  assert.deepEqual(choses([{ id: 'accueil' }, { id: 'piano', nom: 'Piano' }]), [{ id: 'piano', titre: 'Piano', texte: 'un ploxion de ploxi0n', mots: ['piano', 'ploxi0n', 'ploxion'] }]);
});

const CLE = 'une-cle-tres-longue', sha = (b) => createHash('sha256').update(b).digest('hex');
/** un boxion qui donne la partie web, et un téléphone qui la vérifie comme le natif */
function monde({ v = '2.2.0', natif = 1, avant = {}, mentir = null, cle = CLE } = {}) {
  const d = mkdtempSync(join(tmpdir(), 'web-')); mkdirSync(join(d, 'assets')); const F = { 'index.html': '<b>' + v + '</b>', 'assets/a.js': 'neuf ' + v, 'gros.wasm': 'inchangé' }; for (const n in F) writeFileSync(join(d, n), F[n]);
  const texte = decrire(d, { v, natif, notes: ['une nouveauté'], le: 1 }), par = new Map(Object.values(F).map((x) => [sha(x), Buffer.from(x).toString('base64')])), demandes = [];
  const boxion = { nom: 'le mien', empreinte: () => sha256(CLE), appel: async (m, c) => { demandes.push(c); const u = new URL(c, 'http://b'); if (u.pathname === '/px/boxion/ploxi0n') return { status: 200, data: { version: texte, preuve: await preuveMaj(await sha256(cle), u.searchParams.get('defi'), texte) } }; const h = u.pathname.split('/').pop(); return par.has(h) ? { status: 200, data: { base64: mentir || par.get(h) } } : { status: 404, data: null }; } };
  const T = { natif: NATIF, id: '', confirme: true, ratee: '', garde: {}, active: null }, plugin = {
    etat: async () => ({ natif: T.natif, id: T.id, confirme: T.confirme, ratee: T.ratee }), preparer: async ({ id, fichiers }) => { T.f = fichiers; return { manquants: Object.keys(fichiers).filter((n) => sha(avant[n] || '') !== fichiers[n]) }; },
    ecrire: async ({ nom, base64 }) => { const o = Buffer.from(base64, 'base64'); if (sha(o) !== T.f[nom]) throw new Error('ce fichier n\'est pas celui annoncé : ' + nom); T.garde[nom] = o.toString(); }, activer: async ({ id }) => { T.id = id; T.confirme = false; }, confirmer: async () => { T.confirme = true; }, revenir: async () => { T.id = ''; } };
  return { boxion, T, plugin, F, demandes, M: (version = '2.1.0', l = [boxion]) => creerMaj({ plugin, boxions: () => l, version, crypto: webcrypto }) };
}
test('une version plus récente chez ton boxion : prise, vérifiée, gardée quand elle a démarré ; ce qui n\'a pas changé ne voyage pas', async () => {
  assert.ok(plusRecente('2.1.10', '2.1.9') && !plusRecente('2.1.0', '2.1.0') && !plusRecente('1.9.9', '2.0.0'));
  const m = monde({ avant: { 'gros.wasm': 'inchangé' } }), M = m.M(), t = await M.chercher(); assert.deepEqual([t.v, t.boxion, t.possible, t.notes], ['2.2.0', 'le mien', true, ['une nouveauté']]); let p = null; await M.installer(t, (x) => { p = x; });
  assert.deepEqual(Object.keys(m.T.garde).sort(), ['assets/a.js', 'index.html']); assert.ok(p.fait === p.total && p.n === 2); assert.equal(m.T.id, t.id); assert.equal(await M.confirmer(), true); assert.ok(m.T.confirme); assert.equal(await M.confirmer(), false); assert.equal(await M.chercher(), null, 'c\'est déjà elle'); assert.ok(!m.demandes.join().includes(CLE));
});
test('jamais en arrière, jamais d\'un inconnu, jamais celle qui a raté, jamais un fichier changé en route', async () => {
  assert.equal(await monde({ v: '2.0.9' }).M().chercher(), null); assert.equal(await monde({ v: '2.1.0' }).M().chercher(), null); assert.equal(await monde({ cle: 'une-autre' }).M().chercher(), null, 'il ne prouve pas');
  const r = monde(), t = await r.M().chercher(); r.T.ratee = t.id; assert.equal(await r.M().chercher(), null); const x = monde({ mentir: Buffer.from('méchant').toString('base64') }), y = await x.M().chercher(); await assert.rejects(x.M().installer(y), /pas celui annoncé/); assert.equal(x.T.id, '');
  const n = monde({ natif: 2 }), z = await n.M().chercher(); assert.equal(z.possible, false); await assert.rejects(n.M().installer(z), /nouveau build/);
  const m = monde(), labo = { nom: 'le labo', appel: async () => assert.fail('le labo n\'est pas à toi') }; assert.equal(await m.M('2.1.0', [labo]).chercher(), null);
  for (const f of ['../a', '/a', 'a//b', 'a\\b', './a']) assert.equal(lireVersion(JSON.stringify({ v: '1.0.0', fichiers: { 'index.html': ['0'.repeat(64), 1], [f]: ['0'.repeat(64), 1] } })), null, f); assert.equal(lireVersion('{'), null);
});
test('la page : un essai par plugion, l\'erreur en clair, la mise à jour en deux gestes', async () => {
  const W = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true }).window, m = monde(), M = m.M(), la = (id, essai) => ({ id, g: '◈', nom: id, fait: 'f', x: {}, essai, raison: () => '' });
  const P = creerPlugionsPage({ W, maj: M, version: '2.1.0', liste: [la('a', async () => 'bien'), la('b', async () => { throw new Error('refusé'); }), { ...la('c'), raison: () => 'c : pas sur Android' }] }), h = W.document.createElement('div'); W.document.body.appendChild(h); const v = P.mount(h), q = (s) => h.querySelector(s), att = async (f) => { for (let i = 0; i < 100 && !f(); i++) await new Promise((r) => setTimeout(r, 5)); assert.ok(f()); };
  assert.equal(q('[data-pn="c"]'), null); q('[data-pn="a"]').click(); q('[data-pn="b"]').click(); await att(() => /✓ bien/.test(q('[data-pn-dit="a"]').textContent) && /⚠ refusé/.test(q('[data-pn-dit="b"]').textContent));
  q('[data-pn-a]').click(); await att(() => /2\.2\.0 chez le mien/.test(q('[data-pn-maj]').textContent)); assert.equal(m.T.id, '', 'rien sans le deuxième geste'); await att(() => !q('[data-pn-a]').disabled); q('[data-pn-a="prendre"]').click(); await att(() => m.T.id); v.unmount(); W.close();
});
