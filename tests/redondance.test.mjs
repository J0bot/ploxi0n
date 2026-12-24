// ⬡ (2.0.3) LA REDONDANCE (src/boxion-local/redondance.js ; RS-7 22.12 : « je veux faire des tests de redondance ») : on tue, on vide, on remplace,
// on restaure de vieux boxions, on écrit de deux téléphones à la fois ; rien ne se perd, et tout finit d'accord.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { creerRedondance, empreinte, assainir, adresseBoxion } from '../src/boxion-local/redondance.js';
import { creerFauxBoxion } from '../tools/boxion/faux-boxion.mjs';

function monde({ n = 2, tout = true, delai = 40, styles = ['rust', 'php'] } = {}) {
  const h = { t: Date.UTC(2026, 11, 22, 8) }, horloge = () => h.t;
  const B = Array.from({ length: n }, (_, i) => creerFauxBoxion({ id: 'b' + i, tout, horloge, style: styles[i % styles.length] }));
  const telephone = (boxion = creerMemoire({ horloge }), liste = B) => Object.assign(creerRedondance({ boxion, boxions: () => liste.map(b => b.client()), maintenant: horloge, delai }), { boxion });
  return { h, B, telephone, passer: (ms) => { h.t += ms; } };
}
const data = async (p) => { const d = await p; return d ? d.data : d; };
const calmer = () => new Promise(r => setTimeout(r, 5));

test('l\'empreinte ne voit que le contenu : ni l\'ordre des clés (Rust), ni {} devenu [] (PHP)', () => {
  assert.equal(empreinte({ b: 1, a: { d: [], c: 'é' } }), empreinte({ a: { c: 'é', d: {} }, b: 1 }));
  assert.notEqual(empreinte({ a: 1 }), empreinte({ a: '1' })); assert.notEqual(empreinte([1, 2]), empreinte([2, 1])); assert.equal(empreinte(undefined), empreinte(null));
  assert.equal(assainir('carte é', 40), 'carte__'); assert.equal(assainir('0', 40), 'x'); assert.equal(assainir('A-b_9', 40), 'A-b_9');
});

test('le lien d\'un boxion : https partout, http seulement chez toi, la clé derrière le #', () => {
  assert.deepEqual(adresseBoxion('ploxi-boxion:http://10.77.3.4:8756#abcdefgh12'), { url: 'http://10.77.3.4:8756', cle: 'abcdefgh12' });
  assert.deepEqual(adresseBoxion('https://boxion.exemple.org/b/#abcdefgh12'), { url: 'https://boxion.exemple.org/b', cle: 'abcdefgh12' });
  assert.ok(adresseBoxion('http://boxion.local:80#abcdefgh12')); assert.ok(adresseBoxion('http://172.20.1.1#abcdefgh12'));
  for (const x of ['http://exemple.org#abcdefgh12', 'http://172.40.1.1#abcdefgh12', 'http://10.1.2.3.exemple.org#abcdefgh12', 'https://exemple.org', 'https://exemple.org#court', 'https://exemple.org?cle=abcdefgh12#abcdefgh12', 'https://u:p@exemple.org#abcdefgh12', 'ftp://10.0.0.1#abcdefgh12']) assert.equal(adresseBoxion(x), null, x);
});

test('sans aucun boxion, tout marche sur le téléphone', async () => {
  const { telephone } = monde(); const t = telephone(undefined, []);
  const r = await t.enregistrer('notes', 'a', { x: 1 }); assert.equal(r.ok, true); assert.equal(r.enAttente, undefined);
  assert.deepEqual(await data(t.charger('notes', 'a')), { x: 1 }); assert.deepEqual((await t.lister('notes')).map(x => x.key), ['a']);
  await t.effacer('notes', 'a'); assert.equal(await t.charger('notes', 'a'), null);
});

