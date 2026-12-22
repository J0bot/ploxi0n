import { defineConfig } from 'vite';
import { balisesMagasin } from './src/app/magasin.js';
const magasin = process.env.PLOXI0N_MAGASIN === '1';
// ⬡ (2.0.1) le build magasin : la page refuse tout script d'ailleurs (src/app/magasin.js) ; la balise passe avant le premier <script>
const cspMagasin = { name: 'csp-magasin', transformIndexHtml: () => balisesMagasin(magasin) };
// public/ (ploxions extraits, vendor/jOSb.js) est copié tel quel dans dist/ : les bundles des ploxions ne passent pas par Vite
// △ (0.99.103) le préréglage du build (xerion | xeroction) : la CI le lit dans le message du commit (« [xerion] », « [xeroction] »), src/app/prefs.js
export default defineConfig({ plugins: [cspMagasin], build: { outDir: 'dist', target: 'safari15' }, server: { host: true },
  // ⬡ (0.99.106) le build « magasin » (l'App Store) : « [magasin] » dans le message du commit, src/app/magasin.js
  define: { __PLOXI0N_PRESET__: JSON.stringify(process.env.PLOXI0N_PRESET || ''), __PLOXI0N_MAGASIN__: JSON.stringify(magasin) } });
