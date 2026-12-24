// ⇩ (0.99.95) la musique hors ligne (src/lot/hors-ligne.js), la musique qui ne s'arrête plus (src/app/gel.js), chaque mot est un ploxion (src/lot/mots.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { cheminDe, nomFichier, nomListe, creerHorsLigne } from '../src/lot/hors-ligne.js';
import { installerGel } from '../src/app/gel.js';
import { slugMot, estMot, creerMots } from '../src/lot/mots.js';

const memoire = () => { const m = new Map(); return { m, get: async (s, k) => m.get(s + '/' + k), put: async (s, k, v) => { m.set(s + '/' + k, v); } }; };
const attendre = (ms = 20) => new Promise(r => setTimeout(r, ms));

test('⇩ ce qui se garde : tes fichiers (le boxion, le téléchargeur) ; pas YouTube Music ni Spotify ; le nom de la liste, l\'extension du son', () => {
  assert.equal(cheminDe({ source: 'fichier', id: '0123456789abcdef' }), '/px/boxion/file/0123456789abcdef');
  assert.equal(cheminDe({ source: 'fichier', id: 'fs:ytdl/Un son.mp3' }), '/fs/read?path=ytdl%2FUn%20son.mp3');
  assert.equal(cheminDe({ source: 'ytmusic', id: 'abc' }), null); assert.equal(cheminDe({ source: 'spotify', id: 'x' }), null);
  assert.match(nomFichier('/px/boxion/file/a', 'audio/mp4'), /^musique\/[a-z0-9]+\.m4a$/);
  assert.match(nomFichier('/px/boxion/file/a', null), /\.mp3$/);
  assert.equal(nomFichier('/px/boxion/file/a', 'audio/mpeg'), nomFichier('/px/boxion/file/a', 'audio/mpeg'), 'stable');
  assert.equal(nomListe({ items: [{ liste: 'Psytrance du matin' }], index: 0 }), 'Psytrance du matin');
  assert.equal(nomListe({ items: [{ album: 'Adhana' }], index: 0 }), 'Adhana');
});

test('⇩ garder la file du lecteur : chaque titre gardable descend sur le téléphone, rangé sous la playlist ; media() lit la copie ; retirer efface', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>').window;
  const b = memoire(), ecrits = [], effaces = [];
  const fs = { telecharger: async ({ url, path }) => { ecrits.push([url, path]); return { chemin: 'file:///app/' + path }; }, supprimer: async (u) => { effaces.push(u); } };
  const file = { items: [{ source: 'fichier', id: '0123456789abcdef', titre: 'Pranava', artistes: [{ nom: 'X' }], album: 'Live', liste: 'Le labo' }, { source: 'ytmusic', id: 'yt1', titre: 'pas gardable' }, { source: 'fichier', id: 'fs:ytdl/b.m4a', titre: 'Deux' }], index: 0 };
  const hl = creerHorsLigne({ W, boxion: b, fs, lecteur: () => ({ file: () => file }), adresse: async (c) => ({ url: 'https://signe/' + c }), type: async () => 'audio/mpeg', convertir: (u) => 'capacitor://localhost/_capacitor_file_' + u.slice(7) });
  hl.mount(W.document.getElementById('h')); await hl.pret;
  const r = await hl.garderFile();
  assert.equal(r.liste.nom, 'Le labo'); assert.equal(r.ignores, 1, 'YouTube ne se garde pas');
  await attendre(30);
  assert.equal(ecrits.length, 2); assert.equal(ecrits[0][0], 'https://signe//px/boxion/file/0123456789abcdef');
  assert.match(hl.local('/px/boxion/file/0123456789abcdef'), /^capacitor:\/\/localhost\/_capacitor_file_\/app\/musique\/.+\.mp3$/, 'la copie du téléphone');
  assert.equal(hl.local('/px/boxion/file/ffffffffffffffff'), null);
  assert.deepEqual((await b.get('hors-ligne', 'listes'))[0].cles.length, 2);
  // garder deux fois : rien n'est retéléchargé
  await hl.garderFile(); await attendre(20); assert.equal(ecrits.length, 2);
  // jouer la liste : l'<audio> de l'app lit la copie
  W.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
  hl.jouer(r.liste.id, 0);
  assert.ok(W.document.querySelector('[data-hl-lecteur]').textContent.includes('Pranava'));
  // retirer la liste : les fichiers partent
  await hl.oublierListe(r.liste.id);
  assert.equal(effaces.length, 2); assert.equal(hl.local('/px/boxion/file/0123456789abcdef'), null);
  W.close();
});

