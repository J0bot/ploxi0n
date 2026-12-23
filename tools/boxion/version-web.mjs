// ⟳ LA PARTIE WEB QU'UN BOXION PEUT DONNER (docs/BOXION-V1.md, « La partie web de ploxi0n »).  npm run build && node tools/boxion/version-web.mjs [dossier=dist]
// Écrit <dossier>-version.json : le texte exact que le boxion rend dans « version », et range rien d'autre. Un fichier se demande par son sha256.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, sep, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export function decrire(dossier, { v, natif = 1, notes = [], le = Date.now() }) {
  const fichiers = {}, voir = (d) => { for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const p = join(d, e.name); if (e.isDirectory()) voir(p); else if (e.isFile()) { const o = readFileSync(p); fichiers[relative(dossier, p).split(sep).join('/')] = [createHash('sha256').update(o).digest('hex'), o.length]; } } }; voir(dossier);
  return JSON.stringify({ v, natif, le, notes, fichiers });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const d = resolve(process.argv[2] || 'dist'); if (!existsSync(join(d, 'index.html'))) { console.error('pas de partie web dans ' + d + ' : npm run build d\'abord'); process.exit(1); }
  const R = new URL('../../', import.meta.url), v = JSON.parse(readFileSync(new URL('package.json', R), 'utf8')).version, { NOUVEAUTES } = await import(new URL('src/app/nouveautes.js', R)), { NATIF } = await import(new URL('src/natif/maj.js', R));
  const n = NOUVEAUTES.find((x) => x.v === v), t = decrire(d, { v, natif: NATIF, notes: n ? n.points : [] }); writeFileSync(d + '-version.json', t); console.log(v + ' : ' + Object.keys(JSON.parse(t).fichiers).length + ' fichiers → ' + d + '-version.json');
}
