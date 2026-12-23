// ⧗ (2.0.7) l'epsylaeu : ses sources (lieux, sons, moments), le vrai cœur Rust, et l'écran
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { chargerCoeur } from '../src/coeur/rust.js';
import { creerSources, lireSpotify, eclaircir, familleDuTsoin } from '../src/bions/epsylaeu-sources.js';
import { creerEpsylaeu, nomDe, CLES, FAMILLES } from '../src/lot/epsylaeu.js';
import { choix, qui } from '../tools/epsylaeu.mjs';
const wasm = chargerCoeur(readFileSync(new URL('../public/coeur/ploxi_coeur.wasm', import.meta.url))), T = Date.UTC(2026, 11, 22, 10), pause = (ms = 20) => new Promise((r) => setTimeout(r, ms));

test('Spotify : les deux formats, 30 s au moins, et rien de plus que le titre, l\'artiste et l\'heure', () => {
  const l = lireSpotify(JSON.stringify([{ ts: '2026-12-22T10:03:20Z', ms_played: 200000, ip_addr: '1.2.3.4', conn_country: 'CH', platform: 'ios', master_metadata_track_name: 'Un titre', master_metadata_album_artist_name: 'Zoé' }, { ts: '2026-12-22T10:04:00Z', ms_played: 9000, master_metadata_track_name: 'zappé' }, { endTime: '2026-12-22 11:00', msPlayed: 60000, trackName: 'Deux', artistName: 'B' }, { ts: 'x', ms_played: 99999, master_metadata_track_name: 'sans heure' }, null]));
  assert.deepEqual(l, [[T, 200000, 'Un titre', 'Zoé'], [T + 59 * 60e3, 60000, 'Deux', 'B']]); assert.ok(!JSON.stringify(l).includes('1.2.3.4')); for (const x of ['', '{}', 'pas du json', '[1,2]']) assert.deepEqual(lireSpotify(x), []);
});
test('les lieux des photos : un par endroit et par 20 minutes, arrondi à dix mètres', () => {
  assert.deepEqual(eclaircir([[60e3, 46.52001, 6.63], [0, 46.52, 6.63], [120e3, 46.54, 6.63], [40 * 60e3, 46.54, 6.63], [NaN, 1, 1]]), [[0, 46.52, 6.63], [120e3, 46.54, 6.63], [40 * 60e3, 46.54, 6.63]]);
});
test('les sources : ce que l\'app joue (une ligne par morceau), deux fois le même fichier n\'ajoute rien, le boxion apporte le labo, oublier oublie', async () => {
  const boxion = creerMemoire(); let t = T; const photos = [{ t: T - 60e3, lat: 46.52, lng: 6.63 }, { t: T, type: 'photo' }];
  const S = creerSources({ boxion, maintenant: () => t, lire: async (c) => (c === '/epsylaeu/nexus.json' ? { ok: true, json: async () => ({ v: 1, source: 'essai', moments: [{ id: 'a', t: T, g: 'bion', l: 5 }, { id: 'sans date' }] }) } : { ok: false }), tsoins: async () => [{ id: 't1', le: new Date(T).toISOString(), d: 'manger', ploxion: 'spotify', lieu: { lat: 47, lng: 7 } }], veille: () => ({ lire: async () => ({ visites: [{ a: T - 9e6, d: T - 8e6, la: 1, lo: 1 }], points: [{ t: T, la: 2, lo: 2 }] }) }), galerie: { lister: async ({ debut }) => ({ total: 2, items: photos.slice(debut) }) } });
  assert.equal(await S.noter({ enLecture: true, titre: 'Un', artiste: 'Z', duree: 200, position: 10 }), 1); t += 5000; assert.equal(await S.noter({ enLecture: true, titre: 'Un', artiste: 'Z' }), 0); assert.equal(await S.noter({ enLecture: false, titre: 'Deux' }), 0); assert.equal(await S.noter(null), 0);
  const f = JSON.stringify([{ ts: '2026-11-01T10:00:00Z', ms_played: 100000, master_metadata_track_name: 'x', master_metadata_album_artist_name: 'y' }]); assert.equal(await S.importerSpotify([f]), 1); assert.equal(await S.importerSpotify([f]), 0); assert.equal(await S.lirePhotos(), 1);
  await boxion.put('box:epsylaeu', 'labo', { data: { v: 1, source: 'le labo', moments: [{ id: 'labo/x', t: T, g: 'ploxion' }] } }); await boxion.put('box:epsylaeu', 'casse', { data: { v: 9, moments: 3 } });
  const x = await S.tout(); assert.deepEqual(x.sources, [['essai', 1], ['le labo', 1], ['tes tsoins', 1]]); assert.equal(x.moments[2].f, 'son'); assert.equal(x.moments[0].m, 2026 * 12 + 11); assert.equal(x.sons.length, 2); assert.equal(x.sons.find((s) => s.ti === 'Un').t, T - 10000); assert.equal(x.lieux.length, 4); assert.equal(x.photos, 1);
  await S.oublier('sons'); await S.oublier('lieux'); const y = await S.tout(); assert.equal(y.sons.length, 0); assert.equal(y.photos, 0);
});
test('l\'écran : trier, plonger, remonter, chercher, un moment et ses trous ; un nom hostile reste du texte', async () => {
  const { window: W } = new JSDOM('<!doctype html><body><div id="z"></div></body>', { url: 'https://localhost/', pretendToBeVisual: true }), z = W.document.getElementById('z'), ouverts = []; W.HTMLCanvasElement.prototype.getContext = () => null;
  const moments = [{ id: 'l/horloge', t: T, g: 'ploxion', n: '<img src=x onerror=1>', f: 'temps', r: 'RS-1', l: 420, c: 33, e: 'rust' }, { id: 'l/b', t: T - 1e9, g: 'bion', n: 'b', f: 'jeu', r: 'RS-7' }, { id: 'l/c', t: T - 2e9, g: 'bion', n: 'c', f: 'jeu', r: 'RS-1', l: 5 }].map((m) => ({ ...m, m: 24323, j: 1, h: 10 }));
  const E = creerEpsylaeu({ W, coeur: () => wasm, sources: { tout: async () => ({ moments, lieux: [{ t: T, la: 46.5, lo: 6.6 }], sons: [{ t: T - 1000, d: 200e3, ti: 'Un titre', ar: 'Zoé' }], sources: [['essai', 3]], photos: 0 }) }, ouvrir: (id) => ouverts.push(id), connait: (id) => id === 'horloge' }), v = E.monter(z), toucher = (s) => z.querySelector(s).click();
  try {
    await v.pret; assert.deepEqual(v.etat().groupes, [['jeu', 2], ['temps', 1]]); assert.equal(z.querySelectorAll('[data-ep-cle]').length, CLES.length); toucher('[data-ep-vue="liste"]'); toucher('[data-ep-bras="0"]'); assert.deepEqual(v.etat().chemin, ['jeu']); assert.equal(v.etat().cle, 'rs', 'trié autrement en plongeant'); toucher('[data-ep-niveau="0"]'); assert.deepEqual(v.etat().chemin, []);
    toucher('[data-ep-cle="lignes"]'); assert.deepEqual(v.etat().groupes, [['< 10', 1], ['100 +', 1], ['sans lignes', 1]]); toucher('[data-ep="loupe"]'); const q = z.querySelector('[data-ep-q]'); assert.equal(q.hidden, false); q.value = 'zoe'; q.dispatchEvent(new W.Event('input', { bubbles: true })); await pause(260); assert.equal(v.etat().total, 1, 'trouvé par le son qu\'on écoutait');
    toucher('[data-ep-moment]'); const f = z.querySelector('.px-ep-moment'); assert.match(f.textContent, /♫ Un titre · Zoé/); assert.match(f.textContent, /lieu 1/); assert.equal(z.querySelector('img'), null); f.querySelector('[data-ep-f="ouvrir"]').click(); assert.deepEqual(ouverts, ['horloge']);
    toucher('[data-ep="loupe"]'); assert.equal(v.etat().total, 3); toucher('[data-ep-cle="lieu"]'); assert.deepEqual(v.etat().groupes, [['lieu 1', 1], ['sans lieu', 2]]);
  } finally { v.unmount(); W.close(); }
});
test('les moments livrés avec l\'app : chacun un nom, une date, une famille connue ; et ce qui les mesure', () => {
  const d = JSON.parse(readFileSync(new URL('../public/epsylaeu/nexus.json', import.meta.url), 'utf8')); assert.equal(d.v, 1); assert.ok(d.moments.length > 900); assert.equal(new Set(d.moments.map((m) => m.id)).size, d.moments.length); for (const m of d.moments) assert.ok(m.n && m.t > 1.7e12 && FAMILLES[m.f] && m.r && m.l >= 0, m.id);
  assert.equal(choix('if (a && b) { c ? d : e } // if while\n/* for */ a?.b'), 3); assert.equal(qui('rs-1 ploxi0n x', 'Claude'), 'RS-1'); assert.equal(qui('x', 'rs-b'), 'RS-B'); assert.equal(qui('x', 'J0bot'), 'RS-7'); assert.equal(nomDe('mois', String(2026 * 12 + 11)), 'déc. 26');
});

test('un tsoin à toi : rangé par ce qu\'il raconte, puis par son ploxion, puis par son genre', () => {
  for (const [d, genre, ploxion, f] of [['écouté tout l\'album dans le noir', 'fait', null, 'son'], ['un café au bord du lac', 'fait', null, 'lieux'], ['appelé ma sœur', 'fait', null, 'parler'], ['réparé la lampe', 'fait', null, 'faire'], ['compris les fractales', 'note', null, 'savoir'], ['', 'humeur', null, 'temps'], ['calme', 'humeur', null, 'temps'], ['ça y est', 'fait', null, 'faire'], ['', 'fait', 'synthe', 'son'], ['', 'dodo', 'journal-tsoins', 'temps']]) assert.equal(familleDuTsoin({ d, genre, ploxion }), f, d || genre);
});
