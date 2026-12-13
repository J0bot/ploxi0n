// (0.99.96) ∿ le fondu de 12 s (src/lot/fondu.js) · ⧗● l'enregistreur de tsoins de gestes (src/lot/gestes.js) · ☀ le réveil (src/lot/reveil.js, PloxiReveil)
// · ☏ ◉ appel et appel vidéo (src/lot/appel.js) · les réglages de Musique du labo (app.css)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerFondu, memeOrigine, brancherLecteurLabo } from '../src/lot/fondu.js';
import { creerGestes, selDe } from '../src/lot/gestes.js';
import { creerReveil, prochaine } from '../src/lot/reveil.js';
import { creerAppels, cheminsAppel } from '../src/lot/appel.js';
import { CASES } from '../src/app/koins.js';

const memoire = () => { const m = new Map(); return { m, get: async (s, k) => m.get(s + '/' + k), put: async (s, k, v) => { m.set(s + '/' + k, v); }, append: async () => {} }; };
const attendre = (ms = 20) => new Promise(r => setTimeout(r, ms));
const ici = (f) => new URL('../' + f, import.meta.url);

/** un <audio> de test : src posé → canplay ; play() → il joue ; le temps avance à la main */
function fauxAudio(W) {
  return class FauxAudio extends W.EventTarget {
    constructor() { super(); this._src = ''; this.paused = true; this.currentTime = 0; this.volume = 1; this.muted = false; this.duration = 200; }
    get src() { return this._src; } set src(v) { this._src = v; this.currentTime = 0; if (v) setTimeout(() => this.dispatchEvent(new W.Event('canplay')), 1); }
    get currentSrc() { return this._src; }
    play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } removeAttribute() { this._src = ''; } load() {}
  };
}

test('∿ le fondu (Android, le web : les volumes) : le fantôme reprend le son qui part et s\'efface, le suivant monte, le volume revient', async () => {
  const W = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' }).window; W.Audio = fauxAudio(W);
  const f = creerFondu({ W, libre: true });
  const el = new W.Audio(); el.src = 'http://localhost/a.mp3'; await el.play(); el.currentTime = 188; el.volume = 0.8;
  let avance = 0;
  const ok = await f.enchainer({ el, D: 1, avancer: () => { avance++; el.src = 'http://localhost/b.mp3'; el.play(); setTimeout(() => el.dispatchEvent(new W.Event('playing')), 5); } });
  assert.equal(ok, true); assert.equal(avance, 1, 'le lecteur passe au suivant, sur son <audio>'); assert.ok(f.enCours());
  assert.equal(el.volume, 0, 'le suivant part de zéro');
  await attendre(600); assert.ok(el.volume > 0 && el.volume < 0.8, 'il monte');
  await attendre(700); assert.equal(f.enCours(), false); assert.equal(el.volume, 0.8, 'fini : le volume d\'avant');
  // déjà un fondu, un <audio> en pause : rien
  el.pause(); assert.equal(await f.enchainer({ el, D: 1, avancer: () => {} }), false);
  W.close();
});

