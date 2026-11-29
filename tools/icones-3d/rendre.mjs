// ◆ (0.99.85) rend les icônes 3D des ploxions : node tools/icones-3d/rendre.mjs [id…] [--planche build/icones-3d.png]
// Chromium (Playwright, WebGL logiciel) ouvre tools/icones-3d/index.html, rend chaque modèle (modeles.js) en WebP 192 × 192 dans public/icons/3d,
// puis écrit src/app/icones-3d.js (la liste des ploxions qui ont leur icône 3D, et une version pour que les images changées soient relues).
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const SORTIE = path.join(RACINE, 'public/icons/3d');
const args = process.argv.slice(2), iPl = args.indexOf('--planche'), planche = iPl >= 0 ? args.splice(iPl, 2)[1] : null, seuls = args;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };

const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (!/^\/(tools\/icones-3d|src\/app\/icones-3d|node_modules\/three)\//.test(u)) { s.writeHead(404); return s.end(); }
  const f = path.join(RACINE, u);
  if (!f.startsWith(RACINE) || !existsSync(f) || !statSync(f).isFile()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
});
await new Promise(r => srv.listen(0, r));
const { chromium } = createRequire(import.meta.url)('playwright');
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await nav.newPage({ viewport: { width: 400, height: 400 } });
page.on('pageerror', e => console.error('erreur de la page :', e.message));
await page.goto('http://localhost:' + srv.address().port + '/tools/icones-3d/index.html');
await page.waitForFunction(() => window.__pret, null, { timeout: 30000 });
const tous = await page.evaluate(() => window.icones3d.ids());
const ids = seuls.length ? tous.filter(i => seuls.includes(i)) : tous;
mkdirSync(SORTIE, { recursive: true });
const images = {};
for (const id of ids) {
  const d = await page.evaluate((i) => window.icones3d.rendre(i), id);
  const b = Buffer.from(d.split(',')[1], 'base64'); writeFileSync(path.join(SORTIE, id + '.webp'), b); images[id] = d;
  console.log('◆', id, Math.round(b.length / 1024) + ' Ko');
}
if (planche) {
  const tours = {}; for (const id of ids) tours[id] = [await page.evaluate((i) => window.icones3d.rendre(i, 0, 1.3), id), await page.evaluate((i) => window.icones3d.rendre(i, -0.5, 2.6), id)];
  await page.setContent('<body style="margin:0;background:#07050c;display:grid;grid-template-columns:repeat(2,330px);gap:14px 8px;padding:14px;font:12px system-ui;color:#ddd">'
    + ids.map(i => '<div style="display:flex;align-items:center;gap:4px"><img src="' + images[i] + '" style="width:96px;height:96px"><img src="' + tours[i][0] + '" style="width:72px;height:72px;opacity:.8"><img src="' + tours[i][1] + '" style="width:72px;height:72px;opacity:.8"><span>' + i + '</span></div>').join('') + '</body>');
  await page.setViewportSize({ width: 2 * 338 + 28, height: Math.ceil(ids.length / 2) * 110 + 28 });
  mkdirSync(path.dirname(path.resolve(planche)), { recursive: true }); await page.screenshot({ path: planche });
}
await nav.close(); srv.close();
// la liste pour l'app : toutes les images présentes, et une version (leur empreinte)
const presents = tous.filter(i => existsSync(path.join(SORTIE, i + '.webp')));
const h = createHash('sha1'); for (const i of presents) h.update(i).update(readFileSync(path.join(SORTIE, i + '.webp')));
writeFileSync(path.join(RACINE, 'src/app/icones-3d/liste.js'), '// ◆ (0.99.85) GÉNÉRÉ par tools/icones-3d/rendre.mjs : les ploxions qui ont leur icône 3D (public/icons/3d/<id>.webp). Ne pas éditer à la main.\n'
  + 'export const ICONES_3D = new Set(' + JSON.stringify(presents) + ');\n'
  + 'export const VERSION_3D = ' + JSON.stringify(h.digest('hex').slice(0, 8)) + ';\n');
console.log(presents.length + ' icônes 3D · src/app/icones-3d/liste.js');
