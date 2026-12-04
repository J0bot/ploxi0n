// 🚗 (0.99.31) le modèle CarPlay : les potes triés par distance avec leur direction, les rendez-vous, l'itinéraire dans Plans, les sons
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modeleCarPlay, cardinal, URL_PLANS } from '../src/bions/carplay.js';

test('🚗 la direction en mots, l\'itinéraire en voiture', () => {
  assert.equal(cardinal(0), 'au nord'); assert.equal(cardinal(44), 'au nord-est'); assert.equal(cardinal(-90), 'à l\'ouest'); assert.equal(cardinal(359), 'au nord');
  assert.equal(URL_PLANS(46.5, 6.6), 'maps://?daddr=46.50000,6.60000&dirflg=d');
});
test('🚗 les potes (les plus proches d\'abord), les rendez-vous dédoublonnés, les sons', () => {
  const t = 1000000, moi = { lat: 46.52, lng: 6.63 };
  const m = modeleCarPlay({ maintenant: t, potes: { moi, rdv: { lat: 46.53, lng: 6.63, nom: 'ici' }, positions: [
    { fp: 'b', nom: 'RS-4', lat: 46.5, lng: 6.63, t: t - 200000, rdv: { lat: 46.519, lng: 6.629, nom: 'la fontaine' } },
    { fp: 'a', nom: 'RS-3', lat: 46.521, lng: 6.631, t: t - 1000, rdv: { lat: 46.519, lng: 6.629, nom: 'la fontaine' } } ] },
    sons: [['pluie', 'pluie', '⁝'], ['feu', 'feu', '△']], volumes: { feu: 0.6 } });
  const [potes, amb] = m.onglets;
  assert.deepEqual(potes.sections.map(s => s.titre), ['rendez-vous', 'mes potes']);
  assert.deepEqual(potes.sections[1].items.map(i => i.texte), ['RS-3', 'RS-4']);
  assert.match(potes.sections[1].items[0].detail, /^1\d0 m au nord-est · à l'instant$/);
  assert.match(potes.sections[1].items[1].detail, /^2,2 km au sud · il y a 3 min$/);
  assert.equal(potes.sections[0].items.length, 2, 'le mien + la fontaine une seule fois'); assert.equal(potes.sections[0].items[0].id, 'rdv:moi');
  assert.ok(potes.sections[1].items.every(i => i.url.startsWith('maps://?daddr=')));
  assert.deepEqual(amb.sections.map(s => s.titre), ['en cours', 'les sons']); assert.equal(amb.sections[1].items[1].detail, 'joue · 60 %');
  const vide = modeleCarPlay({});
  assert.deepEqual(vide.onglets[0].sections, []); assert.ok(vide.onglets[0].vide);
});

// ♫ (0.99.103, « CarPlay Audio App » accordé par Apple le 02.12) la musique hors ligne dans la voiture
import { musiqueCarPlay } from '../src/bions/carplay.js';
import { creerCarPlay } from '../src/natif/carplay-natif.js';

test('♫ la bibliothèque pour la voiture : seulement les titres déjà sur le téléphone, dans l\'ordre de la liste ; une liste vide disparaît', () => {
  const titres = {
    '/px/boxion/file/a': { titre: 'Pranava', artistes: 'xerion-1', album: 'Live', duree: 245.6, fichier: 'file:///var/x/Documents/musique/a.mp3' },
    '/px/boxion/file/b': { titre: '', artistes: '', album: '', duree: 0, fichier: 'file:///var/x/Documents/musique/b.m4a' },
    '/px/boxion/file/c': { titre: 'pas encore là', fichier: '' },
  };
  const m = musiqueCarPlay([
    { id: 'l1', nom: 'Le labo', cles: ['/px/boxion/file/b', '/px/boxion/file/a', '/px/boxion/file/c', '/px/boxion/file/z'] },
    { id: 'l2', nom: 'vide', cles: ['/px/boxion/file/c'] },
  ], titres);
  assert.equal(m.v, 1);
  assert.deepEqual(m.listes.map(l => l.nom), ['Le labo'], 'la liste sans titre gardé n\'est pas montrée');
  assert.deepEqual(m.listes[0].titres.map(t => t.titre), ['titre', 'Pranava'], 'l\'ordre de la liste ; un titre sans nom reste jouable');
  assert.equal(m.listes[0].titres[1].duree, 246); assert.equal(m.listes[0].titres[1].fichier, 'file:///var/x/Documents/musique/a.mp3');
  assert.deepEqual(musiqueCarPlay(), { v: 1, listes: [] });
  assert.equal(musiqueCarPlay([{ id: 'l', nom: 'n', cles: ['/px/boxion/file/a', '/px/boxion/file/b'] }], titres, { max: 1 }).listes[0].titres.length, 1);
});

/** un faux PloxiCarPlay (les méthodes que le Swift déclare : poser, etat, musique, musiqueArreter ; les événements connexion, choix, musique) */
function fauxPlugin() {
  const ecoute = {}, appels = [];
  return { appels, emettre: (n, e) => (ecoute[n] || []).forEach(f => f(e)),
    poser: async (m) => { appels.push(['poser', m]); return { connecte: false }; }, etat: async () => ({ connecte: false, musique: { etat: 'arret' } }),
    musique: async (m) => { appels.push(['musique', m]); return { connecte: false }; }, musiqueArreter: async () => { appels.push(['musiqueArreter']); return {}; },
    addListener: async (n, f) => { (ecoute[n] = ecoute[n] || []).push(f); return { remove: () => {} }; } };
}
const W0 = { setInterval: () => 1, clearInterval: () => {}, setTimeout: (f) => f() };

test('♫ le pont : la bibliothèque part au Swift quand elle change (pas avant d\'être lue), la voiture qui joue est entendue, l\'iPhone qui rejoue l\'arrête', async () => {
  const p = fauxPlugin(); let biblio = null; const vus = [];
  const cp = creerCarPlay({ W: W0, plugin: p, modele: () => ({ onglets: [] }), musique: () => biblio, surMusique: (e) => vus.push(e) });
  await new Promise(r => setTimeout(r, 5));
  assert.equal(p.appels.filter(a => a[0] === 'musique').length, 0, 'rien tant que Hors ligne n\'a pas relu son boxion');
  biblio = { v: 1, listes: [{ id: 'l1', nom: 'Le labo', titres: [{ titre: 'A', fichier: 'f' }] }] };
  cp.pousser(); cp.pousser();
  assert.equal(p.appels.filter(a => a[0] === 'musique').length, 1, 'une fois : la même bibliothèque ne repart pas');
  p.emettre('musique', { etat: 'joue', liste: 'l1', i: 0, titre: 'A' });
  assert.deepEqual(vus.at(-1), { etat: 'joue', liste: 'l1', i: 0, titre: 'A' }); assert.equal(cp.musique().etat, 'joue');
  await cp.arreterMusique();
  assert.deepEqual(p.appels.at(-1), ['musiqueArreter']); assert.equal(cp.musique().etat, 'arret');
});
