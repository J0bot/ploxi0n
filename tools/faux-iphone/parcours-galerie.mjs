// ▦ (0.99.74) la Galerie sur le chemin iPhone : PloxiGalerie (lister, vignettes, original tels que le Swift les déclare), ce jour-là, en grand
export default async function ({ page, ecrire }) {
  const clic = (re) => page.evaluate((s) => { const b = [...document.querySelectorAll('button')].find(x => new RegExp(s, 'i').test(x.textContent)); if (b) b.click(); return !!b; }, re);
  await clic('passer'); await page.waitForTimeout(600); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (b) b.click(); });
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('galerie')); await page.waitForTimeout(1500);
  const grille = await page.evaluate(() => ({ cellules: document.querySelectorAll('[data-g-i]').length, vignettes: [...document.querySelectorAll('[data-g-i] img')].filter(i => (i.getAttribute('src') || '').startsWith('data:')).length, info: document.querySelector('[data-gl-info]').textContent, mois: [...document.querySelectorAll('.px-gl-m')].map(h => h.textContent) }));
  await ecrire('gl-01-grille');
  await clic('ce jour'); await page.waitForTimeout(300);
  const cejour = await page.evaluate(() => [...document.querySelectorAll('.px-gl-m')].map(h => h.textContent));
  await page.evaluate(() => document.querySelector('[data-g-i]').click()); await page.waitForTimeout(500);
  const grand = await page.evaluate(() => { const v = document.querySelector('.px-gl-grand'); const m = v && v.querySelector('[data-glg-media] img,[data-glg-media] video'); return v ? { media: m ? m.getAttribute('src') : null, boutons: [...v.querySelectorAll('[data-glg]')].map(b => b.getAttribute('data-glg')) } : null; });
  await ecrire('gl-02-grand');
  const fond = await page.evaluate(() => window.ploxi0n.commande('/fond'));
  return { grille, cejour, grand, fond };
}
