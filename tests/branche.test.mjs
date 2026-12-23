// ◈ (2.2.0) les plugions dans leurs ploxions : ce qui se vérifie sans téléphone (le reste : tools/faux-iphone/parcours-branche.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { plugion, adresseImage, noteMidi, brancherMidi, dicterDans } from '../src/natif/plugion.js';
import { brancherPlugionsNatifs } from '../src/natif/plugions-natifs.js';
import { creerDistance, direDistance } from '../src/bions/distance.js';
import { parJour, premierDemain } from '../src/lot/agenda.js';
import { creerAgenda } from '../src/natif/agenda.js';
import { lignesDe } from '../src/natif/serie.js';
import { paquet, lire } from '../src/bions/proche.js';
import { creerTuyauProche, estLoin } from '../src/natif/proche-natif.js';
import { momentVersTsoin } from '../src/bions/moment.js';
import { creerMontre, pourMontre } from '../src/natif/montre.js';

const tic = () => new Promise((ok) => setTimeout(ok, 0));
/** un faux natif : chaque geste noté, les événements à la main */
function faux(plateforme = 'ios', gestes = {}) {
  const dits = [], a = {}; const W = { jOSNatif: {}, navigator: { language: 'fr-CH' }, Event: class { constructor(t) { this.type = t; } } };
  brancherPlugionsNatifs({ W, ou: () => plateforme, ici: () => true, charger: (nom) => new Proxy({}, { get: (_, m) => (m === 'then' ? undefined : m === 'addListener' ? (ev, f) => { (a[nom + '.' + ev] ||= new Set()).add(f); return Promise.resolve({ remove: () => a[nom + '.' + ev].delete(f) }); } : (o) => { dits.push([nom, m, o]); return Promise.resolve((gestes[nom + '.' + m] || (() => ({})))(o)); }) }) });
  return { W, dits, dire: (k, o) => { for (const f of a[k] || []) f(o); } };
}
test('plugion : rien en ligne ni au magasin ; un geste d\'un seul téléphone ne se montre pas sur l\'autre', () => {
  assert.equal(plugion('agenda', {}), null); assert.equal(plugion('agenda', { jOSNatif: {} }), null);
  assert.ok(plugion('sons', faux('ios').W, 'sons')); assert.equal(plugion('sons', faux('android').W, 'sons'), null); assert.ok(plugion('sons', faux('android').W));
  assert.equal(plugion('cable', faux('ios').W), null); assert.equal(plugion('dessin', faux('android').W), null);
});
test('une image : un fichier du téléphone, une adresse déjà lisible (la galerie), ou du base64 nu', () => {
  const W = { Capacitor: { convertFileSrc: (x) => 'capacitor://localhost/_capacitor_file_' + x.replace('file://', '') } };
  assert.equal(adresseImage('/tmp/a.jpg', W), 'capacitor://localhost/_capacitor_file_/tmp/a.jpg'); assert.equal(adresseImage('file:///tmp/a.jpg', W), 'capacitor://localhost/_capacitor_file_/tmp/a.jpg');
  for (const x of ['capacitor://localhost/_capacitor_file_/a.jpg', 'https://localhost/a.jpg', 'data:image/png;base64,AA', 'blob:x']) assert.equal(adresseImage(x, W), x); assert.equal(adresseImage('/9j/4AAQ', W), 'data:image/jpeg;base64,/9j/4AAQ'); assert.equal(adresseImage('iVBORw0', W), 'data:image/png;base64,iVBORw0');
});
test('MIDI : les notes, la vélocité nulle, le relâcher ; un instrument branché s\'écoute, et reçoit', async () => {
  assert.deepEqual(noteMidi([0x91, 60, 127]), { note: 60, force: 1 }); assert.deepEqual(noteMidi([0x90, 60, 0]), { note: 60, force: 0 }); assert.deepEqual(noteMidi([0x80, 60, 64]), { note: 60, force: 0 }); assert.equal(noteMidi([0xb0, 1, 2]), null); assert.equal(noteMidi(null), null);
  const F = faux('ios', { 'PloxiMidi.appareils': () => ({ entrees: [{ id: 1, nom: 'clavier' }], sorties: [{ id: 2, nom: 'clavier' }] }) }), notes = [], noms = []; const m = brancherMidi({ W: F.W, surNote: (n) => notes.push(n), surEtat: (l) => noms.push(l) }); await tic(); await tic();
  assert.deepEqual(noms, [['clavier']]); assert.ok(F.dits.some((d) => d[1] === 'ecouter')); F.dire('PloxiMidi.note', { octets: [0x90, 64, 127] }); assert.deepEqual(notes, [{ note: 64, force: 1 }]);
  m.envoyer(62, 0.5); assert.deepEqual(F.dits.at(-1), ['PloxiMidi', 'envoyer', { octets: [0x90, 62, 64] }]); m.arreter(); await tic(); F.dire('PloxiMidi.note', { octets: [0x90, 65, 127] }); assert.equal(notes.length, 1);
});
test('la dictée : ce qui est écrit reste, les mots s\'ajoutent derrière, la fin remet le bouton', async () => {
  const F = faux(), champ = { value: 'salut ', dispatchEvent() {} }, etats = []; const d = dicterDans(() => champ, { W: F.W, surEtat: (x) => etats.push(x) }); await d.basculer(); assert.equal(d.enCours(), true);
  F.dire('PloxiEcoute.texte', { texte: 'la', fini: false }); F.dire('PloxiEcoute.texte', { texte: 'la mer', fini: false }); assert.equal(champ.value, 'salut la mer'); F.dire('PloxiEcoute.texte', { texte: '', fini: true }); assert.equal(champ.value, 'salut la mer'); assert.deepEqual(etats, [true, false]);
});
test('la distance : personne n\'est mesuré sans avoir dit oui, et les deux jetons se croisent', async () => {
  const mk = (moi) => { const F = faux('ios', { 'PloxiDistance.jeton': () => ({ jeton: 'j-' + moi }) }); const x = { F, recu: [], vus: [] }; x.d = creerDistance({ plugin: () => plugion('distance', F.W), envoyer: (id, m) => x.vers(m), surMesure: (id, y) => x.vus.push(y.metres) }); return x; };
  const A = mk('A'), B = mk('B'); A.vers = (m) => { B.recu.push(m); B.d.recevoir('A', m); }; B.vers = (m) => { A.recu.push(m); A.d.recevoir('B', m); };
  await B.d.recevoir('Z', { q: 'jeton', j: 'xx' }); assert.equal(B.F.dits.length, 0, 'un jeton pas demandé est ignoré');
  await A.d.demander('B'); await tic(); assert.equal(B.d.etat('A').etat, 'recu'); assert.equal(B.F.dits.length, 0, 'pas de jeton avant le oui'); await B.d.accepter('A'); for (let i = 0; i < 6; i++) await tic();
  assert.deepEqual(A.F.dits.filter((x) => x[1] === 'suivre').map((x) => x[2]), [{ qui: 'B', jeton: 'j-B' }]); assert.deepEqual(B.F.dits.filter((x) => x[1] === 'suivre').map((x) => x[2]), [{ qui: 'A', jeton: 'j-A' }]);
  A.F.dire('PloxiDistance.distance', { qui: 'B', metres: 1.234 }); assert.deepEqual(A.vus, [1.234]); A.d.finir('B'); await tic(); assert.equal(B.d.etat('A'), null); assert.equal(A.d.etat('B'), null);
  assert.equal(direDistance({ metres: 1.234 }), '1,23 m'); assert.equal(direDistance({ metres: 0.4, angle: 90 }), '40 cm →'); assert.equal(direDistance({ metres: 12, angle: -45 }), '12,0 m ⇖'); assert.equal(direDistance({}), '…');
  assert.deepEqual(lire(paquet('uwb', { q: 'demande' }, 1)), { g: 'uwb', d: { q: 'demande' }, t: 1 });
});
test('l\'agenda : par jour, ce qui dure est rangé aujourd\'hui, le premier de demain matin', () => {
  const t = new Date(2026, 11, 23, 15, 0).getTime(), H = 36e5, l = [{ id: 'b', titre: 'b', debut: t + 20 * H, fin: t + 21 * H }, { id: 'a', titre: 'a', debut: t - 48 * H, fin: t + 24 * H }, { id: 'x', titre: 'fini', debut: t - 9 * H, fin: t - 8 * H }, { id: 'j', titre: 'férié', debut: t + 15 * H, fin: t + 30 * H, journee: true }, { id: 'm', titre: 'm', debut: t + 17.5 * H, fin: t + 18 * H }];
  const j = parJour(l, t); assert.deepEqual(j.map((x) => [x.cle, x.l.map((e) => e.id)]), [['2026-12-23', ['a']], ['2026-12-24', ['j', 'm', 'b']]]); assert.equal(premierDemain(l, t).id, 'm'); assert.equal(premierDemain([], t), null);
});
test('le widget Agenda : le téléphone seul suffit, et un rendez-vous présent des deux côtés n\'est là qu\'une fois', async () => {
  const t = Date.now(), moi = [{ id: '1', titre: 'Le lac', debut: t + 36e5, fin: t + 72e5 }], ecrits = [];
  let l = await creerAgenda({ fetch: () => { throw new Error('jamais'); }, connecte: () => false, ici: async () => moi, ecrire: (x) => ecrits.push(JSON.parse(x)) }).maj(); assert.equal(l.length, 1); assert.equal(ecrits[0].evenements[0].titre, 'Le lac');
  l = await creerAgenda({ fetch: async () => ({ ok: true, json: async () => ({ evenements: [{ id: 'z', titre: 'le lac', debut: t + 36e5, fin: t + 72e5 }, { id: 'y', titre: 'train', debut: t + 9e6 }] }) }), connecte: () => true, ici: async () => moi }).maj(); assert.deepEqual(l.map((e) => e.titre), ['Le lac', 'train']);
  assert.equal(await creerAgenda({ fetch: async () => ({ ok: false }), connecte: () => false }).maj(), null);
});
test('le câble : les morceaux deviennent des lignes, sans les couleurs du terminal', () => {
  let r = lignesDe('', '\x1b[0;32mI (31) boot\x1b[0m\r\nbio'); assert.deepEqual(r, { lignes: ['I (31) boot'], reste: 'bio' }); r = lignesDe(r.reste, 'n-1 prêt\n\n'); assert.deepEqual(r, { lignes: ['bion-1 prêt'], reste: '' }); assert.equal(lignesDe('', 'x'.repeat(900)).lignes[0].length, 400);
});
test('SharePlay : le troisième tuyau de Proche ; rien ne passe tant que Proche est éteint, puis ceux de l\'appel sont là, et un message va au bon endroit', async () => {
  const F = faux('ios', { 'PloxiEnsemble.envoyer': (o) => ({ envoyes: o.a ? o.a.length : 2 }), 'PloxiEnsemble.commencer': () => ({ commence: true }) }), envois = [], ev = {}, plugin = { addListener: (n, f) => { ev[n] = f; return Promise.resolve({ remove() {} }); }, demarrer: async () => ({}), arreter: async () => ({}), envoyer: async (o) => { envois.push(o); return { envoyes: 1 }; }, pairs: async () => ({ pairs: ['RS-3·aaaa'] }) };
  const t = creerTuyauProche({ W: F.W, plugin, ensemble: F.W.jOSNatif.ensemble }), pairs = [], recus = [], etats = []; t.surPair((p) => pairs.push(p.id + ' ' + p.etat)); t.surMessage((m) => recus.push(m.de)); t.ensemble.sur((e) => etats.push(e));
  F.dire('PloxiEnsemble.pair', { id: 's:un', etat: 'connecte' }); F.dire('PloxiEnsemble.etat', { actif: true, monde: 1 }); F.dire('PloxiEnsemble.message', { de: 's:un', donnees: 'x' }); assert.deepEqual([pairs, recus], [[], []]); assert.deepEqual(etats, [{ actif: true, monde: 1 }]);
  await t.demarrer({ nom: 'RS-7' }); assert.deepEqual(pairs, ['s:un connecte']); F.dire('PloxiEnsemble.pair', { id: 's:deux', etat: 'connecte' }); F.dire('PloxiEnsemble.message', { de: 's:un', donnees: 'x' }); assert.deepEqual(recus, ['s:un']); assert.deepEqual(await t.pairs(), ['RS-3·aaaa', 's:un', 's:deux']);
  assert.deepEqual(await t.envoyer('a tous'), { envoyes: 3 }); envois.length = 0; assert.deepEqual(await t.envoyer('a un', ['s:un']), { envoyes: 1 }); assert.equal(envois.length, 0, 'pas au voisin d\'à côté'); assert.deepEqual(F.dits.at(-1), ['PloxiEnsemble', 'envoyer', { donnees: 'a un', a: ['s:un'] }]); await t.envoyer('a cote', ['RS-3·aaaa']); assert.equal(F.dits.at(-1)[2].donnees, 'a un', 'pas dans l\'appel');
  await t.arreter(); assert.equal(F.dits.at(-1)[1], 'quitter'); assert.equal(estLoin('RS-3·aaaa'), false); assert.equal(creerTuyauProche({ W: {}, plugin }).ensemble, null);
});
test('un moment du Journal devient un tsoin : ses mots, son lieu, son heure ; annulé, rien', () => {
  assert.equal(momentVersTsoin({ annule: true }), null); const m = momentVersTsoin({ titre: 'Au lac', debut: 1e12, lieux: [{ nom: 'Au lac', ville: '' }, { nom: 'Les Prés', ville: 'Fribourg', lat: 46.8, lng: 7.1 }], chansons: [{ titre: 'Spastik', artiste: 'Plastikman' }, { titre: 'Spastik', artiste: 'Plastikman' }], avec: ['RS-3'], photos: ['/tmp/a.jpg'], question: '', seance: '' });
  assert.deepEqual(m, { texte: 'Au lac\n◎ Au lac · Les Prés, Fribourg\n♫ Spastik, Plastikman\navec RS-3', lieu: { lat: 46.8, lng: 7.1 }, quand: 1e12, photo: '/tmp/a.jpg' }); assert.deepEqual(momentVersTsoin({}), { texte: '', lieu: null, quand: null, photo: null });
});
test('la montre : un tsoin dit au poignet se range une fois, avec son heure ; si le rangement rate, il reste dans la file', async () => {
  const T0 = Date.now(); let file = [{ id: 'a', tsoin: 'au lac', genre: 'fait', le: 1e12 }, { id: 'b', tsoin: 'dodo', genre: 'inconnu', le: 1e12 + 5 }], rate = true, pose = null; const gardes = [], n = [];
  const F = faux('ios', { 'PloxiMontre.lire': () => ({ file }), 'PloxiMontre.vu': (o) => { file = file.filter((x) => !o.ids.includes(x.id)); return {}; }, 'PloxiMontre.etat': () => ({ la: true, app: true }), 'PloxiMontre.poser': (o) => { pose = JSON.parse(o.donnees); return { pose: true }; } });
  const M = creerMontre({ W: F.W, surArrivee: (x) => n.push(x), enregistrer: async (t) => { if (rate && t.texte === 'dodo') throw new Error('plein'); gardes.push(t); }, donnees: async () => pourMontre({ ev: [{ id: 1, titre: 'train', debut: 5 }], tsoins: [{ d: 'au lac', le: new Date().toISOString() }], soleil: { jours: [{ coucher: T0 - 1 }, { coucher: T0 + 9e6 }] } }) });
  for (let i = 0; i < 10; i++) await tic(); assert.deepEqual(gardes, [{ texte: 'au lac', genre: 'fait', quand: 1e12 }]); assert.deepEqual(file.map((x) => x.id), ['b']); rate = false; F.dire('PloxiMontre.arrive', {}); F.dire('PloxiMontre.arrive', {}); for (let i = 0; i < 30; i++) await tic();
  assert.deepEqual(gardes.map((g) => g.texte + ' ' + g.genre), ['au lac fait', 'dodo fait']); assert.equal(file.length, 0); assert.equal(pose.nombre, 1); assert.equal(pose.dernier, 'au lac'); assert.ok(pose.coucher > Date.now()); assert.deepEqual(pose.agenda, [{ id: '1', titre: 'train', lieu: '', debut: 5, fin: 36e5 + 5, journee: false }]); assert.equal(creerMontre({ W: faux('android').W }), null);
  const avant = F.dits.filter((d) => d[1] === 'poser').length; await M.poser(); assert.equal(F.dits.filter((d) => d[1] === 'poser').length, avant, 'rien de neuf : rien ne part');
});
