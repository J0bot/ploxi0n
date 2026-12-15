// ⌁ (0.99.105) le VPN du xion dans ploxi0n (la mission de RS-1 du 08.12) : src/natif/xion-vpn.js, PloxiTunnel (AppDelegate), l'extension PloxionTunnel
// (Swift + WireGuard en Rust : ios/App/PloxionTunnel/wg, testé par cargo test), le Fastfile et le workflow (option « [tunnel] »)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, webcrypto } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { adresseDe, hubDe, appareilsDuXion, creerXion, octets } from '../src/natif/xion-vpn.js';

const ici = (f) => new URL('../' + f, import.meta.url);
const lire = (f) => readFileSync(ici(f), 'utf8');
const S = webcrypto.subtle;
const memoire = () => { const m = new Map(); return { m, get: async (s, k) => m.get(s + '/' + k), put: async (s, k, v) => { m.set(s + '/' + k, v); } }; };
const CLE = 'q3M0bW9pX2NsZV9wdWJsaXF1ZV9kdV94aW9uX3BvdXJfdGVzdD0=';
const HUB = { id: 'h1', nom: 'boxion', vivant: true, infos: { vpn_hub_cle: 'aHViX2NsZV9wdWJsaXF1ZV9kdV94aW9uX2Rlc3RpbmF0aW9uPQ==', vpn_hub_point: 'labo.j0bot.ch:4500', vpn_cle: 'aHViX2NsZQ==' } };

test('⌁ l\'adresse d\'un appareil dans le xion : sha256(sa clé publique en base64), 10.77.(1 + h[0] % 254).(1 + h[1] % 254) — la règle de xb', async () => {
  const h = createHash('sha256').update(CLE, 'utf8').digest();
  assert.equal(await adresseDe(CLE, S), '10.77.' + (1 + h[0] % 254) + '.' + (1 + h[1] % 254));
  for (let i = 0; i < 50; i++) { const a = await adresseDe('cle-' + i, S); const [, , x, y] = a.split('.').map(Number); assert.ok(x >= 1 && x <= 254 && y >= 1 && y <= 254, 'jamais 10.77.0.x (le hub) ni .255'); }
  assert.equal(await adresseDe('', S), null);
  assert.deepEqual([octets(500), octets(12800), octets(3565158)], ['500 o', '13 ko', '3,4 Mo']);
});

test('⌁ le hub, lu dans tes appareils (vpn_hub_cle, vpn_hub_point), rien d\'écrit en dur ; les appareils du xion et leur adresse fixe', async () => {
  assert.deepEqual(hubDe([{ id: 'x', infos: {} }, HUB]), { cle: HUB.infos.vpn_hub_cle, point: 'labo.j0bot.ch:4500', nom: 'boxion' });
  assert.equal(hubDe([{ infos: { vpn_hub_cle: 'court', vpn_hub_point: 'labo.j0bot.ch:4500' } }]), null, 'une clé qui n\'en est pas une');
  assert.equal(hubDe([{ infos: { vpn_hub_cle: HUB.infos.vpn_hub_cle, vpn_hub_point: 'pas un point' } }]), null);
  const l = await appareilsDuXion([{ id: 'p', nom: 'xerbot-1', vivant: false, infos: { vpn_cle: CLE } }, HUB, { id: 'w', nom: 'w11', vivant: true, infos: { vpn_cle: 'd2lu' } }, { id: 's', nom: 'sans', infos: {} }], S);
  assert.deepEqual(l.map(a => [a.nom, a.hub]), [['boxion', true], ['w11', false], ['xerbot-1', false]], 'le hub, puis ceux en ligne');
  assert.equal(l[2].adresse, await adresseDe(CLE, S));
});

function fauxTunnel({ repond = true } = {}) {
  const appels = [];
  let etat = { statut: 'eteint' }, essais = 0;
  return { appels, plugin: {
    cle: async () => { appels.push(['cle']); return { publique: CLE }; },
    allumer: async (o) => { appels.push(['allumer', o]); etat = { statut: 'connecte', mode: o.mode, poignee: -1 }; essais = 0; },
    eteindre: async () => { appels.push(['eteindre']); etat = { statut: 'eteint' }; },
    etat: async () => { if (etat.statut === 'connecte' && repond && ++essais >= 2) etat = { ...etat, poignee: 3, recu: 2048, envoye: 1024 }; return { ...etat }; },
  } };
}
const fauxLabo = (apps = [HUB]) => async (m, c) => (c === '/mes-appareils' ? { status: 200, data: { appareils: apps } } : { status: 404, data: null });