test('chaque écriture part dans tous les boxions ; un mort la reçoit à son retour', async () => {
  const m = monde(), [A, B] = m.B, t = m.telephone(); B.panne = 'mort';
  const r = await t.enregistrer('notes', 'a', { x: 1 }); await calmer();
  assert.equal(r.copies, 1); assert.equal(r.enAttente, true); assert.deepEqual(A.contenu('notes', 'a'), { x: 1 }); assert.equal(B.contenu('notes', 'a'), undefined);
  B.panne = null; t.reveiller(); await t.pousser(); assert.deepEqual(B.contenu('notes', 'a'), { x: 1 });
  assert.deepEqual((await t.etat()).map(e => [e.vivant, e.enAttente]), [[true, 0], [true, 0]]);
});

test('le premier boxion meurt pour toujours : le deuxième a tout, un téléphone neuf retrouve tout', async () => {
  const m = monde(), [A] = m.B, t = m.telephone(); for (let i = 0; i < 12; i++) await t.enregistrer('notes', 'k' + i, { i }); await calmer(); await t.pousser();
  A.panne = 'mort'; const neuf = m.telephone();
  for (let i = 0; i < 12; i++) assert.deepEqual(await data(neuf.charger('notes', 'k' + i)), { i });
  assert.equal((await neuf.lister('notes')).length, 12);
});

test('un mort ne fait attendre qu\'une fois : ensuite on ne lui parle plus, puis on réessaie', async () => {
  const m = monde({ n: 1 }), [A] = m.B, t = m.telephone(); await t.enregistrer('n', 'a', 1); A.panne = 'muet';
  const t0 = Date.now(); assert.equal(await data(t.charger('n', 'a')), 1); assert.ok(Date.now() - t0 >= 30);
  const n = A.appels, t1 = Date.now(); for (let i = 0; i < 50; i++) await t.charger('n', 'a'); assert.equal(A.appels, n, 'plus une requête'); assert.ok(Date.now() - t1 < 200);
  A.panne = null; m.passer(16e3); await t.charger('n', 'a'); assert.ok(A.appels > n, 'après 15 s, on réessaie');
});

test('un boxion VIDÉ, ou un neuf à la même adresse : rien ne disparaît, il reçoit tout', async () => {
  const m = monde({ n: 1 }), [A] = m.B, t = m.telephone(); for (let i = 0; i < 5; i++) await t.enregistrer('n', 'k' + i, i); await t.reconcilierTout();
  A.vider(); assert.equal(await data(t.charger('n', 'k3')), 3, 'le téléphone garde le sien'); await t.pousser();
  for (let i = 0; i < 5; i++) assert.equal(A.contenu('n', 'k' + i), i); assert.equal((await t.corbeille()).length, 0);
});

test('une VIEILLE SAUVEGARDE restaurée : les anciennes versions ne reviennent pas, les documents qui lui manquent repartent', async () => {
  const m = monde({ n: 1 }), [A] = m.B, t = m.telephone(); await t.enregistrer('n', 'a', 'vieux'); await t.reconcilierTout(); const sauvegarde = A.sauvegarde();
  m.passer(3600e3); await t.enregistrer('n', 'a', 'neuf'); await t.enregistrer('n', 'b', 'créé après'); await t.reconcilierTout(); m.passer(60e3);
  A.restaurer(sauvegarde); assert.equal(await data(t.charger('n', 'a')), 'neuf'); assert.equal(await data(t.charger('n', 'b')), 'créé après');
  t.reveiller(); await t.reconcilierTout(); assert.equal(A.contenu('n', 'a'), 'neuf'); assert.equal(A.contenu('n', 'b'), 'créé après');
});

test('un téléphone neuf, le premier boxion neuf aussi : il va chercher chez le deuxième', async () => {
  const m = monde(), [A, B] = m.B, t = m.telephone(undefined, [B]); await t.enregistrer('n', 'a', 1); assert.equal(A.contenu('n', 'a'), undefined);
  const neuf = m.telephone(); assert.equal(await data(neuf.charger('n', 'a')), 1); await neuf.pousser(); assert.equal(A.contenu('n', 'a'), 1, 'et le premier le reçoit');
});

