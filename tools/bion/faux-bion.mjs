// ◇ (2.0.6) UN FAUX BION-1, pour essayer sans la carte : le document d'état du xion en HTTP (J0bot/xion, spec/XION-v0.md § 4), /cmd, et ses angles en
// UDP cent fois par seconde à qui lui dit « suivre » (oublié après 6 s sans nouvelles).   node tools/bion/faux-bion.mjs [port http] [port udp] : il danse
import http from 'node:http';
import dgram from 'node:dgram';
/** roulis, tangage, lacet (degrés) → w, x, y, z, comme bion-1 l'envoie */
function pose([r, t, l]) { const m = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]], d = (x) => x * Math.PI / 360; return m(m([Math.cos(d(l)), 0, 0, Math.sin(d(l))], [Math.cos(d(t)), 0, Math.sin(d(t)), 0]), [Math.cos(d(r)), Math.sin(d(r)), 0, 0]).map((x) => +x.toFixed(5)); }
export async function creerFauxBion({ nom = 'bion-1', port = 0, udp = 8733, adresse = '127.0.0.1', pi = 25, voisins = [{ uid: 'c0ffee', pi_depth: 26 }] } = {}) {
  let imu = [0, 0, 0], gyro = [0.4, -0.2, 0.1], quiet = false, tape = [3, 3, 1.4]; const amis = new Map(), t0 = Date.now(), dits = [];
  const etat = () => ({ nom, puce: 'ESP8266', mac: '5c:cf:7f:00:00:01', wifi: 'maison', ip: adresse, rssi: -58, uptime: 93784 + Math.round((Date.now() - t0) / 1000), memoire: 41232, cubionlink: { version: 0, pi_depth: pi, annee: 2026, uid: 'b10n01' }, voisins });
  const s = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'), dire = (c, o) => { r.writeHead(c, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(o)); }; if (u.pathname === '/') return dire(200, etat()); if (u.pathname === '/cmd') { const l = u.searchParams.get('l') || ''; dits.push(l); return dire(200, l === 'ping' ? { pong: Date.now() - t0 } : l === '?' || l === 'etat' ? etat() : { erreur: 'commande inconnue : ' + l }); } return dire(404, { erreur: 'rien ici' }); });
  await new Promise((ok, ko) => { s.on('error', ko); s.listen(port, adresse, ok); });
  const d = dgram.createSocket('udp4'); d.on('message', (m, de) => { if (String(m).trim() === 'suivre') amis.set(de.address + ':' + de.port, { ...de, vu: Date.now() }); }); await new Promise((ok, ko) => { d.on('error', ko); d.bind(udp, adresse, ok); });
  const b = setInterval(() => { if (quiet) return; const m = JSON.stringify({ nom, imu: imu.map((x) => +x.toFixed(2)), gyro: gyro.map((x) => +x.toFixed(1)), q: pose(imu), tape }); for (const [k, a] of amis) { if (Date.now() - a.vu > 6000) amis.delete(k); else d.send(m, a.port, a.address); } }, 10);
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  return { port: s.address().port, udp, nom, dits, amis: () => amis.size, se_taire: (v = true) => { quiet = v; }, poser: (i, g = [0.4, -0.2, 0.1]) => { imu = i; gyro = g; },
    async toquer(face = -2) { tape = [tape[0] + 1, face, 2.3]; gyro = [220, 10, 0]; await pause(50); gyro = [0.3, 0, 0]; }, async secouer() { for (let k = 0; k < 8; k++) { gyro = [0, k % 2 ? 320 : -320, 0]; await pause(70); } gyro = [0, 0, 0]; },
    fermer: () => { clearInterval(b); d.close(); s.closeAllConnections(); s.close(); } };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) { const b = await creerFauxBion({ port: +(process.argv[2] || 8780), udp: +(process.argv[3] || 8733), adresse: '0.0.0.0' }); console.log('faux bion-1 : http://<ce PC>:' + b.port + ' · UDP ' + b.udp); let t = 0; setInterval(() => { t += 0.03; b.poser([30 * Math.sin(t), 25 * Math.sin(t * 0.7), (t * 20) % 360], [20 * Math.cos(t), 15 * Math.cos(t * 0.7), 20]); }, 30); }
