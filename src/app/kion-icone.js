// ▣ LE KION DU LABO DANS PLOXI0N (0.99.68, 23.11.2026, RS-7 : « pour ploxi0n il faut que tous les icônes soient les mêmes que ceux du xer du labo »).
// Les mêmes trois briques que le labo, recopiées telles quelles (régénérer ce fichier depuis le labo si elles changent) :
//   · la palette des familles et le classement d'un ploxion (labo : resources/views/partials/_kion_couleur_bion.blade.php)
//   · les solides au trait, pleins (labo : partials/_formes_bion.blade.php)
//   · la règle des formes (labo : GET /px/formes.json, le ploxion formes) ; une copie ici pour le hors-ligne, la dernière lue gardée
// svgKion(p, corpsGlyphe) → le SVG du kion : la forme de sa règle (ploxion = octaèdre, xerkion-N…), pleine, dans la teinte de sa famille, son glyphe
// au trait sur la face de devant. Les couleurs en attributs (pas de CSS) : le SVG se suffit, dans le DOM comme dans un canvas.

const REGLE_DEFAUT = {"ploxion": "Octaèdre", "bion": "Hypersphère 4D", "cubion": "Cube", "boxion": "Penteract", "xer": "Tesseract", "kion": "Simplexe 4D", "koin": "Tétraèdre", "trion": "Tétraèdre", "xerkion-3": "Cylindre", "xerkion-4": "Tétraèdre", "xerkion-5": "Pyramide carrée", "xerkion-6": "Cube", "xerkion-7": "Prisme pentagonal", "xerkion-8": "Prisme hexagonal", "xerkion-9": "Prisme heptagonal", "xerkion-10": "Prisme octogonal", "xerkion-11": "Prisme ennéagonal", "xerkion-12": "Bipyramide hexagonale", "xerkion-13": "Prisme à 11 côtés", "xerkion-14": "Bipyramide heptagonale", "xerkion-15": "Prisme à 13 côtés", "xerkion-16": "Bipyramide octogonale", "xerkion-17": "Prisme à 15 côtés", "xerkion-18": "Bipyramide ennéagonale", "xerkion-19": "Prisme à 17 côtés", "xerkion-20": "Icosaèdre"};
let R = null;
function regle(W) { if (R) return R; try { const v = JSON.parse(W.localStorage.getItem('px:formes:regle') || 'null'); if (v && typeof v === 'object') R = v; } catch (e) { /* stockage */ } return R || REGLE_DEFAUT; }
/** relit la règle sur le labo (au lancement, à chaque vérification) ; garde la dernière lue */
export function majRegleFormes(W, source = 'https://labo.j0bot.ch') {
  return W.fetch(source + '/px/formes.json', { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!d || typeof d !== 'object') return false; const l = {}; for (const [k, v] of Object.entries(d)) if (v && v.forme) l[k] = String(v.forme);
    if (!Object.keys(l).length) return false; R = l; try { W.localStorage.setItem('px:formes:regle', JSON.stringify(l)); } catch (e) { /* plein */ } memo.clear(); return true; }).catch(() => false);
}
function nom(W, type, id, n) { const r = regle(W); return (id && !/^xerkion-\d+$/.test(id) && r[id]) || (type === 'xerkion' && n ? r['xerkion-' + n] : '') || r[type] || r.ploxion || 'Octaèdre'; }

