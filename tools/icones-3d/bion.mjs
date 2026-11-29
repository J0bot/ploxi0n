// ◆ (0.99.86, RS-7 : « partage les icônes que t'as fait avec rs-1, c'est important pour tout le xerboxion en entier ») le bion autonome des icônes 3D :
//   node tools/icones-3d/bion.mjs
// → partage/jOSIcones3D/jOSIcones3D.js (un seul fichier, three.js compris : window.jOSIcones3D), ses images (icons/*.webp, rendues par
//   rendre.mjs) et partage/jOSIcones3D/module.js (le même en module ES, three.js laissé dehors : pour une page qui le charge déjà).
import { build } from 'vite';
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const SORTIE = path.join(RACINE, 'partage/jOSIcones3D');
const entree = path.join(RACINE, 'src/app/icones-3d/bion.js');
mkdirSync(SORTIE, { recursive: true });
const commun = { configFile: false, logLevel: 'warn', root: RACINE, publicDir: false };
await build({ ...commun, build: { outDir: SORTIE, emptyOutDir: false, minify: true, lib: { entry: entree, name: 'jOSIcones3D', formats: ['iife'], fileName: () => 'jOSIcones3D.js' } } });
await build({ ...commun, build: { outDir: SORTIE, emptyOutDir: false, minify: true, lib: { entry: entree, formats: ['es'], fileName: () => 'module.js' },
  rollupOptions: { external: (id) => id === 'three' || id.startsWith('three/') } } });
mkdirSync(path.join(SORTIE, 'icons'), { recursive: true });
for (const f of readdirSync(path.join(RACINE, 'public/icons/3d'))) cpSync(path.join(RACINE, 'public/icons/3d', f), path.join(SORTIE, 'icons', f));
console.log('◆ partage/jOSIcones3D : jOSIcones3D.js, module.js, icons/');