test('ce qu\'on a effacé ne ressuscite pas d\'une vieille sauvegarde', async () => {
  const m = monde({ n: 1 }), [A] = m.B, t = m.telephone(); await t.enregistrer('n', 'a', 1); await t.reconcilierTout(); const vieille = A.sauvegarde(); await t.effacer('n', 'a'); A.restaurer(vieille);
  assert.equal(await t.charger('n', 'a'), null); await t.pousser(); assert.equal(A.contenu('n', 'a'), undefined); await t.enregistrer('n', 'a', 1); assert.equal(await data(t.charger('n', 'a')), 1, 'le réécrire, si');
});

test('une suppression faite d\'un autre appareil est suivie, partout, et reste dans la corbeille', async () => {
  const m = monde(), [A, B] = m.B, t1 = m.telephone(), t2 = m.telephone(); await t1.enregistrer('n', 'a', 1); await calmer(); await t1.pousser(); await t2.charger('n', 'a'); await t1.reconcilierTout(); await t2.reconcilierTout();
  await t2.effacer('n', 'a'); await calmer(); assert.equal(A.contenu('n', 'a'), undefined); assert.equal(B.contenu('n', 'a'), undefined);
  assert.equal(await t1.charger('n', 'a'), null); const c = await t1.corbeille(); assert.deepEqual([c[0].raison, c[0].doc.data], ['effacé ailleurs', 1]);
  assert.equal(await t1.reprendre(c[0].id), true); assert.equal(await data(t1.charger('n', 'a')), 1); await calmer(); assert.equal(A.contenu('n', 'a'), 1);
});

test('effacer pendant qu\'un boxion est mort : à son retour, il efface aussi, le document ne revient pas', async () => {
  const m = monde(), [A, B] = m.B, t = m.telephone(); await t.enregistrer('n', 'a', 1); await calmer(); await t.pousser(); B.panne = 'mort'; await t.effacer('n', 'a'); await calmer();
  assert.equal(await t.charger('n', 'a'), null); assert.deepEqual(await t.lister('n'), []); B.panne = null; t.reveiller(); assert.deepEqual(await t.lister('n'), [], 'pas même dans la liste, avant l\'envoi');
  await t.pousser(); assert.equal(B.contenu('n', 'a'), undefined); await t.reconcilierTout(); assert.equal(await t.charger('n', 'a'), null); assert.equal(A.contenu('n', 'a'), undefined);
});

test('deux téléphones écrivent chacun de leur côté : le plus récent gagne, l\'autre est dans la corbeille', async () => {
  const m = monde({ n: 1 }), [A] = m.B, t1 = m.telephone(), t2 = m.telephone(); await t1.enregistrer('n', 'a', 'départ'); await t2.charger('n', 'a');
  A.panne = 'mort'; m.passer(1000); await t1.enregistrer('n', 'a', 'de 1'); m.passer(60e3); await t2.enregistrer('n', 'a', 'de 2');
  A.panne = null; t1.reveiller(); t2.reveiller(); await t1.pousser(); m.passer(30e3); await t2.pousser(); await t1.charger('n', 'a');
  const fin = A.contenu('n', 'a'); assert.equal(await data(t1.charger('n', 'a')), fin); assert.equal(await data(t2.charger('n', 'a')), fin);
  const tous = [fin, ...(await t1.corbeille()).map(x => x.doc.data), ...(await t2.corbeille()).map(x => x.doc.data)]; assert.ok(tous.includes('de 1') && tous.includes('de 2'), JSON.stringify(tous));
});