test('∿ le fondu sur iPhone (Web Audio) : l\'<audio> muet pendant le fondu, jamais pour un son d\'ailleurs ; l\'AudioContext coupé rend la main', async () => {
  const W = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' }).window; W.Audio = fauxAudio(W);
  const gains = [];
  const ctx = { state: 'running', currentTime: 0, destination: {}, resume: async () => {}, createMediaElementSource: () => ({ connect() {} }),
    createGain: () => { const g = { gain: { value: 1, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.cible = v; }, cancelScheduledValues() {} }, connect() {}, disconnect() {} }; gains.push(g); return g; } };
  const f = creerFondu({ W, libre: false, contexte: () => ctx });
  assert.ok(memeOrigine('http://localhost/_capacitor_file_/m.mp3', W)); assert.ok(memeOrigine('blob:http://localhost/x', W)); assert.ok(!memeOrigine('https://labo.j0bot.ch/px/boxion/file/a', W));
  const el = new W.Audio(); el.src = 'http://localhost/_capacitor_file_/a.mp3'; await el.play(); el.currentTime = 190;
  const ok = await f.enchainer({ el, D: 2, avancer: () => { el.src = 'http://localhost/_capacitor_file_/b.mp3'; el.play(); setTimeout(() => el.dispatchEvent(new W.Event('playing')), 5); } });
  assert.equal(ok, true); assert.equal(el.muted, true, 'l\'<audio> se tait : les fantômes parlent');
  assert.equal(gains[0].gain.value, 1); assert.equal(gains[0].gain.cible, 0, 'le son qui part : une rampe vers 0');
  await attendre(60); assert.equal(gains.length, 2); assert.equal(gains[1].gain.cible, 1, 'le son qui arrive : une rampe vers 1');
  ctx.state = 'interrupted'; await attendre(200);
  assert.equal(el.muted, false, 'iOS a coupé l\'audio : l\'<audio> reprend, jamais de silence'); assert.equal(f.enCours(), false);
  // un son du réseau sans CORS : pas de fondu (la transition d'avant)
  ctx.state = 'running'; el.src = 'https://labo.j0bot.ch/px/boxion/file/c'; await el.play();
  assert.equal(await f.enchainer({ el, D: 2, avancer: () => {} }), false); assert.equal(el.muted, false);
  W.close();
});

test('∿ le fondu sur le lecteur du labo (jOSMusique) : à la fin d\'un fichier qui a un suivant ; pas « répéter un », pas la fin de la file ; M.fondu du labo : on n\'y touche pas', async () => {
  const W = new JSDOM('<!doctype html><body></body>').window, ecoutes = [], appels = [];
  const fondu = { enCours: () => false, enchainer: async (o) => { appels.push(o); return true; } };
  let file = { items: [{}, {}, {}], index: 0, repeter: 'non' };
  W.jOSMusique = { on: (e, fn) => { if (e === 'temps') ecoutes.push(fn); }, enCours: () => ({ source: 'fichier', id: 'a' }), file: () => file, elementAudio: () => ({ paused: false }), suivant: () => {} };
  assert.equal(brancherLecteurLabo({ W, fondu, duree: () => 12 }), true); assert.equal(brancherLecteurLabo({ W, fondu }), false, 'une fois');
  ecoutes[0]({ position: 100, duree: 200 }); assert.equal(appels.length, 0, 'pas encore');
  ecoutes[0]({ position: 189, duree: 200 }); assert.equal(appels.length, 1); assert.ok(Math.abs(appels[0].D - 11) < 0.01);
  ecoutes[0]({ position: 190, duree: 200 }); assert.equal(appels.length, 1, 'un seul fondu par titre');
  file = { items: [{}, {}], index: 1, repeter: 'non' }; W.jOSMusique.enCours = () => ({ source: 'fichier', id: 'b' });
  ecoutes[0]({ position: 195, duree: 200 }); assert.equal(appels.length, 1, 'le dernier va au bout');
  file = { items: [{}, {}], index: 0, repeter: 'un' }; W.jOSMusique.enCours = () => ({ source: 'fichier', id: 'c' });
  ecoutes[0]({ position: 195, duree: 200 }); assert.equal(appels.length, 1, 'répéter un : pas de fondu');
  file = { items: [{}, {}], index: 0, repeter: 'non' }; W.jOSMusique.enCours = () => ({ source: 'fichier', id: 'd' }); W.jOSMusique.fondu = () => {};
  ecoutes[0]({ position: 195, duree: 200 }); assert.equal(appels.length, 1, 'le labo a son fondu (RS-1, calé sur le beat)');
  W.close();
});

