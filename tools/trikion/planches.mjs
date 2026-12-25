// ▣ (2.5.0) les planches du trikion de RS-7 (son Figma, mises en traits par RS-1 : boxion-rt, dist/glyphes/trikion/planches.txt) → src/app/trikion-planches.js
//   node tools/trikion/planches.mjs <planches.txt> [d'autres au même format…]   le dernier gagne si un nom revient
import { readFileSync, writeFileSync } from 'node:fs';
import { lirePlanches } from '../../src/app/trikion.js';
const textes = process.argv.slice(2).map((f) => readFileSync(f, 'utf8')), t = textes.join('\n').split('\n').map((l) => l.trim()).filter((l) => l && l[0] !== '#').join('\n'), n = lirePlanches(t).size;
if (!n) throw new Error('aucune planche');
writeFileSync(new URL('../../src/app/trikion-planches.js', import.meta.url), '// ▣ les ' + n + ' planches du trikion, le Figma de RS-7 : générées par tools/trikion/planches.mjs, ne pas éditer à la main\nexport const PLANCHES = `' + t.replace(/[`\\$]/g, '\\$&') + '`;\n'); console.log(n + ' planches');