test('⌁ allumer : la clé, l\'adresse, le hub ; le xion seul ; « tout » seulement après une poignée de main, sinon on reste au xion seul', async () => {
  const W = new JSDOM('<!doctype html><body></body>').window, b = memoire(), T = fauxTunnel();
  const X = creerXion({ W, plugin: T.plugin, requete: fauxLabo(), boxion: b, subtle: S, attendre: async () => {} });
  assert.deepEqual(X.infos(), {}, 'pas de clé : rien à annoncer');
  const r = await X.allumer('xion');
  assert.deepEqual(r, { mode: 'xion' });
  const adr = await adresseDe(CLE, S);
  assert.deepEqual(T.appels.find(a => a[0] === 'allumer')[1], { hub: 'labo.j0bot.ch:4500', hubCle: HUB.infos.vpn_hub_cle, adresse: adr, mode: 'xion' });
  assert.deepEqual(X.infos(), { vpn_cle: CLE, vpn_adresse: adr, vpn_etat: 'absent' }, 'ce que l\'agent xb annonce au labo');
  assert.equal((await b.get('reglages', 'xion-vpn')).adresse, adr);
  const r2 = await X.allumer('tout');
  assert.deepEqual(r2, { mode: 'tout' }); assert.deepEqual(T.appels.filter(a => a[0] === 'allumer').map(a => a[1].mode), ['xion', 'xion', 'tout'], 'le xion seul d\'abord, puis tout quand le hub a répondu');
  // le hub se tait : on reste au xion seul, et on le dit
  const T2 = fauxTunnel({ repond: false }), X2 = creerXion({ W, plugin: T2.plugin, requete: fauxLabo(), boxion: memoire(), subtle: S, attendre: async () => {} });
  const r3 = await X2.allumer('tout');
  assert.equal(r3.mode, 'xion'); assert.match(r3.raison, /hub ne répond pas/); assert.ok(T2.appels.filter(a => a[0] === 'allumer').every(a => a[1].mode === 'xion'));
  // pas de hub dans tes appareils : une erreur claire ; hors de l'app (le web) : rien ne démarre
  const X3 = creerXion({ W, plugin: fauxTunnel().plugin, requete: fauxLabo([]), boxion: memoire(), subtle: S, attendre: async () => {} });
  await assert.rejects(() => X3.allumer('xion'), /hub du xion est introuvable/);
  await assert.rejects(() => creerXion({ W, plugin: null, boxion: memoire(), subtle: S }).allumer(), /dans l'app ploxi0n/);
  W.close();
});

test('⌁ la page : l\'état, le trafic, le mode, ta clé (annoncée ou pas), ce que le xion ouvre', async () => {
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>', { pretendToBeVisual: true }).window, T = fauxTunnel(), ouverts = [];
  const apps = [HUB, { id: 'p', nom: 'xerbot-1', vivant: true, infos: { vpn_cle: CLE } }];
  const X = creerXion({ W, plugin: T.plugin, requete: fauxLabo(apps), boxion: memoire(), subtle: S, agent: { etat: () => ({ actif: false }) }, ouvrir: (id) => ouverts.push(id), attendre: async () => {} });
  const inst = X.mount(W.document.getElementById('h')); await new Promise(r => setTimeout(r, 60));
  const $ = (s) => W.document.querySelector(s);
  assert.match($('.px-xvpn-etat').textContent, /éteint/); assert.match($('.px-xvpn-etat').textContent, /10\.77\.\d+\.\d+/);
  assert.equal(W.document.querySelectorAll('.px-xvpn-app').length, 2); assert.match($('.px-xvpn-apps').textContent, /le hub/);
  $('[data-xvpn-va="appareil-xb"]').click(); assert.deepEqual(ouverts, ['appareil-xb'], 'annoncer ta clé : l\'appareil xb');
  $('[data-xvpn="allumer"]').click(); await new Promise(r => setTimeout(r, 60));
  assert.equal(T.appels.filter(a => a[0] === 'allumer').length, 1);
  await X.lireEtat(); await X.lireEtat(); inst.unmount();
  const inst2 = X.mount(W.document.getElementById('h')); await new Promise(r => setTimeout(r, 60));
  assert.match($('.px-xvpn-etat').textContent, /dans le xion/); assert.match($('.px-xvpn-trafic').textContent, /↓ 2 ko · ↑ 1 ko · le hub a répondu il y a 3 s/);
  assert.ok($('[data-xvpn="eteindre"]'));
  inst2.unmount(); W.close();
});

test('⌁ les trois couches s\'accordent : chaque fonction de ploxiwg.h existe en Rust (#[no_mangle]), le Swift n\'appelle que celles-là', () => {
  const h = lire('ios/App/PloxionTunnel/ploxiwg.h'), rs = lire('ios/App/PloxionTunnel/wg/src/lib.rs'), sw = lire('ios/App/PloxionTunnel/PacketTunnelProvider.swift');
  const enTete = [...h.matchAll(/\b(pxwg_[a-z_]+)\(/g)].map(m => m[1]), rust = [...rs.matchAll(/pub unsafe extern "C" fn (pxwg_[a-z_]+)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(enTete)].sort(), [...new Set(rust)].sort());
  for (const f of new Set([...sw.matchAll(/\b(pxwg_[a-z_]+)\(/g)].map(m => m[1]))) assert.ok(enTete.includes(f), f + ' déclarée dans ploxiwg.h');
  for (const [c, v] of [['RIEN', 0], ['RESEAU', 1], ['TUNNEL4', 4], ['TUNNEL6', 6]]) { assert.match(h, new RegExp('#define PXWG_OP_' + c + ' ' + v + '\\b')); assert.match(rs, new RegExp('pub const OP_' + c + ': i32 = ' + v + ';')); }
  assert.match(lire('ios/App/PloxionTunnel/wg/Cargo.toml'), /crate-type = \["staticlib", "rlib"\][\s\S]*boringtun = \{ version = "0\.7\.1", default-features = false \}/);
  assert.match(rs, /fn poignee_de_main_puis_un_paquet_aller_retour/, 'la poignée de main testée (cargo test, dans le job de tests d\'un build [tunnel])');
  // les routes : le xion seul, ou tout SAUF le hub et les réseaux locaux (sinon le tunnel passe dans le tunnel) ; le repli si le hub se tait
  assert.match(sw, /NEIPv4Route\(destinationAddress: "10\.77\.0\.0", subnetMask: "255\.255\.0\.0"\)/);
  for (const r of ['"10.0.0.0", subnetMask: "255.0.0.0"', '"172.16.0.0", subnetMask: "255.240.0.0"', '"192.168.0.0", subnetMask: "255.255.0.0"', '"169.254.0.0", subnetMask: "255.255.0.0"', 'destinationAddress: ipHub, subnetMask: "255.255.255.255"']) assert.ok(sw.includes(r), r);
  assert.match(sw, /p > 180 \{ self\.replier\(\) \}/);
  // (0.99.106) la clé : le trousseau de l'app, sans App Group (le portail d'Apple seul peut l'assigner : le build du 13.12 a échoué faute de lui)
  assert.doesNotMatch(sw, /kSecAttrAccessGroup|group\.ch\.j0bot\.ploxi0n/);
});

test('⌁ la plomberie : PloxiTunnel (la clé au trousseau, sur cet iPhone seulement), l\'extension, le Fastfile et le workflow derrière « [tunnel] »', () => {
  const ad = lire('ios/App/App/AppDelegate.swift'), bloc = ad.slice(ad.indexOf('@objc(PloxiTunnel)'), ad.indexOf('@objc(PloxiNavigateur)'));
  for (const m of ['cle', 'allumer', 'eteindre', 'etat']) assert.match(bloc, new RegExp('CAPPluginMethod\\(name: "' + m + '"[\\s\\S]*@objc func ' + m + '\\('), m);
  assert.match(bloc, /kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly/); assert.match(bloc, /Curve25519\.KeyAgreement\.PrivateKey\(\)/);
  assert.match(bloc, /static let EXTENSION = "ch\.j0bot\.ploxi0n\.tunnel"/); assert.match(ad, /registerPluginInstance\(PloxiTunnel\(\)\)/);
  assert.match(lire('src/natif/plugins-app.js'), /registerPlugin\('PloxiTunnel'\)/);
  assert.match(lire('ios/App/PloxionTunnel/Info.plist'), /com\.apple\.networkextension\.packet-tunnel[\s\S]*\$\(PRODUCT_MODULE_NAME\)\.PacketTunnelProvider/);
  const ent = lire('ios/App/PloxionTunnel/PloxionTunnel.entitlements');
  assert.match(ent, /packet-tunnel-provider[\s\S]*<key>keychain-access-groups<\/key>\s*<array>\s*<string>\$\(AppIdentifierPrefix\)ch\.j0bot\.ploxi0n<\/string>/);
  assert.doesNotMatch(ent, /application-groups/, 'pas d\'App Group pour le tunnel');
  assert.doesNotMatch(bloc, /kSecAttrAccessGroup|GROUPE/, 'l\'app pose la clé dans son groupe par défaut, celui que l\'extension lit');
  assert.doesNotMatch(lire('ios/App/App/App.entitlements'), /networkextension/, 'l\'app n\'a le droit que dans un build tunnel (fastlane droit_tunnel_app)');
  const f = lire('fastlane/Fastfile');
  assert.match(f, /TUNNEL = ENV\["PLOXI0N_TUNNEL"\] == "1"/);
  for (const x of ['def ajouter_tunnel', 'def identifiant_tunnel', 'def droit_tunnel_app', 'def capacite_tunnel_app', '"SWIFT_OBJC_BRIDGING_HEADER" => "PloxionTunnel/ploxiwg.h"', '"-lploxiwg"', '%w[NETWORK_EXTENSIONS]', '(TUNNEL ? [TUN_ID] : [])', '(TUNNEL ? ["PloxionTunnel"] : [])', 'targets: ["PloxionTunnel"]']) assert.ok(f.includes(x), x);
  const w = lire('.github/workflows/ios.yml');
  assert.match(w, /PLOXI0N_TUNNEL: \$\{\{ contains\(github\.event\.head_commit\.message, '\[tunnel\]'\)/);
  assert.match(w, /rustup target add aarch64-apple-ios\n\s+cargo build --release --target aarch64-apple-ios --manifest-path ios\/App\/PloxionTunnel\/wg\/Cargo\.toml/);
  assert.match(w, /cargo test --release --manifest-path ios\/App\/PloxionTunnel\/wg\/Cargo\.toml/);
  const main = lire('src/main.js');
  assert.match(main, /\.\.\.\(xionRef \? xionRef\.infos\(\) : \{\}\) \}; \};/, 'la clé publique part avec le battement de l\'appareil xb');
  assert.match(main, /xion: \(\) => routeurProxy\.ouvrir\('xion'\)/);
});

test('⌁ (0.99.106) Android : le même cœur Rust par JNI (les noms Java ↔ Rust s\'accordent), TunnelXion fait comme l\'iPhone, le plugin répond pareil', () => {
  const jv = lire('android/app/src/main/java/ch/j0bot/ploxi0n/Ploxiwg.java'), jn = lire('ios/App/PloxionTunnel/wg/src/jni.rs');
  // chaque « static native » de Ploxiwg.java a sa fonction Java_ch_j0bot_ploxi0n_Ploxiwg_<nom> en Rust, et rien de plus
  const natifs = [...jv.matchAll(/public static native \S+ (\w+)\(/g)].map(m => m[1]).sort();
  const rust = [...jn.matchAll(/extern "system" fn Java_ch_j0bot_ploxi0n_Ploxiwg_(\w+)\(/g)].map(m => m[1]).sort();
  assert.deepEqual(natifs, ['depuisPoignee', 'ecrire', 'liberer', 'lire', 'nouveau', 'publique', 'tic']);
  assert.deepEqual(rust, natifs);
  for (const [c, v] of [['RIEN', 0], ['RESEAU', 1], ['TUNNEL4', 4], ['TUNNEL6', 6], ['ERREUR', -1]]) assert.match(jv, new RegExp('OP_' + c + ' = ' + v + ';'));
  assert.match(jv, /System\.loadLibrary\("ploxiwg"\)/);
  assert.doesNotMatch(jv, /import android\./, 'rien d\'Android : la CI l\'essaie sur Linux (wg/essai-jni)');
  // le JNI n'entre pas dans la bibliothèque de l'iPhone ; jni-sys 0.3.0 seule (sans dépendances)
  assert.match(lire('ios/App/PloxionTunnel/wg/src/lib.rs'), /#\[cfg\(not\(target_os = "ios"\)\)\]\nmod jni;/);
  assert.match(lire('ios/App/PloxionTunnel/wg/Cargo.toml'), /\[target\.'cfg\(not\(target_os = "ios"\)\)'\.dependencies\]\njni-sys = "=0\.3\.0"/);
  // le service : mêmes routes, mêmes DNS, même repli, même MTU ; la socket du hub protégée (iOS exclut son IP)
  const tx = lire('android/app/src/main/java/ch/j0bot/ploxi0n/TunnelXion.java');
  assert.match(tx, /public class TunnelXion extends VpnService/);
  assert.match(tx, /addRoute\("10\.77\.0\.0", 16\)/);
  assert.match(tx, /\{ "10\.0\.0\.0", "8" \}, \{ "172\.16\.0\.0", "12" \}, \{ "192\.168\.0\.0", "16" \}, \{ "169\.254\.0\.0", "16" \}/);
  assert.match(tx, /DNS = \{ "1\.1\.1\.1", "9\.9\.9\.9" \}/); assert.match(tx, /MTU = 1280/);
  assert.match(tx, /\(p < 0 && tics >= 120\) \|\| p > 180/); assert.match(tx, /tics % 40 == 0/);
  assert.match(tx, /protect\(udp\)/); assert.match(tx, /Ploxiwg\.nouveau\(secret, pair, 25, index\)/);
  for (const k of ['statut', 'recu', 'envoye', 'poignee', 'mode', 'replie', 'hub', 'adresse']) assert.ok(tx.includes('o.put("' + k + '"'), k + ', comme handleAppMessage de l\'iPhone');
  for (const s of ['"connecte"', '"connexion"', '"deconnexion"', '"eteint"', '"absent"']) assert.ok(tx.includes(s), s);
  // le plugin : les mêmes méthodes que l'iPhone ; la clé chiffrée par le trousseau d'Android ; l'accord du VPN demandé par Android
  const pt = lire('android/app/src/main/java/ch/j0bot/ploxi0n/PloxiTunnel.java');
  assert.match(pt, /@CapacitorPlugin\(name = "PloxiTunnel"\)/);
  for (const m of ['cle', 'allumer', 'eteindre', 'etat']) assert.match(pt, new RegExp('@PluginMethod\\s+public void ' + m + '\\(PluginCall call\\)'), m);
  assert.match(pt, /KeyStore\.getInstance\("AndroidKeyStore"\)/); assert.match(pt, /AES\/GCM\/NoPadding/);
  assert.match(pt, /VpnService\.prepare\(getContext\(\)\)/); assert.match(pt, /@ActivityCallback\s+private void apresAccord/);
  assert.match(pt, /o\.put\("publique", /); assert.match(pt, /o\.put\("neuve", neuve\)/);
  assert.match(lire('android/app/src/main/java/ch/j0bot/ploxi0n/MainActivity.java'), /registerPlugin\(PloxiTunnel\.class\);[\s\S]*super\.onCreate/);
  const mf = lire('android/app/src/main/AndroidManifest.xml');
  assert.match(mf, /android:name="\.TunnelXion"\s+android:permission="android\.permission\.BIND_VPN_SERVICE"\s+android:exported="false">\s*<intent-filter>\s*<action android:name="android\.net\.VpnService" \/>/);
  assert.match(mf, /android:allowBackup="false"/, 'la clé chiffrée ne part dans aucune sauvegarde');
  // la CI Android : l'essai JNI sur Linux, puis le .so pour chaque ABI par le NDK ; jamais dans git
  const a = lire('.github/workflows/android.yml');
  assert.match(a, /run: ios\/App\/PloxionTunnel\/wg\/essai-jni\/lancer\.sh/);
  for (const t of ['aarch64-linux-android:arm64-v8a', 'armv7-linux-androideabi:armeabi-v7a', 'x86_64-linux-android:x86_64']) assert.ok(a.includes(t), t);
  assert.match(a, /cargo rustc --release --lib --crate-type cdylib --target "\$cible"/);
  assert.match(a, /'ios\/App\/PloxionTunnel\/wg\/\*\*'/, 'un changement du cœur reconstruit l\'APK');
  assert.ok(a.indexOf('essai-jni') < a.indexOf('./gradlew'), 'le .so avant gradle');
  assert.match(lire('.gitignore'), /^android\/app\/src\/main\/jniLibs\/$/m);
  assert.match(lire('ios/App/PloxionTunnel/wg/essai-jni/EssaiJni.java'), /import ch\.j0bot\.ploxi0n\.Ploxiwg;/);
});

test('⌁ (0.99.106) le bion ne sait pas lequel des deux est là : le même plugin sur Android, et sans plugin (le web) le message dit « l\'app »', async () => {
  const dom = new JSDOM('<!doctype html><div id="h"></div>'), W = dom.window;
  const x = creerXion({ W, plugin: null, subtle: S });
  await assert.rejects(x.preparer(), /dans l'app ploxi0n \(iPhone, Android\)/);
  assert.equal((await x.lireEtat()).statut, 'indisponible');
});
