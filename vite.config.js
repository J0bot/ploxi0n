import { defineConfig } from 'vite';
// public/ (ploxions extraits, vendor/jOSb.js) est copié tel quel dans dist/ : les bundles des ploxions ne passent pas par Vite
// △ (0.99.103) le préréglage du build (xerion | xeroction) : la CI le lit dans le message du commit (« [xerion] », « [xeroction] »), src/app/prefs.js
export default defineConfig({ build: { outDir: 'dist', target: 'safari15' }, server: { host: true },
  define: { __PLOXI0N_PRESET__: JSON.stringify(process.env.PLOXI0N_PRESET || '') } });