test('l\'horloge du serveur recule entre deux écritures : personne ne perd sa version', async () => {
  const m = monde({ n: 1 }), [A] = m.B, t1 = m.telephone(), t2 = m.telephone(); await t1.enregistrer('n', 'a', 'de 1'); await t2.charger('n', 'a'); A.decalage = -3600e3; m.passer(1000); await t2.enregistrer('n', 'a', 'de 2');
  await t1.charger('n', 'a'); await t1.pousser(); await t2.charger('n', 'a'); const fin = A.contenu('n', 'a');
  assert.equal(await data(t1.charger('n', 'a')), fin); assert.equal(await data(t2.charger('n', 'a')), fin);
  assert.ok([fin, ...(await t1.corbeille()).map(x => x.doc.data), ...(await t2.corbeille()).map(x => x.doc.data)].includes('de 2'));
});

test('un portail Wi-Fi, une erreur 500, une réponse perdue en route : jamais pris pour « rien »', async () => {
  for (const panne of ['portail', 500, 503, 'apres']) {
    const m = monde({ n: 1 }), [A] = m.B, t = m.telephone(); await t.enregistrer('n', 'a', 1); A.panne = panne;
    assert.equal(await data(t.charger('n', 'a')), 1, String(panne)); m.passer(3600e3); await t.enregistrer('n', 'a', 2); assert.equal((await t.etat())[0].enAttente, 1);
    A.panne = null; t.reveiller(); await t.pousser(); assert.equal(A.contenu('n', 'a'), 2); assert.equal((await t.etat())[0].enAttente, 0); assert.equal((await t.corbeille()).length, 0, String(panne));
  }
});

test('une clé refusée le dit, et ne vide pas la file', async () => {
  const m = monde({ n: 1 }), [A] = m.B, t = m.telephone(); A.cle = 'changée'; const mauvais = A.client('vieille'), r = creerRedondance({ boxion: t.boxion, boxions: () => [mauvais], maintenant: () => m.h.t, delai: 40 });
  await r.enregistrer('n', 'a', 1); const [e] = await r.etat(); assert.equal(e.refus, true); assert.equal(e.enAttente, 1);
});

test('le labo, un serveur partagé : les données d\'ici n\'y partent pas toutes seules, mais ce qu\'il connaît est gardé', async () => {
  const m = monde({ n: 1, tout: false }), [L] = m.B, t = m.telephone(); L.connecte = false; await t.enregistrer('n', 'secret', 'sans compte');
  L.connecte = true; t.reveiller(); await t.reconcilierTout(); assert.equal(L.contenu('n', 'secret'), undefined); assert.equal(await t.charger('n', 'secret'), null, 'comme avant : ce compte ne le connaît pas');
  await t.enregistrer('n', 'mien', 'avec compte'); assert.equal(L.contenu('n', 'mien'), 'avec compte'); L.vider(); assert.equal(await data(t.charger('n', 'mien')), 'avec compte'); await t.pousser(); assert.equal(L.contenu('n', 'mien'), 'avec compte');
  assert.equal(L.contenu('n', 'secret'), undefined);
});

test('le labo meurt, on ajoute son propre boxion : tout ce que le téléphone garde y va', async () => {
  const m = monde({ n: 1, tout: false }), labo = m.B[0], a = m.telephone(); for (let i = 0; i < 4; i++) await a.enregistrer('n', 'k' + i, i); labo.panne = 'mort';
  const mien = creerFauxBoxion({ id: 'mien', horloge: () => m.h.t }), t = m.telephone(a.boxion, [labo, mien]); await t.reconcilierTout();
  for (let i = 0; i < 4; i++) assert.equal(mien.contenu('n', 'k' + i), i); assert.equal(await data(t.charger('n', 'k2')), 2);
});