test('⧗● l\'enregistreur de tsoins : le format du labo (aller, clicDans, saisir), jamais un mot de passe, jamais la pastille ; rejoué ici', async () => {
  const W = new JSDOM('<!doctype html><body><div data-px="carte"><button data-x="go">go</button><input data-champ><input type="password" data-mdp></div></body>', { pretendToBeVisual: true }).window;
  let devant = 'musique'; const ouverts = [], b = memoire();
  const G = creerGestes({ W, boxion: b, courant: () => devant, ouvrir: (id) => { ouverts.push(id); devant = id; }, vrai: () => true });
  assert.equal(G.demarrer('le chemin'), true); assert.ok(W.document.querySelector('.px-gs-pastille[data-xb-hors]'));
  const go = W.document.querySelector('[data-x="go"]');
  go.dispatchEvent(new W.MouseEvent('click', { bubbles: true, clientX: 5, clientY: 5 }));
  const ch = W.document.querySelector('[data-champ]'); ch.value = 'le labo'; ch.dispatchEvent(new W.Event('input', { bubbles: true })); ch.value = 'le labo du xer'; ch.dispatchEvent(new W.Event('input', { bubbles: true }));
  const mdp = W.document.querySelector('[data-mdp]'); mdp.value = 'secret'; mdp.dispatchEvent(new W.Event('input', { bubbles: true }));
  W.document.querySelector('.px-gs-pastille [data-gs="etape"]').click();   // la pastille : une étape, pas un geste
  devant = 'proche'; go.dispatchEvent(new W.MouseEvent('click', { bubbles: true }));
  const ts = G.arreter({ feuille: false });
  assert.equal(ts.v, 1); assert.equal(ts.genre, 'gestes'); assert.equal(ts.nom, 'le chemin'); assert.equal(ts.page, '/px/musique'); assert.match(ts.debut, /^\d{4}-\d\d-\d\dT/); assert.ok(ts.duree_ms >= 0);
  assert.deepEqual(ts.actions.map(a => a.f), ['aller', 'clicDans', 'saisir', 'etape', 'aller', 'clicDans']);
  assert.equal(ts.actions[1].args[0], '[data-x="go"]'); assert.equal(ts.actions[2].args[1], 'le labo du xer', 'une saisie, sa dernière valeur');
  assert.ok(!JSON.stringify(ts).includes('secret'), 'jamais un mot de passe'); assert.deepEqual(ts.actions[4].args, ['/px/proche']); assert.equal(ts.etapes.length, 1);
  assert.equal(W.document.querySelector('.px-gs-pastille'), null);
  // garder : la liste du téléphone ; rejouer : les mêmes gestes
  await G.garder(ts); assert.equal((await b.get('tsoins-gestes', 'liste'))[0].nom, 'le chemin');
  let clics = 0; go.addEventListener('click', () => clics++);
  devant = 'musique'; await G.rejouer({ ...ts, actions: ts.actions.map((a, i) => ({ ...a, t: i })) }, { vitesse: 100 });
  assert.deepEqual(ouverts, ['musique', 'proche']); assert.equal(clics, 2);
  assert.equal(W.document.querySelector('[data-champ]').value, 'le labo du xer');
  assert.equal(selDe(W.document.querySelector('[data-champ]'), W), '[data-champ]');
  W.close();
});

test('⧗● le koin : la case « enregistrer un tsoin » dans le koin de droite, seulement si l\'app la branche', () => {
  assert.deepEqual(CASES.droite.map(c => c[1]), ['xer', 'carte', 'gestes', 'xion']);
  assert.match(readFileSync(ici('src/app/koins.js'), 'utf8'), /k !== 'gestes' \|\| actions\.gestes/);
  assert.match(readFileSync(ici('src/main.js'), 'utf8'), /gestes: \(\) => gestes\.basculer\(\)/);
});

