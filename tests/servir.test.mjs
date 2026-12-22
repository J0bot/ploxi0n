// ⬡ (2.0.5) servir ce téléphone (src/natif/servir.js) : où il se joint, ce qu'il montre, ce qu'il ne montre jamais ; le Swift et le Java disent pareil
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { creerMemoire } from '../src/boxion-local/memoire.js';
import { creerRedondance } from '../src/boxion-local/redondance.js';
import { sha256, sha256Js } from '../src/boxion-local/sha256.js';
import { creerServir, liensDe, pagesDe } from '../src/natif/servir.js';
const pause = (ms = 15) => new Promise(r => setTimeout(r, ms)), lire = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('SHA-256 sans WebCrypto (une page en http) : la même empreinte', async () => {
  for (const n of [0, 1, 3, 55, 56, 63, 64, 65, 119, 1000, 70000]) { const u = webcrypto.getRandomValues(new Uint8Array(Math.min(n, 65536))); assert.equal(Buffer.from(sha256Js(u)).toString('hex'), createHash('sha256').update(u).digest('hex'), String(n)); }
  assert.equal(await sha256('é◈'), createHash('sha256').update('é◈').digest('hex'));
});
test('les adresses : le xion d\'abord, ton nom devant tout ; jamais une adresse publique ni celle de l\'opérateur', () => {
  const e = { port: 8730, adresses: [{ ip: '192.168.1.4', sorte: 'wifi' }, { ip: '10.77.3.4', sorte: 'xion' }, { ip: 'fd77:10:77::9', sorte: 'xion' }, { ip: '2001:db8::1', sorte: 'ipv6' }, { ip: '100.80.1.2', sorte: 'mobile' }, { ip: '172.20.10.1', sorte: 'partage' }] };
  assert.deepEqual(liensDe(e).map(x => x.url), ['http://10.77.3.4:8730', 'http://[fd77:10:77::9]:8730', 'http://192.168.1.4:8730', 'http://172.20.10.1:8730']); assert.equal(liensDe(e, 'moi.exemple.ch')[0].url, 'http://moi.exemple.ch:8730');
});
test('les pages : les fichiers de l\'app seulement', async () => {
  const vus = [], p = pagesDe(async (c) => { vus.push(c); return { ok: !/absent/.test(c), arrayBuffer: async () => new Uint8Array([0, 255, 65]).buffer }; });
  for (const c of ['/_capacitor_file_/var/moi.jpg', '/assets/../secret.js', '/px/boxion/list', '/etc/passwd', '/assets/x', '/assets/x.exe', '//ailleurs/x.js', '/assets/é.js']) assert.equal(await p(c), null, c); assert.deepEqual(vus, []);
  assert.equal((await p('/natifs/a.wasm')).corps64, 'AP9B'); assert.match((await p('/assets/a.js')).type, /javascript/); assert.equal(await p('/assets/absent.js'), null);
});

