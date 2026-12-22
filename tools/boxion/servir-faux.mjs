// Un faux boxion en HTTP, pour essayer sans serveur : node tools/boxion/servir-faux.mjs [port] [clé] → affiche le lien à coller. En mémoire, 127.0.0.1 seulement.
import { createServer } from 'node:http';
import { creerFauxBoxion } from './faux-boxion.mjs';
export function servir({ port = 0, cle = 'essai-' + Math.random().toString(36).slice(2, 12), style = 'rust' } = {}) {
  const b = creerFauxBoxion({ id: 'http', cle, style });
  const s = createServer((q, r) => { let c = ''; q.on('data', (d) => { c += d; }); q.on('end', () => {
    if (q.url === '/healthz') { r.end('ok'); return; }
    let corps = null; try { corps = c ? JSON.parse(c) : null; } catch (e) { /* */ }
    const x = b.repondre(q.method, q.url, corps || {}, (/^Bearer (.+)$/.exec(q.headers.authorization || '') || [])[1] || null); r.writeHead(x.status, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(x.data)); }); });
  return new Promise((ok) => s.listen(port, '127.0.0.1', () => ok({ lien: 'ploxi-boxion:http://127.0.0.1:' + s.address().port + '#' + cle, faux: b, fermer: () => new Promise(f => { s.closeAllConnections(); s.close(f); }) })));
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) servir({ port: +process.argv[2] || 0, cle: process.argv[3] }).then((x) => console.log(x.lien));
