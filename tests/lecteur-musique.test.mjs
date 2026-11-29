// ♫ (0.99.71, RS-7 « le bouton fichier du ploxion musique ne fonctionne pas, mon lecteur ne fonctionne pas ») :
//   - le lecteur commun du labo joue /px/boxion/file/<id> dans un new Audio() : l'app n'a pas la session du labo (302 /login) → media(chemin) ;
//   - le bouton fichier : <label><input type=file hidden></label> → le toucher du label ouvre le champ (rendu présent hors de l'écran).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { installerImages } from '../src/natif/images.js';
import { reparerLabelsFichier } from '../src/natif/fichiers-natif.js';

const SOURCE = 'https://labo.j0bot.ch';
const fenetre = () => new JSDOM('<!doctype html><html><body></body></html>', { url: 'capacitor://localhost/', runScripts: 'outside-only' }).window;
const attendre = () => new Promise(r => setTimeout(r, 5));

test('♫ un son du compte passe par media(chemin), et play() attend puis joue', async () => {
  const W = fenetre(), vus = []; let joue = 0;
  W.HTMLMediaElement.prototype.play = function () { joue++; return Promise.resolve(); };
  W.HTMLMediaElement.prototype.load = function () {};
  installerImages({ W, source: SOURCE, media: async (c) => { vus.push(c); return 'blob:capacitor://localhost/son-1'; } });
  const a = new W.Audio(); a.src = '/px/boxion/file/0123456789abcdef';
  const p = a.play(); assert.equal(joue, 0, 'pas encore : l\'adresse arrive');
  await p; await attendre();
  assert.deepEqual(vus, ['/px/boxion/file/0123456789abcdef']);
  assert.equal(a.getAttribute('src'), 'blob:capacitor://localhost/son-1'); assert.equal(joue, 1, 'puis il joue');
  // le constructeur aussi ; /fs/read aussi ; un son public reste direct
  const b = new W.Audio('/fs/read?path=ytdl%2Fx.mp3'); await attendre(); assert.equal(b.getAttribute('src'), 'blob:capacitor://localhost/son-1');
  const c = new W.Audio('/sons/clic.mp3'); assert.equal(c.getAttribute('src'), SOURCE + '/sons/clic.mp3');
  // rien de jouable : l'adresse du site (le comportement d'avant)
  const W2 = fenetre(); W2.HTMLMediaElement.prototype.load = function () {};
  installerImages({ W: W2, source: SOURCE, media: async () => null });
  const d = new W2.Audio(); d.src = '/px/boxion/file/0123456789abcdef'; await attendre();
  assert.equal(d.getAttribute('src'), SOURCE + '/px/boxion/file/0123456789abcdef');
  // un changement de morceau pendant l'attente : le dernier gagne
  const W3 = fenetre(); W3.HTMLMediaElement.prototype.load = function () {};
  installerImages({ W: W3, source: SOURCE, media: async (ch) => 'blob:x' + ch.slice(-1) });
  const e = new W3.Audio(); e.src = '/px/boxion/file/aaaaaaaaaaaaaaa1'; e.src = '/px/boxion/file/aaaaaaaaaaaaaaa2'; await attendre();
  assert.equal(e.getAttribute('src'), 'blob:x2');
});

test('◫ le toucher d\'un label sur un champ fichier caché ouvre le champ ; le change arrive au ploxion', () => {
  const W = fenetre(), D = W.document;
  reparerLabelsFichier({ W });
  D.body.innerHTML = '<div id="c"><label id="l"><b>◫ glisse tes musiques ici</b><input type="file" data-fichiers multiple accept="audio/*" hidden></label></div>';
  const i = D.querySelector('input'); let ouvert = 0, change = 0;
  i.click = function () { ouvert++; };
  D.getElementById('c').addEventListener('change', () => { change++; });
  D.querySelector('b').dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.equal(ouvert, 1, 'le champ est ouvert'); assert.equal(i.hidden, false); assert.match(i.style.cssText, /left: -999px/);
  assert.equal(i.parentElement.id, 'l', 'il reste à sa place');
  i.dispatchEvent(new W.Event('change', { bubbles: true })); assert.equal(change, 1);
  // un label sur un champ visible, ou sur une case à cocher : rien ne change
  D.body.innerHTML = '<label><span>x</span><input type="checkbox"></label>';
  const ev = new W.MouseEvent('click', { bubbles: true, cancelable: true }); D.querySelector('span').dispatchEvent(ev);
  assert.equal(ev.defaultPrevented, false);
});

test('⟳ (0.99.83) un <script src="/js/…"> d\'un ploxion du labo part au labo ; les fichiers de l\'app restent', () => {
  const W = fenetre();
  installerImages({ W, source: SOURCE });
  const s = W.document.createElement('script'); s.src = '/js/musique.js';
  assert.equal(s.getAttribute('src'), SOURCE + '/js/musique.js');
  const t = W.document.createElement('script'); t.setAttribute('src', '/js/lecteur.js?v=3');
  assert.equal(t.getAttribute('src'), SOURCE + '/js/lecteur.js?v=3');
  const u = W.document.createElement('script'); u.src = '/assets/app.js';
  assert.equal(u.getAttribute('src'), '/assets/app.js');
  const v = W.document.createElement('script'); v.src = 'https://ailleurs.example/x.js';
  assert.equal(v.getAttribute('src'), 'https://ailleurs.example/x.js');
  const d = W.document.createElement('div'); d.setAttribute('src', '/js/pas-un-script.js'); assert.equal(d.getAttribute('src'), '/js/pas-un-script.js');
});
