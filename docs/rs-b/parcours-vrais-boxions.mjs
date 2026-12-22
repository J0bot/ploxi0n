// ⬡ (RS-B 22.12.2026) TON PARCOURS DES BOXIONS, CONTRE DE VRAIS : deux « xb boxion servir » (Rust), chacun son dossier et sa porte ; tués pour de vrai,
// relancés, l'un vidé. Mêmes gestes que tools/faux-iphone/parcours-boxions.mjs.   XB=<le programme xb> SORTIE=<un dossier vide> node tools/faux-iphone/faux-iphone.mjs … --script <ce fichier>
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
const XB = process.env.XB, ICI = process.env.SORTIE;
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
function boxion(nom, porte) {
  const d = path.join(ICI, nom), env = { ...process.env, XERBOXION_HOME: d }, docs = path.join(d, 'boxion', 'moi'); let p = null;
  mkdirSync(d, { recursive: true });
  return {
    async lancer() { p = spawn(XB, ['boxion', 'servir', 'porte', String(porte)], { env, stdio: 'ignore' }); for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://127.0.0.1:${porte}/healthz`)).ok) return; } catch (e) { /* pas encore */ } await attendre(100); } throw new Error(nom + ' ne démarre pas'); },
    lien: () => execFileSync(XB, ['boxion', 'appareil', 'iphone', 'lien'], { env, encoding: 'utf8' }).trim(),
    async tuer() { p.kill('SIGKILL'); await attendre(200); },
    vider() { rmSync(docs, { recursive: true, force: true }); },
    contenu(ns, key) { const f = existsSync(docs) ? readdirSync(docs).filter((x) => x.endsWith('.json')).map((x) => JSON.parse(readFileSync(path.join(docs, x), 'utf8'))).find((x) => x.ns === ns && x.key === key) : null; return f ? f.data : undefined; },
  };
}
export default async function ({ page, ecrire }) {
  const r = {}, A = boxion('a', 18766), B = boxion('b', 18767); await A.lancer(); await B.lancer(); const lA = A.lien(), lB = B.lien();
  try {
    const garder = (k, v) => page.evaluate(([k, v]) => window.jOSBoxion.save('essai', k, v), [k, v]), lire = (k) => page.evaluate((k) => window.jOSBoxion.get('essai', k), k);
    await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); const b = [...document.querySelectorAll('button')].find((y) => y.textContent.trim() === 'ok'); if (b) b.click(); });
    await garder('avant', { nombres: [0.1, 1.7976931348623157e308], mot: 'é ◈' });
    await page.evaluate(() => window.ploxi0n.routeur.ouvrir('reglages-app')); await page.waitForTimeout(700);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.rg .lien')].find((x) => /Boxions/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(500);
    const ajouter = async (lien) => { await page.fill('[data-mb-lien]', lien); await page.click('[data-mb-a="ajouter"]'); await page.waitForTimeout(900); return page.evaluate(() => document.querySelector('[data-mb-dit]').textContent); };
    r.mauvaiseCle = await ajouter(lA.replace(/#.*/, '#pas-la-bonne')); r.A = await ajouter(lA); r.B = await ajouter(lB); await page.waitForTimeout(600); await ecrire('v1-deux');
    r.dejaCopie = [A.contenu('essai', 'avant'), B.contenu('essai', 'avant')];
    await A.tuer(); const t0 = Date.now(); await garder('pendant', 1); r.ecrireAvecUnMort = Date.now() - t0 + ' ms'; r.chezB = B.contenu('essai', 'pendant');
    await page.click('[data-mb-a="accorder"]'); await page.waitForTimeout(1500); await ecrire('v2-un-mort');
    A.vider(); await A.lancer(); await page.click('[data-mb-a="accorder"]'); await page.waitForTimeout(1500); r.AVideRevient = [A.contenu('essai', 'avant'), A.contenu('essai', 'pendant')]; await ecrire('v3-revenu');
    await A.tuer(); await B.tuer(); r.lireToutMort = await lire('avant');
    r.cleVisible = await page.evaluate((c) => document.documentElement.outerHTML.includes(c), lA.split('#')[1]);
    return r;
  } finally { await A.tuer().catch(() => {}); await B.tuer().catch(() => {}); }
}