test('☀ le réveil : la prochaine sonnerie (une fois, en semaine), posée dans l\'iPhone par AlarmKit (la permission d\'abord), retirée', async () => {
  const lun7 = new Date(2026, 11, 7, 6, 0);   // lundi 7 décembre 2026, 6 h
  assert.equal(prochaine({ h: 7, m: 30, jours: [] }, lun7).getTime(), new Date(2026, 11, 7, 7, 30).getTime());
  assert.equal(prochaine({ h: 5, m: 0, jours: [] }, lun7).getTime(), new Date(2026, 11, 8, 5, 0).getTime(), 'passé : demain');
  assert.equal(prochaine({ h: 9, m: 0, jours: [6, 0] }, lun7).getTime(), new Date(2026, 11, 12, 9, 0).getTime(), 'le week-end : samedi');
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>').window, b = memoire(), appels = [];
  const natif = { dispo: async () => ({ alarmkit: true, etat: 'a-demander' }), autoriser: async () => { appels.push(['autoriser']); return { etat: 'oui' }; },
    poser: async (o) => { appels.push(['poser', o]); return { ok: true }; }, retirer: async (o) => { appels.push(['retirer', o]); return { ok: true }; } };
  const notifs = { planifier: async () => { appels.push(['notifs']); return true; }, annuler: async () => {} };
  const R = creerReveil({ W, boxion: b, natif, notifs }); await R.pret;
  const a = await R.ajouter({ h: 7, m: 15, jours: [1, 2, 3, 4, 5], nom: 'le labo' });
  assert.match(a.id, /^[0-9a-f-]{36}$/, 'un UUID (AlarmKit)');
  assert.deepEqual(appels.map(x => x[0]), ['autoriser', 'poser'], 'AlarmKit : aucune notification');
  assert.deepEqual(appels[1][1], { id: a.id, h: 7, m: 15, jours: [1, 2, 3, 4, 5], titre: 'le labo' });
  await R.basculer(a.id); assert.equal(appels.at(-1)[0], 'retirer', 'éteint : retiré du téléphone');
  await R.retirer(a.id); assert.equal(R.alarmes().length, 0); assert.deepEqual(await b.get('reveil', 'alarmes'), []);
  R.mount(W.document.getElementById('h')); await attendre(); assert.match(W.document.querySelector('[data-rv-mode]').textContent, /iPhone/);
  R.detruire(); W.close();
});

test('☀ sans AlarmKit : les notifications des prochains jours (et deux rappels) ; app ouverte, l\'écran sonne ; arrêté → le tsoin du réveil, l\'alarme d\'une fois s\'éteint', async () => {
  const W = new JSDOM('<!doctype html><body></body>').window, b = memoire(); let posees = [], reveils = 0;
  const R = creerReveil({ W, boxion: b, notifs: { planifier: async (l) => { posees = l; return true; }, annuler: async () => {} }, surReveil: () => reveils++ }); await R.pret;
  const a = await R.ajouter({ h: 6, m: 45, jours: [] });
  assert.equal(posees.length, 3, 'une fois : la sonnerie et deux rappels'); assert.ok(posees.every(n => n.schedule.at instanceof Date && n.schedule.allowWhileIdle));
  assert.equal(posees[1].schedule.at - posees[0].schedule.at, 60000); assert.deepEqual(await b.get('reveil', 'notifs'), posees.map(n => n.id));
  await R.ajouter({ h: 7, m: 0, jours: [0, 1, 2, 3, 4, 5, 6] }); assert.equal(posees.length, 3 + 9, 'tous les jours : trois jours d\'avance');
  R.sonner(R.alarmes().find(x => x.id === a.id)); assert.ok(W.document.querySelector('.px-rv-sonne')); assert.equal(R.sonne(), true);
  W.document.querySelector('[data-rv-s="stop"]').click();
  assert.equal(R.sonne(), false); assert.equal(reveils, 1, 'un tsoin « je me lève »'); assert.equal(R.alarmes().find(x => x.id === a.id).actif, false, 'une fois : éteinte');
  R.detruire(); W.close();
});

