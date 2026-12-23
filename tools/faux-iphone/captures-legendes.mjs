// ▣ (2.0.9) la phrase au-dessus de chaque capture (captures-magasin.mjs), aux tailles exactes d'Apple, dans fastlane/screenshots/<langue>/
//   node tools/faux-iphone/captures-legendes.mjs <dossier des captures : iphone/ et ipad/> [sortie]
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [source, sortie = 'fastlane/screenshots'] = process.argv.slice(2);
const ECRANS = [['1-scanner', 'Pointe un objet', 'Ce que c\'est, sa notice, comment le réparer', 'Point at an object', 'What it is, its manual, how to repair it'],
  ['3-epsylaeu', 'Toute ton année d\'un coup', 'Chaque point est un moment que tu as noté', 'Your whole year at once', 'Each dot is a moment you noted'],
  ['8-journal', 'Garde ce que tu vis', 'Une phrase, une humeur, un vocal, un lieu', 'Keep what you live', 'A line, a mood, a voice note, a place'],
  ['2-accueil', 'Trente petites apps en une', 'Sans compte. Tout reste sur ton téléphone', 'Thirty small apps in one', 'No account. Everything stays on your phone'],
  ['5-autour', 'Autour de toi', 'Eau, toilettes, vélos, cafés, du plus proche au plus loin', 'Around you', 'Water, toilets, bikes, cafés, nearest first'],
  ['4-synthe', 'Un synthé dans la poche', 'Filtre, enveloppe, boucles : tout se tourne au doigt', 'A synth in your pocket', 'Filter, envelope, loops: turn it all by touch'],
  ['6-ambiances', 'Dors dans la pluie', 'Mélange les sons, écran éteint, avec un minuteur', 'Sleep in the rain', 'Mix the sounds, screen off, with a timer'],
  ['9-xeroction', 'À ta main', 'Trois allures, tes icônes, tes widgets', 'Make it yours', 'Three looks, your icons, your widgets']];
const APPAREILS = [['iphone', 1320, 2868, 'APP_IPHONE_69'], ['ipad', 2064, 2752, 'APP_IPAD_PRO_3GEN_129']], esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const nav = await chromium.launch(); let n = 0;
for (const [a, L, H, genre] of APPAREILS) {
  const page = await nav.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: 1 });
  for (const [k, langue, t, s] of ECRANS.flatMap(([k, tf, sf, te, se]) => [[k, 'fr-FR', tf, sf], [k, 'en-US', te, se]])) {
    const f = path.join(source, a, k + '.png'); if (!existsSync(f)) throw new Error('il manque ' + f);
    const u = L / 1320, large = a === 'ipad' ? 0.8 : 0.86;
    await page.setContent('<style>*{margin:0;box-sizing:border-box}body{width:' + L + 'px;height:' + H + 'px;background:#0d0a16;overflow:hidden;color:#f1edfb;font-family:Inter,system-ui,sans-serif;text-align:center;position:relative}'
      + 'h1{font-size:' + Math.round(104 * u ** 0.6) + 'px;font-weight:700;letter-spacing:-.02em;line-height:1.08;padding:' + Math.round(130 * (a === 'ipad' ? 0.8 : 1)) + 'px 60px 0}p{font-size:' + Math.round(48 * u ** 0.6) + 'px;line-height:1.35;color:#b9aedb;padding:26px 90px 0}'
      + 'img{position:absolute;left:50%;transform:translateX(-50%);top:' + Math.round(a === 'ipad' ? 420 : 470) + 'px;width:' + Math.round(L * large) + 'px;border-radius:' + Math.round(a === 'ipad' ? 44 : 96) + 'px;border:3px solid #3a3052}</style><h1>' + esc(t) + '</h1><p>' + esc(s) + '</p><img src="data:image/png;base64,' + readFileSync(f).toString('base64') + '">');
    await page.waitForFunction(() => document.querySelector('img').complete); const d = path.join(sortie, langue); mkdirSync(d, { recursive: true });
    await page.screenshot({ path: path.join(d, genre + '_' + (ECRANS.findIndex((e) => e[0] === k) + 1) + '_' + k.slice(2) + '.jpg'), type: 'jpeg', quality: 88 }); n++;
  }
  await page.close();
}
await nav.close(); console.log(n + ' captures dans ' + sortie);
