#!/usr/bin/env node
// ◇ reprendre la copie d'un bion du labo que l'app porte pour marcher hors ligne (aujourd'hui : jOSBande3D, src/app/bande3d/).
// node tools/bions-labo.mjs jOSBande3D  → télécharge https://labo.j0bot.ch/px/bion-app/jOSBande3D.js et remplace la copie (son en-tête gardé).
// Relire le diff avant de committer : c'est du code d'un autre dépôt qui part dans le build.
import { readFileSync, writeFileSync } from 'node:fs';

const COPIES = { jOSBande3D: 'src/app/bande3d/jOSBande3D.js' };
const nom = process.argv[2];
if (!COPIES[nom]) { console.error('bions copiés : ' + Object.keys(COPIES).join(', ')); process.exit(1); }
const r = await fetch('https://labo.j0bot.ch/px/bion-app/' + nom + '.js');
if (!r.ok) { console.error('le labo répond ' + r.status); process.exit(1); }
const neuf = await r.text();
if (!neuf.includes('window.' + nom)) { console.error('ce n\'est pas le bion ' + nom); process.exit(1); }
const ancien = readFileSync(COPIES[nom], 'utf8').split('\n');
const tete = ancien.filter((l, i) => i < 2 && l.startsWith('// ')).join('\n');
const corps = neuf.split('\n').filter((l, i) => !(i === 0 && l.startsWith('/*'))).join('\n');
writeFileSync(COPIES[nom], tete + '\n' + corps);
console.log('◇ ' + COPIES[nom] + ' : ' + corps.length + ' octets (git diff pour relire)');
