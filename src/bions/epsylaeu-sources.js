// @bion epsylaeu-sources — d'où viennent les moments de l'epsylaeu : les commits et les bions, tes tsoins, le labo ; où tu étais ; ce que tu écoutais | api: creerSources, lireSpotify, eclaircir
// ⧗ (2.0.7, RS-7 22.12 : « les endroits dans le mappion de ce moment-là […] le son qui a été écouté à ce moment-là »). Tout reste sur ce téléphone.
//   LES MOMENTS  public/epsylaeu/nexus.json (ce dépôt, écrit par tools/epsylaeu.mjs) · tes tsoins · les documents « epsylaeu » de ton boxion (le labo,
//                le PC : le même format, docs/EPSYLAEU.md ; ils arrivent par la redondance, sans build)
//   LES LIEUX    les tsoins avec un lieu · la veille, si tu l'as allumée · tes photos, sur ton geste (la date et le lieu seulement, jamais l'image)
//   LES SONS     ce que l'app joue, noté au fil de l'eau · ton historique Spotify, un fichier que tu donnes (le titre, l'artiste, l'heure ; ni l'adresse
//                IP, ni le pays, ni l'appareil : jetés à la lecture)
import { familleKion } from '../app/kion-icone.js';
import { MAGASIN } from '../app/magasin.js';