// ── la palette des familles (le labo, tel quel) ──
  var FAMILLES = [
    { id: 'systeme', nom: 'système', hex: '#3987e5' }, { id: 'jeu', nom: 'jeu', hex: '#d95926' }, { id: 'son', nom: 'son & image', hex: '#199e70' },
    { id: 'temps', nom: 'temps & tsoins', hex: '#c98500' }, { id: 'savoir', nom: 'savoir', hex: '#d55181' }, { id: 'lieux', nom: 'lieux', hex: '#008300' },
    { id: 'parler', nom: 'parler', hex: '#9085e9' }, { id: 'faire', nom: 'faire', hex: '#e66767' }];
  var AUTRE = { id: 'autre', nom: 'autre', hex: '#c2bccd' }, PAR = {};
  FAMILLES.concat([AUTRE]).forEach(function (f) { PAR[f.id] = f; });
  var EXACT = { coord: 'parler', message: 'parler', messages: 'parler', social: 'parler', socialion: 'parler', 'ultimate-social': 'parler', chation: 'parler',
    mappion: 'lieux', trip: 'lieux', trippion: 'lieux', navigation: 'lieux', carte: 'lieux', lieu: 'lieux',
    record: 'temps', tsoinmachine: 'temps', machine: 'temps', 'machine-a-tsoins': 'temps', changelog: 'temps', roadmap: 'temps', tsoin: 'temps', timeline: 'temps', wayback: 'temps', epsylaeu: 'temps', todo: 'temps',
    boxion: 'systeme', reglages: 'systeme', outils: 'systeme', regie: 'systeme', flotte: 'systeme', files: 'systeme', 'ultimate-files': 'systeme', installer: 'systeme', theme: 'systeme', xerion: 'systeme', xeroction: 'systeme', 'banc-test': 'systeme',
    jeu: 'jeu', clickion: 'jeu', xp: 'jeu', quests: 'jeu', quetes: 'jeu',
    wiki: 'savoir', connaissance: 'savoir', know: 'savoir', 'post-it': 'savoir', notes: 'savoir',
    makelab: 'faire', son: 'son', spotify: 'son', mixer: 'son', lsdion: 'son' };
  var REGLES = [   // l'ordre départage les égalités
    ['temps', 'tsoin* temps timeline replay record historique changelog roadmap agenda calendrier calendar rappel* souvenir* wayback horloge clock chrono journal futur tempion sablier epoque todo taches kanban journee'],
    ['parler', 'social amis ami potes chat chation appel* call rtc message* messagerie mail courriel discord forum presence invitation invite partage coord mur conversation commentaire* feed posts profil'],
    ['lieux', 'carte* map maps navigation gps geo* globe osm lieu* zone* monde terrain lausanne voyage trip trippion mappion itineraire meteo ville pays planete espace cosmos nexus transport velo terre'],
    ['son', 'son sons audio music musique musiq* radio spotify spotixion mixer onde* piano beat* dj voix player lecteur video* tv youtube film* serie* stremio stremion montage photo* camera micro podcast metronome playlist studio media medias cinema cine'],
    ['jeu', 'jeu jeux game games gaming clicker clickion minecraft steam xp quete* quest* arcade doom doomion gameboy puzzle soiree foot sport mondial echecs chess tetris snake pong pokedex fete'],
    ['savoir', 'savoir wiki knowledge connaissance* science* culture papers paper notes note lecture livre* dictionnaire dico atlas recherche* histoire these math* data donnee physique veille osint docs doc aide encyclopedie cours apprendre mots fractale* quantique periodic etudes lore decouverte'],
    ['faire', 'makelab faire forge atelier fabrication impression imprimante print 3d openscad freecad blender cad dessin pixel design art createur circuit logique logisim electronique robot outillage sculpture pcb figma affiches crea creation rendu'],
    ['systeme', 'boxion boxions reglages settings preferences theme themes apparence palette police outil outils regie flotte fichier fichiers files explorateur admin console terminal dev code repo git sdk install installer download upload import export archive snapshot offline launcher lanceur dashboard hud ui os xion bus store local replication cablage io appareils capteur* sensor device* iobion bion bions labo agents monitor securite reseau backup sync office stockage cache torrent p2p banc test pdf convertisseur bureau agent core accueil']];
  var KW = REGLES.map(function (r) { return [r[0], r[1].split(/\s+/)]; });
  function decoupe(s) { var o = []; String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9-]+/).forEach(function (t) { if (!t) return; o.push(t); if (t.indexOf('-') > 0) t.split('-').forEach(function (u) { if (u) o.push(u); }); }); return o; }
  function touche(k, t) { if (k.charAt(k.length - 1) === '*') { var r = k.slice(0, -1); for (var i = 0; i < t.length; i++) if (t[i].indexOf(r) === 0) return true; return false; } return t.indexOf(k) >= 0; }
  function entree(p) {
    if (p && typeof p === 'object') return p;
    var id = String(p || ''), l = []; l = [];
    for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === id) return l[i];
    return { id: id };
  }
  var MEMO = {};
  function famille(p) {
    var e = entree(p), id = String((e && e.id) || ''); if (!id) return 'autre';
    if (id.indexOf('dossier:') === 0) return 'autre';
    if (MEMO[id]) return MEMO[id];
    var f = EXACT[id] || (e.app && EXACT[e.app]) || null;
    if (!f) {
      var fort = decoupe([e.id, e.app, e.name].join(' ')), faible = decoupe((e.provides || []).join(' ')), bs = 0;
      for (var i = 0; i < KW.length; i++) { var s = 0, l = KW[i][1];
        for (var j = 0; j < l.length; j++) { if (touche(l[j], fort)) s += 3; else if (touche(l[j], faible)) s += (l[j] === 'tsoin*' ? 0.3 : 1); }
        if (s > bs) { bs = s; f = KW[i][0]; } }
      if (bs < 1) f = 'autre';
    }
    return (MEMO[id] = f);
  }
