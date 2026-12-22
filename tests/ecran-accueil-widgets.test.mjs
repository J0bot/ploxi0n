// (0.99.97) ✦ l'écran d'accueil en widgets (src/natif/accueil-widgets.js, PloxionWidgets.swift) · ◎ les tsoins direct à l'akinator (src/natif/vers-devin.js)
// · ▦ les widgets « Un ploxion » qui disaient « ouvrir » · la feuille « Tes ploxions en apps » vide
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { soleil, joursSoleil, meteoCompacte, creerWidgetsAccueil, RESSENTIS } from '../src/natif/accueil-widgets.js';
import { creerVersDevin, tsoinPourDevin, CLE_KOINS } from '../src/natif/vers-devin.js';
import { creerWidgetsPloxions } from '../src/natif/widgets-ploxions.js';

const ici = (f) => new URL('../' + f, import.meta.url);
const memoire = () => { const m = new Map(); return { m, get: async (s, k) => m.get(s + '/' + k), put: async (s, k, v) => { m.set(s + '/' + k, v); } }; };
const minutesUTC = (d) => d.getUTCHours() * 60 + d.getUTCMinutes();
const proche = (d, h, m, tol = 4) => Math.abs(minutesUTC(d) - (h * 60 + m)) <= tol;

test('☀ le soleil, calculé sur le téléphone : Lausanne en décembre et au solstice, New York, la nuit polaire', () => {
  const dec = soleil(46.52, 6.63, new Date(2026, 11, 1, 12));
  assert.ok(proche(dec.lever, 6, 56), 'lever ≈ 07:56 à Lausanne (06:56 UTC) : ' + dec.lever.toISOString());
  assert.ok(proche(dec.coucher, 15, 48), 'coucher ≈ 16:48 (15:48 UTC) : ' + dec.coucher.toISOString());
  const juin = soleil(46.52, 6.63, new Date(2026, 5, 21, 12));
  assert.ok(proche(juin.lever, 3, 40) && proche(juin.coucher, 19, 30), 'le solstice : 05:40 et 21:30 (heure d\'été)');
  const ny = soleil(40.71, -74.0, new Date(2026, 11, 1, 12));
  assert.ok(proche(ny.lever, 12, 0) && proche(ny.coucher, 21, 29), 'New York : 07:00 et 16:29, heure de là-bas');
  assert.deepEqual(soleil(78.2, 15.6, new Date(2026, 11, 1, 12)), { lever: null, coucher: null }, 'la nuit polaire');
  const j = joursSoleil(46.52, 6.63, new Date(2026, 11, 1, 9), 14);
  assert.equal(j.length, 14); assert.equal(j[0].j, '2026-12-01'); assert.equal(j[13].j, '2026-12-14');
  assert.ok(j.every((x, i) => x.lever < x.coucher && (i === 0 || x.lever > j[i - 1].lever)), 'chaque jour son lever avant son coucher, jour après jour');
});

test('☼ la météo de WeatherKit, compacte pour le widget ; le soleil et la météo écrits pour l\'App Group, la météo pas plus d\'une fois par demi-heure', async () => {
  const wk = { temperature: 1.4, ressentie: -2.2, condition: 'Mostly Cloudy', symbole: 'cloud.sun.fill', vent: 7.7, jours: [{ date: '2026-12-01T00:00:00Z', min: -0.4, max: 5.2, symbole: 'cloud', pluie: 0.1 }, { date: '2026-12-02T00:00:00Z', min: 1, max: 6, symbole: 'cloud.rain', pluie: 0.6 }] };
  const m = meteoCompacte(wk, 5);
  assert.deepEqual([m.temp, m.ressentie, m.min, m.max, m.pluie, m.symbole, m.le], [1, -2, 0, 5, 10, 'cloud.sun.fill', 5]);
  assert.deepEqual(m.jours.map(x => [x.j, x.max, x.pluie]), [['mar', 5, 10], ['mer', 6, 60]]);
  assert.equal(meteoCompacte(null), null);
  const ecrits = {}, b = memoire(); let t = Date.UTC(2026, 11, 1, 6), appels = 0;
  const A = creerWidgetsAccueil({ boxion: b, ecrire: async (k, v) => { ecrits[k] = JSON.parse(v); }, position: async () => ({ lat: 46.7123, lng: 6.3789 }), meteo: async () => { appels++; return wk; }, lieu: () => 'Vallorbe', maintenant: () => t });
  await A.maj();
  assert.equal(ecrits['ploxi0n.soleil'].lieu, 'Vallorbe'); assert.equal(ecrits['ploxi0n.soleil'].lat, 46.712, 'la position arrondie (~100 m)');
  assert.equal(ecrits['ploxi0n.soleil'].jours.length, 14); assert.equal(ecrits['ploxi0n.meteo'].temp, 1); assert.equal(ecrits['ploxi0n.meteo'].lieu, 'Vallorbe');
  t += 10 * 60e3; await A.maj(); assert.equal(appels, 1, 'dix minutes après : pas de nouvelle météo');
  t += 25 * 60e3; await A.maj(); assert.equal(appels, 2);
  await A.maj({ force: true }); assert.equal(appels, 3);
  // sans position cette fois : la dernière connue (gardée) sert encore pour le soleil
  const B = creerWidgetsAccueil({ boxion: b, ecrire: async (k, v) => { ecrits[k] = JSON.parse(v); }, position: async () => { throw new Error('refusé'); }, maintenant: () => t });
  delete ecrits['ploxi0n.soleil']; await B.maj(); assert.equal(ecrits['ploxi0n.soleil'].lat, 46.712);
});

