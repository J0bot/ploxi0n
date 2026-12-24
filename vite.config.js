import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { balisesMagasin, DANS_MAGASIN, HORS_CODE, HORS_DOSSIER } from './src/app/magasin.js';
const magasin = process.env.PLOXI0N_MAGASIN === '1';
// ⬡ (2.0.1) le build magasin : la page refuse tout script d'ailleurs (src/app/magasin.js) ; la balise passe avant le premier <script>
const cspMagasin = { name: 'csp-magasin', transformIndexHtml: () => balisesMagasin(magasin) };
// ⬡ (2.0.9) … et ce qui ne part pas n'est pas caché : il n'est pas dans l'app (le code vidé avant d'être construit, les dossiers effacés après)
let sortie = 'dist', ecrit = true;   // ecrit : un essai qui construit sans écrire (tests/syntaxe.test.mjs) n'efface rien dans le vrai dossier
const triMagasin = { name: 'tri-magasin', configResolved(c) { sortie = path.resolve(c.root, c.build.outDir); ecrit = c.build.write !== false; },
  transform(code, id) { if (!magasin) return null; const f = Object.keys(HORS_CODE).find((x) => id.split('?')[0].endsWith('/' + x)); return f ? { code: HORS_CODE[f](code), map: null } : null; },
  closeBundle() { if (!magasin || !ecrit) return; for (const d of HORS_DOSSIER) rmSync(path.join(sortie, d), { recursive: true, force: true }); try { for (const p of readdirSync(path.join(sortie, 'ploxions'), { withFileTypes: true })) if (p.isDirectory() && !DANS_MAGASIN.has(p.name)) rmSync(path.join(sortie, 'ploxions', p.name), { recursive: true, force: true }); } catch (e) { /* pas de pack */ } } };
// public/ (ploxions extraits, vendor/jOSb.js) est copié tel quel dans dist/ : les bundles des ploxions ne passent pas par Vite
// △ (0.99.103) le préréglage du build (xerion | xeroction) : la CI le lit dans le message du commit (« [xerion] », « [xeroction] »), src/app/prefs.js
export default defineConfig({ plugins: [cspMagasin, triMagasin], build: { outDir: 'dist', target: 'safari15' }, server: { host: true },
  // ⬡ (0.99.106) le build « magasin » (l'App Store) : « [magasin] » dans le message du commit, src/app/magasin.js
  define: { __PLOXI0N_PRESET__: JSON.stringify(process.env.PLOXI0N_PRESET || ''), __PLOXI0N_MAGASIN__: JSON.stringify(magasin) } });
