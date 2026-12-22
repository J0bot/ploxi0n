// ⬡ (2.0.3) LA REDONDANCE DANS L'APP : deux boxions servis en HTTP ici même, ajoutés par ⚙ › Boxions, puis tués, vidés, retrouvés.
//   node tools/faux-iphone/faux-iphone.mjs http://localhost:4173/ <sortie> --script tools/faux-iphone/parcours-boxions.mjs
import { servir } from '../boxion/servir-faux.mjs';
export default async function ({ page, ecrire }) {
  const r = {}; let A = await servir({ cle: 'cle-du-boxion-A' }), B = await servir({ cle: 'cle-du-boxion-B', style: 'php' }); const port = (x) => +new URL(x.lien.slice(13)).port;
  const ecrireDoc = (k, v) => page.evaluate(([k, v]) => window.jOSBoxion.save('essai', k, v), [k, v]), lire = (k) => page.evaluate((k) => window.jOSBoxion.get('essai', k), k);
  await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); const b = [...document.querySelectorAll('button')].find(y => y.textContent.trim() === 'ok'); if (b) b.click(); });
  await ecrireDoc('avant', 'écrit avant tout boxion');
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('reglages-app')); await page.waitForTimeout(700);
  await page.evaluate(() => { const b = [...document.querySelectorAll('.rg .lien')].find(x => /Boxions/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(500); await ecrire('b1-aucun');
  const ajouter = async (lien) => { await page.fill('[data-mb-lien]', lien); await page.click('[data-mb-a="ajouter"]'); await page.waitForTimeout(900); return page.evaluate(() => document.querySelector('[data-mb-dit]').textContent); };
  r.mauvaiseCle = await ajouter(A.lien.replace(/#.*/, '#pas-la-bonne')); r.A = await ajouter(A.lien); r.B = await ajouter(B.lien); await page.waitForTimeout(600); await ecrire('b2-deux');
  r.dejaCopie = [A.faux.contenu('essai', 'avant'), B.faux.contenu('essai', 'avant')];
  const pa = port(A); await A.fermer(); const t0 = Date.now(); await ecrireDoc('pendant', 1); r.ecrireAvecUnMort = Date.now() - t0 + ' ms'; r.chezB = B.faux.contenu('essai', 'pendant');
  await page.click('[data-mb-a="accorder"]'); await page.waitForTimeout(1500); await ecrire('b3-un-mort');
  A = await servir({ port: pa, cle: 'cle-du-boxion-A' }); await page.click('[data-mb-a="accorder"]'); await page.waitForTimeout(1500); r.AVideRevient = [A.faux.contenu('essai', 'avant'), A.faux.contenu('essai', 'pendant')]; await ecrire('b4-revenu');
  await A.fermer(); await B.fermer(); const t1 = Date.now(); await lire('avant'); r.lireToutMortPremiereFois = Date.now() - t1 + ' ms'; const t2 = Date.now(); r.lireToutMort = await lire('avant'); r.lireToutMortEnsuite = Date.now() - t2 + ' ms';
  r.cleVisible = await page.evaluate(() => document.documentElement.outerHTML.includes('cle-du-boxion'));
  return r;
}
