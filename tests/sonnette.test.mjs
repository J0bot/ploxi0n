// 🔔 (2.2.0) la sonnette (docs/SONNETTE.md) : le serveur de référence, Apple joué par un vrai serveur HTTP/2, le téléphone qui écoute, et un appel d'un bout à l'autre (WebRTC joué)
import test from 'node:test';
import assert from 'node:assert/strict';
import http2 from 'node:http2';
import { generateKeyPairSync, createPublicKey, verify } from 'node:crypto';
import { creerSonnette, creerApns } from '../tools/boxion/sonnette.mjs';
import { creerSonnetteApp } from '../src/bions/sonnette.js';
import { creerAppelXb } from '../src/lot/appel-xb.js';
import { creerSonnettePx } from '../src/lot/sonnette-px.js';
const A = 'telephone-a', B = 'telephone-b', J = 'a1'.repeat(32), V = 'b2'.repeat(32), dors = (ms) => new Promise((ok) => setTimeout(ok, ms));
const pose = async (s, id, x = {}) => s.repondre('POST', '/px/boxion/sonnette/appareils', { id, nom: id, plateforme: 'web', ...x }), envoie = (s, x) => s.repondre('POST', '/px/boxion/sonnette/envoyer', x), ecoute = (s, id, de = 0, attente = 0) => s.repondre('GET', '/px/boxion/sonnette/ecoute?id=' + id + '&de=' + de + '&attente=' + attente);

