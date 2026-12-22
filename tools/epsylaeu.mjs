// ⧗ LES MOMENTS D'UN DÉPÔT POUR L'EPSYLAEU (2.0.7, RS-7 : « trier par catégorie, par RS, par complexité, par ligne de code, par tout »).
//   node tools/epsylaeu.mjs [dépôt] [sortie.json]      (par défaut : ploxi0n → public/epsylaeu/nexus.json)
// Chaque commit (ses lignes, ses fichiers) et chaque fichier de code (né quand, de qui, ses lignes, ses embranchements), lus dans git. Le format
// « epsylaeu v1 » est dans docs/EPSYLAEU.md : le labo, le PC ou un autre dépôt écrivent le même, et l'app les met ensemble.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { familleKion } from '../src/app/kion-icone.js';
import { familleDuMoment } from '../src/bions/epsylaeu-sources.js';
const depot = process.argv[2] || '.', sortie = process.argv[3] || 'public/epsylaeu/nexus.json', nom = path.basename(path.resolve(depot));
const git = (...a) => execFileSync('git', ['-C', depot, ...a], { encoding: 'utf8', maxBuffer: 256e6 });
/** qui : « rs-1 ploxi0n … » dans le sujet, sinon l'auteur du commit */
export function qui(sujet, auteur) { const m = /^(rs-[0-9a-z]{1,2}|alien)\b/i.exec(sujet) || /^(rs-[0-9a-z]{1,2}|alien)$/i.exec(auteur); if (m) return m[1].toLowerCase() === 'alien' ? 'alien' : m[1].toUpperCase(); return { J0bot: 'RS-7', Claude: 'xerxion 1', 'cloudion-labo': 'cloudion' }[auteur] || String(auteur).slice(0, 40); }
/** la complexité : combien de fois le code choisit (if, for, while, case, catch, &&, ||, ?) */
export const choix = (code) => (code.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, ' ').match(/\b(if|for|while|case|catch|match|guard)\b|&&|\|\||\?(?![.?:])/g) || []).length;
const CODE = /\.(js|mjs|rs|swift|java|php|kt|py|css)$/, DEHORS = /(^|\/)(node_modules|vendor|dist|target|public\/natifs|public\/ploxions|public\/vendor|capacitor-cordova|build)\//;
if (process.argv[1] && import.meta.url.endsWith('/tools/' + path.basename(process.argv[1]))) {   // lancé, pas importé (tests/epsylaeu.test.mjs)
const moments = [], nes = new Map();
for (const bloc of git('log', '--no-merges', '--numstat', '--format=%x1e%at%x1f%an%x1f%h%x1f%s').split('\x1e').slice(1)) {
  const [tete, ...reste] = bloc.split('\n'), [t, auteur, h, sujet] = tete.split('\x1f'), f = reste.filter(Boolean).map((x) => x.split('\t')).filter((x) => x.length === 3 && !DEHORS.test(x[2]));
  const l = f.reduce((s, [a, b]) => s + (+a || 0) + (+b || 0), 0), n = sujet.replace(/\s*\[[a-zé ]+\]\s*/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
  // sa famille : ses mots ; s'ils ne disent rien, celle des fichiers où il a le plus écrit
  let fam = familleKion({ id: 'commit-' + h, name: n }); if (fam === 'autre') { const p = {}; for (const [x, y, z] of f) { const k = familleDuMoment({ id: z, n: '' }); if (k !== 'autre') p[k] = (p[k] || 0) + (+x || 0) + (+y || 0) + 1; } fam = Object.keys(p).sort((x, y) => p[y] - p[x])[0] || 'autre'; }
  moments.push({ id: nom + ':' + h, t: +t * 1000, g: 'commit', n, f: fam, r: qui(sujet, auteur), l, fi: f.length, e: 'fait' });
}
for (const bloc of git('log', '--reverse', '--diff-filter=AR', '--name-status', '-M', '--format=%x1e%at%x1f%an%x1f%s').split('\x1e').slice(1)) {
  const [tete, ...reste] = bloc.split('\n'), [t, auteur, sujet] = tete.split('\x1f');
  for (const x of reste.filter(Boolean)) { const p = x.split('\t'); if (p[0][0] === 'R') { if (nes.has(p[1])) nes.set(p[2], nes.get(p[1])); else nes.set(p[2], { t: +t * 1000, r: qui(sujet, auteur) }); } else if (!nes.has(p[1])) nes.set(p[1], { t: +t * 1000, r: qui(sujet, auteur) }); }
}
for (const f of git('ls-files').split('\n').filter((x) => CODE.test(x) && !DEHORS.test('/' + x))) {
  const code = readFileSync(path.join(depot, f), 'utf8'), b = path.basename(f).replace(/\.[a-z]+$/, ''), n = nes.get(f); if (!n) continue; const role = (/@bion\s+(\S+)\s*[—-]\s*([^|\n]{3,160})/.exec(code.slice(0, 4000)) || [])[2] || '';
  moments.push({ id: nom + '/' + f, t: n.t, g: /^src\/lot\//.test(f) ? 'ploxion' : /^(tools|tests)\//.test(f) ? 'outil' : 'bion', n: b + (role ? ' : ' + role.trim().replace(/[\s,;:(]+$/, '') : ''), f: familleDuMoment({ id: f, n: b + ' : ' + role }), r: n.r, l: code.split('\n').length, c: choix(code), e: /\.rs$/.test(f) ? 'rust' : /\.(swift|java|kt)$/.test(f) ? 'natif' : 'js' });
}
mkdirSync(path.dirname(sortie), { recursive: true }); writeFileSync(sortie, '{"v":1,"source":' + JSON.stringify(nom) + ',"moments":[\n' + moments.sort((a, b) => a.t - b.t).map((m) => JSON.stringify(m)).join(',\n') + '\n]}\n');
const par = (k) => Object.entries(moments.reduce((o, m) => ({ ...o, [m[k]]: (o[m[k]] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 9).map((x) => x.join(' ')).join(' · ');
console.log(moments.length + ' moments\n  ' + par('g') + '\n  ' + par('f') + '\n  ' + par('r') + '\n  ' + par('e'));
}
