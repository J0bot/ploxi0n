// ♫ (2.0.12) le pont de la musique hors ligne : un son entier ou rien, une adresse tout de suite, retrouvé au démarrage, hors d'iCloud
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerPloxiSons } from '../src/natif/ploxi-sons.js';
import { creerMemoire } from '../src/boxion-local/memoire.js';
function disque() {
  const f = new Map(), o = { f, plein: Infinity, dossiers: new Set(), appels: [] }, chemin = ({ path, directory }) => { o.dossiers.add(directory); return path; }, taille = () => [...f.values()].reduce((s, b) => s + b.length, 0);
  const mettre = (p, data, a) => { const b = Buffer.concat([a ? f.get(p) || Buffer.alloc(0) : Buffer.alloc(0), Buffer.from(data, 'base64')]); if (taille() + b.length > o.plein) throw new Error('No space left on device'); f.set(p, b); };
  o.fs = async () => ({ Directory: { LibraryNoCloud: 'LIBRARY_NO_CLOUD', Data: 'DATA' }, Filesystem: { mkdir: async (x) => { chemin(x); }, getUri: async (x) => ({ uri: 'file:///Library/NoCloud/' + chemin(x) }), readdir: async (x) => ({ files: [...f].filter(([k]) => k.startsWith(chemin(x) + '/')).map(([k, b]) => ({ name: k.split('/').pop(), size: b.length })) }),
    writeFile: async (x) => { o.appels.push('ecrire'); mettre(chemin(x), x.data); }, appendFile: async (x) => { o.appels.push('suite'); mettre(chemin(x), x.data, true); }, stat: async (x) => ({ size: (f.get(chemin(x)) || { length: 0 }).length }), deleteFile: async (x) => { if (!f.delete(chemin(x))) throw new Error('File does not exist'); }, rename: async (x) => { f.set(x.to, f.get(x.from)); f.delete(x.from); } } });
  return o;
}
const conv = (u) => u.replace('file://', 'capacitor://localhost/_capacitor_file_'), son = (n, type = 'audio/mpeg') => new Blob([Uint8Array.from({ length: n }, (_, i) => (i * 7) & 255)], { type }), U = 'capacitor://localhost/px/boxion/file/12';
test('garder un gros son par morceaux, le jouer, le retrouver au démarrage', async () => {
  const d = disque(), boxion = creerMemoire(), S = creerPloxiSons({ fs: d.fs, convertir: conv, boxion }); assert.equal(S.adresse(U), null); const b = son(2_000_001); await S.garder(U, b); assert.deepEqual(d.appels, ['ecrire', 'suite', 'suite']);
  const a = S.adresse(U); assert.match(a, /^capacitor:\/\/localhost\/_capacitor_file_\/Library\/NoCloud\/sons\/[a-z0-9]+\.mp3$/); assert.deepEqual([...d.f.values()][0], Buffer.from(await b.arrayBuffer()), 'octet pour octet'); assert.deepEqual([...d.dossiers], ['LIBRARY_NO_CLOUD'], 'jamais dans iCloud'); await S.garder(U, b); assert.equal(d.appels.length, 3, 'déjà là');
  const T = creerPloxiSons({ fs: d.fs, convertir: conv, boxion }); await T.pret; assert.equal(T.adresse(U), a); assert.deepEqual(T.etat(), { n: 1, octets: 2_000_001 });
  d.f.clear(); const V = creerPloxiSons({ fs: d.fs, convertir: conv, boxion }); await V.pret; assert.equal(V.adresse(U), null, 'effacé par iOS : null');
});
test('plus de place, un son vide : dit clairement, rien ne reste à moitié', async () => {
  const d = disque(), S = creerPloxiSons({ fs: d.fs, convertir: conv, boxion: creerMemoire() }); d.plein = 1_000_000; await assert.rejects(S.garder(U, son(2_000_000)), /plus de place sur le téléphone/); assert.equal(d.f.size, 0); assert.equal(S.adresse(U), null); await assert.rejects(S.garder(U, son(0)), /vide/); d.plein = Infinity; await S.garder(U, son(10, 'audio/mp4')); assert.match(S.adresse(U), /\.m4a$/);
});
test('une coupure au milieu : le morceau est jeté au démarrage ; oublier, vider', async () => {
  const d = disque(); d.f.set('sons/abc.mp3.part', Buffer.alloc(5)); const S = creerPloxiSons({ fs: d.fs, convertir: conv, boxion: creerMemoire() }); await S.pret; assert.equal(d.f.size, 0);
  await Promise.all([S.garder('u1', son(5)), S.garder('u2', son(6)), S.garder('u3', son(7))]); assert.equal(S.etat().n, 3); assert.ok(await S.oublier('u2')); assert.equal(await S.oublier('u2'), false); assert.equal(await S.vider(), 2); assert.equal(d.f.size, 0);
});
test('une liste illisible n\'est pas une liste vide : rien n\'est effacé, et ça revient (RS-B 23.12)', async () => {
  const d = disque(), boxion = creerMemoire(), S = creerPloxiSons({ fs: d.fs, convertir: conv, boxion }); await S.garder('u1', son(5)); await S.garder('u2', son(6)); d.f.set('sons/x.mp3.part', Buffer.alloc(2));
  let ko = true; const casse = { ...boxion, get: async (...a) => { if (ko) throw new Error('la base est occupée'); return boxion.get(...a); }, put: (...a) => boxion.put(...a) }, T = creerPloxiSons({ fs: d.fs, convertir: conv, boxion: casse }); await T.pret; assert.equal([...d.f.keys()].filter((k) => !k.endsWith('.part')).length, 2, 'la musique est toujours là');
  await assert.rejects(T.garder('u3', son(7)), /relire sa musique/); assert.equal(Object.keys(await boxion.get('hors-ligne', 'sons')).length, 2, 'la liste n\'est pas réécrite'); ko = false; await T.garder('u3', son(7)); assert.equal(T.etat().n, 3); assert.ok(T.adresse('u1'));
  const vide = creerPloxiSons({ fs: d.fs, convertir: conv, boxion: creerMemoire() }); d.f.set('sons/y.mp3.part', Buffer.alloc(2)); await vide.pret; assert.equal(d.f.size, 3, 'sans liste du tout : seuls les morceaux coupés partent');
});
test('sans fichiers (le web) : rien ne casse, adresse rend null', async () => { const S = creerPloxiSons({ fs: async () => { throw new Error('non'); }, convertir: conv, boxion: creerMemoire() }); await S.pret; assert.equal(S.adresse(U), null); await assert.rejects(S.garder(U, son(3))); });