test('◷ le tempion : un ressenti du widget (ploxi0n://tempion/ralentit) → le texte du tsoin, et l\'état que le widget relit', async () => {
  const ecrits = {}, A = creerWidgetsAccueil({ boxion: memoire(), ecrire: async (k, v) => { ecrits[k] = JSON.parse(v); }, maintenant: () => 1000 });
  assert.deepEqual(RESSENTIS.map(r => r[0]), ['ralentit', 'accelere', 'arrete', 'boucle']);
  assert.deepEqual(await A.ressenti('ralentit'), { ressenti: 'ralentit', texte: '◷ le temps ralentit' });
  await A.ressenti('boucle');
  assert.equal(ecrits['ploxi0n.tempion'].texte, 'le temps boucle'); assert.equal(ecrits['ploxi0n.tempion'].glyphe, '↻');
  assert.deepEqual(ecrits['ploxi0n.tempion'].derniers.map(x => x.r), ['boucle', 'ralentit']);
  assert.equal(await A.ressenti('nimporte'), null);
});

test('◎ les tsoins direct à l\'akinator : appris tout de suite par le devin, gardés là où il relit ceux de l\'appareil ; chaque ploxion ouvert, un geste en direct', () => {
  assert.equal(tsoinPourDevin({ kind: 'tsoin', genre: 'idee', d: 'une idée sans ploxion' }), null, 'sans ploxion, rien à apprendre');
  const natif = tsoinPourDevin({ kind: 'tsoin', genre: 'fait', d: '◷ le temps ralentit', ploxion: 'tempion', le: '2026-12-01T05:00:00.000Z' });
  assert.equal(natif.genre, 'gestes'); assert.deepEqual(natif.actions[0].args, ['/px/tempion']); assert.equal(natif.debut, '2026-12-01T05:00:00.000Z');
  const geste = { v: 1, genre: 'gestes', nom: 'le chemin', debut: '2026-12-01T04:00:00.000Z', actions: [{ t: 1, f: 'aller', args: ['/px/musique'] }] };
  assert.equal(tsoinPourDevin(geste), geste, 'un tsoin de gestes passe tel quel');
  const stock = new Map(), appris = [], vus = [];
  const W = { localStorage: { getItem: (k) => stock.get(k) || null, setItem: (k, v) => stock.set(k, v) }, jOSDevin: { apprendre: (t) => { appris.push(t); return t.actions.length; }, observer: (j) => vus.push(j), etat: () => ({ gestes: 3 }) } };
  const V = creerVersDevin({ W, charger: false });
  assert.equal(V.tsoin(geste), 1); V.tsoin(geste); V.tsoin({ genre: 'fait', d: 'x', ploxion: 'proche', le: '2026-12-01T06:00:00.000Z' });
  assert.equal(appris.length, 3, 'le devin apprend (il sait lui-même ne pas compter deux fois)');
  const garde = JSON.parse(stock.get(CLE_KOINS)); assert.equal(garde.length, 2, 'gardé une fois'); assert.equal(garde[0].ts.nom, 'le chemin'); assert.equal(garde[0].de, 'ploxi0n');
  assert.equal(V.voir('musique'), true); assert.equal(V.voir('musique'), false, 'pas deux fois le même'); V.voir(null);
  assert.deepEqual(vus, ['px:musique', 'accueil']); assert.deepEqual(V.etat(), { gestes: 3 });
  // le devin pas encore chargé : gardé quand même (son « apprendre de tes tsoins » le relira)
  const W2 = { localStorage: W.localStorage }, V2 = creerVersDevin({ W: W2, charger: false });
  assert.equal(V2.tsoin({ genre: 'fait', d: 'y', ploxion: 'map', le: '2026-12-01T07:00:00.000Z' }), 0); assert.equal(JSON.parse(stock.get(CLE_KOINS)).length, 3);
  assert.equal(V2.voir('map'), false);
});