test('⇩ sans réseau ni compte : le titre n\'est pas gardé (aucune adresse), l\'erreur est dite, rien n\'est cassé', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>').window;
  const hl = creerHorsLigne({ W, boxion: memoire(), fs: { telecharger: async () => ({ chemin: 'x' }) }, lecteur: () => ({ file: () => ({ items: [{ source: 'fichier', id: '0123456789abcdef', titre: 'A' }], index: 0 }) }), adresse: async () => null });
  hl.mount(W.document.getElementById('h')); await hl.garderFile(); await attendre(20);
  assert.equal(Object.keys(hl.titres()).length, 0);
  assert.match(W.document.querySelector('[data-hl-etat]').textContent, /pas gardé/);
  W.close();
});

test('♫ un <audio> détaché (le lecteur commun du labo : new Audio()) appartient au ploxion qui l\'a lancé : le routeur sait qu\'il joue', () => {
  const W = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true }).window;
  let devant = 'musique';
  W.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
  const g = installerGel({ W, courant: () => devant, vivants: () => ['musique', 'proche'] });
  const a = new W.Audio(); a.src = 'https://labo/son.mp3'; a.play();
  Object.defineProperty(a, 'paused', { configurable: true, get: () => false });
  devant = 'proche'; a.play();   // le titre suivant, lancé quand on est ailleurs : le propriétaire reste Musique
  assert.equal(g.proprietaire(a), 'musique');
  assert.equal(g.aDuSon('musique'), true); assert.equal(g.aDuSon('proche'), false);
  Object.defineProperty(a, 'paused', { configurable: true, get: () => true });
  assert.equal(g.aDuSon('musique'), false, 'en pause : il peut dormir');
  W.close();
});

test('◇ chaque mot est un ploxion : créé (son nom gardé, son identifiant normalisé), retrouvé au lancement, ses notes gardées ; jamais par-dessus un vrai ploxion', async () => {
  assert.equal(slugMot('Fleur de lys'), 'fleur-de-lys'); assert.equal(slugMot('Été'), 'ete');
  assert.ok(estMot('tsoin')); assert.ok(estMot('Fleur de lys')); assert.ok(!estMot('https://x.ch')); assert.ok(!estMot('/ouvre x')); assert.ok(!estMot('une phrase bien trop longue pour un mot'));
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>').window, b = memoire();
  const M = creerMots({ W, boxion: b, existe: (id) => id === 'musique', catalogue: () => [{ id: 'jardin', nom: 'Jardin des fleurs' }] });
  assert.equal(await M.creer('Fleur'), 'fleur');
  assert.ok(W.jOSApps.fleur, 'un vrai ploxion (jOSApps)'); assert.deepEqual(M.ploxions().map(p => [p.id, p.nom, p.cat]), [['fleur', 'Fleur', 'mots']]);
  assert.equal(await M.creer('Musique'), 'musique'); assert.equal(M.ploxions().length, 1, 'le vrai Musique reste le vrai');
  assert.equal(await M.creer('https://x.ch'), null);
  // sa page : les notes gardées, les ploxions qui en parlent
  const inst = W.jOSApps.fleur.mount(W.document.getElementById('h'));
  assert.ok(W.document.querySelector('[data-mot-va="jardin"]'), 'Jardin des fleurs en parle');
  const n = W.document.querySelector('[data-mot-notes]'); n.value = 'une fleur du labo'; n.dispatchEvent(new W.Event('input')); await attendre(450);
  assert.equal((await b.get('mots', 'fleur')).notes, 'une fleur du labo');
  inst.unmount();
  // au lancement suivant : retrouvé
  const W2 = new JSDOM('<!doctype html><body></body>').window, M2 = creerMots({ W: W2, boxion: b }); await M2.pret;
  assert.ok(W2.jOSApps.fleur); assert.equal(M2.ploxions()[0].nom, 'Fleur');
  W.close(); W2.close();
});