function monter({ boxion = creerMemoire(), panne = false } = {}) {
  const { window: W } = new JSDOM('<!doctype html><body><div id="z"></div></body>', { url: 'https://localhost/' }), P = { actif: false, ec: null, rendus: [], servis: 0,
    addListener: async (n, f) => { P.ec = f; }, servir: async (o) => { if (panne) throw new Error('le port 8730 est pris'); P.servis++; P.actif = true; P.port = o.port; return P.etatDe(); }, cesser: async () => { P.actif = false; }, etat: async () => P.etatDe(), repondre: async (o) => { P.rendus.push(o); }, etatDe: () => ({ actif: P.actif, port: P.port, adresses: [{ ip: '192.168.1.4', sorte: 'wifi' }] }) };
  return { W, P, boxion, s: creerServir({ W, boxion, redondance: creerRedondance({ boxion }), plugin: P, lire: async () => ({ ok: false }) }) };
}
test('éteint de base ; allumé, il répond ; rallumé au retour à l\'écran et au lancement suivant ; éteint, il le reste', async () => {
  const a = monter(); await a.s.pret; assert.equal(a.P.servis, 0); await a.s.allumer(); await a.P.ec({ id: '7', methode: 'GET', chemin: '/healthz', entetes: {}, corps: '', de: 'x' }); assert.deepEqual([a.P.rendus[0].id, a.P.rendus[0].statut, JSON.parse(a.P.rendus[0].corps)], ['7', 200, { ok: true, nom: 'ploxi0n' }]);
  a.P.actif = false; await a.s.verifier(); assert.equal(a.P.servis, 2, 'iOS l\'avait fermé'); const b = monter({ boxion: a.boxion }); await b.s.pret; assert.equal(b.P.servis, 1, 'le choix reste'); await b.s.eteindre(); const c = monter({ boxion: a.boxion }); await c.s.pret; assert.equal(c.P.servis, 0); await c.s.verifier(); assert.equal(c.P.servis, 0);
  const d = monter({ panne: true }); await assert.rejects(d.s.allumer(), /pris/); assert.match(d.s.etat().erreur, /pris/); for (const x of [a, b, c, d]) x.W.close();
});
test('⚙ : allumer, montrer le code, inviter par QR (une clé neuve à chaque fois), retirer', async () => {
  const { W, s } = monter(), z = W.document.getElementById('z'); await s.pret; z.innerHTML = s.html(); s.brancher(z); const cocher = (k, v) => { const e = z.querySelector('[data-sv="' + k + '"]'); e.checked = v; e.dispatchEvent(new W.Event('change', { bubbles: true })); return pause(); }, toucher = (k) => { z.querySelector('[data-sv="' + k + '"]').click(); return pause(); };
  assert.match(z.textContent, /personne ne peut lui parler/); await cocher('allume', true); assert.match(z.textContent, /192\.168\.1\.4:8730/); assert.equal(z.querySelector('[data-sv="code"]'), null); await cocher('pages', true); await toucher('code'); assert.match(z.querySelector('b').textContent, /^\d{6}$/);
  await toucher('qr'); assert.ok(z.querySelector('[data-sv-qr] svg')); assert.equal(s.serveur.appareils().length, 1); await toucher('qr'); assert.equal(z.querySelector('[data-sv-qr]'), null); await toucher('retirer'); assert.equal(s.serveur.appareils().length, 1, '« sûr ? » d\'abord'); await toucher('retirer'); assert.equal(s.serveur.appareils().length, 0); await cocher('allume', false); W.close();
});
test('le Swift et le Java ont les mêmes méthodes, les mêmes événements, les mêmes bornes ; le bonjour est déclaré', () => {
  const sw = lire('ios/App/App/AppDelegate.swift'), S = sw.slice(sw.indexOf('@objc(PloxiReseau)')), J = lire('android/app/src/main/java/ch/j0bot/ploxi0n/PloxiReseau.java');
  const ms = [...S.slice(0, S.indexOf(']\n')).matchAll(/name: "(\w+)"/g)].map(m => m[1]).sort(), mj = [...J.matchAll(/@PluginMethod\s+public (?:synchronized )?void (\w+)/g)].map(m => m[1]).sort(); assert.deepEqual(ms, ['cesser', 'chercher', 'etat', 'lacher', 'repondre', 'servir', 'suivre']); assert.deepEqual(mj, ms);
  for (const x of ['"requete"', '"mesures"', '_xion._tcp', '8_500_000', '32 * 1024']) { assert.ok(S.includes(x), 'Swift ' + x); assert.ok(J.includes(x), 'Java ' + x); }
  assert.match(sw, /registerPluginInstance\(PloxiReseau\(\)\)/); assert.match(lire('android/app/src/main/java/ch/j0bot/ploxi0n/MainActivity.java'), /registerPlugin\(PloxiReseau\.class\)/); assert.match(lire('ios/App/App/Info.plist'), /<string>_xion\._tcp<\/string>/); assert.doesNotMatch(S.slice(0, S.indexOf('class PloxionVC')), /[^.]NWEndpoint\./, 'toujours Network.NWEndpoint (NetworkExtension a le même nom)');
});