test('deux noms que le serveur confond (« a b », « a_b ») ne se battent pas', async () => {
  const m = monde({ n: 1 }), t = m.telephone(); await t.enregistrer('n', 'a b', 1); await t.enregistrer('n', 'a_b', 2);
  for (let i = 0; i < 3; i++) { await t.reconcilierTout(); assert.equal(await data(t.charger('n', 'a b')), 1); assert.equal(await data(t.charger('n', 'a_b')), 2); }
  assert.equal((await t.corbeille()).length, 0);
});

test('trop gros pour un boxion : gardé ici, sorti de la file, noté', async () => {
  const m = monde({ n: 1 }), t = m.telephone(); await t.enregistrer('n', 'gros', 'x'.repeat(8.1e6)); assert.equal((await t.etat())[0].enAttente, 0); assert.equal((await t.etat())[0].erreur !== undefined, true);
  assert.equal((await t.boxion.list('redon', { prefix: 'refus:' })).length, 1); assert.equal((await data(t.charger('n', 'gros'))).length, 8.1e6);
});

// ---- (2.2.1) la marque : un compteur ne disait pas qu'une copie de la base était restée de côté (le relecteur du 24.12)
test('le serveur est remplacé par sa sauvegarde d\'hier, on y écrit, puis l\'original revient avec un compteur plus haut : la note neuve n\'est pas « effacée ailleurs »', async () => {
  const m = monde({ n: 1 }), [A] = m.B, t = m.telephone(), autre = m.telephone(); await t.enregistrer('n', 'a', 1); await t.reconcilierTout(); const hier = A.sauvegarde(); for (let i = 0; i < 5; i++) { m.passer(60e3); await t.reconcilierTout(); await autre.reconcilierTout(); } const original = A.sauvegarde();
  A.restaurer(hier); m.passer(60e3); t.reveiller(); await t.reconcilierTout(); await t.enregistrer('n', 'neuve', 'écrite sur la copie'); await t.reconcilierTout(); A.restaurer(original); m.passer(60e3); t.reveiller(); await t.reconcilierTout(); await t.reconcilierTout();
  assert.equal(await data(t.charger('n', 'neuve')), 'écrite sur la copie'); assert.equal(A.contenu('n', 'neuve'), 'écrite sur la copie'); assert.equal(A.contenu('n', 'a'), 1);
});
test('la mise à jour depuis l\'ancien témoin (un compteur) : rien ne repart pour rien, et une suppression faite ailleurs est encore suivie', async () => {
  const m = monde({ n: 1 }), [A] = m.B, t = m.telephone(), b = t.boxion; for (let i = 0; i < 4; i++) await t.enregistrer('n', 'k' + i, i); const s = A.contenu('n', 'k0'); assert.equal(s, 0); await t.reconcilierTout();
  // l'état d'une 2.2.0 : le témoin commun chez lui, { id, n } ici
  await b.put('redon', 'temoin:b0', { id: 'vieux', n: 9, le: 1 }); await b.del('redon', 'tel'); A.repondre('POST', '/px/boxion/save', { ns: 'ploxi0n', key: 'temoin', data: { id: 'vieux', n: 9 } }); A.repondre('POST', '/px/boxion/del', { ns: 'n', key: 'k1' });
  const neuf = m.telephone(b), avant = A.appels; m.passer(60e3); await neuf.reconcilierTout(); assert.ok(A.appels - avant < 12, 'pas tout relu : ' + (A.appels - avant)); assert.equal(await data(neuf.charger('n', 'k2')), 2); assert.equal(await neuf.charger('n', 'k1'), null, 'effacé ailleurs');
});
test('coupé exprès : ce qu\'on écrit, change ou efface est mis de côté, et part au rallumage ; personne d\'autre n\'est touché', async () => {
  const m = monde({ n: 1, tout: false }), [L] = m.B, boxion = creerMemoire({ horloge: () => m.h.t }); let ouvert = true; const t = creerRedondance({ boxion, boxions: () => (ouvert ? [L.client()] : []), coupes: () => (ouvert ? [] : [{ id: 'b0' }]), maintenant: () => m.h.t, delai: 40 });
  for (const k of ['garde', 'change', 'efface']) await t.enregistrer('n', k, 'avant'); await t.reconcilierTout(); ouvert = false; m.passer(5000); const n = L.appels; await t.enregistrer('n', 'neuve', 'pendant'); await t.enregistrer('n', 'change', 'pendant'); await t.effacer('n', 'efface'); assert.equal(L.appels, n, 'rien ne part');
  ouvert = true; await t.reconcilierTout(); assert.deepEqual(['garde', 'change', 'neuve', 'efface'].map((k) => L.contenu('n', k)), ['avant', 'pendant', 'pendant', undefined]); assert.deepEqual((await t.lister('n')).map((x) => x.key).sort(), ['change', 'garde', 'neuve']);
});
test('coupé par une version d\'avant (rien de mis de côté) : adopter retrouve ce qui a changé et ce qui a été effacé ; « depuis » laisse ce qui est plus vieux', async () => {
  const m = monde({ n: 1, tout: false }), [L] = m.B, t = m.telephone(), sans = creerRedondance({ boxion: t.boxion, boxions: () => [], maintenant: () => m.h.t }); await t.enregistrer('n', 'change', 'avant'); await t.enregistrer('n', 'efface', 'avant'); await t.reconcilierTout();
  await sans.enregistrer('n', 'a-un-autre', 'vieux'); m.passer(60e3); const depuis = m.h.t; m.passer(60e3); await sans.enregistrer('n', 'change', 'après'); await sans.enregistrer('n', 'neuve', 'après'); await sans.effacer('n', 'efface');
  t.reveiller(); await t.adopter(L.client(), { depuis }); await t.reconcilierTout(); assert.deepEqual(['change', 'neuve', 'efface', 'a-un-autre'].map((k) => L.contenu('n', k)), ['après', 'après', undefined, undefined]);
});
test('le même contenu réécrit ailleurs APRÈS notre effacement n\'est pas effacé ; une version jamais vue non plus', async () => {
  const m = monde({ n: 1 }), t = m.telephone(), u = m.telephone(); await t.enregistrer('n', 'a', 'x'); await t.enregistrer('n', 'b', 'x'); await t.reconcilierTout(); await t.effacer('n', 'a'); await t.effacer('n', 'b'); await t.reconcilierTout(); m.passer(60e3); await u.enregistrer('n', 'a', 'x'); await u.enregistrer('n', 'b', 'autre'); await t.reconcilierTout(); await t.reconcilierTout();
  assert.equal(m.B[0].contenu('n', 'a'), 'x'); assert.equal(m.B[0].contenu('n', 'b'), 'autre');
});

