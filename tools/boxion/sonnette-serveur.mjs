// La sonnette de référence en HTTP, pour essayer un vrai téléphone ou l'émulateur : node tools/boxion/sonnette-serveur.mjs [port] [clé]. En mémoire. /essai-panne { ms } : le boxion disparaît un moment.
import { createServer } from 'node:http';
import { creerSonnette } from './sonnette.mjs';
const port = +process.argv[2] || 8788, cle = process.argv[3] || 'cle-essai', s = creerSonnette(); let mort = 0; const prises = new Set();
const srv = createServer((q, r) => { let c = ''; q.on('data', (d) => { c += d; if (c.length > 1e5) q.destroy(); }); q.on('end', async () => {
  if (Date.now() < mort) return q.socket.destroy(); const dire = (n, x) => { r.writeHead(n, { 'content-type': 'application/json' }); r.end(JSON.stringify(x)); }; if (q.headers.authorization !== 'Bearer ' + cle) return dire(401, { ok: false }); let o = null; try { o = c ? JSON.parse(c) : null; } catch (e) { /* */ }
  if (q.url.endsWith('/essai-panne')) { dire(200, { ok: true }); mort = Date.now() + (o && +o.ms || 5000); setTimeout(() => { for (const p of prises) p.destroy(); }, 100); return; } const x = await s.repondre(q.method, q.url, o); console.log(new Date().toISOString().slice(11, 19), q.method, q.url.replace('/px/boxion/sonnette', ''), o && o.type ? o.type : '', x.status); if (!r.destroyed) dire(x.status, x.data); }); });
srv.on('connection', (p) => { prises.add(p); p.on('close', () => prises.delete(p)); }); srv.listen(port, () => console.log('la sonnette : http://localhost:' + port));