test('◎ câblé : le devin chargé au lancement, chaque tsoin (natif, de gestes) lui part, chaque ploxion ouvert ; les tsoins de gestes au boxion « tsoins »', () => {
  const main = readFileSync(ici('src/main.js'), 'utf8'), g = readFileSync(ici('src/lot/gestes.js'), 'utf8');
  assert.match(main, /creerVersDevin\(\{ W: window, source: SOURCE, charger: !MAGASIN \}\)/); assert.match(main, /const surTsoin = async \(e\) => \{\n {4}versDevin\.tsoin\(e\);/);
  assert.match(main, /versDevin\.voir\(x\.courant\)/); assert.match(main, /apprendre: \(ts\) => versDevin\.tsoin\(ts\)/);
  assert.match(g, /jb\.set\('tsoins', id, ts, ts\.nom\)/); assert.match(g, /if \(apprendre\) \{ try \{ apprendre\(ts\)/);
  assert.match(main, /tempion: \(u\) => \{ widgetsAccueil\.ressenti\(/, 'le lien ploxi0n://tempion/<ressenti> des boutons du widget');
});

test('▦ « Un ploxion » ne dit plus « ouvrir » à vide : le glyphe de chaque ploxion part aux widgets, même s\'il ne publie rien', async () => {
  const ecrits = {}, cat = [{ id: 'calendar', nom: 'Calendrier' }, { id: 'messages', nom: 'Messages' }, { id: 'trip', nom: 'Trip report' }];
  const W = creerWidgetsPloxions({ boxion: memoire(), catalogue: () => cat, glyphePng: async (p) => 'PNG-' + p.id, ecrire: async (k, v) => { ecrits[k] = JSON.parse(v); } });
  await W.remplirGlyphes(); await new Promise(r => setTimeout(r, 450));
  const d = ecrits['ploxi0n.px-widgets']; assert.deepEqual(d.g, { calendar: 'PNG-calendar', messages: 'PNG-messages', trip: 'PNG-trip' });
  const sw = readFileSync(ici('ios/App/PloxionWidgets/PloxionWidgets.swift'), 'utf8');
  assert.match(sw, /\(o\["g"\] as\? \[String: Any\]\)\?\[ident\] as\? String/, 'le widget lit ce glyphe');
  assert.match(sw, /\["calendar", "calendrier", "agenda", "taches", "unil"\]\.contains\(ident\)/, 'un calendrier montre ton agenda');
  assert.doesNotMatch(sw, /Text\("ouvrir"\)\.font/);
});

test('✦ les widgets de l\'écran d\'accueil (Swift) : six widgets réglables dans leur paquet, le paquet principal sous dix ; leurs clés copiées dans l\'App Group', () => {
  const sw = readFileSync(ici('ios/App/PloxionWidgets/PloxionWidgets.swift'), 'utf8');
  for (const [w, k] of [['WidgetHorloge', 'ploxi0n.horloge'], ['WidgetSoleil', 'ploxi0n.soleil'], ['WidgetMeteo', 'ploxi0n.meteo'], ['WidgetTempion', 'ploxi0n.tempion'], ['WidgetMappion', 'ploxi0n.mappion'], ['WidgetTableau', 'ploxi0n.tableau']]) {
    assert.match(sw, new RegExp('struct ' + w + ': Widget \\{[\\s\\S]*?AppIntentConfiguration\\(kind: "' + k.replace('.', '\\.') + '"'), w);
  }
  const paquet = sw.slice(sw.indexOf('struct PloxionWidgetsAccueil: WidgetBundle'), sw.indexOf('@main'));
  assert.equal((paquet.match(/^ {8}Widget[A-Z]\w+\(\)$/gm) || []).length, 6);
  const principal = sw.slice(sw.indexOf('struct PloxionWidgets: WidgetBundle'), sw.indexOf('if #available(iOS 18.0, *)', sw.indexOf('struct PloxionWidgets: WidgetBundle')));
  assert.ok((principal.match(/^ {8}\w+\(\)(\.body)?/gm) || []).length + 1 <= 10, 'un WidgetBundle en tient dix au plus');
  assert.match(principal, /PloxionWidgetsAccueil\(\)\.body/);
  for (const p of ['@Parameter(title: "Style", default: .numerique) var style: StyleHorloge', '@Parameter(title: "Thème", default: .vivant) var theme: PxTheme', '@Parameter(title: "La date", default: true) var avecDate: Bool']) assert.ok(sw.includes(p), p);
  assert.match(sw, /case vivant, chill, neon, alien, braise, mono, verre/);
  assert.match(sw, /"ploxi0n:\/\/tempion\/" \+ r\.id/, 'les boutons du tempion');
  assert.match(readFileSync(ici('ios/App/App/AppDelegate.swift'), 'utf8'), /"ploxi0n\.soleil", "ploxi0n\.meteo", "ploxi0n\.tempion"\]/);
});

test('▦ la feuille « Tes ploxions en apps » : ses tuiles sont peintes (le content-visibility de l\'accueil ne s\'y réveillait pas sur iOS)', () => {
  assert.match(readFileSync(ici('src/app/app.css'), 'utf8'), /\.px-tiroir \.px-tuile,[^{]*\{content-visibility:visible;contain-intrinsic-size:none\}/);
});
