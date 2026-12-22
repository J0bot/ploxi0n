// ⬡ LES TESTS DE REDONDANCE CONTRE DE VRAIS BOXIONS (docs/BOXION-V1.md) :
//   node tools/boxion/essai-redondance.mjs 'ploxi-boxion:http://10.77.3.4:8756#clé' 'ploxi-boxion:http://10.77.3.5:8756#clé'
// Le même code que l'app (src/boxion-local/redondance.js), deux faux téléphones, de vrais serveurs. Les coupures sont faites ici, côté téléphone.
// N'écrit que sous « essai-<au hasard> » et le témoin de ploxi0n ; efface ses documents à la fin. Les clés ne sont jamais affichées.
import { creerMemoire } from '../../src/boxion-local/memoire.js';
import { creerRedondance, adresseBoxion, empreinte, TEMOIN } from '../../src/boxion-local/redondance.js';

const liens = process.argv.slice(2).map((l, i) => ({ i, ...(adresseBoxion(l) || {}) }));
if (!liens.length || liens.some(l => !l.url)) { console.error('usage : essai-redondance.mjs \'ploxi-boxion:http://ip:port#clé\' […]  (http chez toi seulement, sinon https)'); process.exit(2); }
const vrais = liens.map((l) => ({ ...l, coupe: false, id: 'b' + l.i, nom: 'boxion ' + (l.i + 1) }));
async function appel(b, methode, chemin, corps, { delai = 8000, cle = b.cle } = {}) {
  const r = await fetch(b.url + chemin, { method: methode, headers: { Accept: 'application/json', Authorization: 'Bearer ' + cle, 'X-Ploxi0n': '1', ...(corps ? { 'Content-Type': 'application/json' } : {}) }, body: corps ? JSON.stringify(corps) : undefined, signal: AbortSignal.timeout(delai) });
  let data = null; try { data = await r.json(); } catch (e) { /* pas du JSON : la règle le verra */ } return { status: r.status, data };
}
const client = (b) => ({ id: b.id, nom: b.nom, tout: true, pret: () => true, appel: (m, c, x, o) => (b.coupe ? Promise.reject(new Error('coupé')) : appel(b, m, c, x, o)) });
const telephone = (l = vrais) => { const memoire = creerMemoire(); return Object.assign(creerRedondance({ boxion: memoire, boxions: () => l.map(client), delai: 8000 }), { memoire }); };
const NS = 'essai-' + Math.random().toString(36).slice(2, 8), lire = async (b, key) => { const r = await appel(b, 'GET', '/px/boxion/load?ns=' + NS + '&key=' + key); return r.data && 'data' in r.data ? r.data.data : undefined; };
const val = async (p) => { const d = await p; return d ? d.data : d; }, egal = (a, b, quoi) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(quoi + ' : ' + JSON.stringify(a) + ' au lieu de ' + JSON.stringify(b)); };
let bons = 0, rates = 0;
async function essai(nom, f) { for (const b of vrais) b.coupe = false; const t0 = Date.now(); try { await f(); bons++; console.log('✓ ' + nom + '  ' + (Date.now() - t0) + ' ms'); } catch (e) { rates++; console.log('✗ ' + nom + '\n    ' + e.message); } }