// 🚗 (0.99.103, CarPlay) : la voiture reçoit la bibliothèque, l'iPhone qui rejoue arrête le lecteur de la voiture, la pause se voit ; les chemins
// d'avant une mise à jour d'iOS (un autre UUID de conteneur) sont recalés
import { relocaliser } from '../src/lot/hors-ligne.js';

test('⇩ relocaliser : un fichier gardé avant une mise à jour d\'iOS est recalé sur le dossier « musique » d\'aujourd\'hui ; sans racine, tel quel', () => {
  const avant = 'file:///var/mobile/Containers/Data/Application/AAAA/Documents/musique/3k2j.mp3';
  assert.equal(relocaliser(avant, 'file:///var/mobile/Containers/Data/Application/BBBB/Documents/musique/'), 'file:///var/mobile/Containers/Data/Application/BBBB/Documents/musique/3k2j.mp3');
  assert.equal(relocaliser(avant, 'file:///var/mobile/Containers/Data/Application/BBBB/Documents/musique'), 'file:///var/mobile/Containers/Data/Application/BBBB/Documents/musique/3k2j.mp3');
  assert.equal(relocaliser(avant, null), avant); assert.equal(relocaliser(avant, 'file:///ailleurs/Documents'), avant, 'une racine qui n\'est pas « musique » : rien');
  assert.equal(relocaliser('', 'file:///x/musique'), ''); assert.equal(relocaliser('file:///x/autre/a.mp3', 'file:///y/musique'), 'file:///x/autre/a.mp3');
});

test('🚗 Hors ligne et la voiture : lu() après le boxion, change() à chaque liste gardée, quandJoue() au ▶, pausePage(), l\'état et la position pour Media Session', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>').window;
  const ms = { playbackState: 'none', positions: [], mains: {}, setActionHandler(k, f) { this.mains[k] = f; }, setPositionState(p) { this.positions.push(p); } };
  Object.defineProperty(W.navigator, 'mediaSession', { configurable: true, value: ms });
  let changes = 0, joues = 0;
  const fs = { telecharger: async ({ path }) => ({ chemin: 'file:///var/mobile/Containers/Data/Application/AAAA/Documents/' + path }), supprimer: async () => {} };
  const file = { items: [{ source: 'fichier', id: '0123456789abcdef', titre: 'Pranava', liste: 'Le labo', secondes: 245 }, { source: 'fichier', id: 'fedcba9876543210', titre: 'Deux' }], index: 0 };
  const hl = creerHorsLigne({ W, boxion: memoire(), fs, lecteur: () => ({ file: () => file }), adresse: async (c) => ({ url: 'https://signe' + c }), convertir: (u) => 'capacitor://localhost/_capacitor_file_' + u.slice(7),
    racine: () => 'file:///var/mobile/Containers/Data/Application/BBBB/Documents/musique', change: () => { changes++; }, quandJoue: () => { joues++; } });
  assert.equal(hl.lu(), false, 'pas encore relu : la voiture ne reçoit rien');
  await hl.pret; await attendre(5);
  assert.equal(hl.lu(), true); assert.equal(changes, 1, 'relu : la voiture reçoit la bibliothèque');
  const r = await hl.garderFile(); await attendre(30);
  assert.ok(changes >= 3, 'chaque titre gardé : la bibliothèque suit');
  assert.match(hl.local('/px/boxion/file/0123456789abcdef'), /\/BBBB\/Documents\/musique\//, 'le dossier d\'aujourd\'hui, pas celui du téléchargement');
  // ▶ sur l'iPhone : le lecteur de la voiture s'arrête ; puis la voiture joue : l'iPhone se tait
  let enPause = true;
  W.HTMLMediaElement.prototype.play = function () { enPause = false; this.dispatchEvent(new W.Event('play')); return Promise.resolve(); };
  W.HTMLMediaElement.prototype.pause = function () { enPause = true; this.dispatchEvent(new W.Event('pause')); };
  Object.defineProperty(W.HTMLMediaElement.prototype, 'paused', { configurable: true, get: () => enPause });
  hl.jouer(r.liste.id, 0);
  assert.equal(joues, 1); assert.equal(hl.enLecture(), true); assert.equal(ms.playbackState, 'playing');
  assert.equal(typeof ms.mains.seekto, 'function', 'la barre de temps de l\'écran verrouillé et de la voiture');
  hl.pausePage();
  assert.equal(hl.enLecture(), false); assert.equal(ms.playbackState, 'paused', 'la pause se voit (avant : toujours « joue »)');
  W.close();
});

