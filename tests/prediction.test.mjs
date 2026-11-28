// ◌ (0.99.73) le septax de l'app : prédire ce que tu ouvres maintenant, mesurer la surprise (src/bions/prediction.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contexte, vide, apprendre, predire, surprise, creerPredicteur, DEMI_VIE } from '../src/bions/prediction.js';

const LUNDI_8H = new Date(2026, 10, 23, 8, 10).getTime(), LUNDI_22H = new Date(2026, 10, 23, 22, 5).getTime(), SAMEDI_8H = new Date(2026, 10, 28, 8, 0).getTime();

test('◌ le contexte : tranche de 3 h, semaine ou week-end, activité, zone', () => {
  assert.deepEqual(contexte(LUNDI_8H, { activite: 'marche', zone: 'maison' }), { h: 2, j: 'semaine', act: 'marche', zone: 'maison' });
  assert.equal(contexte(SAMEDI_8H).j, 'weekend'); assert.equal(contexte(LUNDI_22H).h, 7);
});

test('◌ le matin, mappion ; le soir, musique : la prédiction suit le contexte', () => {
  const m = vide();
  for (let i = 0; i < 6; i++) { apprendre(m, 'mappion', contexte(LUNDI_8H + i * 864e5 * 7, { activite: 'marche' }), LUNDI_8H + i * 864e5 * 7); apprendre(m, 'musique', contexte(LUNDI_22H + i * 864e5 * 7), LUNDI_22H + i * 864e5 * 7); }
  const t = LUNDI_8H + 6 * 7 * 864e5;
  assert.equal(predire(m, contexte(t, { activite: 'marche' }), 2)[0].id, 'mappion');
  assert.equal(predire(m, contexte(LUNDI_22H + 6 * 7 * 864e5), 2)[0].id, 'musique');
  assert.equal(predire(m, contexte(t), 2, ['mappion'])[0].id, 'musique', 'sauf : le ploxion déjà ouvert');
  // la surprise : musique le matin en marchant surprend plus que mappion
  const c = contexte(t, { activite: 'marche' });
  assert.ok(surprise(m, 'musique', c) > surprise(m, 'mappion', c));
  assert.ok(surprise(m, 'inconnu', c) > surprise(m, 'musique', c), 'un ploxion jamais vu surprend le plus');
});

test('◌ le vieillissement : trois semaines plus tard, un ancien usage compte moitié', () => {
  const m = vide(); apprendre(m, 'a', contexte(LUNDI_8H), LUNDI_8H);
  apprendre(m, 'b', contexte(LUNDI_8H + DEMI_VIE), LUNDI_8H + DEMI_VIE);
  assert.ok(Math.abs(m.g.a - 0.5) < 1e-9); assert.equal(m.g.b, 1);
  assert.deepEqual(predire(vide(), contexte(LUNDI_8H)), [], 'un modèle vide ne prédit rien');
});

test('◌ le prédicteur branché garde son modèle dans boxion_local « septax/modele »', async () => {
  const store = new Map(); let t = LUNDI_8H;
  const boxion = { get: async (c, k) => store.get(c + '/' + k) ?? null, put: async (c, k, v) => { store.set(c + '/' + k, JSON.parse(JSON.stringify(v))); } };
  const P = creerPredicteur({ boxion, maintenant: () => t, ctx: () => ({ activite: 'marche' }) });
  await P.noter('mappion'); await P.noter('mappion'); t += 600e3; await P.noter('coord');
  assert.equal(P.maintenant(1)[0].id, 'mappion');
  await new Promise(r => setTimeout(r, 1700));
  assert.ok(store.get('septax/modele').g.mappion >= 1.9);
  const P2 = creerPredicteur({ boxion, maintenant: () => t }); await P2.pret; assert.equal(P2.maintenant(1)[0].id, 'mappion', 'relu au démarrage');
  await P2.oublier(); assert.deepEqual(P2.maintenant(), []);
});

test('◌ la surprise d\'une notif : une source habituelle à cette heure ne surprend plus, une rare oui', async () => {
  const { surpriseDe, SEUIL_SURPRISE } = await import('../src/lot/notifs-px.js');
  const j = [];
  for (let i = 0; i < 10; i++) j.push({ t: LUNDI_8H - (i + 1) * 864e5, source: 'coord', titre: 'msg' });
  const habituelle = { t: LUNDI_8H, source: 'coord' }, rare = { t: LUNDI_8H, source: 'build' };
  j.push(habituelle, rare);
  assert.ok(surpriseDe(habituelle, j) < SEUIL_SURPRISE, 'coord tous les matins : prévisible');
  assert.ok(surpriseDe(rare, j) >= SEUIL_SURPRISE, 'un nouveau build : une surprise');
});

test('◌ le fond : l\'historique importé au labo guide, puis l\'usage de l\'app prend le dessus', async () => {
  const { apprendreFond, ploxionDe } = await import('../src/bions/prediction.js');
  assert.equal(ploxionDe({ app: 'Spotify' }), 'musique'); assert.equal(ploxionDe({ app: 'Google Maps' }), 'mappion'); assert.equal(ploxionDe({ ploxion: 'coord', app: 'x' }), 'coord'); assert.equal(ploxionDe({ app: 'inconnue' }), null);
  // deux ans d'écoutes Spotify le soir, des trajets Google Maps le matin
  const evts = []; for (let i = 1; i <= 200; i++) { evts.push({ t: LUNDI_22H - i * 3 * 864e5, app: 'Spotify' }); evts.push({ t: LUNDI_8H - i * 3 * 864e5, app: 'Google Maps' }); }
  evts.push({ t: LUNDI_8H + 864e5 * 400, app: 'Spotify' });   // dans le futur : ignoré
  const m = vide(); const n = apprendreFond(m, evts, LUNDI_22H + 3600e3, (id) => id !== 'meteo');
  assert.ok(n >= 380 && n <= 400, 'les événements pris (le futur et les trop vieux exclus) : ' + n);
  assert.equal(predire(m, contexte(LUNDI_22H))[0].id, 'musique', 'sans aucun usage de l\'app : le fond prédit déjà');
  assert.equal(predire(m, contexte(LUNDI_8H))[0].id, 'mappion');
  const n2 = apprendreFond(m, evts, LUNDI_22H + 3600e3); assert.equal(n2, n, 'recalculé, jamais compté deux fois');
  // puis l'usage de l'app : le soir, coord ; il passe devant le fond
  for (let i = 0; i < 12; i++) apprendre(m, 'coord', contexte(LUNDI_22H + i * 60e3), LUNDI_22H + i * 60e3);
  assert.equal(predire(m, contexte(LUNDI_22H + 3600e3))[0].id, 'coord');
});

test('◌ (0.99.77) le temps qu\'il fait : un trait de plus', async () => {
  const { ciel } = await import('../src/bions/prediction.js');
  assert.equal(ciel('sun.max'), 'beau'); assert.equal(ciel('cloud.rain'), 'pluie'); assert.equal(ciel('cloud.snow'), 'neige'); assert.equal(ciel('cloud'), 'gris');
  assert.equal(contexte(LUNDI_8H, { meteo: 'cloud.drizzle' }).met, 'pluie'); assert.equal(contexte(LUNDI_8H).met, undefined);
});