export const NS_ECOUTES = 'ecoutes';
// le dossier quand le nom ne dit rien (RS-B 22.12 : « autre » était le plus gros groupe)
const DOSSIERS = [[/(^|\/)jeu\//, 'jeu'], [/(^|\/)(chill)\//, 'son'], [/(^|\/)terrax\//, 'lieux'], [/(^|\/)(cape|atelier)\//, 'faire'], [/^(ios|android|rust|\.github|fastlane)\/|(^|\/)(shim|boxion-local|natif|xerbot|marketplace|coeur|banc|app)\//, 'systeme']];
/** la famille d'un moment : son nom et sa phrase (« nom : ce que c'est »), ce qu'il essaie (un test, un parcours), puis son dossier */
export function familleDuMoment(m) {
  const id = String(m.id || ''), b = id.split('/').pop().replace(/\.(test\.)?[a-z]+$/, '').replace(/^(parcours|essai|faux|test)-/, ''), i = String(m.n || '').indexOf(' : '), nom = i > 0 ? m.n.slice(0, i) : m.n || '', role = i > 0 ? m.n.slice(i + 3) : '';
  const f = familleKion({ id: b, name: nom, provides: [role] }); if (f !== 'autre') return f; const g = familleKion({ id: b + '-dit', name: role }); if (g !== 'autre') return g; const d = DOSSIERS.find(([r]) => r.test(id)); return d ? d[1] : 'autre';
}
// (2.0.9) un tsoin à toi : ce qu'il raconte (des mots de tous les jours), puis le ploxion d'où il vient, puis son genre. Avant, ils tombaient tous dans « temps »
const VECU = [['son', /musi|chanson|concert|écout|piano|guitare|synthé|album|vinyle|chant/], ['parler', /appel|téléphon|discut|parlé|message|\bami(e|s|es)?\b|\bpotes?\b|famille|anniversaire|maman|papa|sœur|frère|apéro/], ['jeu', /\bjou(er|é|e)\b|\bjeux?\b|partie de|match|échecs|cartes/],
  ['lieux', /balade|march(e|é)\b|train|voyage|\blac\b|montagne|forêt|\bparc\b|\bville\b|musée|plage|vélo|arrivé|café|resto/], ['faire', /cuisin|répar|constru|dessin|bricol|jardin|plant|peint|\bfini\b|rangé|cousu|soud|impression|recette/], ['savoir', /\blu\b|\blire\b|livre|appris|apprend|cours|étudi|idée|compris|film|question/], ['systeme', /\bcod(er|é)\b|serveur|ordi|logiciel|ploxion|build/]];
const D_OU = { synthe: 'son', ambiances: 'son', autour: 'lieux', proche: 'parler', contacts: 'parler', scanner: 'savoir', galerie: 'faire', couleurs: 'faire' };
const PAR_GENRE = { fait: 'faire', but: 'faire', idee: 'savoir', note: 'savoir' }, GENRE_DIT = { fait: 'fait', idee: 'idée', note: 'note', humeur: 'humeur', but: 'but', dodo: 'dodo', reveil: 'réveil' };
export function familleDuTsoin(x) { const d = String(x.d || '').toLowerCase(), v = d && VECU.find(([, r]) => r.test(d)); if (v) return v[0]; const f = x.ploxion && x.ploxion !== 'journal-tsoins' ? D_OU[x.ploxion] || familleKion({ id: String(x.ploxion) }) : 'autre'; return f !== 'autre' ? f : PAR_GENRE[x.genre] || 'temps'; }
const moisDe = (t) => new Date(t).toISOString().slice(0, 7);
/** l'heure d'ici, une fois pour toutes (l'été, l'hiver) : le cœur Rust n'a pas d'horloge */
const local = (m) => { const d = new Date(m.t); return { ...m, m: d.getFullYear() * 12 + d.getMonth(), j: (d.getDay() + 6) % 7, h: d.getHours() }; };

/** un fichier d'historique Spotify (l'étendu : ts, ms_played… ; celui d'un an : endTime, msPlayed…) → [[début, durée ms, titre, artiste]] ; sous 30 s : pas écouté */
export function lireSpotify(texte) {
  let l; try { l = JSON.parse(texte); } catch (e) { return []; } if (!Array.isArray(l)) return [];
  return l.map((x) => {
    if (!x || typeof x !== 'object') return null; const d = +(x.ms_played != null ? x.ms_played : x.msPlayed), fin = Date.parse(x.ts || (x.endTime ? String(x.endTime).replace(' ', 'T') + ':00Z' : ''));
    const ti = x.master_metadata_track_name || x.trackName || x.episode_name, ar = x.master_metadata_album_artist_name || x.artistName || x.episode_show_name || ''; if (!ti || !(d >= 30e3) || !Number.isFinite(fin)) return null; return [fin - d, d, String(ti).slice(0, 160), String(ar).slice(0, 120)];
  }).filter(Boolean);
}
/** trop de points au même endroit n'apprennent rien : un par lieu (100 m) et par 20 minutes */
export function eclaircir(points) { const out = []; let p = null; for (const x of points.filter((q) => Number.isFinite(q[0]) && Number.isFinite(q[1]) && Number.isFinite(q[2])).sort((a, b) => a[0] - b[0])) { if (p && x[0] - p[0] < 20 * 60e3 && Math.hypot((x[1] - p[1]) * 111e3, (x[2] - p[2]) * 111e3 * Math.cos(x[1] * Math.PI / 180)) < 100) continue; p = [x[0], +x[1].toFixed(4), +x[2].toFixed(4)]; out.push(p); } return out; }

export function creerSources({ boxion, lire, tsoins = async () => [], veille = () => null, galerie = null, maintenant = () => Date.now() }) {
  let dernier = null, file = Promise.resolve(); const enFile = (f) => (file = file.then(f, f));
  async function ranger(l) {   // par mois, sans doublon (le même début, à 30 s près, et le même titre)
    const par = {}; for (const x of l) (par[moisDe(x[0])] = par[moisDe(x[0])] || []).push(x); let n = 0;
    for (const [k, v] of Object.entries(par)) { const a = (await boxion.get(NS_ECOUTES, k).catch(() => null)) || [], vus = new Set(a.flatMap((x) => [-1, 0, 1].map((d) => x[2] + '|' + (Math.round(x[0] / 30e3) + d)))); const neufs = v.filter((x) => { const c = x[2] + '|' + Math.round(x[0] / 30e3); if (vus.has(c)) return false; vus.add(c); return true; }); if (neufs.length) { n += neufs.length; await boxion.put(NS_ECOUTES, k, a.concat(neufs).sort((x, y) => x[0] - y[0])); } }
    return n;
  }
  return {
    /** ce que l'app joue (src/natif/maintenant.js ecouter) : une ligne par morceau commencé */
    noter(e) { if (!e || !e.enLecture || !e.titre) return Promise.resolve(0); const c = e.titre + '|' + (e.artiste || ''); if (dernier && dernier.c === c && maintenant() - dernier.t < 10 * 60e3) return Promise.resolve(0); const t = maintenant() - (+e.position || 0) * 1000; dernier = { c, t: maintenant() }; return enFile(() => ranger([[t, (+e.duree || 0) * 1000, String(e.titre).slice(0, 160), String(e.artiste || '').slice(0, 120)]])); },
    importerSpotify(textes) { return enFile(async () => { let n = 0; for (const t of textes) n += await ranger(lireSpotify(t)); return n; }); },
    /** la date et le lieu de chaque photo (iOS demande la permission) ; surProgres(vues, total) */
    async lirePhotos(surProgres = () => {}) {
      if (!galerie) throw new Error('tes photos : dans l\'app, sur l\'iPhone'); const out = []; let debut = 0, total = 1; while (debut < total) { const r = await galerie.lister({ debut, n: 2000 }), l = (r && r.items) || []; total = (r && r.total) || 0; if (!l.length) break; for (const x of l) if (x.lat != null && x.t > 0) out.push([+x.t, +x.lat, +x.lng]); debut += l.length; surProgres(debut, total); }
      const l = eclaircir(out); await boxion.put('epsylaeu', 'photos-lieux', l); return l.length;
    },
    async oublier(quoi) { if (quoi === 'lieux') await boxion.del('epsylaeu', 'photos-lieux'); if (quoi === 'sons') for (const { key } of await boxion.list(NS_ECOUTES)) await boxion.del(NS_ECOUTES, key); },
    async tout() {
      const moments = [], lieux = [], sons = [], sources = [];
      const ajouter = (nom, l) => { const v = (Array.isArray(l) ? l : []).filter((m) => m && m.id && Number.isFinite(+m.t)); if (v.length) { sources.push([nom, v.length]); for (const m of v) moments.push(local({ ...m, id: String(m.id), t: +m.t, f: m.f && m.f !== 'autre' ? m.f : familleDuMoment(m) })); } };
      for (const f of ['nexus', 'labo']) { try { const r = await lire('/epsylaeu/' + f + '.json'); if (r && r.ok) { const d = await r.json(); ajouter(d.source || f, d.moments); } } catch (e) { /* pas embarqué */ } }
      try { for (const { key } of await boxion.list('box:epsylaeu')) { const d = await boxion.get('box:epsylaeu', key), x = d && d.data; if (x && x.v === 1) { ajouter(String(x.source || key).slice(0, 40), x.moments); if (Array.isArray(x.lieux)) lieux.push(...x.lieux); if (Array.isArray(x.sons)) sons.push(...x.sons); } } } catch (e) { /* aucun */ }
      const ts = await tsoins().catch(() => []); ajouter('tes tsoins', ts.map((x) => { const l = x.lieu && x.lieu.lat != null ? { la: +x.lieu.lat, lo: +(x.lieu.lng != null ? x.lieu.lng : x.lieu.lon) } : {}, t = Date.parse(x.quand || x.le) || x.t; if (l.la != null) lieux.push({ t, ...l }); return { id: 'tsoin:' + x.id, t, g: 'tsoin', n: x.d || x.genre || 'un tsoin', f: familleDuTsoin(x), r: 'toi', e: MAGASIN ? GENRE_DIT[x.genre] || 'fait' : 'vécu', ...l }; }));
      // ce que Rosa et l'agent ont fait dans l'app (src/natif/xerxion.js)
      const xx = await boxion.lire('xerxion', { limite: 5000 }).catch(() => []); ajouter('xerxion 1', xx.filter((x) => x.entry && x.entry.kind === 'xerxion' && x.entry.ok).map((x) => ({ id: 'xerxion:' + x.seq, t: x.t, g: 'tsoin', n: x.entry.agent + ' : ' + x.entry.quoi, f: x.entry.ou && x.entry.ou !== 'accueil' ? familleKion(x.entry.ou) : 'systeme', r: 'xerxion 1', e: 'vécu' })));
      const V = veille(); if (V) { try { const { visites = [], points = [] } = await V.lire(0); for (const v of visites) lieux.push({ a: v.a, d: v.d || maintenant(), la: v.la, lo: v.lo }); for (const p of eclaircir(points.map((q) => [q.t, q.la, q.lo]))) lieux.push({ t: p[0], la: p[1], lo: p[2] }); } catch (e) { /* éteinte */ } }
      const ph = (await boxion.get('epsylaeu', 'photos-lieux').catch(() => null)) || []; for (const p of ph) lieux.push({ t: p[0], la: p[1], lo: p[2] });
      for (const { key } of await boxion.list(NS_ECOUTES).catch(() => [])) for (const x of (await boxion.get(NS_ECOUTES, key).catch(() => null)) || []) sons.push({ t: x[0], d: x[1], ti: x[2], ar: x[3] });
      return { moments, lieux, sons, sources, photos: ph.length };
    },
  };
}