const HEXRE = /^#[0-9a-f]{6}$/i;
export function familleKion(p) { return famille(p); }
/** (0.99.86) le nom de la forme d'un type selon la règle du labo (Octaèdre, Cube, Tesseract…) : la 3D des ploxions et des cubions (src/app/icones-3d/scene.js) */
export function formeKion(W, type, id, n) { return nom(W || { localStorage: { getItem: () => null } }, type, id, n); }
export function couleurKion(p) { const f = famille(p); return (PAR[f] || AUTRE).hex; }
function melange(hex, base, t) { const a = parseInt(hex.slice(1), 16), b = parseInt(base.slice(1), 16), c = (s) => Math.round(((a >> s) & 255) * t + ((b >> s) & 255) * (1 - t));
  return '#' + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, '0')).join(''); }

// ── les solides (le labo, tel quel) ──
  var Q = function (l) { return l.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };
  function poly(c, l) { return '<polygon class="' + c + '" points="' + Q(l) + '"/>'; }
  function anneau(k, cx, cy, rx, ry, off) { var l = []; for (var i = 0; i < k; i++) { var a = -Math.PI / 2 + (i + (off || 0)) * 2 * Math.PI / k; l.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return l; }
  function devant(a, k, off) { return Math.sin(-Math.PI / 2 + (a + (off || 0)) * 2 * Math.PI / k); }
  // les solides : [svg intérieur, centre de la face de devant]
  var S = {
    'tétraèdre': function () { return [poly('f2', [[50, 6], [10, 82], [58, 64]]) + poly('f3', [[50, 6], [58, 64], [90, 82]]) + poly('z', [[10, 82], [90, 82], [58, 64]]), [40, 52]]; },
    'cube': function () { return [poly('f1', [[50, 8], [88, 30], [50, 52], [12, 30]]) + poly('f2', [[12, 30], [50, 52], [50, 96], [12, 74]]) + poly('f3', [[50, 52], [88, 30], [88, 74], [50, 96]]), [31, 63]]; },
    'octaèdre': function () { var T = [50, 6], B = [50, 94], L = [12, 50], Rr = [88, 50], F = [44, 60];
      return [poly('f1', [T, L, F]) + poly('f2', [T, F, Rr]) + poly('f3', [B, L, F]) + poly('f3', [B, F, Rr]), [47, 40]]; },
    'pyramide': function () { return [poly('f2', [[50, 6], [12, 70], [56, 90]]) + poly('f3', [[50, 6], [56, 90], [90, 66]]) + '<polyline class="z" points="90,66 46,54 12,70"/>', [40, 58]]; },
    'sphère': function () { return ['<circle class="f2" cx="50" cy="50" r="42"/><ellipse class="z" cx="50" cy="50" rx="42" ry="13"/><ellipse class="z" cx="50" cy="50" rx="15" ry="42"/><circle class="f1" cx="36" cy="34" r="9"/>', [50, 54]]; },
    'demi-sphère': function () { return ['<path class="f2" d="M8 58A42 42 0 0 1 92 58Z"/><ellipse class="f3" cx="50" cy="58" rx="42" ry="12"/>', [50, 40]]; },
    'cylindre': function () { return ['<path class="f2" d="M12 24V76A38 12 0 0 0 88 76V24"/><ellipse class="f1" cx="50" cy="24" rx="38" ry="12"/>', [50, 54]]; },
    'icosaèdre': function () { var h = anneau(6, 50, 50, 42, 42, 0), t = anneau(3, 50, 54, 26, 26, 0); return [poly('f2', h) + poly('f1', t) + h.map(function (p, i) { return '<line class="z" x1="' + p[0].toFixed(1) + '" y1="' + p[1].toFixed(1) + '" x2="' + t[Math.floor(i / 2)][0].toFixed(1) + '" y2="' + t[Math.floor(i / 2)][1].toFixed(1) + '"/>'; }).join(''), [50, 58]]; },
    'dodécaèdre': function () { var o = anneau(10, 50, 50, 42, 42, 0), i5 = anneau(5, 50, 52, 22, 22, 0); return [poly('f2', o) + poly('f1', i5) + i5.map(function (p, i) { var q = o[i * 2]; return '<line class="z" x1="' + p[0].toFixed(1) + '" y1="' + p[1].toFixed(1) + '" x2="' + q[0].toFixed(1) + '" y2="' + q[1].toFixed(1) + '"/>'; }).join(''), [50, 54]]; },
    'simplexe 4d': function () { var p = anneau(5, 50, 52, 42, 40, 0), l = ''; for (var i = 0; i < 5; i++) for (var j = i + 1; j < 5; j++) l += '<line class="a" x1="' + p[i][0].toFixed(1) + '" y1="' + p[i][1].toFixed(1) + '" x2="' + p[j][0].toFixed(1) + '" y2="' + p[j][1].toFixed(1) + '"/>'; return [l, [50, 52]]; },   // un simplexe 4D n'est pas plein : ses arêtes
    'tesseract': function () { var a = [[14, 14], [70, 14], [70, 70], [14, 70]], b = [[30, 30], [86, 30], [86, 86], [30, 86]]; return [poly('f3', b) + poly('f2', a) + a.map(function (p, i) { return '<line class="a" x1="' + p[0] + '" y1="' + p[1] + '" x2="' + b[i][0] + '" y2="' + b[i][1] + '"/>'; }).join('') + poly('z', [[30, 30], [70, 30], [70, 70], [30, 70]]), [42, 42]]; },
    'penteract': function () { var t = S['tesseract'](); return [t[0] + poly('z', [[6, 6], [94, 6], [94, 94], [6, 94]]), t[1]]; },
    'hypersphère 4d': function () { return ['<circle class="f2" cx="50" cy="50" r="42"/><circle class="z" cx="50" cy="50" r="28"/><ellipse class="z" cx="50" cy="50" rx="42" ry="14"/><ellipse class="z" cx="50" cy="50" rx="14" ry="42"/>', [50, 50]]; }
  };
  function prisme(k) { var h = anneau(k, 50, 26, 40, 13, .5), b = anneau(k, 50, 78, 40, 13, .5), o = poly('f1', h);
    for (var j = 0; j < k; j++) { var j2 = (j + 1) % k; if (devant(j, k, .5) + devant(j2, k, .5) > -0.05) o += poly(devant(j, k, .5) + devant(j2, k, .5) > 1 ? 'f2' : 'f3', [h[j], h[j2], b[j2], b[j]]); } return [o, [50, 60]]; }
  function bipyramide(k) { var e = anneau(k, 50, 50, 42, 14, .5), T = [50, 6], B = [50, 94], o = '';
    for (var j = 0; j < k; j++) { var j2 = (j + 1) % k; if (devant(j, k, .5) + devant(j2, k, .5) > -0.05) { o += poly('f1', [T, e[j], e[j2]]) + poly('f3', [B, e[j], e[j2]]); } } return [o, [50, 40]]; }
  var NB = { 'trigonal': 3, 'triangulaire': 3, 'carré': 4, 'carrée': 4, 'pentagonal': 5, 'pentagonale': 5, 'hexagonal': 6, 'hexagonale': 6, 'heptagonal': 7, 'heptagonale': 7, 'octogonal': 8, 'octogonale': 8, 'ennéagonal': 9, 'ennéagonale': 9, 'décagonal': 10, 'dodécagonal': 12 };
  function solide(nm) { var n = String(nm || '').toLowerCase().trim(); if (S[n]) return S[n]();
    var m = /^prisme\s+(?:à\s+)?(\d+)\s+côtés/.exec(n); if (m) return prisme(+m[1]);
    m = /^(prisme|bipyramide)\s+([a-zéè]+)/.exec(n); if (m && NB[m[2]]) return m[1] === 'prisme' ? prisme(NB[m[2]]) : bipyramide(NB[m[2]]);
    if (/^pyramide/.test(n)) return S['pyramide']();
    return null; }

const memo = new Map();
/** le kion d'un ploxion : p = { id, nom, app, provides?, type?, koins? } ; corps = le corps SVG (viewBox 100) de son glyphe, déjà au trait */
export function svgKion(W, p, corps, { cls = 'xki', type = null, n = 0 } = {}) {
  const id = String((p && p.id) || ''), ty = type || (/^xerkion/.test(id) ? 'xerkion' : /^cubion[:-]/.test(id) ? 'cubion' : 'ploxion');
  const k = id + '|' + ty + '|' + n + '|' + cls + '|' + (corps || '').length; if (memo.has(k)) return memo.get(k);
  const hex = couleurKion(p && typeof p === 'object' ? { id, app: p.app, name: p.nom || p.name, provides: p.provides || [] } : { id });
  const s = solide(nom(W, ty, id, n)) || solide('octaèdre');
  const f = { f1: melange(hex, '#120c1e', 0.30), f2: melange(hex, '#0e0a18', 0.18), f3: melange(hex, '#0a0712', 0.09) };
  const corpsS = s[0].replace(/class="(f1|f2|f3)"/g, (m, c) => 'fill="' + f[c] + '"').replace(/class="z"/g, 'fill="none" stroke-opacity=".35"').replace(/class="a"/g, 'fill="none" stroke-opacity=".8"');
  const emb = corps ? '<g transform="translate(' + (s[1][0] - 13).toFixed(1) + ' ' + (s[1][1] - 13).toFixed(1) + ') scale(.26)" fill="none" stroke="' + hex + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' + corps + '</g>' : '';
  const out = '<svg class="' + cls + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false" data-type="' + ty + '" data-style="kion">'
    + '<g stroke="' + hex + '" stroke-width="1.6" stroke-linejoin="round">' + corpsS + '</g>' + emb + '</svg>';
  if (memo.size > 800) memo.clear(); memo.set(k, out); return out;
}
