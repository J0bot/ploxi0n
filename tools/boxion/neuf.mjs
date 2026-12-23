// Un boxion NEUF en HTTP (docs/BOITE.md), pour essayer le lien automatique : node tools/boxion/neuf.mjs [port] → affiche la carte de sa boîte. En mémoire, 127.0.0.1.
import { createServer } from 'node:http';
import { webcrypto } from 'node:crypto';
import { creerFauxBoxion } from './faux-boxion.mjs';
import { boiteDuBoxion, ecrireMot } from '../../src/natif/boite.js';
const LETTRES = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function servirNeuf({ port = 0, nom = 'mon boxion', nexus = false, coupe = 0, mot = [...webcrypto.getRandomValues(new Uint8Array(26))].map((x) => LETTRES[x & 31]).join('') } = {}) {
  const b = creerFauxBoxion({ id: 'neuf', nom, cle: 'pas-encore-' + Math.random(), adresses: [], nexus }), vus = [];
  const boite = boiteDuBoxion({ mot, crypto: webcrypto, nom, cle: async () => { b.cle = 'cle-' + Buffer.from(webcrypto.getRandomValues(new Uint8Array(24))).toString('base64url'); return b.cle; } });
  const s = createServer((q, r) => { let c = ''; q.on('data', (d) => { c += d; if (c.length > 9e6) q.destroy(); }); q.on('end', async () => {
    vus.push(q.method + ' ' + q.url); const dire = (n, x) => { r.writeHead(n, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); r.end(JSON.stringify(x)); }; let corps = null; try { corps = c ? JSON.parse(c) : null; } catch (e) { /* */ }
    const w = new URL(q.url, 'http://b'); if (w.pathname === '/healthz') return dire(200, { ...(await b.sante(w.searchParams, q.headers.host)), ...(await boite.annonce()) }); if (q.url === '/boite' && q.method === 'POST' && corps && corps.preuve && coupe-- > 0) { await boite.recevoir(corps, { ici: q.socket.localAddress + ':' + q.socket.localPort }); return q.socket.destroy(); }   // le Wi-Fi coupe après la bonne preuve
    if (q.url === '/boite' && q.method === 'POST') return dire(...await boite.recevoir(corps, { ici: q.socket.localAddress + ':' + q.socket.localPort }));
    const x = b.repondre(q.method, q.url, corps || {}, (/^Bearer (.+)$/.exec(q.headers.authorization || '') || [])[1] || null); dire(x.status, x.data);
  }); });
  return new Promise((ok) => s.listen(port, '127.0.0.1', () => { const p = s.address().port; ok({ carte: 'ploxi-boite:' + ecrireMot(mot), mot, port: p, faux: b, vus, fermer: () => new Promise((f) => { s.closeAllConnections(); s.close(f); }) }); }));
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) servirNeuf({ port: +process.argv[2] || 0 }).then((x) => console.log(x.carte + '\nhttp://127.0.0.1:' + x.port));