// ---- AU HASARD : 2 téléphones, 3 boxions, des pannes de toutes sortes ; à la fin tout le monde guérit. Deux promesses :
//   (1) tout le monde finit d'accord ; (2) chaque version écrite un jour est la version finale, ou un ancêtre de ce qui reste (finale, corbeille,
//   effacée exprès) : personne n'a rien perdu sans l'avoir vu.
function alea(graine) { let a = graine >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
async function partie(graine) {
  const r = alea(graine), m = monde({ n: 3, delai: 5 }), T = [m.telephone(), m.telephone()], parents = new Map(), effacees = new Set(), journal = []; let no = 0;
  m.B[1].decalage = 90e3; m.B[2].decalage = -45e3; let sauve = m.B.map(b => b.sauvegarde());
  const K = ['a', 'b', 'c'], prendre = (l) => l[Math.floor(r() * l.length)];
  for (let i = 0; i < 60; i++) {
    m.passer(Math.floor(r() * 20e3)); const t = prendre(T), k = prendre(K), b = prendre(m.B), x = r(), ici = async () => { const d = await t.boxion.get('box:n', k); return d ? d.data.v : null; };
    if (x < 0.34) { const v = 'v' + (++no), p = await ici(); parents.set(v, p); journal.push('écrit ' + v + ' sur ' + p + ' ' + k); await t.enregistrer('n', k, { v }); }
    else if (x < 0.40) { const p = await ici(); if (p) effacees.add(p); journal.push('efface ' + p); await t.effacer('n', k); }
    else if (x < 0.62) await t.charger('n', k);
    else if (x < 0.74) { b.panne = prendre(['mort', 'portail', 500, 'apres']); journal.push('panne ' + b.id + ' ' + b.panne); }
    else if (x < 0.86) { b.panne = null; if (r() < 0.5) t.reveiller(); }
    else if (x < 0.90) { b.vider(); journal.push('vidé ' + b.id); }
    else if (x < 0.93) { const j = m.B.indexOf(b); b.restaurer(sauve[j]); journal.push('restauré ' + b.id); }
    else if (x < 0.96) sauve = m.B.map(y => y.sauvegarde());
    else await t.reconcilierTout();
  }
  for (const b of m.B) b.panne = null;
  for (let i = 0; i < 6; i++) for (const t of T) { m.passer(61e3); t.reveiller(); await t.pousser(); for (const k of K) await t.charger('n', k); await t.reconcilierTout(); }
  const finales = new Set(), corbeille = [];
  for (const t of T) for (const c of await t.corbeille({ remplaces: true })) corbeille.push(c.doc.data.v);
  for (const k of K) {
    const vues = [...await Promise.all(T.map(async t => { const d = await t.boxion.get('box:n', k); return d ? d.data.v : null; })), ...m.B.map(b => { const d = b.contenu('n', k); return d ? d.v : null; })];
    assert.equal(new Set(vues).size, 1, 'graine ' + graine + ' : pas d\'accord sur ' + k + ' ' + JSON.stringify(vues) + '\n' + journal.join('\n')); if (vues[0]) finales.add(vues[0]);
  }
  const retrouvees = new Set(), remonter = (v) => { while (v && !retrouvees.has(v)) { retrouvees.add(v); v = parents.get(v); } };
  for (const v of [...finales, ...corbeille, ...effacees]) remonter(v);
  for (const v of parents.keys()) assert.ok(retrouvees.has(v), 'graine ' + graine + ' : ' + v + ' perdue\n' + journal.join('\n'));
}
// PARTIES=301-6000 node --test tests/redondance.test.mjs : d'autres graines (une graine qui casse se rejoue à l'identique)
const [DE, A] = (process.env.PARTIES || '1-300').split('-').map(Number);
test('au hasard : ' + (A - DE + 1) + ' parties de pannes, d\'effacements, de boxions vidés et de vieilles sauvegardes ; rien de perdu, tout le monde d\'accord', async () => { for (let g = DE; g <= A; g++) await partie(g); });

test('l\'outil des vrais boxions (tools/boxion/essai-redondance.mjs) passe contre deux boxions en HTTP, et nettoie derrière lui', async () => {
  const { servir } = await import('../tools/boxion/servir-faux.mjs'), { execFile } = await import('node:child_process'), { fileURLToPath } = await import('node:url');
  const a = await servir({ style: 'rust' }), b = await servir({ style: 'php' });
  const r = await new Promise(ok => execFile(process.execPath, [fileURLToPath(new URL('../tools/boxion/essai-redondance.mjs', import.meta.url)), a.lien, b.lien], { timeout: 30e3 }, (e, sortie) => ok({ e, sortie })));
  await a.fermer(); await b.fermer(); assert.ok(!r.e, r.sortie); assert.match(r.sortie, / 0 ratés/); assert.doesNotMatch(r.sortie, /#/, 'la clé ne sort jamais');
  for (const x of [a, b]) assert.deepEqual([...x.faux.docs.keys()], [], 'il ne laisse rien, pas même ses témoins');
});