for (const b of vrais) {
  await essai(b.nom + ' : le contrat', async () => {
    egal((await fetch(b.url + '/healthz', { signal: AbortSignal.timeout(8000) })).status, 200, '/healthz');
    egal((await appel(b, 'GET', '/px/boxion/load?ns=' + NS + '&key=rien')).data, { item: null }, 'une absence');
    egal((await appel(b, 'GET', '/px/boxion/list', null, { cle: 'mauvaise-cle-' + NS })).status, 401, 'une mauvaise clé');
    const s = await appel(b, 'POST', '/px/boxion/save', { ns: NS, key: 'contrat', name: 'é', data: { b: [], a: { é: '◈', n: 1.5 }, z: null } }); egal([s.status, s.data.ok, typeof s.data.savedAt], [200, true, 'string'], 'save');
    const l = await appel(b, 'GET', '/px/boxion/load?ns=' + NS + '&key=contrat'); egal([empreinte(l.data.data), l.data.name], [empreinte({ b: [], a: { é: '◈', n: 1.5 }, z: null }), 'é'], 'load'); egal(l.data.savedAt, s.data.savedAt, 'la même date partout');
    const i = (await appel(b, 'GET', '/px/boxion/list?ns=' + NS)).data.items; egal(i.map(x => [x.ns, x.key, x.savedAt]), [[NS, 'contrat', s.data.savedAt]], 'list');
    for (let k = 0; k < 2; k++) egal((await appel(b, 'POST', '/px/boxion/del', { ns: NS, key: 'contrat' })).data.ok, true, 'del, deux fois');
    const v = await fetch(b.url + '/px/boxion/list', { headers: { 'X-Boxion-User': '1' }, signal: AbortSignal.timeout(8000) }); egal(v.status, 401, 'X-Boxion-User venu du dehors, sans clé');
  });
}
await essai('écrire dans tous, relire d\'un téléphone neuf', async () => { const t = telephone(); await t.enregistrer(NS, 'a', { x: 1 }); await t.pousser(); for (const b of vrais) egal(await lire(b, 'a'), { x: 1 }, b.nom); egal(await val(telephone().charger(NS, 'a')), { x: 1 }, 'le neuf'); });
if (vrais.length > 1) {
  const [A, B] = vrais;
  await essai('le deuxième est coupé pendant l\'écriture, il rattrape à son retour', async () => { const t = telephone(); B.coupe = true; await t.enregistrer(NS, 'b', 1); egal(await lire(B, 'b'), undefined, 'pas encore'); B.coupe = false; t.reveiller(); await t.pousser(); egal(await lire(B, 'b'), 1, 'rattrapé'); });
  await essai('le premier meurt : un téléphone neuf retrouve tout chez le deuxième', async () => { const t = telephone(); for (let i = 0; i < 5; i++) await t.enregistrer(NS, 'm' + i, i); await t.pousser(); A.coupe = true; const n = telephone(); for (let i = 0; i < 5; i++) egal(await val(n.charger(NS, 'm' + i)), i, 'm' + i); });
  await essai('effacer pendant qu\'un boxion est coupé : rien ne revient', async () => { const t = telephone(); await t.enregistrer(NS, 'd', 1); await t.pousser(); B.coupe = true; await t.effacer(NS, 'd'); B.coupe = false; t.reveiller(); await t.pousser(); egal([await lire(A, 'd'), await lire(B, 'd'), await t.charger(NS, 'd')], [undefined, undefined, null], 'partout'); });
}
await essai('deux téléphones écrivent chacun de leur côté : d\'accord à la fin, l\'autre version dans la corbeille', async () => {
  const t1 = telephone(), t2 = telephone(); await t1.enregistrer(NS, 'c', 'départ'); await t1.pousser(); await t2.charger(NS, 'c'); for (const b of vrais) b.coupe = true; await t1.enregistrer(NS, 'c', 'de 1'); await t2.enregistrer(NS, 'c', 'de 2'); for (const b of vrais) b.coupe = false;
  for (let i = 0; i < 3; i++) for (const t of [t1, t2]) { t.reveiller(); await t.pousser(); await t.charger(NS, 'c'); }
  const fin = await lire(vrais[0], 'c'); for (const b of vrais) egal(await lire(b, 'c'), fin, b.nom); egal([await val(t1.charger(NS, 'c')), await val(t2.charger(NS, 'c'))], [fin, fin], 'les téléphones');
  const tout = [fin, ...(await t1.corbeille({ remplaces: true })).map(x => x.doc.data), ...(await t2.corbeille({ remplaces: true })).map(x => x.doc.data)]; if (!tout.includes('de 1') || !tout.includes('de 2')) throw new Error('une version perdue : ' + JSON.stringify(tout));
});
await essai('son contenu disparaît d\'un coup (vidé) : le téléphone lui rend tout', async () => {   // pour de vrai, mais seulement sur les documents de l'essai et le témoin
  const b = vrais[0], t = telephone([b]); for (let i = 0; i < 4; i++) await t.enregistrer(NS, 'v' + i, i); await t.pousser(); const avant = (await appel(b, 'GET', '/px/boxion/load?ns=' + TEMOIN.ns + '&key=' + TEMOIN.key)).data;
  for (let i = 0; i < 4; i++) await appel(b, 'POST', '/px/boxion/del', { ns: NS, key: 'v' + i }); await appel(b, 'POST', '/px/boxion/del', TEMOIN);
  try { egal(await val(t.charger(NS, 'v2')), 2, 'le téléphone garde le sien'); await t.pousser(); for (let i = 0; i < 4; i++) egal(await lire(b, 'v' + i), i, 'rendu v' + i); } finally { if (avant && avant.data) await appel(b, 'POST', '/px/boxion/save', { ...TEMOIN, name: avant.name, data: avant.data }); }
});
for (const b of vrais) { b.coupe = false; try { for (const x of (await appel(b, 'GET', '/px/boxion/list?ns=' + NS)).data.items) await appel(b, 'POST', '/px/boxion/del', { ns: x.ns, key: x.key }); } catch (e) { console.log('⚠ pas pu nettoyer ' + b.nom + ' (' + NS + ')'); } }
console.log('\n' + bons + ' bons, ' + rates + ' ratés'); process.exit(rates ? 1 : 0);