test('☀ le Swift : PloxiReveil (AlarmKit derrière canImport et iOS 26, l\'alerte d\'iOS 26.1), enregistré ; la permission dans Info.plist', () => {
  const swift = readFileSync(ici('ios/App/App/AppDelegate.swift'), 'utf8'), bloc = swift.slice(swift.indexOf('@objc(PloxiReveil)'), swift.indexOf('@objc(PloxiNavigateur)'));
  for (const m of ['dispo', 'autoriser', 'poser', 'retirer']) assert.match(bloc, new RegExp('CAPPluginMethod\\(name: "' + m + '"[\\s\\S]*@objc func ' + m + '\\('), m);
  assert.match(swift, /#if canImport\(AlarmKit\)\nimport AlarmKit/); assert.match(bloc, /if #available\(iOS 26\.1, \*\)/); assert.match(swift, /struct PxReveilMeta: AlarmMetadata \{\}/);
  assert.match(swift, /registerPluginInstance\(PloxiReveil\(\)\)/);
  assert.match(readFileSync(ici('ios/App/App/Info.plist'), 'utf8'), /<key>NSAlarmKitUsageDescription<\/key>\s*<string>[^<]+<\/string>/);
  assert.match(readFileSync(ici('src/natif/plugins-app.js'), 'utf8'), /registerPlugin\('PloxiReveil'\)/);
});

test('☏ ◉ appel et appel vidéo : les chemins (Téléphone, FaceTime, WhatsApp, Signal) ; tes potes en haut ; un toucher appelle', async () => {
  const f = { nom: 'RS-3', tel: ['+41790000003'], mail: ['rs3@exemple.ch'], social: {} };
  assert.deepEqual(cheminsAppel(f).map(c => c.via), ['tel', 'facetime-audio', 'whatsapp', 'signal', 'telegram']);
  assert.deepEqual(cheminsAppel(f, { video: true }).map(c => c.url).slice(0, 2), ['facetime:+41790000003', 'https://wa.me/41790000003']);
  assert.deepEqual(cheminsAppel(f, { video: true, ios: false }).map(c => c.via), ['whatsapp', 'signal', 'telegram'], 'Android : pas de FaceTime');
  assert.deepEqual(cheminsAppel({ nom: 'xerion-2', tel: [], mail: ['x2@exemple.ch'], social: {} }, { video: true }).map(c => c.url), ['facetime:x2@exemple.ch']);
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>').window, liens = [], b = memoire();
  const contacts = { pret: Promise.resolve(), fiches: () => [f, { nom: 'RS-4', tel: ['+41790000004'], mail: [], social: {} }, { nom: 'sans numéro', tel: [], mail: [], social: {} }] };
  const A = creerAppels({ W, contacts, boxion: b, ouvrirLien: (u) => liens.push(u) });
  assert.deepEqual(A.ploxions.map(p => p.id), ['appel', 'appel-video']); assert.ok(W.jOSApps.appel && W.jOSApps['appel-video']);
  W.jOSApps.appel.mount(W.document.getElementById('h')); await attendre();
  assert.equal(W.document.querySelectorAll('.px-ap-f').length, 2, 'les fiches avec un numéro ou un e-mail');
  W.document.querySelector('[data-ap-pote="+41790000004"]').click(); assert.deepEqual(A.potes(), ['+41790000004']);
  assert.match(W.document.querySelector('[data-ap-corps]').textContent, /tes potes/);
  W.document.querySelector('.px-ap-vite[data-ap-a="+41790000004"]').click(); assert.deepEqual(liens, ['tel:+41790000004']);
  assert.equal(A.recents()[0].nom, 'RS-4'); assert.deepEqual((await b.get('appel', 'potes')), ['+41790000004']);
  W.document.getElementById('h').innerHTML = ''; W.jOSApps['appel-video'].mount(W.document.getElementById('h')); await attendre();
  W.document.querySelector('.px-ap-vite[data-ap-a="+41790000003"]').click(); assert.equal(liens.at(-1), 'facetime:+41790000003');
  W.close();
});

test('⚙ les réglages de Musique du labo dans l\'app : le cube du kion redevient un bloc (une transform 3D ne touche pas un inline) ; la bande a un fond', () => {
  const css = readFileSync(ici('src/app/app.css'), 'utf8');
  assert.match(css, /\.px-hote \.rk3-cube\{display:block\}/); assert.match(css, /\.px-hote \.rk3-sc\{display:block;flex:none\}/);
  assert.match(css, /\.px-hote \.mq-b3\.mq-b3--koins\{background:linear-gradient/);
});