test('le contrat : se déclarer, les jetons jamais rendus, une note à tous sauf soi, l\'écoute longue se réveille, chacun sa file', async () => {
  const s = creerSonnette(); assert.equal((await ecoute(s, A)).status, 404); assert.equal((await pose(s, 'x')).status, 422); assert.equal((await pose(s, A, { jeton: 'pas du hexa' })).status, 422);
  await pose(s, A, { plateforme: 'ios', jeton: J, voip: V }); await pose(s, B); const l = (await s.repondre('GET', '/px/boxion/sonnette/appareils')).data; assert.equal(l.appareils.length, 2); assert.doesNotMatch(JSON.stringify(l), /a1a1|b2b2/);
  const t0 = Date.now(), att = ecoute(s, B, 0, 20); await dors(30); assert.equal((await envoie(s, { a: 'tous', de: A, type: 'note', titre: 'coucou', texte: 'x', ouvrir: 'proche' })).data.remis, 1); const r = (await att).data; assert.ok(Date.now() - t0 < 2000); assert.equal(r.l[0].titre, 'coucou'); assert.equal((await ecoute(s, A)).data.l.length, 0);
  assert.equal((await ecoute(s, B, r.n)).data.l.length, 0, 'déjà lu'); assert.equal((await envoie(s, { a: 'personne-la', de: A, type: 'note' })).status, 404); assert.equal((await envoie(s, { a: B, de: A, type: 'appel' })).status, 422); assert.equal((await envoie(s, { a: B, de: A, type: 'signal', appel: 'appel-1234', d: 'x'.repeat(70000) })).status, 413);
  await s.repondre('POST', '/px/boxion/sonnette/oublier', { id: B }); assert.equal((await ecoute(s, B)).status, 404);
});
test('un vieil appel ne sonne plus, une vieille note est encore là', async () => {
  let t = 1e12; const s = creerSonnette({ maintenant: () => t }); await pose(s, A); await pose(s, B); await envoie(s, { a: B, de: A, type: 'appel', appel: 'appel-1234', nom: 'A' }); await envoie(s, { a: B, de: A, type: 'note', titre: 'n' }); t += 60e3; assert.deepEqual((await ecoute(s, B)).data.l.map((m) => m.type), ['note']); t += 8 * 864e5; assert.equal((await ecoute(s, B)).data.l.length, 0);
});
test('Apple : un appel part en « voip » avec un JWT juste, une note en « alert », rien d\'autre ne réveille l\'iPhone ; un jeton mort est oublié', async () => {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), cle = privateKey.export({ type: 'pkcs8', format: 'pem' }), recus = [];
  const apple = http2.createServer(); apple.on('stream', (q, h) => { let c = ''; q.on('data', (d) => { c += d; }); q.on('end', () => { recus.push({ h, c: JSON.parse(c) }); const mort = h[':path'].endsWith('dd'); q.respond({ ':status': mort ? 410 : 200 }); q.end(mort ? '{"reason":"Unregistered"}' : ''); }); }); await new Promise((ok) => apple.listen(0, '127.0.0.1', ok));
  const apns = creerApns({ cle, kid: 'ABC123DEFG', team: 'XYZ987TEAM', hote: 'http://127.0.0.1:' + apple.address().port }), s = creerSonnette({ apns });
  try {
    await pose(s, A); await pose(s, B, { plateforme: 'ios', jeton: J, voip: V }); await envoie(s, { a: B, de: A, type: 'appel', appel: 'appel-1234', nom: 'RS-3', video: true }); await envoie(s, { a: B, de: A, type: 'signal', appel: 'appel-1234', d: { oui: 1 } }); await envoie(s, { a: B, de: A, type: 'fin', appel: 'appel-1234' }); await envoie(s, { a: B, de: A, type: 'note', titre: 'le lac', texte: 'ce soir', ouvrir: 'agenda' });
    assert.deepEqual(recus.map((r) => [r.h['apns-push-type'], r.h['apns-topic'], r.h[':path'].slice(-4)]), [['voip', 'ch.j0bot.ploxi0n.voip', 'b2b2'], ['alert', 'ch.j0bot.ploxi0n', 'a1a1']], 'un « fin » ou un signal n\'est jamais un push d\'appel'); assert.deepEqual(recus[0].c, { appel: 'appel-1234', de: A, nom: 'RS-3', video: true, n: 1 }); assert.equal(recus[1].c.ouvrir, 'agenda');
    const [h, p, sig] = recus[0].h.authorization.slice(7).split('.'); assert.ok(verify('sha256', Buffer.from(h + '.' + p), { key: createPublicKey(privateKey), dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url'))); assert.equal(recus[0].h.authorization, recus[1].h.authorization, 'le même JWT');
    const att = ecoute(s, B, 99, 1); await envoie(s, { a: B, de: A, type: 'note', titre: 'app ouverte' }); await att; assert.equal(recus.length, 2, 'l\'app écoute : pas de notification en double');
    await pose(s, B, { plateforme: 'ios', jeton: 'dd'.repeat(32) }); await envoie(s, { a: B, de: A, type: 'note', titre: 'x' }); assert.equal(s.appareils.get(B).jeton, null); await envoie(s, { a: B, de: A, type: 'note', titre: 'y' }); assert.equal(recus.length, 3);
  } finally { apns.fermer(); apple.close(); }
});
/** deux téléphones autour d'une sonnette ; un WebRTC joué : il se relie dès que l'offre et la réponse se sont croisées */
function telephone(s, id, { natif = null } = {}) {
  const pistes = [], T = { id, etats: [], fins: [], pistes }; class Pair { constructor(o) { this.o = o; T.pc = this; } addTrack(t) { pistes.push(t); } async createOffer() { return { type: 'offer', sdp: 'o' }; } async createAnswer() { return { type: 'answer', sdp: 'r' }; } async setLocalDescription(d) { this.l = d; this.onicecandidate({ candidate: { candidate: 'g-' + id } }); this.voir(); } async setRemoteDescription(d) { this.remoteDescription = d; this.voir(); } async addIceCandidate(g) { (T.glaces ||= []).push(g.candidate); } voir() { if (this.l && this.remoteDescription) { this.connectionState = 'connected'; setTimeout(() => this.onconnectionstatechange && this.onconnectionstatechange(), 0); } } close() { this.ferme = true; } }
  const el = () => ({ classList: { toggle() {} }, setAttribute() {}, addEventListener() {}, querySelector: () => ({ innerHTML: '', classList: { add() {} } }), remove() { T.voile = null; }, innerHTML: '' }), W = { RTCPeerConnection: Pair, crypto, setTimeout, clearTimeout, setInterval, clearInterval, document: { createElement: () => (T.voile = el()), body: { appendChild() {} } } };
  T.sonnette = creerSonnetteApp({ id, nom: () => id, attente: 5, dormir: (ms) => dors(Math.min(ms, 5)), appel: (m, c, x) => s.repondre(m, c, x && JSON.parse(JSON.stringify(x))), surMessage: (m) => T.appel.recevoir(m) });
  T.appel = creerAppelXb({ W, sonnette: () => T.sonnette, moi: () => id, natif, surFin: (x) => T.fins.push(x), media: async () => { const t = { enabled: true, stop() { this.arrete = true; } }; return { getTracks: () => [t], getAudioTracks: () => [t], getVideoTracks: () => [] }; } }); return T;
}
const jusqua = async (f, quoi, tours = 300) => { for (let i = 0; i < tours; i++) { if (f()) return; await dors(5); } assert.fail('jamais : ' + quoi); };
test('un appel d\'un bout à l\'autre : ça sonne, on répond, on est reliés, l\'un raccroche, les deux micros se ferment', async () => {
  const s = creerSonnette(), a = telephone(s, A), b = telephone(s, B); a.sonnette.demarrer(); b.sonnette.demarrer(); await jusqua(() => s.appareils.size === 2, 'déclarés'); assert.deepEqual((await a.sonnette.lister()).map((x) => x.id), [B]);
  try {
    await a.appel.appeler({ id: B, nom: 'B' }); await jusqua(() => b.appel.en(), 'ça sonne chez B'); assert.deepEqual(b.appel.en().sens + ' ' + b.appel.en().nom, 'arrive ' + A); assert.equal(b.pistes.length, 0, 'pas de micro avant de répondre');
    b.appel.repondre(); await jusqua(() => a.appel.en().etat === 'en cours' && b.appel.en().etat === 'en cours', 'reliés'); assert.deepEqual([a.glaces, b.glaces], [['g-' + B], ['g-' + A]]); a.appel.raccrocher(); await jusqua(() => !b.appel.en(), 'B voit la fin'); assert.ok(a.pistes[0].arrete && b.pistes[0].arrete && a.pc.ferme && b.pc.ferme); assert.equal(a.fins.length, 1);
    // occupé, puis refusé
    await a.appel.appeler({ id: B, nom: 'B' }); await jusqua(() => b.appel.en(), 'ça sonne'); await s.repondre('POST', '/px/boxion/sonnette/envoyer', { a: B, de: A, type: 'appel', appel: 'autre-appel', nom: 'C' }); await dors(30); assert.equal(b.appel.en().nom, A, 'le deuxième appel ne prend pas la place'); b.appel.refuser(); await jusqua(() => !a.appel.en(), 'refusé'); assert.equal(a.fins.at(-1).raison, 'refusé');
  } finally { a.sonnette.arreter(); b.sonnette.arreter(); }
});
test('l\'iPhone : c\'est CallKit qui sonne, l\'écran de l\'app reste libre ; « répondu » sur le téléphone relie', async () => {
  const s = creerSonnette(), n = [], natif = Object.fromEntries(['sonner', 'depart', 'relie', 'fin'].map((g) => [g, (o) => { n.push(g + ' ' + o.appel); }])), a = telephone(s, A), b = telephone(s, B, { natif }); await a.sonnette.declarer(); await b.sonnette.declarer(); a.sonnette.demarrer(); b.sonnette.demarrer();
  try { await a.appel.appeler({ id: B, nom: 'B' }); await jusqua(() => n.length, 'CallKit'); const id = b.appel.en().id; assert.equal(n[0], 'sonner ' + id); assert.equal(b.voile, undefined); b.appel.sonne({ appel: id, de: A }, { repondu: true }); await jusqua(() => a.appel.en() && a.appel.en().etat === 'en cours', 'reliés'); await jusqua(() => n.includes('relie ' + id), 'relie'); b.appel.raccrocher(); await jusqua(() => !a.appel.en(), 'fin'); assert.ok(n.includes('fin ' + id)); }
  finally { a.sonnette.arreter(); b.sonnette.arreter(); }
});
test('le téléphone : sans boxion, un boxion sans sonnette, ou un boxion éteint, il le dit et réessaie sans tourner fou', async () => {
  let n = 0; const mk = (appel) => creerSonnetteApp({ id: A, appel, dormir: (ms) => { n++; return dors(ms > 900 ? 8 : 1); } }), x = mk(async () => null); await assert.rejects(x.declarer(), /pas de boxion/); await assert.rejects(mk(async () => ({ status: 404, data: null })).declarer(), /pas encore de sonnette/);
  const y = mk(async () => { throw new Error('éteint'); }); y.demarrer(); await dors(40); y.arreter(); assert.match(String(n), /^[1-9]$|^1\d$/); assert.equal(y.etat(), 'éteinte');
});
/** la colle, sur un faux téléphone : etat() rend ce que le natif sait ; micros : combien de fois le micro s'est ouvert */
function colle({ plateforme = 'android', sonne = null, boxion = 200, actif = true, l = [], lent = 0 } = {}) {
  const C = { micros: 0, dits: [], boxion, l, liste: null, envoyes: [], pistes: [] }, doc = { hidden: false, body: { appendChild() {} }, createElement: () => ({ classList: { toggle() {} }, setAttribute() {}, addEventListener() {}, remove() {}, innerHTML: '', querySelector: () => ({ innerHTML: '', classList: { add() {} } }) }) };
  const natif = Object.fromEntries(['activer', 'arreter', 'etat', 'fin', 'sonner', 'depart', 'relie', 'vu'].map((g) => [g, async (o) => { C.dits.push(g); (C.dit ||= {})[g] = o; return g === 'etat' ? { active: true, ...(sonne ? { sonne } : {}) } : { voip: '' }; }])); natif.sur = (e, f) => { (C.ev ||= {})[e] = f; return () => {}; };
  const W = { document: doc, crypto, setTimeout: (f, ms) => setTimeout(f, ms > 900 ? 90 : ms), clearTimeout, setInterval: () => 0, clearInterval() {}, RTCPeerConnection: class { addTrack() {} close() {} }, navigator: { mediaDevices: { getUserMedia: async () => { C.micros++; const t = { enabled: true, stop() { this.arrete = true; } }; C.pistes.push(t); return { getTracks: () => [t], getAudioTracks: () => [t], getVideoTracks: () => [] }; } } }, jOSNatif: { peut: () => true, sonnette: natif } };
  const b = { tout: true, appel: async (m, c, x) => { if (lent) await dors(lent); if (C.boxion === 'mort') throw new Error('éteint'); if (/envoyer/.test(c)) C.envoyes.push(x); if (/ecoute/.test(c)) { const de = +/de=(\d+)/.exec(c)[1], l2 = C.l.filter((m2) => m2.n > de); if (!l2.length) await dors(10); return { status: C.boxion, data: { n: l2.length ? l2.at(-1).n : de, l: l2 } }; } return { status: C.boxion, data: { ok: true, n: C.l.length ? C.l.at(-1).n : 0, ice: [], appareils: [] } }; } }; C.liste = [b];
  C.px = creerSonnettePx({ W, plateforme, boxions: { liste: () => C.liste, lien: async () => (C.liste.length ? { url: 'https://b', cle: 'c' } : null), ecouter: (f) => { C.change = f; } }, boxion: { get: async () => ({ id: 'moi-telephone', actif }), put: async () => {} } }); return C;
}
test('un lien venu d\'une page web n\'ouvre jamais le micro ; celui de l\'appel qui sonne vraiment, oui', async () => {
  const faux = { sonne: 'abcdef01-0000-4000-8000-000000000001', de: 'mechant', nom: 'ta banque', repondu: '1' }; let c = colle(); await c.px.pret; assert.equal(c.px.lien(faux), true); await dors(40); assert.equal(c.micros, 0); assert.equal(c.px.appel().en(), null); c.px.app().arreter();
  c = colle({ sonne: { appel: 'abcdef01-0000-4000-8000-000000000002', de: B, nom: 'RS-3' } }); await c.px.pret; c.px.lien(faux); await dors(40); assert.equal(c.micros, 0, 'un autre id que celui qui sonne'); c.px.lien({ ...faux, sonne: 'abcdef01-0000-4000-8000-000000000002' }); await dors(40); assert.equal(c.micros, 1); assert.equal(c.px.appel().en().nom, 'RS-3', 'le nom vient du téléphone, pas du lien'); c.px.app().arreter();
  c = colle({ plateforme: 'ios' }); await c.px.pret; c.px.lien(faux); await dors(40); assert.equal(c.micros, 0, 'sur l\'iPhone, seul CallKit répond'); c.px.app().arreter(); assert.equal(c.px.lien({ q: 'x' }), false);
});
test('« être joignable » raté : le téléphone ne reste inscrit nulle part', async () => { const c = colle({ plateforme: 'ios', boxion: 404, actif: false }); await c.px.pret; await assert.rejects(c.px.activer(), /pas encore de sonnette/); assert.equal(c.px.actif(), false); assert.equal(c.dits.at(-1), 'arreter'); });
test('la relecture du 23.12 : répondu trop tard, le micro ne reste pas ouvert ; le bouton « muet » de l\'iPhone coupe vraiment', async () => {
  const c = colle({ plateforme: 'ios' }); await c.px.pret; c.ev.repondu({ appel: 'abcdef01-0000-4000-8000-000000000003', de: B, nom: 'RS-3', video: false }); await dors(15); assert.equal(c.micros, 1); c.ev.muet({ appel: 'abcdef01-0000-4000-8000-000000000003', muet: true }); if (c.px.appel().en()) assert.equal(c.pistes[0].enabled, false);
  await jusqua(() => !c.px.appel().en(), 'la limite'); assert.ok(c.pistes[0].arrete, 'le micro est fermé'); assert.equal(c.envoyes.at(-1).type, 'fin', 'et l\'autre le sait'); c.px.app().arreter();
});
test('l\'app réveillée par « répondre » : l\'offre arrivée entre-temps n\'est pas sautée', async () => {
  const c = colle({ plateforme: 'ios', lent: 15, l: [{ n: 7, type: 'note', titre: 'vieille' }] }), id = 'abcdef01-0000-4000-8000-000000000004'; await dors(5); if (c.ev) c.ev.repondu({ appel: id, de: B, nom: 'RS-3' }); await jusqua(() => c.envoyes.some((x) => x.d && x.d.oui), 'oui envoyé'); assert.equal(c.px.app().etat(), 'à l\'écoute', 'déclaré AVANT de dire oui'); c.px.appel().raccrocher(); c.px.app().arreter();
});
test('le boxion éteint au lancement : l\'écoute part quand même et revient ; retiré, plus rien ne reste dans le téléphone', async () => {
  const c = colle({ boxion: 'mort' }); await c.px.pret; assert.equal(c.px.app().actif(), true); c.boxion = 200; c.l = []; await jusqua(() => c.px.app().etat() === 'à l\'écoute', 'revenue', 1400); c.l = [{ n: 9, type: 'note', titre: 'x' }]; await jusqua(() => c.dit.vu && c.dit.vu.n === 9, 'le service sait jusqu\'où on a lu');
  c.liste = []; c.change(); await jusqua(() => c.dits.at(-1) === 'arreter', 'arrêté'); assert.equal(c.px.actif(), false); assert.equal(c.px.app().actif(), false);
});
test('Android : l\'app ouverte par son icône pendant que ça sonne montre l\'appel, et la fin fait taire la notification', async () => {
  const id = 'abcdef01-0000-4000-8000-000000000005', c = colle({ sonne: { appel: id, de: B, nom: 'RS-3', video: false } }); await c.px.pret; await jusqua(() => c.px.appel().en(), 'à l\'écran'); assert.equal(c.px.appel().en().etat, 'sonne'); assert.equal(c.micros, 0, 'pas de micro sans répondre');
  c.dits.length = 0; c.l = [{ n: 3, type: 'fin', appel: id, de: B }]; await jusqua(() => !c.px.appel().en(), 'fini'); assert.ok(c.dits.includes('fin') && c.dit.fin.appel === id); c.px.app().arreter();
});
