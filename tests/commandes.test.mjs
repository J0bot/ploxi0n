// / (0.99.73) la ligne de commande du xerboxion (src/app/commandes.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { lire, trouverPloxion, creerCommandes, creerPalette } from '../src/app/commandes.js';

const PX = [{ id: 'mappion', nom: 'Mappion' }, { id: 'coord', nom: 'Coord' }, { id: 'journal-tsoins', nom: 'Tsoins' }, { id: 'musique', nom: 'Musique' }];
function ctx() {
  const fait = [];
  return { fait, ploxions: () => PX, ouvrir: (id) => fait.push(['ouvrir', id]), modes: () => ['organique', 'chill-tekk', 'xerboxion', 'xerbot', 'xeroction'], mode: (m) => fait.push(['mode', m]),
    tsoin: async (t) => fait.push(['tsoin', t]), musique: async (a, x) => { fait.push(['musique', a, x]); return '♫'; }, cacherMot: async (m) => fait.push(['cache', m]),
    maintenant: () => [{ id: 'mappion', nom: 'Mappion' }], oublier: async () => fait.push(['oublie']), signaler: async (t) => { fait.push(['signale', t]); return '◉ dans coord'; },
    proche: (t) => { fait.push(['proche', t]); return true; }, koins: (on) => fait.push(['koins', on]) };
}

test('/ lire une ligne, trouver un ploxion par son nom', () => {
  assert.deepEqual(lire('/ouvre  mappion '), { cmd: 'ouvre', arg: 'mappion' });
  assert.deepEqual(lire('/Tsoin écrit le doc'), { cmd: 'tsoin', arg: 'écrit le doc' });
  assert.equal(lire('pas une commande'), null);
  assert.equal(trouverPloxion(PX, 'mapp').id, 'mappion'); assert.equal(trouverPloxion(PX, 'tsoins').id, 'journal-tsoins'); assert.equal(trouverPloxion(PX, 'zzz'), null);
});

test('/ chaque commande parle au bon morceau de l\'app', async () => {
  const c = ctx(), K = creerCommandes(c);
  assert.equal(await K.executer('/ouvre mapp'), '→ Mappion');
  assert.equal(await K.executer('/mode xerb'), '⊠ xerboxion');
  assert.equal(await K.executer('/tsoin le septax tourne'), '⧗ noté');
  assert.equal(await K.executer('/cache pub'), '🔕 « pub » caché');
  assert.match(await K.executer('/maintenant'), /Mappion/);
  assert.equal(await K.executer('/signale la bande'), '◉ dans coord');
  assert.equal(await K.executer('/proche salut'), '◉ dit autour');
  assert.equal(await K.executer('/koins off'), '◺ koins coupés');
  assert.equal(await K.executer('/coord'), '→ Coord', 'une commande inconnue ouvre un ploxion par son nom');
  assert.match(await K.executer('/zorglub'), /inconnue/);
  assert.match(await K.executer('/aide'), /\/ouvre/);
  assert.deepEqual(c.fait.slice(0, 3), [['ouvrir', 'mappion'], ['mode', 'xerboxion'], ['tsoin', 'le septax tourne']]);
  assert.deepEqual(K.proposer('/ouvre co').map(p => p.texte), ['/ouvre coord']);
  assert.ok(K.proposer('/m').some(p => p.texte === '/mode '));
});

test('/ la palette : taper, Entrée, la réponse', async () => {
  const W = new JSDOM('<!doctype html><body></body>').window, c = ctx();
  const P = creerPalette({ W, commandes: creerCommandes(c) });
  const el = P.ouvrir('/');
  const i = el.querySelector('input'); i.value = '/tsoin depuis la palette';
  i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await new Promise(r => setTimeout(r, 10));
  assert.equal(el.querySelector('pre').textContent, '⧗ noté'); assert.deepEqual(c.fait[0], ['tsoin', 'depuis la palette']);
  i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); assert.equal(P.ouverte(), false);
});