test('⇩ (2.3.1) le magasin commun : un titre descendu par Musique a sa liste ici et dans la voiture ; la raison d\'un raté se lit ; retirer rend la place', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>').window, la = new Map(), oublies = [], A = '/px/boxion/file/0123456789abcdef', B = '/px/boxion/file/aaaabbbbccccdddd';
  const sons = { uri: (c) => la.get(c) || null, descendre: async (c) => { if (c === B) throw new Error('le labo est coupé : rallume-le dans ⚙ › Réseau'); la.set(c, 'file:///NoCloud/sons/a.mp3'); }, oublier: async (c) => { oublies.push(c); la.delete(c); } };
  const hl = creerHorsLigne({ W, boxion: memoire(), sons, convertir: (u) => 'capacitor://localhost/_capacitor_file_' + u.slice(7), lecteur: () => ({ file: () => ({ items: [{ source: 'fichier', id: '0123456789abcdef', titre: 'Un', liste: 'Nuit' }, { source: 'fichier', id: 'aaaabbbbccccdddd', titre: 'Deux', liste: 'Nuit' }], index: 0 }) }) });
  hl.mount(W.document.getElementById('h')); await hl.pret; await hl.garderFile(); await attendre(30); assert.match(W.document.querySelector('[data-hl-etat]').textContent, /1 titre pas gardé \(le labo est coupé : rallume-le/, W.document.querySelector('[data-hl-etat]').textContent); assert.equal(hl.titres()[A].fichier, 'file:///NoCloud/sons/a.mp3', 'la voiture reçoit le vrai fichier'); assert.match(hl.local(A), /sons\/a\.mp3$/);
  la.set(B, 'file:///NoCloud/sons/b.mp3'); const l = await hl.ranger('Album', [{ it: { titre: 'Deux', artistes: [{ nom: 'Ana' }], album: { nom: 'Album' }, secondes: 60 }, chemin: B }, { it: { titre: 'raté' }, chemin: '/px/boxion/file/0000000000000000' }]); assert.deepEqual(l.cles, [B]); assert.equal(hl.titres()[B].artistes, 'Ana'); assert.equal(await hl.ranger('Rien', []), null);
  la.delete(A); assert.equal(hl.local(A), null, 'un fichier disparu'); assert.equal(hl.titres()[A], undefined); await hl.oublierListe(l.id); assert.deepEqual(oublies, [], 'une autre liste l\'a encore'); await hl.oublierListe(hl.listes()[0].id); assert.ok(oublies.includes(B)); W.close();
});
