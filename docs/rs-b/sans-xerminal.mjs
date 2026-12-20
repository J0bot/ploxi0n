// RS-B 20.12 : ferme le xerminal du départ (le bouton « xb xer »), puis lance le parcours nommé par PX_PARCOURS
import { pathToFileURL } from 'node:url';
import path from 'node:path';
export default async function (ctx) {
  const { page } = ctx;
  await page.evaluate(() => { const b = document.querySelector('.px-xerminal [data-xt="xb xer"]'); if (b) b.click(); });
  await page.waitForTimeout(800);
  // puis le « quoi de neuf » de la 2.0 (bouton ok)
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'ok' && x.offsetParent); if (b) b.click(); });
  await page.waitForTimeout(800);
  const ferme = await page.evaluate(() => !document.querySelector('.px-xerminal'));
  const p = process.env.PX_PARCOURS;
  if (!p) { await ctx.ecrire('00-accueil-sans-xerminal'); return { ferme }; }
  const m = await import(pathToFileURL(path.resolve('Y:/rs-b/ploxi0n-2/tools/faux-iphone', p)).href);
  return { ferme, parcours: await m.default(ctx) };
}
